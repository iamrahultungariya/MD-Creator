import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPPORTED_EVENTS = new Set([
  'order.created',
  'order.paid',
  'order.updated',
  'order.refunded',
  'checkout.created',
  'checkout.updated',
  'checkout.expired',
  'customer.state_changed',
  'refund.created',
  'refund.updated',
  'dispute.created',
  'dispute.updated',
]);

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function decodeBase64(b64: string): Uint8Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

/**
 * Verifies Polar Standard Webhooks HMAC-SHA256 signature.
 * Signed content: `${webhook-id}.${webhook-timestamp}.${rawBody}`
 */
async function verifyStandardWebhookSignature(
  rawBody: string,
  headers: Headers,
  secret: string
): Promise<boolean> {
  const webhookId = headers.get('webhook-id') ?? '';
  const webhookTimestamp = headers.get('webhook-timestamp') ?? '';
  const webhookSignature = headers.get('webhook-signature') ?? '';

  if (!webhookId || !webhookTimestamp || !webhookSignature) {
    return false;
  }

  const ts = Number(webhookTimestamp);
  if (!Number.isFinite(ts)) return false;
  const nowSec = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSec - ts) > 300) {
    return false;
  }

  const secretPart = secret.startsWith('whsec_') ? secret.slice(6) : secret;
  let keyBytes: Uint8Array;
  try {
    keyBytes = decodeBase64(secretPart);
  } catch {
    keyBytes = new TextEncoder().encode(secret);
  }

  const key = await crypto.subtle.importKey(
    'raw',
    keyBytes.buffer as ArrayBuffer,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signedContent = `${webhookId}.${webhookTimestamp}.${rawBody}`;
  const sigBuffer = await crypto.subtle.sign(
    'HMAC',
    key,
    new TextEncoder().encode(signedContent)
  );
  const expectedSig = new Uint8Array(sigBuffer);

  const candidates = webhookSignature.split(' ');
  for (const candidate of candidates) {
    const [version, b64Sig] = candidate.split(',', 2);
    if (version !== 'v1' || !b64Sig) continue;
    try {
      const providedSig = decodeBase64(b64Sig);
      if (timingSafeEqual(expectedSig, providedSig)) {
        return true;
      }
    } catch {
      // Ignore malformed signature entry
    }
  }

  return false;
}

function normalizeIntAmount(value: unknown, fallback = 0): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.round(n));
}

function normalizeCheckoutStatus(status: unknown): string {
  const s = String(status || '').toLowerCase();
  if (s === 'open' || s === 'confirmed' || s === 'succeeded' || s === 'expired' || s === 'failed' || s === 'canceled') {
    return s;
  }
  return 'open';
}

function normalizeRefundStatus(status: unknown): 'pending' | 'succeeded' | 'failed' | 'canceled' {
  const s = String(status || '').toLowerCase();
  if (s === 'succeeded' || s === 'completed') return 'succeeded';
  if (s === 'failed') return 'failed';
  if (s === 'canceled' || s === 'cancelled') return 'canceled';
  return 'pending';
}

function normalizeDisputeStatus(status: unknown): 'opened' | 'under_review' | 'won' | 'lost' | 'reversed' | 'closed' {
  const s = String(status || '').toLowerCase();
  if (s === 'won' || s === 'warning_closed') return 'won';
  if (s === 'lost') return 'lost';
  if (s === 'reversed') return 'reversed';
  if (s === 'closed') return 'closed';
  if (s === 'under_review' || s === 'needs_response' || s === 'warning_needs_response' || s === 'warning_under_review') {
    return 'under_review';
  }
  return 'opened';
}

