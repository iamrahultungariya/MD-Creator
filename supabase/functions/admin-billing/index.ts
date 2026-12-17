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

async function verifyAdminUser(supabase: any, user: { id: string; email?: string | null }): Promise<boolean> {
  const ownerId = Deno.env.get('ADMIN_OWNER_ID') || '';
  const ownerEmail = (Deno.env.get('ADMIN_OWNER_EMAIL') || '').toLowerCase();

  if (ownerId && user.id === ownerId) return true;
  if (ownerEmail && user.email && user.email.toLowerCase() === ownerEmail) return true;

  const { data: rpcData, error: rpcErr } = await supabase.rpc('has_role', {
    p_user_id: user.id,
    p_role: 'admin',
  });
  if (!rpcErr && rpcData === true) return true;

  const { data: roleRow } = await supabase
    .from('user_roles')
    .select('role')
    .eq('user_id', user.id)
    .eq('role', 'admin')
    .maybeSingle();

  return Boolean(roleRow);
}

async function syncProfileFromEntitlements(supabase: any, userId: string) {
  const { data: active } = await supabase
    .from('user_entitlements')
    .select('id')
    .eq('user_id', userId)
    .eq('status', 'active')
    .limit(1);

  const isPro = Array.isArray(active) && active.length > 0;
  await supabase
    .from('profiles')
    .update({
      subscription_tier: isPro ? 'lifetime' : 'free',
      plan_id: isPro ? 'pro_lifetime' : 'free',
      pro_expires_at: null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', userId);
}

async function reconcileOrderFromPolar(params: {
  supabase: any;
  polarApiBase: string;
  polarAccessToken: string;
  polarServer: string;
  polarOrderId: string;
  actorId: string;
  reason: string;
}): Promise<{ ok: boolean; status?: string; error?: string; httpStatus?: number }> {
  const { supabase, polarApiBase, polarAccessToken, polarServer, polarOrderId, actorId, reason } =
    params;

  const polarRes = await fetch(`${polarApiBase}/orders/${encodeURIComponent(polarOrderId)}`, {
    headers: {
      Authorization: `Bearer ${polarAccessToken}`,
      Accept: 'application/json',
    },
  });

  if (!polarRes.ok) {
    const text = await polarRes.text();
    return {
      ok: false,
      error: `Polar lookup failed: ${polarRes.status} ${text}`,
      httpStatus: 502,
    };
  }

  const order = await polarRes.json();
  const { data: localOrder } = await supabase
    .from('billing_orders')
    .select('id, user_id')
    .eq('polar_order_id', polarOrderId)
    .maybeSingle();

  const targetUserId =
    localOrder?.user_id ||
    order?.customer?.external_id ||
    order?.external_customer_id ||
    order?.metadata?.supabase_user_id ||
    null;

  if (!targetUserId) {
    return {
      ok: false,
      error: 'Order cannot be mapped to a WriterMD user',
      httpStatus: 422,
    };
  }

  const nowIso = new Date().toISOString();
  const totalAmount = normalizeIntAmount(order?.total_amount ?? order?.amount, 0);
  const refundedAmount = normalizeIntAmount(order?.refunded_amount, 0);
  const isPaid = order?.paid === true || String(order?.status || '').toLowerCase() === 'paid';
  const isRefunded = order?.refunded === true || (totalAmount > 0 && refundedAmount >= totalAmount);
  const nextStatus = isRefunded
    ? 'refunded'
    : refundedAmount > 0
    ? 'partially_refunded'
    : isPaid
    ? 'paid'
    : 'pending';

  const { data: upsertedOrder, error: ordErr } = await supabase
    .from('billing_orders')
    .upsert(
      {
        user_id: targetUserId,
        polar_order_id: polarOrderId,
        polar_checkout_id: order?.checkout_id || null,
        polar_customer_id: order?.customer_id || order?.customer?.id || 'unknown',
        polar_product_id: order?.product_id || order?.product?.id || 'unknown',
        currency: String(order?.currency || 'INR').toUpperCase(),
        subtotal_amount: normalizeIntAmount(order?.subtotal_amount ?? order?.amount, 0),
        discount_amount: normalizeIntAmount(order?.discount_amount, 0),
        tax_amount: normalizeIntAmount(order?.tax_amount, 0),
        total_amount: totalAmount,
        refunded_amount: refundedAmount,
        discount_code: order?.discount?.code || order?.discount_code || null,
        status: nextStatus,
        environment: polarServer,
        paid_at: isPaid ? order?.paid_at || order?.created_at || nowIso : null,
        provider_updated_at: order?.modified_at || nowIso,
        updated_at: nowIso,
      },
      { onConflict: 'polar_order_id' }
    )
    .select('id')
    .single();

  if (ordErr) throw ordErr;

  if (nextStatus === 'paid') {
    await supabase.from('user_entitlements').upsert(
      {
        user_id: targetUserId,
        order_id: upsertedOrder.id,
        plan: 'pro_lifetime',
        status: 'active',
        source: 'polar',
        polar_customer_id: order?.customer_id || order?.customer?.id || null,
        polar_order_id: polarOrderId,
        polar_product_id: order?.product_id || null,
        expires_at: null,
        revoked_at: null,
        revocation_reason: null,
        last_verified_at: nowIso,
        updated_at: nowIso,
      },
      { onConflict: 'order_id' }
    );
  } else if (nextStatus === 'refunded') {
    await supabase
      .from('user_entitlements')
      .update({
        status: 'revoked',
        revoked_at: nowIso,
        revocation_reason: 'admin_reconcile_refunded',
        last_verified_at: nowIso,
        updated_at: nowIso,
      })
      .eq('order_id', upsertedOrder.id);
  }

  await syncProfileFromEntitlements(supabase, targetUserId);
  await supabase.from('billing_audit_logs').insert({
    user_id: targetUserId,
    actor_id: actorId,
    actor_type: 'admin',
    action: 'admin_reconcile_order',
    target_type: 'order',
    target_id: polarOrderId,
    reason,
    metadata: { reconciledStatus: nextStatus },
  });

  return { ok: true, status: nextStatus };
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

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const polarAccessToken = Deno.env.get('POLAR_ACCESS_TOKEN') || '';
    const polarServer = Deno.env.get('POLAR_SERVER') === 'production' ? 'production' : 'sandbox';
    const polarApiBase =
      polarServer === 'production'
        ? 'https://api.polar.sh/v1'
        : 'https://sandbox-api.polar.sh/v1';

    if (!supabaseUrl || !serviceRoleKey) {
      return jsonResponse({ error: 'Admin billing service not configured' }, 500);
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);
    const {
      data: { user },
      error: authErr,
    } = await supabase.auth.getUser(token);

    if (authErr || !user) {
      return jsonResponse({ error: 'Invalid session' }, 401);
    }

    const isAdmin = await verifyAdminUser(supabase, user);
    if (!isAdmin) {
      return jsonResponse({ error: 'Admin privileges required' }, 403);
    }

    let body: any = {};
    try {
      body = await req.json();
    } catch {
      body = {};
    }

    const action = String(body?.action || 'overview');
    const nowIso = new Date().toISOString();

    // ------------------------------------------------------------------------
    // 1. OVERVIEW
    // ------------------------------------------------------------------------
    if (action === 'overview') {
      const [
        { data: orders },
        { data: entitlements },
        { data: webhooks },
        { data: refunds },
        { data: disputes },
        { data: auditLogs },
      ] = await Promise.all([
        supabase
          .from('billing_orders')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(200),
        supabase
          .from('user_entitlements')
          .select('*')
          .order('updated_at', { ascending: false })
          .limit(200),
        supabase
          .from('billing_webhook_events')
          .select('id, event_type, polar_order_id, polar_checkout_id, status, error_message, attempts, received_at, processed_at')
          .order('received_at', { ascending: false })
          .limit(100),
        supabase
          .from('billing_refunds')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(100),
        supabase
          .from('billing_disputes')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(100),
        supabase
          .from('billing_audit_logs')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(100),
      ]);

      const orderList = orders || [];
      const entList = entitlements || [];
      const webhookList = webhooks || [];
      const disputeList = disputes || [];

      const paidOrders = orderList.filter(
        (o: any) => o.status === 'paid' || o.status === 'partially_refunded' || o.status === 'refunded' || o.status === 'disputed'
      );
      const activeEntitlements = entList.filter((e: any) => e.status === 'active');
      const revokedEntitlements = entList.filter((e: any) => e.status === 'revoked');
      const failedWebhooks = webhookList.filter((w: any) => w.status === 'failed');
      const openDisputes = disputeList.filter(
        (d: any) => d.status === 'opened' || d.status === 'under_review'
      );

      // Duplicate paid order detection per user
      const paidCountsByUser = new Map<string, number>();
      for (const o of orderList) {
        if (o.status === 'paid') {
          paidCountsByUser.set(o.user_id, (paidCountsByUser.get(o.user_id) || 0) + 1);
        }
      }
      const duplicateUserIds = Array.from(paidCountsByUser.entries())
        .filter(([, count]) => count > 1)
        .map(([uid]) => uid);

      // Revenue breakdown (minor units)
      let grossMinor = 0;
      let discountMinor = 0;
      let taxMinor = 0;
      let refundedMinor = 0;
      let winter20Used = 0;
      let winter20GrossMinor = 0;
      let winter20DiscountMinor = 0;

      for (const o of paidOrders) {
        grossMinor += Number(o.subtotal_amount || 0);
        discountMinor += Number(o.discount_amount || 0);
        taxMinor += Number(o.tax_amount || 0);
        refundedMinor += Number(o.refunded_amount || 0);
        if (String(o.discount_code || '').toUpperCase() === 'WINTER20' && o.status !== 'refunded') {
          winter20Used += 1;
          winter20GrossMinor += Number(o.total_amount || 0) - Number(o.tax_amount || 0);
          winter20DiscountMinor += Number(o.discount_amount || 0);
        }
      }

      const netMinor = Math.max(0, grossMinor - discountMinor + taxMinor - refundedMinor);

      return jsonResponse({
        summary: {
          lifetimePurchases: orderList.filter((o: any) => o.status === 'paid').length,
          activeLicenses: activeEntitlements.length,
          revokedLicenses: revokedEntitlements.length,
          paymentIssues: openDisputes.length + duplicateUserIds.length,
          webhookFailures: failedWebhooks.length,
          duplicateUserIds,
        },
        campaign: {
          code: 'WINTER20',
          maxRedemptions: 20,
          usedRedemptions: winter20Used,
          remainingRedemptions: Math.max(0, 20 - winter20Used),
          discountedGrossMinor: winter20GrossMinor,
          totalDiscountMinor: winter20DiscountMinor,
        },
        revenue: {
          grossMinor,
          discountMinor,
          taxMinor,
          refundedMinor,
          netMinor,
        },
        orders: orderList,
        entitlements: entList,
        webhooks: webhookList,
        refunds: refunds || [],
        disputes: disputeList,
        auditLogs: auditLogs || [],
      });
    }

    // ------------------------------------------------------------------------
    // 2. RECONCILE ORDER WITH POLAR
    // ------------------------------------------------------------------------
    if (action === 'reconcile') {
      const polarOrderId = String(body?.polarOrderId || '').trim();
      if (!polarOrderId) return jsonResponse({ error: 'Missing polarOrderId' }, 400);
      if (!polarAccessToken) return jsonResponse({ error: 'POLAR_ACCESS_TOKEN not configured' }, 500);

      const rec = await reconcileOrderFromPolar({
        supabase,
        polarApiBase,
        polarAccessToken,
        polarServer,
        polarOrderId,
        actorId: user.id,
        reason: String(body?.reason || 'Manual admin reconciliation'),
      });
      if (!rec.ok) {
        return jsonResponse({ error: rec.error || 'Reconcile failed' }, rec.httpStatus || 500);
      }

      return jsonResponse({ success: true, status: rec.status });
    }

    // ------------------------------------------------------------------------
    // 3. INITIATE REFUND VIA POLAR
    // ------------------------------------------------------------------------
    if (action === 'refund') {
      const polarOrderId = String(body?.polarOrderId || '').trim();
      const reason = String(body?.reason || '').trim();
      const amountMinor = body?.amountMinor !== undefined ? normalizeIntAmount(body.amountMinor, 0) : null;

      if (!polarOrderId) return jsonResponse({ error: 'Missing polarOrderId' }, 400);
      if (!reason) return jsonResponse({ error: 'Explicit refund reason is required' }, 400);
      if (!polarAccessToken) return jsonResponse({ error: 'POLAR_ACCESS_TOKEN not configured' }, 500);

      const { data: localOrder } = await supabase
        .from('billing_orders')
        .select('*')
        .eq('polar_order_id', polarOrderId)
        .maybeSingle();

      if (!localOrder) {
        return jsonResponse({ error: 'Order not found in billing_orders' }, 404);
      }

      const refundPayload: Record<string, unknown> = {
        order_id: polarOrderId,
        reason: 'customer_request',
        amount: amountMinor && amountMinor > 0 ? amountMinor : localOrder.total_amount,
        revoke_benefits: !amountMinor || amountMinor >= localOrder.total_amount,
        comment: reason,
      };

      const refundRes = await fetch(`${polarApiBase}/refunds/`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${polarAccessToken}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(refundPayload),
      });

      if (!refundRes.ok) {
        const errText = await refundRes.text();
        return jsonResponse({ error: `Polar refund failed: ${refundRes.status} ${errText}` }, 502);
      }

      const refundData = await refundRes.json();
      const refundedAmt = normalizeIntAmount(refundData?.amount, Number(refundPayload.amount));
      const isFull = refundedAmt >= Number(localOrder.total_amount || 0);

      await supabase.from('billing_refunds').upsert(
        {
          order_id: localOrder.id,
          user_id: localOrder.user_id,
          polar_refund_id: refundData.id,
          polar_order_id: polarOrderId,
          amount: refundedAmt,
          currency: localOrder.currency || 'INR',
          reason,
          status: refundData?.status === 'succeeded' ? 'succeeded' : 'pending',
          revoked_benefit: Boolean(refundPayload.revoke_benefits),
          updated_at: nowIso,
        },
        { onConflict: 'polar_refund_id' }
      );

      await supabase
        .from('billing_orders')
        .update({
          refunded_amount: Math.min(
            Number(localOrder.total_amount || 0),
            Number(localOrder.refunded_amount || 0) + refundedAmt
          ),
          status: isFull ? 'refunded' : 'partially_refunded',
          updated_at: nowIso,
        })
        .eq('id', localOrder.id);

      if (isFull) {
        await supabase
          .from('user_entitlements')
          .update({
            status: 'revoked',
            revoked_at: nowIso,
            revocation_reason: `admin_refund: ${reason}`,
            last_verified_at: nowIso,
            updated_at: nowIso,
          })
          .eq('order_id', localOrder.id);
      }

      await syncProfileFromEntitlements(supabase, localOrder.user_id);
      await supabase.from('billing_audit_logs').insert({
        user_id: localOrder.user_id,
        actor_id: user.id,
        actor_type: 'admin',
        action: 'admin_refund_initiated',
        target_type: 'order',
        target_id: polarOrderId,
        reason,
        metadata: { refundId: refundData?.id, amountMinor: refundedAmt, isFull },
      });

      return jsonResponse({ success: true, refundId: refundData?.id });
    }

    // ------------------------------------------------------------------------
    // 4. AUDITED LICENSE GRANT / SUSPEND / REVOKE
    // ------------------------------------------------------------------------
    if (action === 'update_license') {
      const targetUserId = String(body?.userId || '').trim();
      const nextStatus = String(body?.status || '').trim();
      const reason = String(body?.reason || '').trim();
      const entitlementId = body?.entitlementId ? String(body.entitlementId) : null;

      if (!targetUserId) return jsonResponse({ error: 'Missing userId' }, 400);
      if (!reason) return jsonResponse({ error: 'Explicit audit reason is required' }, 400);
      if (nextStatus !== 'active' && nextStatus !== 'suspended' && nextStatus !== 'revoked') {
        return jsonResponse({ error: 'Invalid target license status' }, 400);
      }

      if (entitlementId) {
        await supabase
          .from('user_entitlements')
          .update({
            status: nextStatus,
            revoked_at: nextStatus === 'revoked' ? nowIso : null,
            revocation_reason: nextStatus === 'active' ? null : reason,
            last_verified_at: nowIso,
            updated_at: nowIso,
          })
          .eq('id', entitlementId)
          .eq('user_id', targetUserId);
      } else if (nextStatus === 'active') {
        await supabase.from('user_entitlements').insert({
          user_id: targetUserId,
          plan: 'pro_lifetime',
          status: 'active',
          source: 'admin_grant',
          expires_at: null,
          last_verified_at: nowIso,
        });
      }

      await syncProfileFromEntitlements(supabase, targetUserId);
      await supabase.from('billing_audit_logs').insert({
        user_id: targetUserId,
        actor_id: user.id,
        actor_type: 'admin',
        action: `admin_license_${nextStatus}`,
        target_type: 'entitlement',
        target_id: entitlementId || targetUserId,
        reason,
      });

      return jsonResponse({ success: true });
    }

    // ------------------------------------------------------------------------
    // 5. RETRY FAILED WEBHOOK EVENT
    // ------------------------------------------------------------------------
    if (action === 'retry_webhook') {
      const webhookId = String(body?.webhookId || '').trim();
      if (!webhookId) return jsonResponse({ error: 'Missing webhookId' }, 400);

      const { data: ev } = await supabase
        .from('billing_webhook_events')
        .select('*')
        .eq('id', webhookId)
        .maybeSingle();

      if (!ev) return jsonResponse({ error: 'Webhook event not found' }, 404);

      if (ev.polar_order_id && polarAccessToken) {
        const rec = await reconcileOrderFromPolar({
          supabase,
          polarApiBase,
          polarAccessToken,
          polarServer,
          polarOrderId: ev.polar_order_id,
          actorId: user.id,
          reason: `Webhook retry reconciliation (${webhookId})`,
        });
        if (!rec.ok) {
          return jsonResponse({ error: rec.error || 'Webhook order reconcile failed' }, rec.httpStatus || 502);
        }
      }

      await supabase
        .from('billing_webhook_events')
        .update({
          status: 'processed',
          error_message: null,
          processed_at: nowIso,
        })
        .eq('id', webhookId);

      await supabase.from('billing_audit_logs').insert({
        actor_id: user.id,
        actor_type: 'admin',
        action: 'admin_webhook_retried',
        target_type: 'webhook_event',
        target_id: webhookId,
        reason: 'Manual admin retry/acknowledge',
      });

      return jsonResponse({ success: true });
    }

    return jsonResponse({ error: `Unsupported action: ${action}` }, 400);
  } catch (err) {
    console.error('admin-billing error:', err);
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Admin billing request failed' },
      500
    );
  }
});
