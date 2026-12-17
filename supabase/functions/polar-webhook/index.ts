import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4';

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function decodeBase64(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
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
 * Verifies Polar's Standard Webhooks signature (`webhook-id`, `webhook-timestamp`, `webhook-signature`).
 */
async function verifyStandardWebhookSignature(
  rawBody: string,
  headers: Headers,
  secret: string
): Promise<{ valid: boolean; webhookId: string; reason?: string }> {
  const webhookId = headers.get('webhook-id') || '';
  const webhookTimestamp = headers.get('webhook-timestamp') || '';
  const webhookSignature = headers.get('webhook-signature') || '';

  if (!webhookId || !webhookTimestamp || !webhookSignature) {
    return { valid: false, webhookId, reason: 'Missing Standard Webhooks headers' };
  }

  const tsSeconds = Number(webhookTimestamp);
  if (!Number.isFinite(tsSeconds)) {
    return { valid: false, webhookId, reason: 'Invalid webhook-timestamp' };
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSeconds - tsSeconds) > 300) {
    return { valid: false, webhookId, reason: 'Webhook timestamp outside 5-minute tolerance' };
  }

  const cleanSecret = secret.startsWith('whsec_') ? secret.slice(6) : secret;
  const keyBytes = decodeBase64(cleanSecret);
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyBytes,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signedContent = new TextEncoder().encode(`${webhookId}.${webhookTimestamp}.${rawBody}`);
  const expectedMac = new Uint8Array(
    await crypto.subtle.sign('HMAC', cryptoKey, signedContent)
  );

  const candidates = webhookSignature.split(' ').filter(Boolean);
  for (const entry of candidates) {
    const [version, sigB64] = entry.split(',');
    if (version !== 'v1' || !sigB64) continue;
    try {
      const providedMac = decodeBase64(sigB64);
      if (timingSafeEqual(expectedMac, providedMac)) {
        return { valid: true, webhookId };
      }
    } catch {
      // Ignore malformed signature entry
    }
  }

  return { valid: false, webhookId, reason: 'Signature mismatch' };
}

