-- Phase 01: Lifetime Billing & Entitlement Foundation
-- Migration: 20261217000001_lifetime_billing_foundation
-- Creates dedicated tables for customers, checkouts, orders, entitlements,
-- webhook events, refunds, disputes, and audit logs with strict RLS.

BEGIN;

-- ============================================================================
-- 1. billing_customers: WriterMD user <-> Polar customer mapping
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.billing_customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    polar_customer_id TEXT UNIQUE,
    email TEXT,
    environment TEXT NOT NULL DEFAULT 'sandbox' CHECK (environment IN ('sandbox', 'production')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, environment)
);

CREATE INDEX IF NOT EXISTS idx_billing_customers_user_id
    ON public.billing_customers (user_id);

-- ============================================================================
-- 2. billing_checkouts: Checkout attempts, reuse & coupon tracking
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.billing_checkouts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    polar_checkout_id TEXT NOT NULL UNIQUE,
    polar_product_id TEXT NOT NULL,
    polar_customer_id TEXT,
    checkout_url TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'confirmed', 'succeeded', 'expired', 'failed', 'canceled')),
    currency TEXT NOT NULL DEFAULT 'INR',
    subtotal_amount BIGINT NOT NULL DEFAULT 279900,
    discount_amount BIGINT NOT NULL DEFAULT 0,
    tax_amount BIGINT NOT NULL DEFAULT 0,
    total_amount BIGINT NOT NULL DEFAULT 279900,
    discount_code TEXT,
    polar_discount_id TEXT,
    environment TEXT NOT NULL DEFAULT 'sandbox' CHECK (environment IN ('sandbox', 'production')),
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_billing_checkouts_user_status
    ON public.billing_checkouts (user_id, status, expires_at DESC);

-- ============================================================================
-- 3. billing_orders: Financial transaction records (integer minor units)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.billing_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    polar_order_id TEXT NOT NULL UNIQUE,
    polar_checkout_id TEXT,
    polar_customer_id TEXT NOT NULL,
    polar_product_id TEXT NOT NULL,
    currency TEXT NOT NULL DEFAULT 'INR',
    subtotal_amount BIGINT NOT NULL,
    discount_amount BIGINT NOT NULL DEFAULT 0,
    tax_amount BIGINT NOT NULL DEFAULT 0,
    total_amount BIGINT NOT NULL,
    refunded_amount BIGINT NOT NULL DEFAULT 0,
    discount_code TEXT,
    status TEXT NOT NULL CHECK (status IN ('pending', 'paid', 'partially_refunded', 'refunded', 'disputed', 'failed')),
    environment TEXT NOT NULL DEFAULT 'sandbox' CHECK (environment IN ('sandbox', 'production')),
    paid_at TIMESTAMPTZ,
    provider_updated_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_billing_orders_user_id
    ON public.billing_orders (user_id, status);

CREATE INDEX IF NOT EXISTS idx_billing_orders_checkout_id
    ON public.billing_orders (polar_checkout_id)
    WHERE polar_checkout_id IS NOT NULL;

-- ============================================================================
-- 4. user_entitlements: Dedicated lifetime Pro license records
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.user_entitlements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    order_id UUID REFERENCES public.billing_orders(id) ON DELETE SET NULL,
    plan TEXT NOT NULL DEFAULT 'pro_lifetime',
    status TEXT NOT NULL DEFAULT 'free' CHECK (status IN ('free', 'pending', 'active', 'under_review', 'suspended', 'revoked')),
    source TEXT NOT NULL DEFAULT 'polar',
    polar_customer_id TEXT,
    polar_order_id TEXT,
    polar_product_id TEXT,
    granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ,
    revoked_at TIMESTAMPTZ,
    revocation_reason TEXT,
    last_verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (order_id)
);

CREATE INDEX IF NOT EXISTS idx_user_entitlements_user_status
    ON public.user_entitlements (user_id, status);

