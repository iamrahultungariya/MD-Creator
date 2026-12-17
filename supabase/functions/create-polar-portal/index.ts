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
    const polarServer = Deno.env.get('POLAR_SERVER') === 'production' ? 'production' : 'sandbox';
    const polarApiBase =
      polarServer === 'production'
        ? 'https://api.polar.sh/v1'
        : 'https://sandbox-api.polar.sh/v1';

    if (!polarAccessToken || !supabaseUrl || !serviceRoleKey) {
      return jsonResponse({ error: 'Customer portal service is not configured.' }, 500);
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return jsonResponse({ error: 'Invalid or expired session' }, 401);
    }

    const { data: customerRow } = await supabase
      .from('billing_customers')
      .select('polar_customer_id')
      .eq('user_id', user.id)
      .eq('environment', polarServer)
      .maybeSingle();

    let polarCustomerId = customerRow?.polar_customer_id || null;

    if (!polarCustomerId) {
      const { data: profileRow } = await supabase
        .from('profiles')
        .select('polar_customer_id')
        .eq('id', user.id)
        .maybeSingle();
      polarCustomerId = profileRow?.polar_customer_id || null;
    }

    if (!polarCustomerId) {
      return jsonResponse(
        { error: 'No Polar customer record found for this account yet.' },
        404
      );
    }

    const portalRes = await fetch(`${polarApiBase}/customer-sessions/`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${polarAccessToken}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        customer_id: polarCustomerId,
      }),
    });

    if (!portalRes.ok) {
      const errText = await portalRes.text();
      console.error('Polar customer session error:', portalRes.status, errText);
      return jsonResponse({ error: 'Unable to open Polar customer portal' }, 502);
    }

    const portalData = await portalRes.json();
    const portalUrl = portalData?.customer_portal_url || portalData?.url || null;

    if (!portalUrl) {
      return jsonResponse({ error: 'Polar did not return a customer portal URL' }, 502);
    }

    return jsonResponse({ url: portalUrl });
  } catch (err) {
    console.error('create-polar-portal error:', err);
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Unable to open customer portal' },
      500
    );
  }
});
