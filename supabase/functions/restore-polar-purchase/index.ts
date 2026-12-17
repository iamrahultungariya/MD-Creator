import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { signOfflineLicense } from '../_shared/licenseSigner.ts';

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

const OFFLINE_REFRESH_WINDOW_DAYS = 30;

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
    const privateKey = Deno.env.get('LICENSE_SIGNING_PRIVATE_KEY');
    const polarServer = Deno.env.get('POLAR_SERVER') === 'production' ? 'production' : 'sandbox';
    const polarApiBase =
      polarServer === 'production'
        ? 'https://api.polar.sh/v1'
        : 'https://sandbox-api.polar.sh/v1';

    if (!polarAccessToken || !supabaseUrl || !serviceRoleKey || !expectedProductId) {
      return jsonResponse({ error: 'Billing restore service is not configured.' }, 500);
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return jsonResponse({ error: 'Invalid or expired session' }, 401);
    }

    const now = new Date();
    const nowIso = now.toISOString();

    // 1. Collect known polar_customer_ids for this authenticated user (strictly user-owned)
    const customerIds = new Set<string>();
    const { data: customerRows } = await supabase
      .from('billing_customers')
      .select('polar_customer_id')
      .eq('user_id', user.id)
      .eq('environment', polarServer);

    for (const row of customerRows || []) {
      if (row.polar_customer_id) customerIds.add(row.polar_customer_id);
    }

    const { data: profileRow } = await supabase
      .from('profiles')
      .select('polar_customer_id')
      .eq('id', user.id)
      .maybeSingle();

    if (profileRow?.polar_customer_id) {
      customerIds.add(profileRow.polar_customer_id);
    }

    // 2. Query Polar Orders by external_customer_id (and known customer_ids)
    const candidateOrders = new Map<string, any>();

    const extOrdersRes = await fetch(
      `${polarApiBase}/orders/?external_customer_id=${encodeURIComponent(user.id)}&limit=50`,
      {
        headers: {
          Authorization: `Bearer ${polarAccessToken}`,
          Accept: 'application/json',
        },
      }
    );

    if (extOrdersRes.ok) {
      const extData = await extOrdersRes.json();
      for (const o of extData?.items || []) {
        if (o?.id) candidateOrders.set(o.id, o);
      }
    }

    for (const custId of customerIds) {
      const custOrdersRes = await fetch(
        `${polarApiBase}/orders/?customer_id=${encodeURIComponent(custId)}&limit=50`,
        {
          headers: {
            Authorization: `Bearer ${polarAccessToken}`,
            Accept: 'application/json',
          },
        }
      );

      if (custOrdersRes.ok) {
        const custData = await custOrdersRes.json();
        for (const o of custData?.items || []) {
          // Verify external_id isn't explicitly owned by a DIFFERENT user
          const orderExtId =
            o?.customer?.external_id || o?.external_customer_id || o?.metadata?.supabase_user_id || null;
          if (orderExtId && orderExtId !== user.id) continue;
          if (o?.id) candidateOrders.set(o.id, o);
        }
      }
    }

    // 3. Reconcile matching WriterMD Pro Lifetime orders
    let restoredActiveOrder: any = null;

    for (const order of candidateOrders.values()) {
      const productId = order?.product_id || order?.product?.id || '';
      if (expectedProductId && productId !== expectedProductId) continue;

      const subtotalAmount = normalizeIntAmount(order?.subtotal_amount ?? order?.amount, 0);
      const discountAmount = normalizeIntAmount(order?.discount_amount, 0);
      const taxAmount = normalizeIntAmount(order?.tax_amount, 0);
      const totalAmount = normalizeIntAmount(order?.total_amount ?? order?.amount, 0);
      const refundedAmount = normalizeIntAmount(order?.refunded_amount, 0);
      const currency = String(order?.currency || 'INR').toUpperCase();
      const discountCode = order?.discount?.code || order?.discount_code || null;
      const polarCustomerId = order?.customer_id || order?.customer?.id || 'unknown';

      const isPaid = order?.paid === true || String(order?.status || '').toLowerCase() === 'paid';
      const isRefunded =
        order?.refunded === true || (totalAmount > 0 && refundedAmount >= totalAmount);

      if (!isPaid) continue;

      if (polarCustomerId && polarCustomerId !== 'unknown') {
        await supabase.from('billing_customers').upsert(
          {
            user_id: user.id,
            polar_customer_id: polarCustomerId,
            email: user.email ?? null,
            environment: polarServer,
            updated_at: nowIso,
          },
          { onConflict: 'user_id,environment' }
        );
      }

      const orderStatus = isRefunded
        ? 'refunded'
        : refundedAmount > 0
        ? 'partially_refunded'
        : 'paid';

      const { data: upsertedOrder, error: orderErr } = await supabase
        .from('billing_orders')
        .upsert(
          {
            user_id: user.id,
            polar_order_id: order.id,
            polar_checkout_id: order?.checkout_id || null,
            polar_customer_id: polarCustomerId,
            polar_product_id: productId || expectedProductId || 'unknown',
            currency,
            subtotal_amount: subtotalAmount,
            discount_amount: discountAmount,
            tax_amount: taxAmount,
            total_amount: totalAmount,
            refunded_amount: refundedAmount,
            discount_code: discountCode,
            status: orderStatus,
            environment: polarServer,
            paid_at: order?.paid_at || order?.created_at || nowIso,
            provider_updated_at: order?.modified_at || nowIso,
            updated_at: nowIso,
          },
          { onConflict: 'polar_order_id' }
        )
        .select('id, polar_order_id, paid_at, total_amount, currency, discount_code')
        .single();

      if (orderErr) throw orderErr;

      // Check for lost dispute
      const { data: lostDispute } = await supabase
        .from('billing_disputes')
        .select('id')
        .eq('polar_order_id', order.id)
        .eq('status', 'lost')
        .maybeSingle();

      if (isRefunded || lostDispute) {
        await supabase.from('user_entitlements').upsert(
          {
            user_id: user.id,
            order_id: upsertedOrder.id,
            plan: 'pro_lifetime',
            status: 'revoked',
            source: 'polar',
            polar_customer_id: polarCustomerId !== 'unknown' ? polarCustomerId : null,
            polar_order_id: order.id,
            polar_product_id: productId || expectedProductId || null,
            revoked_at: nowIso,
            revocation_reason: lostDispute ? 'dispute_lost' : 'order_refunded',
            last_verified_at: nowIso,
            updated_at: nowIso,
          },
          { onConflict: 'order_id' }
        );
      } else {
        await supabase.from('user_entitlements').upsert(
          {
            user_id: user.id,
            order_id: upsertedOrder.id,
            plan: 'pro_lifetime',
            status: 'active',
            source: 'polar',
            polar_customer_id: polarCustomerId !== 'unknown' ? polarCustomerId : null,
            polar_order_id: order.id,
            polar_product_id: productId || expectedProductId || null,
            expires_at: null,
            revoked_at: null,
            revocation_reason: null,
            last_verified_at: nowIso,
            updated_at: nowIso,
          },
          { onConflict: 'order_id' }
        );
        restoredActiveOrder = upsertedOrder;
      }
    }

    // 4. Re-check effective active entitlements (includes any manual/db-only active grants too)
    const { data: activeEntitlements } = await supabase
      .from('user_entitlements')
      .select('id, polar_order_id, polar_customer_id, granted_at')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .order('granted_at', { ascending: false })
      .limit(1);

    const activeEnt = (activeEntitlements || [])[0] || null;
    const isPro = Boolean(activeEnt);

    await supabase
      .from('profiles')
      .update(
        isPro
          ? {
              subscription_tier: 'lifetime',
              plan_id: 'pro_lifetime',
              pro_expires_at: null,
              polar_customer_id: activeEnt.polar_customer_id || undefined,
              updated_at: nowIso,
            }
          : {
              subscription_tier: 'free',
              plan_id: 'free',
              pro_expires_at: null,
              updated_at: nowIso,
            }
      )
      .eq('id', user.id);

    await supabase.from('billing_audit_logs').insert({
      user_id: user.id,
      actor_id: user.id,
      actor_type: 'user',
      action: isPro ? 'purchase_restored' : 'purchase_restore_none_found',
      target_type: 'user',
      target_id: user.id,
      metadata: {
        checkedOrders: candidateOrders.size,
        restoredOrderId: restoredActiveOrder?.polar_order_id || activeEnt?.polar_order_id || null,
      },
    });

    let signedOfflineLicense = null;
    if (isPro) {
      const cacheExpires = new Date(
        now.getTime() + OFFLINE_REFRESH_WINDOW_DAYS * 24 * 60 * 60 * 1000
      );
      signedOfflineLicense = await signOfflineLicense(
        {
          userId: user.id,
          plan: 'pro_lifetime',
          status: 'active',
          orderId: restoredActiveOrder?.polar_order_id || activeEnt.polar_order_id || null,
          purchasedAt: restoredActiveOrder?.paid_at || activeEnt.granted_at || nowIso,
          lastVerifiedAt: nowIso,
          cacheExpiresAt: cacheExpires.toISOString(),
        },
        privateKey
      );
    }

    return jsonResponse({
      restored: isPro,
      isPro,
      orderId: restoredActiveOrder?.polar_order_id || activeEnt?.polar_order_id || null,
      signedOfflineLicense,
      message: isPro
        ? 'Your WriterMD Pro Lifetime license has been verified and restored.'
        : 'No active WriterMD Pro Lifetime purchase was found for this account.',
    });
  } catch (err) {
    console.error('restore-polar-purchase error:', err);
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Unable to restore purchase' },
      500
    );
  }
});