-- ============================================================================
-- 5. billing_webhook_events: Idempotency, error tracking & retry queue
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.billing_webhook_events (
    id TEXT PRIMARY KEY,
    provider TEXT NOT NULL DEFAULT 'polar',
    event_type TEXT NOT NULL,
    polar_order_id TEXT,
    polar_checkout_id TEXT,
    status TEXT NOT NULL DEFAULT 'received' CHECK (status IN ('received', 'processed', 'failed', 'ignored')),
    error_message TEXT,
    attempts INTEGER NOT NULL DEFAULT 1,
    payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    processed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_billing_webhook_events_status
    ON public.billing_webhook_events (status, received_at DESC);

CREATE INDEX IF NOT EXISTS idx_billing_webhook_events_order
    ON public.billing_webhook_events (polar_order_id)
    WHERE polar_order_id IS NOT NULL;

-- ============================================================================
-- 6. billing_refunds & billing_disputes: Refund and chargeback history
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.billing_refunds (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID REFERENCES public.billing_orders(id) ON DELETE SET NULL,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    polar_refund_id TEXT NOT NULL UNIQUE,
    polar_order_id TEXT NOT NULL,
    amount BIGINT NOT NULL,
    currency TEXT NOT NULL DEFAULT 'INR',
    reason TEXT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'succeeded', 'failed', 'canceled')),
    revoked_benefit BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_billing_refunds_user_id
    ON public.billing_refunds (user_id);

CREATE TABLE IF NOT EXISTS public.billing_disputes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID REFERENCES public.billing_orders(id) ON DELETE SET NULL,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    polar_dispute_id TEXT NOT NULL UNIQUE,
    polar_order_id TEXT NOT NULL,
    amount BIGINT NOT NULL,
    currency TEXT NOT NULL DEFAULT 'INR',
    reason TEXT,
    status TEXT NOT NULL DEFAULT 'opened' CHECK (status IN ('opened', 'under_review', 'won', 'lost', 'reversed', 'closed')),
    resolved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_billing_disputes_user_id
    ON public.billing_disputes (user_id);

-- ============================================================================
-- 7. billing_audit_logs: Immutable audit trail for license & admin actions
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.billing_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    actor_type TEXT NOT NULL DEFAULT 'system' CHECK (actor_type IN ('system', 'webhook', 'admin', 'user')),
    action TEXT NOT NULL,
    target_type TEXT NOT NULL,
    target_id TEXT,
    reason TEXT,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_billing_audit_logs_user_id
    ON public.billing_audit_logs (user_id, created_at DESC);

-- ============================================================================
-- 8. Updated-at triggers (reuse set_updated_at if present, else create)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.billing_set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

DO $$
DECLARE
    tbl TEXT;
BEGIN
    FOREACH tbl IN ARRAY ARRAY[
        'billing_customers',
        'billing_checkouts',
        'billing_orders',
        'user_entitlements',
        'billing_refunds',
        'billing_disputes'
    ] LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS tr_%I_updated_at ON public.%I;', tbl, tbl);
        EXECUTE format(
            'CREATE TRIGGER tr_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.billing_set_updated_at();',
            tbl, tbl
        );
    END LOOP;
END $$;

-- ============================================================================
-- 9. Row-Level Security (Service-role-only writes, owner/admin read)
-- ============================================================================
ALTER TABLE public.billing_customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.billing_checkouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.billing_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_entitlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.billing_webhook_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.billing_refunds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.billing_disputes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.billing_audit_logs ENABLE ROW LEVEL SECURITY;

