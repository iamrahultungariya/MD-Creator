-- Polar.sh billing support for Free + Lifetime
-- Migration: 20261217000000_polar_billing_setup

BEGIN;

-- 1. Add polar_customer_id to public.profiles
ALTER TABLE public.profiles
    ADD COLUMN IF NOT EXISTS polar_customer_id text;

CREATE INDEX IF NOT EXISTS idx_profiles_polar_customer_id
    ON public.profiles (polar_customer_id)
    WHERE polar_customer_id IS NOT NULL;

-- Protect polar_customer_id in the existing billing column guard trigger
CREATE OR REPLACE FUNCTION public.protect_profile_billing_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
    IF COALESCE(current_setting('app.bypass_billing_guard', true), '') = 'on'
       OR auth.role() = 'service_role'
       OR current_user IN ('postgres', 'supabase_admin', 'supabase_auth_admin', 'service_role') THEN
        RETURN NEW;
    END IF;

    IF NEW.subscription_tier IS DISTINCT FROM OLD.subscription_tier
       OR NEW.plan_id IS DISTINCT FROM OLD.plan_id
       OR NEW.pro_expires_at IS DISTINCT FROM OLD.pro_expires_at
       OR NEW.stripe_customer_id IS DISTINCT FROM OLD.stripe_customer_id
       OR NEW.razorpay_customer_id IS DISTINCT FROM OLD.razorpay_customer_id
       OR NEW.polar_customer_id IS DISTINCT FROM OLD.polar_customer_id
       OR NEW.beta_tester IS DISTINCT FROM OLD.beta_tester THEN
        RAISE EXCEPTION 'Protected billing fields cannot be updated directly by client';
    END IF;

    RETURN NEW;
END;
$$;

-- 2. Allow 'polar' in public.payment_orders
ALTER TABLE public.payment_orders
    DROP CONSTRAINT IF EXISTS payment_orders_gateway_check;

ALTER TABLE public.payment_orders
    ADD CONSTRAINT payment_orders_gateway_check
    CHECK (gateway IN ('stripe', 'razorpay', 'polar'));

CREATE UNIQUE INDEX IF NOT EXISTS idx_payment_orders_gateway_order_unique
    ON public.payment_orders (gateway, gateway_order_id)
    WHERE gateway_order_id IS NOT NULL;

-- 3. Webhook idempotency table (service_role only)
CREATE TABLE IF NOT EXISTS public.webhook_events (
    id text PRIMARY KEY,
    provider text NOT NULL DEFAULT 'polar',
    event_type text NOT NULL,
    payload jsonb NOT NULL DEFAULT '{}'::jsonb,
    processed_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.webhook_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Service role only on webhook_events" ON public.webhook_events;
CREATE POLICY "Service role only on webhook_events"
    ON public.webhook_events
    FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

COMMIT;
