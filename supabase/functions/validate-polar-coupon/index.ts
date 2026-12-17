import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const BASE_PRICE_INR_MINOR = 279900;

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const polarAccessToken = Deno.env.get('POLAR_ACCESS_TOKEN');
    const polarServer = (Deno.env.get('POLAR_SERVER') || 'sandbox').toLowerCase();
    const lifetimeProductId = Deno.env.get('POLAR_LIFETIME_PRODUCT_ID');

    if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceKey) {
      return jsonResponse({ valid: false, error: 'Supabase environment not configured' }, 500);
    }
    if (!polarAccessToken || !lifetimeProductId) {
      return jsonResponse({ valid: false, error: 'Billing service not configured' }, 500);
    }
    if (polarServer !== 'sandbox' && polarServer !== 'production') {
      return jsonResponse({ valid: false, error: 'Invalid POLAR_SERVER configuration' }, 500);
    }

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return jsonResponse({ valid: false, error: 'Authentication required' }, 401);
    }

    const supabaseUserClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      data: { user },
      error: authError,
    } = await supabaseUserClient.auth.getUser();

    if (authError || !user) {
      return jsonResponse({ valid: false, error: 'Authentication required' }, 401);
    }

    const body = await req.json().catch(() => ({}));
    const rawCode = typeof body?.code === 'string' ? body.code.trim().toUpperCase() : '';

    if (!rawCode) {
      return jsonResponse({ valid: false, reason: 'EMPTY_CODE', error: 'Please enter a coupon code.' }, 400);
    }

    if (!/^[A-Z0-9_-]{2,32}$/.test(rawCode)) {
      return jsonResponse({ valid: false, reason: 'INVALID_CODE', error: 'Invalid coupon code.' }, 400);
    }

    const serviceClient = createClient(supabaseUrl, supabaseServiceKey);

    // CPN-10: Block already-Pro customers from applying coupons
    const [{ data: activeEntitlement }, { data: profile }] = await Promise.all([
      serviceClient
        .from('user_entitlements')
        .select('id, status, expires_at')
        .eq('user_id', user.id)
        .eq('status', 'active')
        .maybeSingle(),
      serviceClient
        .from('profiles')
        .select('subscription_tier')
        .eq('id', user.id)
        .maybeSingle(),
    ]);

    const hasActivePro =
      Boolean(
        activeEntitlement &&
          (!activeEntitlement.expires_at || new Date(activeEntitlement.expires_at) > new Date())
      ) ||
      profile?.subscription_tier === 'lifetime' ||
      profile?.subscription_tier === 'pro';

    if (hasActivePro) {
      return jsonResponse(
        {
          valid: false,
          reason: 'ALREADY_PRO',
          error: 'You already own WriterMD Pro.',
        },
        409
      );
    }

    const polarBaseUrl =
      polarServer === 'production' ? 'https://api.polar.sh' : 'https://sandbox-api.polar.sh';

    // CPN-20: Never assume coupon is valid if Polar API fails
    const discountRes = await fetch(
      `${polarBaseUrl}/v1/discounts/?query=${encodeURIComponent(rawCode)}&limit=10`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${polarAccessToken}`,
          'Content-Type': 'application/json',
        },
      }
    );

    if (!discountRes.ok) {
      console.error('[validate-polar-coupon] Polar discounts API error:', discountRes.status);
      return jsonResponse(
        {
          valid: false,
          reason: 'SERVICE_UNAVAILABLE',
          error: 'Unable to validate coupon right now. Please try again.',
        },
        502
      );
    }

    const discountPayload = await discountRes.json().catch(() => ({}));
    const items: Array<Record<string, any>> = Array.isArray(discountPayload?.items)
      ? discountPayload.items
      : [];

    const matched = items.find(
      (item) => typeof item?.code === 'string' && item.code.trim().toUpperCase() === rawCode
    );

    if (!matched) {
      return jsonResponse(
        { valid: false, reason: 'INVALID_CODE', error: 'Invalid coupon code.' },
        404
      );
    }

    const now = Date.now();
    if (matched.deleted_at) {
      return jsonResponse(
        { valid: false, reason: 'DISABLED', error: 'This coupon is no longer active.' },
        410
      );
    }

    if (matched.starts_at && new Date(matched.starts_at).getTime() > now) {
      return jsonResponse(
        { valid: false, reason: 'NOT_STARTED', error: 'This offer has not started yet.' },
        400
      );
    }

    if (matched.ends_at && new Date(matched.ends_at).getTime() < now) {
      return jsonResponse(
        { valid: false, reason: 'EXPIRED', error: 'This coupon offer has expired.' },
        410
      );
    }

    const maxRedemptions =
      typeof matched.max_redemptions === 'number' ? matched.max_redemptions : null;
    const redemptionsCount =
      typeof matched.redemptions_count === 'number' ? matched.redemptions_count : 0;

    if (maxRedemptions !== null && redemptionsCount >= maxRedemptions) {
      return jsonResponse(
        {
          valid: false,
          reason: 'MAX_REDEMPTIONS',
          error: 'Coupon unavailable — all promotional redemptions have been claimed.',
        },
        409
      );
    }

    // CPN-09: Verify coupon applies to WriterMD Pro Lifetime product
    const restrictedProducts: Array<{ id?: string }> = Array.isArray(matched.products)
      ? matched.products
      : [];
    if (
      restrictedProducts.length > 0 &&
      !restrictedProducts.some((p) => p?.id === lifetimeProductId)
    ) {
      return jsonResponse(
        {
          valid: false,
          reason: 'WRONG_PRODUCT',
          error: 'This coupon is not applicable to WriterMD Pro Lifetime.',
        },
        400
      );
    }

    // Compute authoritative INR discount in integer minor units (paise)
    let discountMinor = 0;
    let discountPercent = 0;

    if (matched.type === 'percentage' && typeof matched.basis_points === 'number') {
      discountPercent = Math.round((matched.basis_points / 100) * 100) / 100;
      discountMinor = Math.round((BASE_PRICE_INR_MINOR * matched.basis_points) / 10000);
    } else if (matched.type === 'fixed' && typeof matched.amount === 'number') {
      discountMinor = Math.min(BASE_PRICE_INR_MINOR, Math.max(0, matched.amount));
    }

    const totalMinor = Math.max(0, BASE_PRICE_INR_MINOR - discountMinor);
    const remainingRedemptions =
      maxRedemptions !== null ? Math.max(0, maxRedemptions - redemptionsCount) : null;

    return jsonResponse({
      valid: true,
      code: rawCode,
      discountId: matched.id,
      discountType: matched.type,
      discountPercent,
      subtotalMinor: BASE_PRICE_INR_MINOR,
      discountMinor,
      totalMinor,
      currency: 'INR',
      remainingRedemptions,
    });
  } catch (err) {
    console.error('[validate-polar-coupon] Unexpected error:', err);
    return jsonResponse(
      { valid: false, reason: 'INTERNAL_ERROR', error: 'Could not validate coupon.' },
      500
    );
  }
});