async function resolveUserIdStrict(
  supabase: any,
  data: any,
  environment: string
): Promise<string | null> {
  const explicitId =
    data?.customer?.external_id ||
    data?.external_customer_id ||
    data?.customer_external_id ||
    data?.external_id ||
    data?.metadata?.supabase_user_id ||
    data?.user_id ||
    null;

  if (explicitId && typeof explicitId === 'string') {
    return explicitId;
  }

  const polarCustomerId = data?.customer_id || data?.customer?.id || null;
  if (polarCustomerId) {
    const { data: customerRow } = await supabase
      .from('billing_customers')
      .select('user_id')
      .eq('polar_customer_id', polarCustomerId)
      .eq('environment', environment)
      .maybeSingle();

    if (customerRow?.user_id) return customerRow.user_id;

    const { data: profileRow } = await supabase
      .from('profiles')
      .select('id')
      .eq('polar_customer_id', polarCustomerId)
      .maybeSingle();

    if (profileRow?.id) return profileRow.id;
  }

  const polarOrderId = data?.order_id || (data?.id && String(data.id).length > 0 ? data.id : null);
  if (polarOrderId) {
    const { data: orderRow } = await supabase
      .from('billing_orders')
      .select('user_id')
      .eq('polar_order_id', polarOrderId)
      .maybeSingle();

    if (orderRow?.user_id) return orderRow.user_id;
  }

  const polarCheckoutId = data?.checkout_id || null;
  if (polarCheckoutId) {
    const { data: checkoutRow } = await supabase
      .from('billing_checkouts')
      .select('user_id')
      .eq('polar_checkout_id', polarCheckoutId)
      .maybeSingle();

    if (checkoutRow?.user_id) return checkoutRow.user_id;
  }

  // SECURITY: Never fall back to matching arbitrary email addresses.
  return null;
}

async function logAudit(
  supabase: any,
  entry: {
    user_id?: string | null;
    action: string;
    target_type: string;
    target_id?: string | null;
    reason?: string | null;
    metadata?: Record<string, unknown>;
  }
) {
  await supabase.from('billing_audit_logs').insert({
    user_id: entry.user_id ?? null,
    actor_id: null,
    actor_type: 'webhook',
    action: entry.action,
    target_type: entry.target_type,
    target_id: entry.target_id ?? null,
    reason: entry.reason ?? null,
    metadata: entry.metadata ?? {},
  });
}

async function syncProfileFromEntitlements(
  supabase: any,
  userId: string,
  polarCustomerId?: string | null
) {
  const { data: activeEntitlements, error } = await supabase
    .from('user_entitlements')
    .select('id')
    .eq('user_id', userId)
    .eq('status', 'active')
    .limit(1);

  if (error) throw error;

  const hasActive = Array.isArray(activeEntitlements) && activeEntitlements.length > 0;
  const profileUpdates: Record<string, unknown> = hasActive
    ? {
        subscription_tier: 'lifetime',
        plan_id: 'pro_lifetime',
        pro_expires_at: null,
        updated_at: new Date().toISOString(),
      }
    : {
        subscription_tier: 'free',
        plan_id: 'free',
        pro_expires_at: null,
        updated_at: new Date().toISOString(),
      };

  if (polarCustomerId) {
    profileUpdates.polar_customer_id = polarCustomerId;
  }

  const { error: profErr } = await supabase
    .from('profiles')
    .update(profileUpdates)
    .eq('id', userId);

  if (profErr) throw profErr;
}