-- billing_customers
DROP POLICY IF EXISTS "Users can view own billing customer" ON public.billing_customers;
CREATE POLICY "Users can view own billing customer"
    ON public.billing_customers FOR SELECT TO authenticated
    USING ((SELECT auth.uid()) = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Service role full access on billing_customers" ON public.billing_customers;
CREATE POLICY "Service role full access on billing_customers"
    ON public.billing_customers FOR ALL TO service_role
    USING (true) WITH CHECK (true);

-- billing_checkouts
DROP POLICY IF EXISTS "Users can view own billing checkouts" ON public.billing_checkouts;
CREATE POLICY "Users can view own billing checkouts"
    ON public.billing_checkouts FOR SELECT TO authenticated
    USING ((SELECT auth.uid()) = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Service role full access on billing_checkouts" ON public.billing_checkouts;
CREATE POLICY "Service role full access on billing_checkouts"
    ON public.billing_checkouts FOR ALL TO service_role
    USING (true) WITH CHECK (true);

-- billing_orders
DROP POLICY IF EXISTS "Users can view own billing orders" ON public.billing_orders;
CREATE POLICY "Users can view own billing orders"
    ON public.billing_orders FOR SELECT TO authenticated
    USING ((SELECT auth.uid()) = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Service role full access on billing_orders" ON public.billing_orders;
CREATE POLICY "Service role full access on billing_orders"
    ON public.billing_orders FOR ALL TO service_role
    USING (true) WITH CHECK (true);

-- user_entitlements
DROP POLICY IF EXISTS "Users can view own entitlements" ON public.user_entitlements;
CREATE POLICY "Users can view own entitlements"
    ON public.user_entitlements FOR SELECT TO authenticated
    USING ((SELECT auth.uid()) = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Service role full access on user_entitlements" ON public.user_entitlements;
CREATE POLICY "Service role full access on user_entitlements"
    ON public.user_entitlements FOR ALL TO service_role
    USING (true) WITH CHECK (true);

-- billing_webhook_events (service_role + admin read)
DROP POLICY IF EXISTS "Admins can view webhook events" ON public.billing_webhook_events;
CREATE POLICY "Admins can view webhook events"
    ON public.billing_webhook_events FOR SELECT TO authenticated
    USING (public.is_admin());

DROP POLICY IF EXISTS "Service role full access on billing_webhook_events" ON public.billing_webhook_events;
CREATE POLICY "Service role full access on billing_webhook_events"
    ON public.billing_webhook_events FOR ALL TO service_role
    USING (true) WITH CHECK (true);

-- billing_refunds
DROP POLICY IF EXISTS "Users can view own billing refunds" ON public.billing_refunds;
CREATE POLICY "Users can view own billing refunds"
    ON public.billing_refunds FOR SELECT TO authenticated
    USING ((SELECT auth.uid()) = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Service role full access on billing_refunds" ON public.billing_refunds;
CREATE POLICY "Service role full access on billing_refunds"
    ON public.billing_refunds FOR ALL TO service_role
    USING (true) WITH CHECK (true);

-- billing_disputes
DROP POLICY IF EXISTS "Users can view own billing disputes" ON public.billing_disputes;
CREATE POLICY "Users can view own billing disputes"
    ON public.billing_disputes FOR SELECT TO authenticated
    USING ((SELECT auth.uid()) = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Service role full access on billing_disputes" ON public.billing_disputes;
CREATE POLICY "Service role full access on billing_disputes"
    ON public.billing_disputes FOR ALL TO service_role
    USING (true) WITH CHECK (true);

-- billing_audit_logs (admin read, service_role write)
DROP POLICY IF EXISTS "Admins can view billing audit logs" ON public.billing_audit_logs;
CREATE POLICY "Admins can view billing audit logs"
    ON public.billing_audit_logs FOR SELECT TO authenticated
    USING (public.is_admin());

DROP POLICY IF EXISTS "Service role full access on billing_audit_logs" ON public.billing_audit_logs;
CREATE POLICY "Service role full access on billing_audit_logs"
    ON public.billing_audit_logs FOR ALL TO service_role
    USING (true) WITH CHECK (true);

-- ============================================================================
-- 10. Authoritative helper function: has_active_pro_entitlement(uuid)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.has_active_pro_entitlement(p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.user_entitlements ue
        WHERE ue.user_id = p_user_id
          AND ue.status = 'active'
          AND (ue.expires_at IS NULL OR ue.expires_at > NOW())
    );
$$;

COMMIT;
