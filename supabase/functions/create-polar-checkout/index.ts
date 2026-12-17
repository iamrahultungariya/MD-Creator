import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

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
      return jsonResponse({ error: 'Supabase environment not configured' }, 500);
    }
    if (!polarAccessToken || !lifetimeProductId) {
      return jsonResponse({ error: 'Polar billing secrets not configured' }, 500);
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

    const body = await req.json().catch(() => ({}));
    const rawSuccessUrl = typeof body?.successUrl === 'string' ? body.successUrl : '';
    const rawReturnUrl = typeof body?.returnUrl === 'string' ? body.returnUrl : '';
    const fallbackOrigin = req.headers.get('origin') || 'https://writermd.vercel.app';
    const successUrl =
      rawSuccessUrl && rawSuccessUrl.startsWith('http')
        ? rawSuccessUrl
        : `${fallbackOrigin}/payment/status?checkout_id={CHECKOUT_ID}`;
    const returnUrl =
      rawReturnUrl && rawReturnUrl.startsWith('http')
        ? rawReturnUrl
        : `${fallbackOrigin}/payment/status?status=canceled`;

    const polarBaseUrl =
      polarServer === 'production'
        ? 'https://api.polar.sh'
        : 'https://sandbox-api.polar.sh';

    const polarRes = await fetch(`${polarBaseUrl}/v1/checkouts/`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${polarAccessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        products: [lifetimeProductId],
        external_customer_id: user.id,
        customer_email: user.email ?? undefined,
        success_url: successUrl,
        return_url: returnUrl,
        metadata: {
          supabase_user_id: user.id,
          plan_id: 'lifetime',
        },
      }),
    });

    const polarData = await polarRes.json().catch(() => ({}));
    if (!polarRes.ok || !polarData?.url) {
      console.error('[create-polar-checkout] Polar API error:', polarRes.status, polarData);
      const rawDetail = polarData?.detail;
      const detailMessage = Array.isArray(rawDetail)
        ? rawDetail
            .map((item: { msg?: unknown; loc?: unknown }) =>
              typeof item?.msg === 'string'
                ? item.msg
                : JSON.stringify(item)
            )
            .join('; ')
        : typeof rawDetail === 'string'
          ? rawDetail
          : typeof polarData?.error_description === 'string'
            ? polarData.error_description
            : typeof polarData?.error === 'string'
              ? polarData.error
              : 'Failed to create Polar checkout session';

      return jsonResponse(
        { error: detailMessage || 'Failed to create Polar checkout session' },
        502
      );
    }

    const serviceClient = createClient(supabaseUrl, supabaseServiceKey);
    const amountMinor =
      typeof polarData.amount === 'number' ? polarData.amount : 2900;
    const currency =
      typeof polarData.currency === 'string'
        ? polarData.currency.toUpperCase()
        : 'USD';

    const { error: orderError } = await serviceClient.from('payment_orders').insert({
      user_id: user.id,
      gateway: 'polar',
      plan_id: 'lifetime',
      gateway_order_id: polarData.id,
      amount_minor: amountMinor,
      currency,
      status: 'created',
      metadata: {
        polar_checkout_id: polarData.id,
        polar_product_id: lifetimeProductId,
        environment: polarServer,
      },
    });

    if (orderError) {
      console.warn('[create-polar-checkout] Could not log payment_order:', orderError);
    }

    return jsonResponse({
      url: polarData.url,
      checkoutId: polarData.id,
    });
  } catch (err) {
    console.error('[create-polar-checkout] Unexpected error:', err);
    return jsonResponse({ error: 'Internal server error' }, 500);
  }
});
