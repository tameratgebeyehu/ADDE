-- 1. Helper function to call the notification edge function
CREATE OR REPLACE FUNCTION public.notify_send_push()
RETURNS TRIGGER AS $$
BEGIN
    -- We use pg_net to call the edge function asynchronously
    -- Replace with your actual edge function secret if needed
    PERFORM
        net.http_post(
            url := 'https://czpfazzxffsdamrbwlvq.supabase.co/functions/v1/send-notification',
            headers := jsonb_build_object(
                'Content-Type', 'application/json'
                -- 'Authorization', 'Bearer YOUR_SERVICE_ROLE_KEY' -- Ideally use a secret
            ),
            body := jsonb_build_object(
                'user_id', CASE 
                    WHEN TG_TABLE_NAME = 'orders' THEN 
                        CASE WHEN NEW.status = 'confirmed' THEN NEW.buyer_id ELSE NEW.seller_id END -- Example logic
                    WHEN TG_TABLE_NAME = 'wallets' THEN NEW.user_id
                    ELSE NULL
                END,
                'title', CASE 
                    WHEN TG_TABLE_NAME = 'orders' THEN 'Order Update'
                    WHEN TG_TABLE_NAME = 'wallets' THEN 'Wallet Update'
                    ELSE 'ADDE Notification'
                END,
                'body', CASE 
                    WHEN TG_TABLE_NAME = 'orders' THEN 'Your order status is now ' || NEW.status
                    WHEN TG_TABLE_NAME = 'wallets' THEN 'Your balance has been updated.'
                    ELSE 'You have a new update.'
                END,
                'data', jsonb_build_object('table', TG_TABLE_NAME, 'id', NEW.id)
            )
        );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Triggers for Orders
DROP TRIGGER IF EXISTS on_order_status_update ON public.orders;
CREATE TRIGGER on_order_status_update
    AFTER UPDATE OF status ON public.orders
    FOR EACH ROW
    WHEN (OLD.status IS DISTINCT FROM NEW.status)
    EXECUTE FUNCTION public.notify_send_push();

-- 3. Triggers for Wallets (Top-ups)
DROP TRIGGER IF EXISTS on_wallet_balance_update ON public.wallets;
CREATE TRIGGER on_wallet_balance_update
    AFTER UPDATE OF available_balance ON public.wallets
    FOR EACH ROW
    WHEN (OLD.available_balance < NEW.available_balance)
    EXECUTE FUNCTION public.notify_send_push();

-- 4. Triggers for Disputes
DROP TRIGGER IF EXISTS on_dispute_resolved ON public.disputes;
CREATE TRIGGER on_dispute_resolved
    AFTER UPDATE OF status ON public.disputes
    FOR EACH ROW
    WHEN (OLD.status = 'open' AND NEW.status != 'open')
    EXECUTE FUNCTION public.notify_send_push();
