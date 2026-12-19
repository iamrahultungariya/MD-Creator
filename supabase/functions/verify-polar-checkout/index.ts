import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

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

function normalizeIntAmount(value: unknown, fallback = 0): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.round(n));
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  try {
    const authHeader = req.headers.get('Authorization') ?? '';
    const token = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (!token) {
      return jsonResponse({ error: 'Authentication required' }, 401);
    }

    const polarAccessToken = Deno.env.get('POLAR_ACCESS_TOKEN');
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const expectedProductId = Deno.env.get('POLAR_LIFETIME_PRODUCT_ID') || '';
    const polarServer = Deno.env.get('POLAR_SERVER') === 'production' ? 'production' : 'sandbox';
    const polarApiBase =
      polarServer === 'production'
        ? 'https://api.polar.sh/v1'
        : 'https://sandbox-api.polar.sh/v1';

    if (!polarAccessToken || !supabaseUrl || !serviceRoleKey || !expectedProductId) {
      return jsonResponse({ error: 'Billing service is not configured.' }, 500);
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return jsonResponse({ error: 'Invalid or expired session' }, 401);
    }

    let body: { checkoutId?: string } = {};
    try {
      body = await req.json();
    } catch {
      body = {};
    }

    const checkoutId = typeof body.checkoutId === 'string' ? body.checkoutId.trim() : '';
    if (!checkoutId) {
      return jsonResponse({ error: 'Missing checkoutId' }, 400);
    }

    // 1. Fetch checkout from Polar
    const polarRes = await fetch(`${polarApiBase}/checkouts/${encodeURIComponent(checkoutId)}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${polarAccessToken}`,
        Accept: 'application/json',
      },
    });

    if (!polarRes.ok) {
      const errText = await polarRes.text();
      console.error('Polar checkout lookup error:', polarRes.status, errText);
      return jsonResponse({ error: 'Unable to verify Polar checkout session' }, 502);
    }

    const checkoutData = await polarRes.json();

    // 2. Strict ownership verification (must match authenticated user)
    let ownerId: string | null =
      checkoutData?.external_customer_id ||
      checkoutData?.customer_external_id ||
      checkoutData?.metadata?.supabase_user_id ||
      null;

    if (!ownerId) {
      const { data: localCheckout } = await supabase
        .from('billing_checkouts')
        .select('user_id')
        .eq('polar_checkout_id', checkoutId)
        .maybeSingle();
      ownerId = localCheckout?.user_id ?? null;
    }

    if (!ownerId || ownerId !== user.id) {
      return jsonResponse({ error: 'This checkout does not belong to the signed-in user.' }, 403);
    }

    // 3. Product verification
    const checkoutProductId = checkoutData?.product_id || checkoutData?.product?.id || '';
    if (expectedProductId && checkoutProductId && checkoutProductId !== expectedProductId) {
      return jsonResponse({ error: 'Invalid product for this checkout.' }, 403);
    }

    const rawCheckoutStatus = String(checkoutData?.status || 'open').toLowerCase();
    const polarCustomerId = checkoutData?.customer_id || checkoutData?.customer?.id || null;
    const nowIso = new Date().toISOString();

    // Keep billing_checkouts updated
    await supabase
      .from('billing_checkouts')
      .update({
        status:
          rawCheckoutStatus === 'open' ||
          rawCheckoutStatus === 'confirmed' ||
          rawCheckoutStatus === 'succeeded' ||
          rawCheckoutStatus === 'expired' ||
          rawCheckoutStatus === 'failed' ||
          rawCheckoutStatus === 'canceled'
            ? rawCheckoutStatus
            : 'open',
        polar_customer_id: polarCustomerId,
        updated_at: nowIso,
      })
      .eq('polar_checkout_id', checkoutId);

    // 4. Check authoritative DB order + entitlement first (populated by webhook order.paid)
    const { data: dbOrder } = await supabase
      .from('billing_orders')
      .select('id, polar_order_id, status, total_amount, discount_amount, tax_amount, currency, discount_code, paid_at')
      .eq('user_id', user.id)
      .eq('polar_checkout_id', checkoutId)
      .maybeSingle();

    if (dbOrder && dbOrder.status === 'paid') {
      const { data: ent } = await supabase
        .from('user_entitlements')
        .select('status')
        .eq('order_id', dbOrder.id)
        .maybeSingle();

      if (ent?.status === 'active') {
        const subtotalMinor = normalizeIntAmount(dbOrder.subtotal_amount ?? dbOrder.total_amount, 0);
        const discountMinor = normalizeIntAmount(dbOrder.discount_amount, 0);
        const taxMinor = normalizeIntAmount(dbOrder.tax_amount, 0);
        const totalMinor = normalizeIntAmount(dbOrder.total_amount, 0);
        return jsonResponse({
          status: 'succeeded',
          verified: true,
          proActive: true,
          receipt: {
            checkoutId,
            orderId: dbOrder.polar_order_id,
            receiptNumber: dbOrder.polar_order_id,
            invoiceNumber: null,
            customerId: polarCustomerId,
            planId: 'lifetime',
            planName: 'WriterMD Pro Lifetime',
            amount: totalMinor,
            subtotalAmountMinor: subtotalMinor,
            discountAmountMinor: discountMinor,
            taxAmountMinor: taxMinor,
            totalAmountMinor: totalMinor,
            currency: String(dbOrder.currency || 'INR').toUpperCase(),
            paidAt: dbOrder.paid_at || nowIso,
            customerEmail: user.email || '',
            customerName:
              (user.user_metadata?.full_name as string) ||
              (user.user_metadata?.name as string) ||
              '',
            paymentMethod: 'polar',
            environment: polarServer,
            discountCode: dbOrder.discount_code,
          },
        });
      }
    }

    // 5. If webhook hasn't arrived yet, check Polar Orders API directly for a confirmed PAID order
    let paidOrder: any = null;
    if (rawCheckoutStatus === 'succeeded' || rawCheckoutStatus === 'confirmed') {
      const ordersRes = await fetch(
        `${polarApiBase}/orders/?checkout_id=${encodeURIComponent(checkoutId)}`,
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${polarAccessToken}`,
            Accept: 'application/json',
          },
        }
      );

      if (ordersRes.ok) {
        const ordersData = await ordersRes.json();
        const items: any[] = Array.isArray(ordersData?.items) ? ordersData.items : [];
        paidOrder = items.find((o) => {
          const isPaid = o?.paid === true || String(o?.status || '').toLowerCase() === 'paid';
          const isRefunded = o?.refunded === true;
          const prodMatch =
            !expectedProductId || (o?.product_id || o?.product?.id) === expectedProductId;
          return isPaid && !isRefunded && prodMatch;
        });
      }
    }

    if (paidOrder) {
      const orderCustomerId = paidOrder?.customer_id || polarCustomerId || 'unknown';
      const subtotalAmount = normalizeIntAmount(paidOrder?.subtotal_amount ?? paidOrder?.amount, 0);
      const discountAmount = normalizeIntAmount(paidOrder?.discount_amount, 0);
      const taxAmount = normalizeIntAmount(paidOrder?.tax_amount, 0);
      const totalAmount = normalizeIntAmount(paidOrder?.total_amount ?? paidOrder?.amount, 0);
      const currency = String(paidOrder?.currency || 'INR').toUpperCase();
      const discountCode = paidOrder?.discount?.code || paidOrder?.discount_code || null;

      if (orderCustomerId && orderCustomerId !== 'unknown') {
        await supabase.from('billing_customers').upsert(
          {
            user_id: user.id,
            polar_customer_id: orderCustomerId,
            email: user.email ?? null,
            environment: polarServer,
            updated_at: nowIso,
          },
          { onConflict: 'user_id,environment' }
        );
      }

      const { data: upsertedOrder, error: orderErr } = await supabase
        .from('billing_orders')
        .upsert(
          {
            user_id: user.id,
            polar_order_id: paidOrder.id,
            polar_checkout_id: checkoutId,
            polar_customer_id: orderCustomerId,
            polar_product_id: paidOrder?.product_id || expectedProductId || 'unknown',
            currency,
            subtotal_amount: subtotalAmount,
            discount_amount: discountAmount,
            tax_amount: taxAmount,
            total_amount: totalAmount,
            refunded_amount: normalizeIntAmount(paidOrder?.refunded_amount, 0),
            discount_code: discountCode,
            status: 'paid',
            environment: polarServer,
            paid_at: paidOrder?.paid_at || paidOrder?.created_at || nowIso,
            provider_updated_at: paidOrder?.modified_at || nowIso,
            updated_at: nowIso,
          },
          { onConflict: 'polar_order_id' }
        )
        .select('id')
        .single();

      if (orderErr) throw orderErr;

      await supabase.from('user_entitlements').upsert(
        {
          user_id: user.id,
          order_id: upsertedOrder.id,
          plan: 'pro_lifetime',
          status: 'active',
          source: 'polar',
          polar_customer_id: orderCustomerId !== 'unknown' ? orderCustomerId : null,
          polar_order_id: paidOrder.id,
          polar_product_id: paidOrder?.product_id || expectedProductId || null,
          expires_at: null,
          revoked_at: null,
          revocation_reason: null,
          last_verified_at: nowIso,
          updated_at: nowIso,
        },
        { onConflict: 'order_id' }
      );

      await supabase
        .from('profiles')
        .update({
          subscription_tier: 'lifetime',
          plan_id: 'pro_lifetime',
          pro_expires_at: null,
          polar_customer_id: orderCustomerId !== 'unknown' ? orderCustomerId : undefined,
          updated_at: nowIso,
        })
        .eq('id', user.id);

      await supabase.from('billing_audit_logs').insert({
        user_id: user.id,
        actor_id: user.id,
        actor_type: 'system',
        action: 'entitlement_activated_via_verify',
        target_type: 'order',
        target_id: paidOrder.id,
        metadata: { checkoutId, total_amount: totalAmount, currency },
      });

      return jsonResponse({
        status: 'succeeded',
        verified: true,
        proActive: true,
        receipt: {
          checkoutId,
          orderId: paidOrder.id,
          receiptNumber: paidOrder.invoice_number || paidOrder.id,
          invoiceNumber: paidOrder.invoice_number || null,
          customerId: orderCustomerId,
          planId: 'lifetime',
          planName: 'WriterMD Pro Lifetime',
          amount: totalAmount,
          subtotalAmountMinor: subtotalAmount,
          discountAmountMinor: discountAmount,
          taxAmountMinor: taxAmount,
          totalAmountMinor: totalAmount,
          currency,
          paidAt: paidOrder?.paid_at || paidOrder?.created_at || nowIso,
          customerEmail: user.email || '',
          customerName:
            (user.user_metadata?.full_name as string) ||
            (user.user_metadata?.name as string) ||
            '',
          paymentMethod: 'polar',
          environment: polarServer,
          discountCode,
        },
      });
    }

    // 6. Never grant Pro from redirect if order is not yet confirmed paid!
    // Return 'confirmed' when checkout succeeded but order.paid hasn't settled yet so UI shows "Verifying payment".
    const safeStatus =
      rawCheckoutStatus === 'succeeded' ? 'confirmed' : rawCheckoutStatus;

    return jsonResponse({
      status: safeStatus,
      proActive: false,
      receipt: {
        checkoutId,
        orderId: null,
        customerId: polarCustomerId,
        amount: checkoutData?.total_amount ?? checkoutData?.amount ?? null,
        currency: checkoutData?.currency ?? 'INR',
        paidAt: null,
      },
    });
  } catch (err) {
    console.error('verify-polar-checkout error:', err);
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Unexpected verification error' },
      500
    );
  }
});
