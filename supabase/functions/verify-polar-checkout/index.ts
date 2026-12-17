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

    if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceKey) {
      return jsonResponse({ error: 'Supabase environment not configured' }, 500);
    }
    if (!polarAccessToken) {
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
    const checkoutId = typeof body?.checkoutId === 'string' ? body.checkoutId.trim() : '';
    if (!checkoutId) {
      return jsonResponse({ error: 'Missing checkoutId' }, 400);
    }

    const polarBaseUrl =
      polarServer === 'production'
        ? 'https://api.polar.sh'
        : 'https://sandbox-api.polar.sh';

    const checkoutRes = await fetch(`${polarBaseUrl}/v1/checkouts/${encodeURIComponent(checkoutId)}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${polarAccessToken}`,
        'Content-Type': 'application/json',
      },
    });

    const checkoutData = await checkoutRes.json().catch(() => ({}));
    if (!checkoutRes.ok) {
      return jsonResponse(
        { error: checkoutData?.detail || 'Could not retrieve Polar checkout session.' },
        checkoutRes.status === 404 ? 404 : 502
      );
    }

    const ownerId =
      checkoutData?.external_customer_id ||
      checkoutData?.customer_external_id ||
      checkoutData?.metadata?.supabase_user_id;

    if (ownerId && ownerId !== user.id) {
      return jsonResponse({ error: 'This checkout does not belong to the signed-in user.' }, 403);
    }

    const checkoutStatus = String(checkoutData?.status || 'unknown').toLowerCase();
    const polarCustomerId =
      typeof checkoutData?.customer_id === 'string' ? checkoutData.customer_id : null;

    if (checkoutStatus !== 'succeeded') {
      return jsonResponse({
        verified: false,
        status: checkoutStatus,
        message:
          checkoutStatus === 'open' || checkoutStatus === 'confirmed'
            ? 'Payment is still being confirmed. Please wait a moment.'
            : 'Payment was not completed or the checkout session expired.',
      });
    }

    // Fetch matching order for official receipt / invoice details
    let order: Record<string, any> | null = null;
    try {
      const ordersRes = await fetch(
        `${polarBaseUrl}/v1/orders/?checkout_id=${encodeURIComponent(checkoutId)}`,
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${polarAccessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );
      if (ordersRes.ok) {
        const ordersData = await ordersRes.json().catch(() => ({}));
        if (Array.isArray(ordersData?.items) && ordersData.items.length > 0) {
          order = ordersData.items[0];
        }
      }
    } catch {
      // Non-fatal: checkout itself already succeeded
    }

    const orderId: string | null = typeof order?.id === 'string' ? order.id : null;
    const receiptNumber: string | null =
      typeof order?.receipt_number === 'string' ? order.receipt_number : null;
    const invoiceNumber: string | null =
      typeof order?.invoice_number === 'string' ? order.invoice_number : null;

    const totalAmountMinor =
      typeof order?.total_amount === 'number'
        ? order.total_amount
        : typeof checkoutData?.total_amount === 'number'
        ? checkoutData.total_amount
        : typeof checkoutData?.amount === 'number'
        ? checkoutData.amount
        : 269900;

    const subtotalAmountMinor =
      typeof order?.subtotal_amount === 'number'
        ? order.subtotal_amount
        : typeof checkoutData?.subtotal_amount === 'number'
        ? checkoutData.subtotal_amount
        : totalAmountMinor;

    const taxAmountMinor =
      typeof order?.tax_amount === 'number'
        ? order.tax_amount
        : typeof checkoutData?.tax_amount === 'number'
        ? checkoutData.tax_amount
        : 0;

    const currency = String(
      order?.currency || checkoutData?.currency || 'INR'
    ).toUpperCase();

    const paidAt: string =
      order?.created_at || checkoutData?.modified_at || new Date().toISOString();

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    await supabaseAdmin
      .from('profiles')
      .update({
        subscription_tier: 'lifetime',
        plan_id: 'lifetime',
        pro_expires_at: null,
        ...(polarCustomerId ? { polar_customer_id: polarCustomerId } : {}),
      })
      .eq('id', user.id);

    const orderMetadata = {
      environment: polarServer,
      polar_checkout_id: checkoutId,
      polar_order_id: orderId,
      receipt_number: receiptNumber,
      invoice_number: invoiceNumber,
    };

    const { data: updatedRows } = await supabaseAdmin
      .from('payment_orders')
      .update({
        status: 'paid',
        gateway_payment_id: orderId,
        amount_minor: totalAmountMinor,
        currency,
        metadata: orderMetadata,
      })
      .eq('gateway', 'polar')
      .eq('gateway_order_id', checkoutId)
      .select('id');

    if (!updatedRows || updatedRows.length === 0) {
      await supabaseAdmin.from('payment_orders').insert({
        user_id: user.id,
        gateway: 'polar',
        plan_id: 'lifetime',
        gateway_order_id: checkoutId,
        gateway_payment_id: orderId,
        amount_minor: totalAmountMinor,
        currency,
        status: 'paid',
        metadata: orderMetadata,
      });
    }

    return jsonResponse({
      verified: true,
      status: 'succeeded',
      receipt: {
        checkoutId,
        orderId,
        receiptNumber,
        invoiceNumber,
        planId: 'lifetime',
        planName: 'WriterMD Lifetime',
        subtotalAmountMinor,
        taxAmountMinor,
        totalAmountMinor,
        currency,
        paidAt,
        customerEmail: checkoutData?.customer_email || user.email || '',
        customerName: checkoutData?.customer_name || '',
        paymentMethod: checkoutData?.payment_method_type || 'card',
        environment: polarServer,
      },
    });
  } catch (err) {
    console.error('[verify-polar-checkout] Unexpected error:', err);
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Internal server error' },
      500
    );
  }
});