async function resolveUserId(
  supabase: ReturnType<typeof createClient>,
  data: Record<string, any>
): Promise<string | null> {
  const directExternalId =
    data?.customer?.external_id ||
    data?.external_customer_id ||
    data?.external_id ||
    data?.metadata?.supabase_user_id ||
    data?.user_id;

  if (typeof directExternalId === 'string' && directExternalId.length > 0) {
    return directExternalId;
  }

  const polarCustomerId = data?.customer?.id || data?.customer_id || (data?.id && data?.email ? data.id : null);
  if (typeof polarCustomerId === 'string' && polarCustomerId.length > 0) {
    const { data: profileByCustomer } = await supabase
      .from('profiles')
      .select('id')
      .eq('polar_customer_id', polarCustomerId)
      .maybeSingle();
    if (profileByCustomer?.id) return profileByCustomer.id;
  }

  const email = data?.customer?.email || data?.email;
  if (typeof email === 'string' && email.includes('@')) {
    const { data: profileByEmail } = await supabase
      .from('profiles')
      .select('id')
      .ilike('email', email.trim())
      .maybeSingle();
    if (profileByEmail?.id) return profileByEmail.id;
  }

  return null;
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const webhookSecret = Deno.env.get('POLAR_WEBHOOK_SECRET');

  if (!supabaseUrl || !supabaseServiceKey || !webhookSecret) {
    return jsonResponse({ error: 'Server secrets not configured' }, 500);
  }

  const rawBody = await req.text();
  const verification = await verifyStandardWebhookSignature(rawBody, req.headers, webhookSecret);
  if (!verification.valid) {
    console.warn('[polar-webhook] Signature verification failed:', verification.reason);
    return jsonResponse({ error: 'Invalid webhook signature' }, 401);
  }

  let event: { type?: string; data?: Record<string, any> };
  try {
    event = JSON.parse(rawBody);
  } catch {
    return jsonResponse({ error: 'Invalid JSON payload' }, 400);
  }

  const eventType = event.type || 'unknown';
  const data = event.data || {};
  const supabase = createClient(supabaseUrl, supabaseServiceKey);

  // Deduplicate by Standard Webhooks `webhook-id`
  const { data: existingEvent } = await supabase
    .from('webhook_events')
    .select('id')
    .eq('id', verification.webhookId)
    .maybeSingle();

  if (existingEvent) {
    return jsonResponse({ received: true, duplicate: true });
  }

  await supabase.from('webhook_events').insert({
    id: verification.webhookId,
    provider: 'polar',
    event_type: eventType,
    payload: event,
  });

  const userId = await resolveUserId(supabase, data);
  const polarCustomerId: string | null =
    data?.customer?.id || data?.customer_id || (eventType === 'customer.state_changed' ? data?.id : null) || null;

  if (!userId) {
    console.warn('[polar-webhook] Could not resolve Supabase user for event:', eventType, verification.webhookId);
    return jsonResponse({ received: true, warning: 'User not resolved' });
  }

  if (eventType === 'order.paid') {
    const orderId = data.id as string | undefined;
    const checkoutId = data.checkout_id as string | undefined;
    const amountMinor = typeof data.total_amount === 'number'
      ? data.total_amount
      : typeof data.amount === 'number'
      ? data.amount
      : 2900;
    const currency = typeof data.currency === 'string' ? data.currency.toUpperCase() : 'USD';

    await supabase
      .from('profiles')
      .update({
        subscription_tier: 'lifetime',
        plan_id: 'lifetime',
        pro_expires_at: null,
        ...(polarCustomerId ? { polar_customer_id: polarCustomerId } : {}),
      })
      .eq('id', userId);

    if (checkoutId) {
      const { data: updated } = await supabase
        .from('payment_orders')
        .update({
          status: 'paid',
          gateway_payment_id: orderId || null,
          amount_minor: amountMinor,
          currency,
          metadata: { polar_order_id: orderId, polar_checkout_id: checkoutId },
        })
        .eq('gateway', 'polar')
        .eq('gateway_order_id', checkoutId)
        .select('id');

      if (!updated || updated.length === 0) {
        await supabase.from('payment_orders').insert({
          user_id: userId,
          gateway: 'polar',
          plan_id: 'lifetime',
          gateway_order_id: orderId || checkoutId,
          gateway_payment_id: orderId || null,
          amount_minor: amountMinor,
          currency,
          status: 'paid',
          metadata: { polar_order_id: orderId, polar_checkout_id: checkoutId },
        });
      }
    } else if (orderId) {
      await supabase.from('payment_orders').upsert(
        {
          user_id: userId,
          gateway: 'polar',
          plan_id: 'lifetime',
          gateway_order_id: orderId,
          gateway_payment_id: orderId,
          amount_minor: amountMinor,
          currency,
          status: 'paid',
          metadata: { polar_order_id: orderId },
        },
        { onConflict: 'gateway,gateway_order_id' }
      );
    }
  } else if (eventType === 'order.refunded') {
    const orderId = data.id as string | undefined;
    if (orderId) {
      await supabase
        .from('payment_orders')
        .update({ status: 'refunded' })
        .eq('gateway', 'polar')
        .or(`gateway_order_id.eq.${orderId},gateway_payment_id.eq.${orderId}`);
    }

    const { count: remainingPaidCount } = await supabase
      .from('payment_orders')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('status', 'paid');

    if (!remainingPaidCount || remainingPaidCount === 0) {
      await supabase
        .from('profiles')
        .update({
          subscription_tier: 'free',
          plan_id: null,
        })
        .eq('id', userId);
    }
  } else if (eventType === 'dispute.created') {
    await supabase
      .from('profiles')
      .update({
        subscription_tier: 'free',
        plan_id: null,
      })
      .eq('id', userId);
  } else if (eventType === 'dispute.updated') {
    if (data?.status === 'won') {
      await supabase
        .from('profiles')
        .update({
          subscription_tier: 'lifetime',
          plan_id: 'lifetime',
          pro_expires_at: null,
        })
        .eq('id', userId);
    }
  } else if (eventType === 'customer.state_changed') {
    if (polarCustomerId) {
      await supabase
        .from('profiles')
        .update({ polar_customer_id: polarCustomerId })
        .eq('id', userId);
    }

    const hasGrantedBenefit =
      Array.isArray(data?.granted_benefits) && data.granted_benefits.length > 0;
    if (hasGrantedBenefit) {
      await supabase
        .from('profiles')
        .update({
          subscription_tier: 'lifetime',
          plan_id: 'lifetime',
          pro_expires_at: null,
        })
        .eq('id', userId);
    }
  }

  return jsonResponse({ received: true, eventType });
});
