import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { signOfflineLicense } from '../_shared/licenseSigner.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

const OFFLINE_REFRESH_WINDOW_DAYS = 30;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'GET' && req.method !== 'POST') {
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
    const privateKey = Deno.env.get('LICENSE_SIGNING_PRIVATE_KEY');

    if (!supabaseUrl || !serviceRoleKey) {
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

    // Fetch authoritative entitlements
    const { data: entitlements, error: entErr } = await supabase
      .from('user_entitlements')
      .select('id, order_id, plan, status, source, polar_order_id, polar_customer_id, granted_at, expires_at, revoked_at, revocation_reason, last_verified_at')
      .eq('user_id', user.id)
      .order('granted_at', { ascending: false });

    if (entErr) throw entErr;

    const activeEnt = (entitlements || []).find((e: any) => e.status === 'active') || null;
    const latestEnt = (entitlements || [])[0] || null;

    // Fetch latest order receipt
    const { data: orders } = await supabase
      .from('billing_orders')
      .select('polar_order_id, currency, subtotal_amount, discount_amount, tax_amount, total_amount, refunded_amount, discount_code, status, paid_at, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(5);

    const latestPaidOrder =
      (orders || []).find((o: any) => o.status === 'paid') || (orders || [])[0] || null;

    let signedOfflineLicense = null;
    if (activeEnt) {
      const now = new Date();
      const cacheExpires = new Date(
        now.getTime() + OFFLINE_REFRESH_WINDOW_DAYS * 24 * 60 * 60 * 1000
      );

      // Update last_verified_at
      await supabase
        .from('user_entitlements')
        .update({ last_verified_at: now.toISOString(), updated_at: now.toISOString() })
        .eq('id', activeEnt.id);

      signedOfflineLicense = await signOfflineLicense(
        {
          userId: user.id,
          plan: 'pro_lifetime',
          status: 'active',
          orderId: activeEnt.polar_order_id || latestPaidOrder?.polar_order_id || null,
          purchasedAt: latestPaidOrder?.paid_at || activeEnt.granted_at || now.toISOString(),
          lastVerifiedAt: now.toISOString(),
          cacheExpiresAt: cacheExpires.toISOString(),
        },
        privateKey
      );
    }

    return jsonResponse({
      isPro: Boolean(activeEnt),
      entitlement: activeEnt || latestEnt || null,
      latestOrder: latestPaidOrder,
      orders: orders || [],
      signedOfflineLicense,
    });
  } catch (err) {
    console.error('billing-status error:', err);
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Unable to fetch billing status' },
      500
    );
  }
});
