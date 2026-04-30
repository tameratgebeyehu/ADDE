-- 1. Create Disputes Table
CREATE TABLE IF NOT EXISTS public.disputes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    escrow_id UUID NOT NULL REFERENCES public.escrows(id) ON DELETE CASCADE,
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    opened_by UUID NOT NULL REFERENCES public.profiles(id),
    reason TEXT NOT NULL,
    description TEXT,
    evidence_urls JSONB DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved_refund', 'resolved_pay_seller')),
    admin_notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.disputes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own disputes" ON public.disputes FOR SELECT USING (
    auth.uid() = opened_by OR 
    auth.uid() IN (SELECT buyer_id FROM public.escrows WHERE id = escrow_id) OR
    auth.uid() IN (SELECT seller_id FROM public.escrows WHERE id = escrow_id)
);

-- 2. Open Dispute RPC
CREATE OR REPLACE FUNCTION open_dispute(
    p_order_id UUID,
    p_reason TEXT,
    p_description TEXT,
    p_evidence_urls JSONB DEFAULT '[]'
) RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_escrow public.escrows%ROWTYPE;
    v_dispute_id UUID;
BEGIN
    -- Find the escrow for this order
    SELECT * INTO v_escrow FROM public.escrows WHERE order_id = p_order_id AND status = 'locked' FOR UPDATE;
    
    IF v_escrow IS NULL THEN 
        RAISE EXCEPTION 'No active escrow found for this order. It might already be released or disputed.'; 
    END IF;
    
    -- Verify caller is buyer or seller
    IF auth.uid() != v_escrow.buyer_id AND auth.uid() != v_escrow.seller_id THEN
        RAISE EXCEPTION 'Unauthorized: only buyer or seller can open a dispute';
    END IF;

    -- Update escrow status
    UPDATE public.escrows SET status = 'disputed', updated_at = NOW() WHERE id = v_escrow.id;

    -- Create dispute
    INSERT INTO public.disputes (escrow_id, order_id, opened_by, reason, description, evidence_urls, status)
    VALUES (v_escrow.id, p_order_id, auth.uid(), p_reason, p_description, p_evidence_urls, 'open')
    RETURNING id INTO v_dispute_id;

    -- Update order status
    UPDATE public.orders SET status = 'disputed', updated_at = NOW() WHERE id = p_order_id;

    RETURN v_dispute_id;
END;
$$;

-- 3. Resolve Dispute RPC (Admin Only)
CREATE OR REPLACE FUNCTION resolve_dispute(
    p_dispute_id UUID,
    p_resolution TEXT, -- 'refund_buyer' or 'pay_seller'
    p_admin_notes TEXT DEFAULT NULL
) RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_dispute public.disputes%ROWTYPE;
    v_escrow public.escrows%ROWTYPE;
    v_order public.orders%ROWTYPE;
BEGIN
    SELECT * INTO v_dispute FROM public.disputes WHERE id = p_dispute_id FOR UPDATE;
    IF v_dispute IS NULL THEN RAISE EXCEPTION 'Dispute not found'; END IF;
    IF v_dispute.status != 'open' THEN RAISE EXCEPTION 'Dispute is already resolved'; END IF;

    SELECT * INTO v_escrow FROM public.escrows WHERE id = v_dispute.escrow_id FOR UPDATE;
    SELECT * INTO v_order FROM public.orders WHERE id = v_escrow.order_id FOR UPDATE;

    IF p_resolution = 'refund_buyer' THEN
        -- Refund buyer
        UPDATE public.wallets SET locked_balance = locked_balance - v_escrow.amount WHERE user_id = v_escrow.buyer_id;
        UPDATE public.wallets SET available_balance = available_balance + v_escrow.amount WHERE user_id = v_escrow.buyer_id;
        
        -- Update statuses
        UPDATE public.escrows SET status = 'refunded', updated_at = NOW() WHERE id = v_escrow.id;
        UPDATE public.orders SET status = 'cancelled', updated_at = NOW() WHERE id = v_order.id;
        UPDATE public.disputes SET status = 'resolved_refund', admin_notes = p_admin_notes, updated_at = NOW() WHERE id = p_dispute_id;
        
    ELSIF p_resolution = 'pay_seller' THEN
        -- Remove from locked balance
        UPDATE public.wallets SET locked_balance = locked_balance - v_escrow.amount WHERE user_id = v_escrow.buyer_id;
        
        -- Pay subtotal to seller
        UPDATE public.wallets SET available_balance = available_balance + v_order.subtotal WHERE user_id = v_escrow.seller_id;
        
        -- Refund shipping fee back to buyer (since courier didn't get paid via scanning)
        UPDATE public.wallets SET available_balance = available_balance + v_order.shipping_fee WHERE user_id = v_escrow.buyer_id;

        -- Update statuses
        UPDATE public.escrows SET status = 'released', updated_at = NOW() WHERE id = v_escrow.id;
        UPDATE public.orders SET status = 'delivered', updated_at = NOW() WHERE id = v_order.id;
        UPDATE public.disputes SET status = 'resolved_pay_seller', admin_notes = p_admin_notes, updated_at = NOW() WHERE id = p_dispute_id;
    ELSE
        RAISE EXCEPTION 'Invalid resolution type';
    END IF;
END;
$$;