async function upsertBillingCustomer(
  supabase: any,
  userId: string,
  polarCustomerId: string | null,
  email: string | null,
  environment: string
) {
  if (!polarCustomerId) return;
  const { error } = await supabase
    .from('billing_customers')
    .upsert(
      {
        user_id: userId,
        polar_customer_id: polarCustomerId,
        email,
        environment,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,environment' }
    );
  if (error) throw error;
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  const polarWebhookSecret = Deno.env.get('POLAR_WEBHOOK_SECRET');
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const expectedProductId = Deno.env.get('POLAR_LIFETIME_PRODUCT_ID') || '';
  const expectedOrgId = Deno.env.get('POLAR_ORGANIZATION_ID') || '';
  const polarEnvironment =
    Deno.env.get('POLAR_SERVER') === 'production' ? 'production' : 'sandbox';

  if (!polarWebhookSecret || !supabaseUrl || !serviceRoleKey || !expectedProductId) {
    console.error('polar-webhook missing required env vars');
    return jsonResponse({ error: 'Webhook service is not configured.' }, 500);
  }

  const rawBody = await req.text();
  const isValid = await verifyStandardWebhookSignature(rawBody, req.headers, polarWebhookSecret);
  if (!isValid) {
    return jsonResponse({ error: 'Invalid webhook signature' }, 401);
  }

  let payload: any;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return jsonResponse({ error: 'Invalid JSON payload' }, 400);
  }

  const eventType = String(payload?.type || '');
  const data = payload?.data ?? {};
  const webhookId = req.headers.get('webhook-id') || `${eventType}:${data?.id || crypto.randomUUID()}`;
  const polarOrderId: string | null =
    eventType.startsWith('order.') ? data?.id ?? null : data?.order_id ?? null;
  const polarCheckoutId: string | null =
    eventType.startsWith('checkout.') ? data?.id ?? null : data?.checkout_id ?? null;

  const supabase = createClient(supabaseUrl, serviceRoleKey);

  // Deduplicate by webhook-id in billing_webhook_events
  const { data: existingEvent } = await supabase
    .from('billing_webhook_events')
    .select('id, status, attempts')
    .eq('id', webhookId)
    .maybeSingle();

  if (existingEvent && (existingEvent.status === 'processed' || existingEvent.status === 'ignored')) {
    return jsonResponse({ received: true, duplicate: true }, 200);
  }

  if (existingEvent) {
    await supabase
      .from('billing_webhook_events')
      .update({
        attempts: (existingEvent.attempts ?? 1) + 1,
        status: 'received',
        error_message: null,
      })
      .eq('id', webhookId);
  } else {
    const { error: insertEventError } = await supabase
      .from('billing_webhook_events')
      .insert({
        id: webhookId,
        provider: 'polar',
        event_type: eventType,
        polar_order_id: polarOrderId,
        polar_checkout_id: polarCheckoutId,
        status: 'received',
        payload,
      });

    if (insertEventError) {
      if (insertEventError.code === '23505') {
        return jsonResponse({ received: true, duplicate: true }, 200);
      }
      return jsonResponse({ error: 'Failed to persist webhook event' }, 500);
    }
  }

  // Unsupported event types are safely ignored and logged
  if (!SUPPORTED_EVENTS.has(eventType)) {
    await supabase
      .from('billing_webhook_events')
      .update({
        status: 'ignored',
        error_message: `Unsupported event type: ${eventType}`,
        processed_at: new Date().toISOString(),
      })
      .eq('id', webhookId);
    return jsonResponse({ received: true, ignored: true, eventType }, 200);
  }

  // Validate organization / environment match if configured
  const payloadOrgId = data?.organization_id || data?.product?.organization_id || null;
  if (expectedOrgId && payloadOrgId && payloadOrgId !== expectedOrgId) {
    await logAudit(supabase, {
      action: 'webhook_org_mismatch',
      target_type: 'webhook_event',
      target_id: webhookId,
      reason: `Expected org ${expectedOrgId}, got ${payloadOrgId}`,
      metadata: { eventType, polarEnvironment },
    });
    await supabase
      .from('billing_webhook_events')
      .update({
        status: 'ignored',
        error_message: 'Organization ID mismatch (sandbox/production isolation)',
        processed_at: new Date().toISOString(),
      })
      .eq('id', webhookId);
    return jsonResponse({ received: true, ignored: 'org_mismatch' }, 200);
  }

  try {
    const nowIso = new Date().toISOString();

    // ------------------------------------------------------------------------
    // Checkout Events
    // ------------------------------------------------------------------------
    if (eventType === 'checkout.created' || eventType === 'checkout.updated' || eventType === 'checkout.expired') {
      const checkoutId = data?.id;
      const status =
        eventType === 'checkout.expired' ? 'expired' : normalizeCheckoutStatus(data?.status);
      const userId = await resolveUserIdStrict(supabase, data, polarEnvironment);

      if (checkoutId) {
        const { data: existingCheckout } = await supabase
          .from('billing_checkouts')
          .select('id')
          .eq('polar_checkout_id', checkoutId)
          .maybeSingle();

        if (existingCheckout) {
          const { error: updErr } = await supabase
            .from('billing_checkouts')
            .update({
              status,
              polar_customer_id: data?.customer_id || data?.customer?.id || null,
              discount_amount: normalizeIntAmount(data?.discount_amount, 0),
              tax_amount: normalizeIntAmount(data?.tax_amount, 0),
              total_amount: normalizeIntAmount(data?.total_amount ?? data?.amount, 279900),
              expires_at: data?.expires_at || null,
              updated_at: nowIso,
            })
            .eq('polar_checkout_id', checkoutId);
          if (updErr) throw updErr;
        } else if (userId && data?.url) {
          const { error: insErr } = await supabase.from('billing_checkouts').insert({
            user_id: userId,
            polar_checkout_id: checkoutId,
            polar_product_id: data?.product_id || expectedProductId || 'unknown',
            polar_customer_id: data?.customer_id || data?.customer?.id || null,
            checkout_url: data.url,
            status,
            currency: String(data?.currency || 'INR').toUpperCase(),
            subtotal_amount: normalizeIntAmount(data?.subtotal_amount ?? data?.amount, 279900),
            discount_amount: normalizeIntAmount(data?.discount_amount, 0),
            tax_amount: normalizeIntAmount(data?.tax_amount, 0),
            total_amount: normalizeIntAmount(data?.total_amount ?? data?.amount, 279900),
            discount_code: data?.discount?.code || null,
            polar_discount_id: data?.discount_id || data?.discount?.id || null,
            environment: polarEnvironment,
            expires_at: data?.expires_at || null,
          });
          if (insErr) throw insErr;
        }
      }
    }

    // ------------------------------------------------------------------------
    // Customer Events
    // ------------------------------------------------------------------------
    else if (eventType === 'customer.state_changed') {
      const userId = await resolveUserIdStrict(supabase, data, polarEnvironment);
      const polarCustomerId = data?.id || data?.customer_id || null;
      if (userId && polarCustomerId) {
        await upsertBillingCustomer(
          supabase,
          userId,
          polarCustomerId,
          data?.email || null,
          polarEnvironment
        );
        await logAudit(supabase, {
          user_id: userId,
          action: 'customer_state_changed',
          target_type: 'customer',
          target_id: polarCustomerId,
          metadata: { environment: polarEnvironment },
        });
      }
    }

    // ------------------------------------------------------------------------
    // Order Events
    // ------------------------------------------------------------------------
    else if (
      eventType === 'order.created' ||
      eventType === 'order.paid' ||
      eventType === 'order.updated' ||
      eventType === 'order.refunded'
    ) {
      const orderId = data?.id;
      const productId = data?.product_id || data?.product?.id || '';

      if (expectedProductId && productId && productId !== expectedProductId) {
        await logAudit(supabase, {
          action: 'webhook_product_mismatch',
          target_type: 'order',
          target_id: orderId || webhookId,
          reason: `Expected product ${expectedProductId}, got ${productId}`,
          metadata: { eventType },
        });
        await supabase
          .from('billing_webhook_events')
          .update({
            status: 'ignored',
            error_message: `Unmatched product_id: ${productId}`,
            processed_at: nowIso,
          })
          .eq('id', webhookId);
        return jsonResponse({ received: true, ignored: 'product_mismatch' }, 200);
      }

      const userId = await resolveUserIdStrict(supabase, data, polarEnvironment);
      if (!userId) {
        await logAudit(supabase, {
          action: 'unknown_customer_hold',
          target_type: 'order',
          target_id: orderId || webhookId,
          reason: 'Order webhook could not be mapped to an authenticated WriterMD user',
          metadata: {
            eventType,
            polar_customer_id: data?.customer_id || data?.customer?.id || null,
          },
        });
        await supabase
          .from('billing_webhook_events')
          .update({
            status: 'ignored',
            error_message: 'Unknown customer held for manual reconciliation',
            processed_at: nowIso,
          })
          .eq('id', webhookId);
        return jsonResponse({ received: true, held: true }, 200);
      }

      const polarCustomerId = data?.customer_id || data?.customer?.id || '';
      await upsertBillingCustomer(
        supabase,
        userId,
        polarCustomerId || null,
        data?.customer?.email || null,
        polarEnvironment
      );

      const { data: existingOrder } = await supabase
        .from('billing_orders')
        .select('id, status, refunded_amount')
        .eq('polar_order_id', orderId)
        .maybeSingle();

      const subtotalAmount = normalizeIntAmount(data?.subtotal_amount ?? data?.amount, 0);
      const discountAmount = normalizeIntAmount(data?.discount_amount, 0);
      const taxAmount = normalizeIntAmount(data?.tax_amount, 0);
      const totalAmount = normalizeIntAmount(data?.total_amount ?? data?.amount, 0);
      const refundedAmount = normalizeIntAmount(data?.refunded_amount, existingOrder?.refunded_amount ?? 0);
      const currency = String(data?.currency || 'INR').toUpperCase();
      const discountCode = data?.discount?.code || data?.discount_code || null;

      const isPaidOnProvider = data?.paid === true || String(data?.status || '').toLowerCase() === 'paid';
      const isRefundedOnProvider =
        eventType === 'order.refunded' ||
        data?.refunded === true ||
        (totalAmount > 0 && refundedAmount >= totalAmount);
      const isPartialRefund = !isRefundedOnProvider && refundedAmount > 0;

      let nextOrderStatus: string = 'pending';
      if (isRefundedOnProvider) {
        nextOrderStatus = 'refunded';
      } else if (isPartialRefund) {
        nextOrderStatus = 'partially_refunded';
      } else if (existingOrder?.status === 'refunded' || existingOrder?.status === 'disputed') {
        // Protect against out-of-order stale events downgrading/re-activating refunded or disputed orders
        nextOrderStatus = existingOrder.status;
      } else if (eventType === 'order.paid' || isPaidOnProvider) {
        nextOrderStatus = 'paid';
      } else if (existingOrder?.status === 'paid') {
        nextOrderStatus = 'paid';
      }

      const { data: upsertedOrder, error: orderErr } = await supabase
        .from('billing_orders')
        .upsert(
          {
            user_id: userId,
            polar_order_id: orderId,
            polar_checkout_id: data?.checkout_id || null,
            polar_customer_id: polarCustomerId || 'unknown',
            polar_product_id: productId || expectedProductId || 'unknown',
            currency,
            subtotal_amount: subtotalAmount,
            discount_amount: discountAmount,
            tax_amount: taxAmount,
            total_amount: totalAmount,
            refunded_amount: refundedAmount,
            discount_code: discountCode,
            status: nextOrderStatus,
            environment: polarEnvironment,
            paid_at: nextOrderStatus === 'paid' ? data?.paid_at || data?.created_at || nowIso : null,
            provider_updated_at: data?.modified_at || data?.updated_at || nowIso,
            updated_at: nowIso,
          },
          { onConflict: 'polar_order_id' }
        )
        .select('id, status')
        .single();

      if (orderErr) throw orderErr;

      // Also mark checkout succeeded if linked
      if (data?.checkout_id && nextOrderStatus === 'paid') {
        await supabase
          .from('billing_checkouts')
          .update({ status: 'succeeded', updated_at: nowIso })
          .eq('polar_checkout_id', data.checkout_id);
      }

      // Activation: Only grant/keep active when order is genuinely paid and not refunded/disputed
      if (nextOrderStatus === 'paid') {
        // Check for unresolved lost dispute
        const { data: lostDispute } = await supabase
          .from('billing_disputes')
          .select('id')
          .eq('polar_order_id', orderId)
          .eq('status', 'lost')
          .maybeSingle();

        if (!lostDispute) {
          // Flag duplicate paid order if user already holds another active entitlement
          const { data: otherActive } = await supabase
            .from('user_entitlements')
            .select('id, polar_order_id')
            .eq('user_id', userId)
            .eq('status', 'active')
            .neq('polar_order_id', orderId);

          if (otherActive && otherActive.length > 0) {
            await logAudit(supabase, {
              user_id: userId,
              action: 'duplicate_paid_order_detected',
              target_type: 'order',
              target_id: orderId,
              reason: 'User already owns an active lifetime entitlement from another order',
              metadata: {
                existing_order_ids: otherActive.map((e: any) => e.polar_order_id),
                total_amount: totalAmount,
                currency,
              },
            });
          }

          const { error: entErr } = await supabase.from('user_entitlements').upsert(
            {
              user_id: userId,
              order_id: upsertedOrder.id,
              plan: 'pro_lifetime',
              status: 'active',
              source: 'polar',
              polar_customer_id: polarCustomerId || null,
              polar_order_id: orderId,
              polar_product_id: productId || expectedProductId || null,
              expires_at: null,
              revoked_at: null,
              revocation_reason: null,
              last_verified_at: nowIso,
              updated_at: nowIso,
            },
            { onConflict: 'order_id' }
          );
          if (entErr) throw entErr;

          await logAudit(supabase, {
            user_id: userId,
            action: 'entitlement_activated',
            target_type: 'order',
            target_id: orderId,
            metadata: { eventType, total_amount: totalAmount, currency, discount_code: discountCode },
          });
        }
      } else if (nextOrderStatus === 'refunded') {
        const { error: revErr } = await supabase
          .from('user_entitlements')
          .update({
            status: 'revoked',
            revoked_at: nowIso,
            revocation_reason: 'order_refunded',
            last_verified_at: nowIso,
            updated_at: nowIso,
          })
          .eq('order_id', upsertedOrder.id);

        if (revErr) throw revErr;

        await logAudit(supabase, {
          user_id: userId,
          action: 'entitlement_revoked_refund',
          target_type: 'order',
          target_id: orderId,
          reason: 'Full refund confirmed',
          metadata: { refunded_amount: refundedAmount, total_amount: totalAmount },
        });
      }

      await syncProfileFromEntitlements(supabase, userId, polarCustomerId || null);
    }

    // ------------------------------------------------------------------------
    // Refund Events
    // ------------------------------------------------------------------------
    else if (eventType === 'refund.created' || eventType === 'refund.updated') {
      const refundId = data?.id;
      const orderId = data?.order_id;
      const refundStatus = normalizeRefundStatus(data?.status);
      const refundAmount = normalizeIntAmount(data?.amount, 0);
      const currency = String(data?.currency || 'INR').toUpperCase();
      const reason = data?.reason || null;
      const revokedBenefit = Boolean(data?.revoke_benefits);

      const userId = await resolveUserIdStrict(supabase, data, polarEnvironment);
      if (!userId || !orderId) {
        await logAudit(supabase, {
          action: 'refund_unmapped',
          target_type: 'refund',
          target_id: refundId || webhookId,
          reason: 'Refund could not be mapped to user/order',
        });
        await supabase
          .from('billing_webhook_events')
          .update({
            status: 'ignored',
            error_message: 'Unmapped refund event',
            processed_at: nowIso,
          })
          .eq('id', webhookId);
        return jsonResponse({ received: true, held: true }, 200);
      }

      const { data: orderRow } = await supabase
        .from('billing_orders')
        .select('id, total_amount, refunded_amount, status')
        .eq('polar_order_id', orderId)
        .maybeSingle();

      const { error: refErr } = await supabase.from('billing_refunds').upsert(
        {
          order_id: orderRow?.id ?? null,
          user_id: userId,
          polar_refund_id: refundId,
          polar_order_id: orderId,
          amount: refundAmount,
          currency,
          reason,
          status: refundStatus,
          revoked_benefit: revokedBenefit,
          updated_at: nowIso,
        },
        { onConflict: 'polar_refund_id' }
      );
      if (refErr) throw refErr;

      if (refundStatus === 'succeeded' && orderRow) {
        const newRefundedTotal = Math.max(orderRow.refunded_amount ?? 0, refundAmount);
        const isFull = orderRow.total_amount <= 0 || newRefundedTotal >= orderRow.total_amount;

        await supabase
          .from('billing_orders')
          .update({
            refunded_amount: newRefundedTotal,
            status: isFull ? 'refunded' : 'partially_refunded',
            updated_at: nowIso,
          })
          .eq('id', orderRow.id);

        if (isFull || revokedBenefit) {
          await supabase
            .from('user_entitlements')
            .update({
              status: 'revoked',
              revoked_at: nowIso,
              revocation_reason: reason || 'refund_succeeded',
              last_verified_at: nowIso,
              updated_at: nowIso,
            })
            .eq('order_id', orderRow.id);

          await logAudit(supabase, {
            user_id: userId,
            action: 'entitlement_revoked_refund',
            target_type: 'refund',
            target_id: refundId,
            reason: reason || 'refund_succeeded',
            metadata: { polar_order_id: orderId, refundAmount },
          });
        }

        await syncProfileFromEntitlements(supabase, userId);
      }
    }

    // ------------------------------------------------------------------------
    // Dispute Events
    // ------------------------------------------------------------------------
    else if (eventType === 'dispute.created' || eventType === 'dispute.updated') {
      const disputeId = data?.id;
      const orderId = data?.order_id;
      const disputeStatus = normalizeDisputeStatus(data?.status);
      const amount = normalizeIntAmount(data?.amount, 0);
      const currency = String(data?.currency || 'INR').toUpperCase();
      const reason = data?.reason || null;

      const userId = await resolveUserIdStrict(supabase, data, polarEnvironment);
      if (!userId || !orderId) {
        await logAudit(supabase, {
          action: 'dispute_unmapped',
          target_type: 'dispute',
          target_id: disputeId || webhookId,
          reason: 'Dispute could not be mapped to user/order',
        });
        await supabase
          .from('billing_webhook_events')
          .update({
            status: 'ignored',
            error_message: 'Unmapped dispute event',
            processed_at: nowIso,
          })
          .eq('id', webhookId);
        return jsonResponse({ received: true, held: true }, 200);
      }

      const { data: orderRow } = await supabase
        .from('billing_orders')
        .select('id, status')
        .eq('polar_order_id', orderId)
        .maybeSingle();

      const resolvedAt =
        disputeStatus === 'won' || disputeStatus === 'lost' || disputeStatus === 'reversed' || disputeStatus === 'closed'
          ? nowIso
          : null;

      const { error: dispErr } = await supabase.from('billing_disputes').upsert(
        {
          order_id: orderRow?.id ?? null,
          user_id: userId,
          polar_dispute_id: disputeId,
          polar_order_id: orderId,
          amount,
          currency,
          reason,
          status: disputeStatus,
          resolved_at: resolvedAt,
          updated_at: nowIso,
        },
        { onConflict: 'polar_dispute_id' }
      );
      if (dispErr) throw dispErr;

      if (orderRow) {
        if (disputeStatus === 'opened' || disputeStatus === 'under_review') {
          await supabase
            .from('billing_orders')
            .update({ status: 'disputed', updated_at: nowIso })
            .eq('id', orderRow.id);

          await supabase
            .from('user_entitlements')
            .update({ status: 'under_review', last_verified_at: nowIso, updated_at: nowIso })
            .eq('order_id', orderRow.id);
        } else if (disputeStatus === 'won' || disputeStatus === 'reversed') {
          await supabase
            .from('billing_orders')
            .update({ status: 'paid', updated_at: nowIso })
            .eq('id', orderRow.id);

          await supabase
            .from('user_entitlements')
            .update({
              status: 'active',
              revoked_at: null,
              revocation_reason: null,
              last_verified_at: nowIso,
              updated_at: nowIso,
            })
            .eq('order_id', orderRow.id);
        } else if (disputeStatus === 'lost') {
          await supabase
            .from('user_entitlements')
            .update({
              status: 'revoked',
              revoked_at: nowIso,
              revocation_reason: 'dispute_lost',
              last_verified_at: nowIso,
              updated_at: nowIso,
            })
            .eq('order_id', orderRow.id);
        }

        await logAudit(supabase, {
          user_id: userId,
          action: `dispute_${disputeStatus}`,
          target_type: 'dispute',
          target_id: disputeId,
          reason,
          metadata: { polar_order_id: orderId, amount, currency },
        });

        await syncProfileFromEntitlements(supabase, userId);
      }
    }

    await supabase
      .from('billing_webhook_events')
      .update({
        status: 'processed',
        processed_at: new Date().toISOString(),
      })
      .eq('id', webhookId);

    return jsonResponse({ received: true, eventType }, 200);
  } catch (err) {
    console.error(`polar-webhook error for ${eventType} (${webhookId}):`, err);
    await supabase
      .from('billing_webhook_events')
      .update({
        status: 'failed',
        error_message: err instanceof Error ? err.message : String(err),
      })
      .eq('id', webhookId);

    // Return 500 so Polar retries webhook delivery
    return jsonResponse({ error: 'Webhook processing failed' }, 500);
  }
});
