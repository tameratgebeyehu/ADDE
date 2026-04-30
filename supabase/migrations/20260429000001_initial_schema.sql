-- ============================================================
-- ADDE Marketplace — Initial Database Migration
-- Run this in Supabase SQL Editor or via: supabase db push
-- ============================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm"; -- for fuzzy search

-- ============================================================
-- PROFILES
-- ============================================================
CREATE TABLE IF NOT EXISTS profiles (
  id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  phone         TEXT UNIQUE NOT NULL,
  display_name  TEXT,
  avatar_url    TEXT,
  role          TEXT NOT NULL DEFAULT 'buyer' CHECK (role IN ('buyer', 'seller', 'admin')),
  trust_score   INTEGER DEFAULT 0,
  is_verified   BOOLEAN DEFAULT FALSE,
  language      TEXT DEFAULT 'en',
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- STORES
-- ============================================================
CREATE TABLE IF NOT EXISTS stores (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id        UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name            TEXT NOT NULL,
  description     TEXT,
  banner_url      TEXT,
  avatar_url      TEXT,
  category        TEXT,
  rating          NUMERIC(3,2) DEFAULT 0,
  review_count    INTEGER DEFAULT 0,
  is_verified     BOOLEAN DEFAULT FALSE,
  is_on_vacation  BOOLEAN DEFAULT FALSE,
  trust_level     INTEGER DEFAULT 1 CHECK (trust_level BETWEEN 1 AND 4),
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- PRODUCTS
-- ============================================================
CREATE TABLE IF NOT EXISTS products (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id        UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  title           TEXT NOT NULL,
  description     TEXT,
  price           NUMERIC(12,2) NOT NULL CHECK (price >= 0),
  original_price  NUMERIC(12,2),
  stock           INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  category        TEXT NOT NULL,
  subcategory     TEXT,
  images          TEXT[] DEFAULT '{}',
  is_promoted     BOOLEAN DEFAULT FALSE,
  is_active       BOOLEAN DEFAULT TRUE,
  view_count      INTEGER DEFAULT 0,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Full-text search index on products
CREATE INDEX IF NOT EXISTS products_search_idx ON products
  USING GIN(to_tsvector('english', title || ' ' || COALESCE(description, '')));

-- Trigram index for partial matching
CREATE INDEX IF NOT EXISTS products_title_trgm_idx ON products
  USING GIN(title gin_trgm_ops);

-- ============================================================
-- ORDERS
-- ============================================================
CREATE TABLE IF NOT EXISTS orders (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_id         UUID NOT NULL REFERENCES profiles(id),
  store_id         UUID NOT NULL REFERENCES stores(id),
  status           TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','payment_submitted','confirmed','shipped','delivered','cancelled','disputed')),
  subtotal         NUMERIC(12,2) NOT NULL,
  delivery_fee     NUMERIC(12,2) DEFAULT 0,
  total            NUMERIC(12,2) NOT NULL,
  delivery_address TEXT,
  delivery_otp     TEXT,
  notes            TEXT,
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  updated_at       TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_items (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id    UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id  UUID NOT NULL REFERENCES products(id),
  quantity    INTEGER NOT NULL CHECK (quantity > 0),
  unit_price  NUMERIC(12,2) NOT NULL,
  total_price NUMERIC(12,2) NOT NULL
);

-- ============================================================
-- PAYMENT PROOFS (Bank Transfer v1)
-- ============================================================
CREATE TABLE IF NOT EXISTS payment_proofs (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id          UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  buyer_id          UUID NOT NULL REFERENCES profiles(id),
  proof_image_url   TEXT NOT NULL,
  bank_name         TEXT,
  transaction_ref   TEXT,
  amount            NUMERIC(12,2) NOT NULL,
  status            TEXT DEFAULT 'pending'
    CHECK (status IN ('pending', 'verified', 'rejected')),
  verified_by       UUID REFERENCES profiles(id),
  verified_at       TIMESTAMPTZ,
  created_at        TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- TRUST VERIFICATIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS trust_verifications (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  level         INTEGER NOT NULL CHECK (level BETWEEN 1 AND 4),
  document_url  TEXT,
  status        TEXT DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected')),
  verified_by   UUID REFERENCES profiles(id),
  verified_at   TIMESTAMPTZ,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- HANDSHAKES (QR In-Person Exchange)
-- ============================================================
CREATE TABLE IF NOT EXISTS handshakes (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id      UUID NOT NULL REFERENCES orders(id),
  buyer_id      UUID NOT NULL REFERENCES profiles(id),
  seller_id     UUID NOT NULL REFERENCES profiles(id),
  qr_token      TEXT UNIQUE NOT NULL,
  status        TEXT DEFAULT 'pending'
    CHECK (status IN ('pending', 'scanned', 'completed', 'expired')),
  expires_at    TIMESTAMPTZ NOT NULL,
  completed_at  TIMESTAMPTZ,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- DISPUTES
-- ============================================================
CREATE TABLE IF NOT EXISTS disputes (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id      UUID NOT NULL REFERENCES orders(id),
  raised_by     UUID NOT NULL REFERENCES profiles(id),
  reason        TEXT NOT NULL,
  description   TEXT,
  evidence_urls TEXT[] DEFAULT '{}',
  status        TEXT DEFAULT 'open'
    CHECK (status IN ('open', 'under_review', 'resolved', 'closed')),
  resolution    TEXT,
  resolved_by   UUID REFERENCES profiles(id),
  resolved_at   TIMESTAMPTZ,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- MESSAGING
-- ============================================================
CREATE TABLE IF NOT EXISTS conversations (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_id        UUID NOT NULL REFERENCES profiles(id),
  seller_id       UUID NOT NULL REFERENCES profiles(id),
  order_id        UUID REFERENCES orders(id),
  last_message    TEXT,
  last_message_at TIMESTAMPTZ,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(buyer_id, seller_id, order_id)
);

CREATE TABLE IF NOT EXISTS messages (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id       UUID NOT NULL REFERENCES profiles(id),
  content         TEXT NOT NULL,
  is_read         BOOLEAN DEFAULT FALSE,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- REVIEWS
-- ============================================================
CREATE TABLE IF NOT EXISTS reviews (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id    UUID NOT NULL REFERENCES orders(id),
  reviewer_id UUID NOT NULL REFERENCES profiles(id),
  store_id    UUID NOT NULL REFERENCES stores(id),
  rating      INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment     TEXT,
  images      TEXT[] DEFAULT '{}',
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(order_id, reviewer_id)
);

-- ============================================================
-- NOTIFICATIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS notifications (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type        TEXT NOT NULL
    CHECK (type IN ('order_update', 'message', 'trust', 'payment')),
  title       TEXT NOT NULL,
  body        TEXT NOT NULL,
  data        JSONB DEFAULT '{}',
  is_read     BOOLEAN DEFAULT FALSE,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- WISHLISTS
-- ============================================================
CREATE TABLE IF NOT EXISTS wishlists (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  product_id  UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, product_id)
);

-- ============================================================
-- UPDATED_AT TRIGGER
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON products
  FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_orders_updated_at BEFORE UPDATE ON orders
  FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

-- ============================================================
-- AUTO-CREATE PROFILE ON SIGNUP
-- ============================================================
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, phone)
  VALUES (
    NEW.id,
    COALESCE(NEW.phone, NEW.email, '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE handle_new_user();

-- ============================================================
-- UPDATE STORE RATING ON NEW REVIEW
-- ============================================================
CREATE OR REPLACE FUNCTION update_store_rating()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE stores SET
    rating = (SELECT AVG(rating) FROM reviews WHERE store_id = NEW.store_id),
    review_count = (SELECT COUNT(*) FROM reviews WHERE store_id = NEW.store_id)
  WHERE id = NEW.store_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER on_review_created AFTER INSERT ON reviews
  FOR EACH ROW EXECUTE PROCEDURE update_store_rating();

-- ============================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================

-- Enable RLS on all tables
ALTER TABLE profiles           ENABLE ROW LEVEL SECURITY;
ALTER TABLE stores             ENABLE ROW LEVEL SECURITY;
ALTER TABLE products           ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders             ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items        ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_proofs     ENABLE ROW LEVEL SECURITY;
ALTER TABLE trust_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE handshakes         ENABLE ROW LEVEL SECURITY;
ALTER TABLE disputes           ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations      ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages           ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews            ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications      ENABLE ROW LEVEL SECURITY;
ALTER TABLE wishlists          ENABLE ROW LEVEL SECURITY;

-- PROFILES
CREATE POLICY "Users can view all profiles" ON profiles FOR SELECT USING (TRUE);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);

-- STORES
CREATE POLICY "Anyone can view stores" ON stores FOR SELECT USING (TRUE);
CREATE POLICY "Sellers can create their store" ON stores FOR INSERT WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "Sellers can update own store" ON stores FOR UPDATE USING (auth.uid() = owner_id);

-- PRODUCTS
CREATE POLICY "Anyone can view active products" ON products FOR SELECT USING (is_active = TRUE);
CREATE POLICY "Store owners can manage products" ON products FOR ALL
  USING (auth.uid() = (SELECT owner_id FROM stores WHERE id = store_id));

-- ORDERS
CREATE POLICY "Buyers can view own orders" ON orders FOR SELECT
  USING (auth.uid() = buyer_id);
CREATE POLICY "Sellers can view their store orders" ON orders FOR SELECT
  USING (auth.uid() = (SELECT owner_id FROM stores WHERE id = store_id));
CREATE POLICY "Buyers can create orders" ON orders FOR INSERT
  WITH CHECK (auth.uid() = buyer_id);
CREATE POLICY "Sellers can update order status" ON orders FOR UPDATE
  USING (auth.uid() = (SELECT owner_id FROM stores WHERE id = store_id));

-- ORDER ITEMS
CREATE POLICY "Order participants can view items" ON order_items FOR SELECT
  USING (
    auth.uid() = (SELECT buyer_id FROM orders WHERE id = order_id) OR
    auth.uid() = (SELECT owner_id FROM stores WHERE id = (SELECT store_id FROM orders WHERE id = order_id))
  );
CREATE POLICY "Buyers can create order items" ON order_items FOR INSERT
  WITH CHECK (auth.uid() = (SELECT buyer_id FROM orders WHERE id = order_id));

-- PAYMENT PROOFS
CREATE POLICY "Buyers can submit payment proofs" ON payment_proofs FOR INSERT
  WITH CHECK (auth.uid() = buyer_id);
CREATE POLICY "Order participants can view payment proofs" ON payment_proofs FOR SELECT
  USING (
    auth.uid() = buyer_id OR
    auth.uid() = (SELECT owner_id FROM stores WHERE id = (SELECT store_id FROM orders WHERE id = order_id))
  );

-- CONVERSATIONS
CREATE POLICY "Participants can view their conversations" ON conversations FOR SELECT
  USING (auth.uid() = buyer_id OR auth.uid() = seller_id);
CREATE POLICY "Buyers can start conversations" ON conversations FOR INSERT
  WITH CHECK (auth.uid() = buyer_id);

-- MESSAGES
CREATE POLICY "Participants can view messages" ON messages FOR SELECT
  USING (auth.uid() = (SELECT buyer_id FROM conversations WHERE id = conversation_id)
      OR auth.uid() = (SELECT seller_id FROM conversations WHERE id = conversation_id));
CREATE POLICY "Participants can send messages" ON messages FOR INSERT
  WITH CHECK (auth.uid() = sender_id AND (
    auth.uid() = (SELECT buyer_id FROM conversations WHERE id = conversation_id) OR
    auth.uid() = (SELECT seller_id FROM conversations WHERE id = conversation_id)
  ));
CREATE POLICY "Recipients can mark messages read" ON messages FOR UPDATE
  USING (auth.uid() != sender_id);

-- NOTIFICATIONS
CREATE POLICY "Users can view own notifications" ON notifications FOR SELECT
  USING (auth.uid() = user_id);
CREATE POLICY "Users can mark own notifications read" ON notifications FOR UPDATE
  USING (auth.uid() = user_id);

-- WISHLISTS
CREATE POLICY "Users can manage own wishlist" ON wishlists FOR ALL
  USING (auth.uid() = user_id);
CREATE POLICY "Anyone can view wishlist count" ON wishlists FOR SELECT USING (TRUE);

-- REVIEWS
CREATE POLICY "Anyone can view reviews" ON reviews FOR SELECT USING (TRUE);
CREATE POLICY "Buyers can create reviews for delivered orders" ON reviews FOR INSERT
  WITH CHECK (
    auth.uid() = reviewer_id AND
    EXISTS (
      SELECT 1 FROM orders WHERE id = order_id AND buyer_id = auth.uid() AND status = 'delivered'
    )
  );

-- ============================================================
-- REALTIME (enable for chat & order updates)
-- ============================================================
ALTER PUBLICATION supabase_realtime ADD TABLE messages;
ALTER PUBLICATION supabase_realtime ADD TABLE conversations;
ALTER PUBLICATION supabase_realtime ADD TABLE orders;
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
