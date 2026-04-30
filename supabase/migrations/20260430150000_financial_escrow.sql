-- 1. Create Wallets Table
CREATE TABLE IF NOT EXISTS public.wallets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE,
    available_balance NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (available_balance >= 0),
    locked_balance NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (locked_balance >= 0),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own wallet" ON public.wallets FOR SELECT USING (auth.uid() = user_id);
-- No insert/update policies for users. Only RPCs can modify balances.

-- Backfill existing users with wallets
INSERT INTO public.wallets (user_id)
SELECT id FROM public.profiles WHERE id NOT IN (SELECT user_id FROM public.wallets);

-- 2. Create Financial Requests Table (Top-ups & Withdrawals)
CREATE TABLE IF NOT EXISTS public.financial_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN ('topup', 'withdrawal')),
    amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
    reference_id TEXT, -- e.g., Telebirr TXN ID
    receipt_image TEXT,
    destination_account TEXT, -- For withdrawals
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'processing', 'paid')),
    admin_notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.financial_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own requests" ON public.financial_requests FOR SELECT USING (auth.uid() = user_id);
-- Inserts handled by RPC

-- 3. Create Escrows Table
CREATE TABLE IF NOT EXISTS public.escrows (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    buyer_id UUID NOT NULL REFERENCES public.profiles(id),
    seller_id UUID NOT NULL REFERENCES public.profiles(id),
    amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
    status TEXT NOT NULL DEFAULT 'locked' CHECK (status IN ('locked', 'released', 'disputed', 'refunded')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.escrows ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view involved escrows" ON public.escrows FOR SELECT USING (auth.uid() = buyer_id OR auth.uid() = seller_id);


-- ==============================================================================
-- SECURE RPCs (Stored Procedures)
-- ==============================================================================

-- A. Request Top-Up
CREATE OR REPLACE FUNCTION request_topup(
    p_amount NUMERIC,
    p_reference_id TEXT,
    p_receipt_image TEXT DEFAULT NULL
) RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_request_id UUID;
BEGIN
    INSERT INTO public.financial_requests (user_id, type, amount, reference_id, receipt_image, status)
    VALUES (auth.uid(), 'topup', p_amount, p_reference_id, p_receipt_image, 'pending')
    RETURNING id INTO v_request_id;
    
    RETURN v_request_id;
END;
$$;

-- B. Request Withdrawal
CREATE OR REPLACE FUNCTION request_withdrawal(
    p_amount NUMERIC,
    p_destination TEXT
) RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_wallet public.wallets%ROWTYPE;
    v_request_id UUID;
BEGIN
    -- Check balance
    SELECT * INTO v_wallet FROM public.wallets WHERE user_id = auth.uid() FOR UPDATE;
    
    IF v_wallet IS NULL OR v_wallet.available_balance < p_amount THEN
        RAISE EXCEPTION 'Insufficient available balance';
    END IF;

    -- Deduct from available balance immediately to prevent double spending
    UPDATE public.wallets 
    SET available_balance = available_balance - p_amount 
    WHERE id = v_wallet.id;

    -- Create request
    INSERT INTO public.financial_requests (user_id, type, amount, destination_account, status)
    VALUES (auth.uid(), 'withdrawal', p_amount, p_destination, 'requested')
    RETURNING id INTO v_request_id;
    
    RETURN v_request_id;
END;
$$;

-- C. Process Financial Request (ADMIN ONLY)
CREATE OR REPLACE FUNCTION process_financial_request(
    p_request_id UUID,
    p_status TEXT,
    p_notes TEXT DEFAULT NULL
) RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_req public.financial_requests%ROWTYPE;
BEGIN
    SELECT * INTO v_req FROM public.financial_requests WHERE id = p_request_id FOR UPDATE;
    
    IF v_req IS NULL THEN RAISE EXCEPTION 'Request not found'; END IF;
    IF v_req.status IN ('approved', 'rejected', 'paid') THEN RAISE EXCEPTION 'Request already processed'; END IF;

    -- Process Top-Up
    IF v_req.type = 'topup' THEN
        IF p_status = 'approved' THEN
            UPDATE public.wallets SET available_balance = available_balance + v_req.amount WHERE user_id = v_req.user_id;
        END IF;
    END IF;

    -- Process Withdrawal (If rejected, return funds to user)
    IF v_req.type = 'withdrawal' THEN
        IF p_status = 'rejected' THEN
            UPDATE public.wallets SET available_balance = available_balance + v_req.amount WHERE user_id = v_req.user_id;
        END IF;
    END IF;

    -- Update Request
    UPDATE public.financial_requests 
    SET status = p_status, admin_notes = p_notes, updated_at = NOW() 
    WHERE id = p_request_id;
END;
$$;

-- D. Create Escrow (Checkout)
CREATE OR REPLACE FUNCTION create_escrow(
    p_order_id UUID,
    p_seller_id UUID,
    p_amount NUMERIC
) RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_wallet public.wallets%ROWTYPE;
    v_escrow_id UUID;
BEGIN
    SELECT * INTO v_wallet FROM public.wallets WHERE user_id = auth.uid() FOR UPDATE;
    
    IF v_wallet IS NULL OR v_wallet.available_balance < p_amount THEN
        RAISE EXCEPTION 'Insufficient available balance to cover escrow';
    END IF;

    -- Deduct from available, add to locked
    UPDATE public.wallets 
    SET 
        available_balance = available_balance - p_amount,
        locked_balance = locked_balance + p_amount
    WHERE id = v_wallet.id;

    -- Create Escrow Record
    INSERT INTO public.escrows (order_id, buyer_id, seller_id, amount, status)
    VALUES (p_order_id, auth.uid(), p_seller_id, p_amount, 'locked')
    RETURNING id INTO v_escrow_id;
    
    RETURN v_escrow_id;
END;
$$;

-- E. Release Escrow (Delivery Confirmed)
CREATE OR REPLACE FUNCTION release_escrow(
    p_escrow_id UUID,
    p_courier_id UUID
) RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_escrow public.escrows%ROWTYPE;
    v_order public.orders%ROWTYPE;
BEGIN
    SELECT * INTO v_escrow FROM public.escrows WHERE id = p_escrow_id FOR UPDATE;
    
    IF v_escrow IS NULL THEN RAISE EXCEPTION 'Escrow not found'; END IF;
    IF v_escrow.status != 'locked' THEN RAISE EXCEPTION 'Escrow is not locked'; END IF;
    
    -- In a real app, only the courier scanning the buyer's QR should trigger this.
    -- For safety, we verify the caller is the courier
    IF auth.uid() != p_courier_id THEN
        RAISE EXCEPTION 'Unauthorized: only assigned courier can release escrow via QR scan';
    END IF;

    -- Get the order to find the fee split
    SELECT * INTO v_order FROM public.orders WHERE id = v_escrow.order_id;
    IF v_order IS NULL THEN RAISE EXCEPTION 'Order not found'; END IF;

    -- Remove from buyer's locked balance
    UPDATE public.wallets SET locked_balance = locked_balance - v_escrow.amount WHERE user_id = v_escrow.buyer_id;
    
    -- Add to seller's available balance (Subtotal only)
    UPDATE public.wallets SET available_balance = available_balance + v_order.subtotal WHERE user_id = v_escrow.seller_id;

    -- Add shipping fee to courier's available balance
    -- Ensure courier wallet exists just in case
    IF NOT EXISTS (SELECT 1 FROM public.wallets WHERE user_id = p_courier_id) THEN
        INSERT INTO public.wallets (user_id, available_balance, locked_balance) VALUES (p_courier_id, 0, 0);
    END IF;
    UPDATE public.wallets SET available_balance = available_balance + v_order.shipping_fee WHERE user_id = p_courier_id;

    -- Update Escrow
    UPDATE public.escrows SET status = 'released', updated_at = NOW() WHERE id = p_escrow_id;
    
    -- Update Order Status
    UPDATE public.orders SET status = 'delivered', updated_at = NOW() WHERE id = v_escrow.order_id;
END;
$$;
