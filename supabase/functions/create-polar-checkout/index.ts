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

function isAllowedOrigin(urlString: string, fallbackOrigin: string): boolean {
  try {
    const parsed = new URL(urlString);
    const allowedFromEnv = (Deno.env.get('ALLOWED_CHECKOUT_ORIGINS') || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const allowedOrigins = new Set<string>([
      'https://writermd.vercel.app',
      fallbackOrigin,
      ...allowedFromEnv,
    ]);

    if (allowedOrigins.has(parsed.origin)) return true;
    if (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

async function resolvePolarDiscount(
  polarBaseUrl: string,
  polarAccessToken: string,
  lifetimeProductId: string,
  rawCode: string
): Promise<
  | {
      ok: true;
      discountId: string;
      code: string;
      discountMinor: number;
      totalMinor: number;
    }
  | { ok: false; status: number; code: string; error: string }
> {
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
    return {
      ok: false,
      status: 502,
      code: 'COUPON_SERVICE_UNAVAILABLE',
      error: 'Coupon service is temporarily unavailable. Please try again.',
    };
  }

  const payload = await discountRes.json().catch(() => ({}));
  const items: Array<Record<string, any>> = Array.isArray(payload?.items) ? payload.items : [];
  const matched = items.find(
    (item) => typeof item?.code === 'string' && item.code.trim().toUpperCase() === rawCode
  );

  if (!matched || matched.deleted_at) {
    return {
      ok: false,
      status: 409,
      code: 'COUPON_UNAVAILABLE',
      error: 'Coupon is invalid or no longer available. Please review your price before continuing.',
    };
  }

  const now = Date.now();
  if (
    (matched.starts_at && new Date(matched.starts_at).getTime() > now) ||
    (matched.ends_at && new Date(matched.ends_at).getTime() < now)
  ) {
    return {
      ok: false,
      status: 409,
      code: 'COUPON_UNAVAILABLE',
      error: 'This coupon offer has expired. Please review your price before continuing.',
    };
  }

  const maxRedemptions =
    typeof matched.max_redemptions === 'number' ? matched.max_redemptions : null;
  const redemptionsCount =
    typeof matched.redemptions_count === 'number' ? matched.redemptions_count : 0;

  if (maxRedemptions !== null && redemptionsCount >= maxRedemptions) {
    return {
      ok: false,
      status: 409,
      code: 'COUPON_UNAVAILABLE',
      error:
        'All promotional redemptions for this coupon have been claimed. Please review your updated total before continuing.',
    };
  }

  const restrictedProducts: Array<{ id?: string }> = Array.isArray(matched.products)
    ? matched.products
    : [];
  if (
    restrictedProducts.length > 0 &&
    !restrictedProducts.some((p) => p?.id === lifetimeProductId)
  ) {
    return {
      ok: false,
      status: 400,
      code: 'COUPON_NOT_APPLICABLE',
      error: 'This coupon is not applicable to WriterMD Pro Lifetime.',
    };
  }

  let discountMinor = 0;
  if (matched.type === 'percentage' && typeof matched.basis_points === 'number') {
    discountMinor = Math.round((BASE_PRICE_INR_MINOR * matched.basis_points) / 10000);
  } else if (matched.type === 'fixed' && typeof matched.amount === 'number') {
    discountMinor = Math.min(BASE_PRICE_INR_MINOR, Math.max(0, matched.amount));
  }

  return {
    ok: true,
    discountId: matched.id,
    code: rawCode,
    discountMinor,
    totalMinor: Math.max(0, BASE_PRICE_INR_MINOR - discountMinor),
  };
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
      return jsonResponse({ error: 'Supabase environment not configured' }, 500);
    }
    if (!polarAccessToken || !lifetimeProductId) {
      return jsonResponse({ error: 'Polar billing secrets not configured' }, 500);
    }
    // PRE-14: Reject invalid sandbox/production environment config
    if (polarServer !== 'sandbox' && polarServer !== 'production') {
      console.error('[create-polar-checkout] Invalid POLAR_SERVER:', polarServer);
      return jsonResponse({ error: 'Billing environment misconfigured' }, 500);
    }

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return jsonResponse({ error: 'Missing Authorization header' }, 401);
    }

    const supabaseUserClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      data: { user },
      error: authError,
    } = await supabaseUserClient.auth.getUser();

    if (authError || !user) {
      return jsonResponse({ error: 'Authentication required' }, 401);
    }

    // PRE-13: Prevent checkout for banned/suspended accounts
    const bannedUntil = (user as { banned_until?: string | null }).banned_until;
    if (bannedUntil && new Date(bannedUntil).getTime() > Date.now()) {
      return jsonResponse({ error: 'Account is suspended and cannot initiate purchases.' }, 403);
    }

    const serviceClient = createClient(supabaseUrl, supabaseServiceKey);

    // PRE-03 & Duplicate Payment Protection: Reject checkout if user already owns Pro
    const [{ data: activeEntitlement }, { data: profile }, { data: existingPaidOrder }] =
      await Promise.all([
        serviceClient
          .from('user_entitlements')
          .select('id, status, expires_at')
          .eq('user_id', user.id)
          .eq('status', 'active')
          .maybeSingle(),
        serviceClient
          .from('profiles')
          .select('subscription_tier, polar_customer_id')
          .eq('id', user.id)
          .maybeSingle(),
        serviceClient
          .from('billing_orders')
          .select('id, polar_order_id')
          .eq('user_id', user.id)
          .eq('status', 'paid')
          .limit(1)
          .maybeSingle(),
      ]);

    const alreadyPro =
      Boolean(
        activeEntitlement &&
          (!activeEntitlement.expires_at || new Date(activeEntitlement.expires_at) > new Date())
      ) ||
      profile?.subscription_tier === 'lifetime' ||
      profile?.subscription_tier === 'pro' ||
      Boolean(existingPaidOrder);

    if (alreadyPro) {
      return jsonResponse(
        {
          error: 'You already own WriterMD Pro.',
          code: 'ALREADY_PRO',
        },
        409
      );
    }

    const body = await req.json().catch(() => ({}));
    const rawSuccessUrl = typeof body?.successUrl === 'string' ? body.successUrl : '';
    const rawReturnUrl = typeof body?.returnUrl === 'string' ? body.returnUrl : '';
    const rawCouponCode =
      typeof body?.couponCode === 'string' ? body.couponCode.trim().toUpperCase() : '';

    const fallbackOrigin = 'https://writermd.vercel.app';
    const requestOrigin = req.headers.get('origin') || fallbackOrigin;
    const safeOrigin = isAllowedOrigin(requestOrigin, fallbackOrigin)
      ? requestOrigin
      : fallbackOrigin;

    const successUrl =
      rawSuccessUrl && isAllowedOrigin(rawSuccessUrl, safeOrigin)
        ? rawSuccessUrl
        : `${safeOrigin}/payment/status?checkout_id={CHECKOUT_ID}`;
    const returnUrl =
      rawReturnUrl && isAllowedOrigin(rawReturnUrl, safeOrigin)
        ? rawReturnUrl
        : `${safeOrigin}/payment/status?status=canceled`;

    const polarBaseUrl =
      polarServer === 'production'
        ? 'https://api.polar.sh'
        : 'https://sandbox-api.polar.sh';

    // Validate coupon server-side if supplied (never trust client discount math)
    let resolvedDiscount: {
      discountId: string;
      code: string;
      discountMinor: number;
      totalMinor: number;
    } | null = null;

    if (rawCouponCode) {
      const check = await resolvePolarDiscount(
        polarBaseUrl,
        polarAccessToken,
        lifetimeProductId,
        rawCouponCode
      );
      if (!check.ok) {
        return jsonResponse({ error: check.error, code: check.code }, check.status);
      }
      resolvedDiscount = {
        discountId: check.discountId,
        code: check.code,
        discountMinor: check.discountMinor,
        totalMinor: check.totalMinor,
      };
    }

    // PRE-06 & CPN-18: Reuse an existing open, unexpired checkout for same user + coupon
    const existingQuery = serviceClient
      .from('billing_checkouts')
      .select('id, polar_checkout_id, checkout_url, subtotal_amount, discount_amount, total_amount, currency, expires_at')
      .eq('user_id', user.id)
      .eq('polar_product_id', lifetimeProductId)
      .eq('environment', polarServer)
      .eq('status', 'open')
      .order('created_at', { ascending: false })
      .limit(1);

    const { data: openCheckouts } = resolvedDiscount
      ? await existingQuery.eq('discount_code', resolvedDiscount.code)
      : await existingQuery.is('discount_code', null);

    const candidateCheckout = openCheckouts?.[0];
    if (
      candidateCheckout &&
      (!candidateCheckout.expires_at ||
        new Date(candidateCheckout.expires_at).getTime() > Date.now() + 30_000)
    ) {
      try {
        const verifyRes = await fetch(
          `${polarBaseUrl}/v1/checkouts/${encodeURIComponent(candidateCheckout.polar_checkout_id)}`,
          {
            method: 'GET',
            headers: {
              Authorization: `Bearer ${polarAccessToken}`,
              'Content-Type': 'application/json',
            },
          }
        );
        if (verifyRes.ok) {
          const polarCheckout = await verifyRes.json().catch(() => ({}));
          const polarStatus = String(polarCheckout?.status || '').toLowerCase();
          if (polarStatus === 'open' && polarCheckout?.url) {
            return jsonResponse({
              url: polarCheckout.url,
              checkoutId: candidateCheckout.polar_checkout_id,
              reused: true,
              subtotalMinor: candidateCheckout.subtotal_amount,
              discountMinor: candidateCheckout.discount_amount,
              totalMinor: candidateCheckout.total_amount,
              currency: candidateCheckout.currency,
            });
          }
          if (polarStatus) {
            await serviceClient
              .from('billing_checkouts')
              .update({ status: polarStatus === 'succeeded' ? 'succeeded' : 'expired' })
              .eq('id', candidateCheckout.id);
          }
        }
      } catch {
        // Fall through to create a fresh checkout if verification fails
      }
    }

    const polarRequestBody: Record<string, unknown> = {
      products: [lifetimeProductId],
      external_customer_id: user.id,
      customer_email: user.email ?? undefined,
      success_url: successUrl,
      return_url: returnUrl,
      allow_discount_codes: false,
      metadata: {
        supabase_user_id: user.id,
        plan_id: 'pro_lifetime',
        environment: polarServer,
      },
    };

    if (resolvedDiscount) {
      polarRequestBody.discount_id = resolvedDiscount.discountId;
    }

    const polarRes = await fetch(`${polarBaseUrl}/v1/checkouts/`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${polarAccessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(polarRequestBody),
    });

    const polarData = await polarRes.json().catch(() => ({}));
    if (!polarRes.ok || !polarData?.url) {
      console.error('[create-polar-checkout] Polar API error:', polarRes.status, polarData);
      const rawDetail = polarData?.detail;
      const detailMessage = Array.isArray(rawDetail)
        ? rawDetail
            .map((item: { msg?: unknown }) =>
              typeof item?.msg === 'string' ? item.msg : JSON.stringify(item)
            )
            .join('; ')
        : typeof rawDetail === 'string'
          ? rawDetail
          : typeof polarData?.error_description === 'string'
            ? polarData.error_description
            : typeof polarData?.error === 'string'
              ? polarData.error
              : 'Failed to create Polar checkout session';

      // PRE-09: Log invalid product / API error to audit logs
      await serviceClient.from('billing_audit_logs').insert({
        user_id: user.id,
        actor_id: user.id,
        actor_type: 'system',
        action: 'checkout.create_failed',
        target_type: 'product',
        target_id: lifetimeProductId,
        reason: detailMessage,
        metadata: { status: polarRes.status, environment: polarServer },
      });

      return jsonResponse(
        { error: detailMessage || 'Failed to create Polar checkout session' },
        502
      );
    }

    const subtotalMinor =
      typeof polarData.subtotal_amount === 'number'
        ? polarData.subtotal_amount
        : BASE_PRICE_INR_MINOR;
    const discountMinor =
      typeof polarData.discount_amount === 'number'
        ? polarData.discount_amount
        : resolvedDiscount?.discountMinor ?? 0;
    const taxMinor = typeof polarData.tax_amount === 'number' ? polarData.tax_amount : 0;
    const totalMinor =
      typeof polarData.total_amount === 'number'
        ? polarData.total_amount
        : resolvedDiscount?.totalMinor ?? BASE_PRICE_INR_MINOR;
    const currency =
      typeof polarData.currency === 'string' ? polarData.currency.toUpperCase() : 'INR';

    const polarCustomerId =
      typeof polarData.customer_id === 'string'
        ? polarData.customer_id
        : profile?.polar_customer_id ?? null;

    if (polarCustomerId) {
      await serviceClient.from('billing_customers').upsert(
        {
          user_id: user.id,
          polar_customer_id: polarCustomerId,
          email: user.email ?? null,
          environment: polarServer,
        },
        { onConflict: 'user_id,environment' }
      );
    }

    await serviceClient.from('billing_checkouts').insert({
      user_id: user.id,
      polar_checkout_id: polarData.id,
      polar_product_id: lifetimeProductId,
      polar_customer_id: polarCustomerId,
      checkout_url: polarData.url,
      status: 'open',
      currency,
      subtotal_amount: subtotalMinor,
      discount_amount: discountMinor,
      tax_amount: taxMinor,
      total_amount: totalMinor,
      discount_code: resolvedDiscount?.code ?? null,
      polar_discount_id: resolvedDiscount?.discountId ?? null,
      environment: polarServer,
      expires_at: polarData.expires_at ?? null,
    });

    await serviceClient.from('billing_audit_logs').insert({
      user_id: user.id,
      actor_id: user.id,
      actor_type: 'user',
      action: 'checkout.created',
      target_type: 'checkout',
      target_id: polarData.id,
      metadata: {
        discount_code: resolvedDiscount?.code ?? null,
        total_amount: totalMinor,
        currency,
        environment: polarServer,
      },
    });

    return jsonResponse({
      url: polarData.url,
      checkoutId: polarData.id,
      reused: false,
      subtotalMinor,
      discountMinor,
      totalMinor,
      currency,
    });
  } catch (err) {
    console.error('[create-polar-checkout] Unexpected error:', err);
    return jsonResponse({ error: 'Internal server error' }, 500);
  }
});
