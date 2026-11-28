-- ============================================================
-- NOOR MENSWEAR – Complete Supabase Schema
-- Run this entire file in Supabase SQL Editor
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- 1. PROFILES (extends auth.users)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email       TEXT UNIQUE NOT NULL,
  full_name   TEXT,
  phone       TEXT,
  avatar_url  TEXT,
  role        TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('admin', 'customer')),
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Auto-create profile on new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email)
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- 2. CATEGORIES
-- ============================================================
CREATE TABLE IF NOT EXISTS public.categories (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name        TEXT NOT NULL,
  slug        TEXT UNIQUE NOT NULL,
  description TEXT,
  image_url   TEXT,
  is_active   BOOLEAN DEFAULT TRUE,
  sort_order  INTEGER DEFAULT 0,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 3. PRODUCTS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.products (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name            TEXT NOT NULL,
  slug            TEXT UNIQUE NOT NULL,
  description     TEXT,
  sku             TEXT UNIQUE,
  category_id     UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  price           NUMERIC(10,2) NOT NULL DEFAULT 0,
  discount_price  NUMERIC(10,2),
  stock_quantity  INTEGER NOT NULL DEFAULT 0,
  sizes           TEXT[] DEFAULT '{}',
  colors          TEXT[] DEFAULT '{}',
  status          TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'draft')),
  is_featured     BOOLEAN DEFAULT FALSE,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 4. PRODUCT IMAGES
-- ============================================================
CREATE TABLE IF NOT EXISTS public.product_images (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id  UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  url         TEXT NOT NULL,
  alt_text    TEXT,
  sort_order  INTEGER DEFAULT 0,
  is_primary  BOOLEAN DEFAULT FALSE,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 5. PRODUCT VARIANTS (size + color combos)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.product_variants (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id  UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  size        TEXT,
  color       TEXT,
  stock       INTEGER NOT NULL DEFAULT 0,
  sku         TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 6. INVENTORY HISTORY
-- ============================================================
CREATE TABLE IF NOT EXISTS public.inventory_history (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id   UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  change_type  TEXT NOT NULL CHECK (change_type IN ('add', 'remove', 'adjust', 'sale', 'return')),
  quantity     INTEGER NOT NULL,
  note         TEXT,
  changed_by   UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 7. COUPONS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.coupons (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code            TEXT UNIQUE NOT NULL,
  description     TEXT,
  discount_type   TEXT NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
  discount_value  NUMERIC(10,2) NOT NULL,
  min_order_value NUMERIC(10,2) DEFAULT 0,
  usage_limit     INTEGER,
  used_count      INTEGER DEFAULT 0,
  expires_at      TIMESTAMPTZ,
  is_active       BOOLEAN DEFAULT TRUE,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 8. ORDERS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.orders (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_number     TEXT UNIQUE NOT NULL,
  customer_id      UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  status           TEXT NOT NULL DEFAULT 'pending'
                   CHECK (status IN ('pending','confirmed','processing','shipped','delivered','cancelled')),
  subtotal         NUMERIC(10,2) NOT NULL DEFAULT 0,
  discount_amount  NUMERIC(10,2) DEFAULT 0,
  shipping_amount  NUMERIC(10,2) DEFAULT 0,
  total_amount     NUMERIC(10,2) NOT NULL DEFAULT 0,
  coupon_id        UUID REFERENCES public.coupons(id) ON DELETE SET NULL,
  -- Delivery address (stored flat for history)
  shipping_name    TEXT,
  shipping_phone   TEXT,
  shipping_address TEXT,
  shipping_city    TEXT,
  shipping_state   TEXT,
  shipping_zip     TEXT,
  shipping_country TEXT DEFAULT 'Pakistan',
  notes            TEXT,
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  updated_at       TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 9. ORDER ITEMS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.order_items (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id    UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id  UUID REFERENCES public.products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  size        TEXT,
  color       TEXT,
  quantity    INTEGER NOT NULL DEFAULT 1,
  unit_price  NUMERIC(10,2) NOT NULL,
  total_price NUMERIC(10,2) NOT NULL,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 10. PAYMENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.payments (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id         UUID UNIQUE NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  payment_method   TEXT DEFAULT 'cash_on_delivery',
  payment_status   TEXT NOT NULL DEFAULT 'pending'
                   CHECK (payment_status IN ('pending','paid','failed','refunded')),
  transaction_id   TEXT,
  amount           NUMERIC(10,2) NOT NULL,
  paid_at          TIMESTAMPTZ,
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  updated_at       TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- AUTO-GENERATE ORDER NUMBER
-- ============================================================
CREATE OR REPLACE FUNCTION generate_order_number()
RETURNS TEXT LANGUAGE plpgsql AS $$
DECLARE
  v_num TEXT;
BEGIN
  v_num := 'NR-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' ||
           LPAD(FLOOR(RANDOM() * 9000 + 1000)::TEXT, 4, '0');
  RETURN v_num;
END;
$$;

CREATE OR REPLACE FUNCTION set_order_number()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.order_number IS NULL OR NEW.order_number = '' THEN
    NEW.order_number := generate_order_number();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_set_order_number ON public.orders;
CREATE TRIGGER trg_set_order_number
  BEFORE INSERT ON public.orders
  FOR EACH ROW EXECUTE FUNCTION set_order_number();

-- ============================================================
-- AUTO-UPDATE updated_at
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at    ON public.profiles;
DROP TRIGGER IF EXISTS trg_categories_updated_at  ON public.categories;
DROP TRIGGER IF EXISTS trg_products_updated_at    ON public.products;
DROP TRIGGER IF EXISTS trg_variants_updated_at    ON public.product_variants;
DROP TRIGGER IF EXISTS trg_coupons_updated_at     ON public.coupons;
DROP TRIGGER IF EXISTS trg_orders_updated_at      ON public.orders;
DROP TRIGGER IF EXISTS trg_payments_updated_at    ON public.payments;

CREATE TRIGGER trg_profiles_updated_at    BEFORE UPDATE ON public.profiles    FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_categories_updated_at  BEFORE UPDATE ON public.categories  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_products_updated_at    BEFORE UPDATE ON public.products    FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_variants_updated_at    BEFORE UPDATE ON public.product_variants FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_coupons_updated_at     BEFORE UPDATE ON public.coupons     FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_orders_updated_at      BEFORE UPDATE ON public.orders      FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_payments_updated_at    BEFORE UPDATE ON public.payments    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- INDEXES for performance
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_products_category    ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_status      ON public.products(status);
CREATE INDEX IF NOT EXISTS idx_products_featured    ON public.products(is_featured);
CREATE INDEX IF NOT EXISTS idx_product_images_pid   ON public.product_images(product_id);
CREATE INDEX IF NOT EXISTS idx_variants_pid         ON public.product_variants(product_id);
CREATE INDEX IF NOT EXISTS idx_inv_history_pid      ON public.inventory_history(product_id);
CREATE INDEX IF NOT EXISTS idx_orders_customer      ON public.orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_status        ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created       ON public.orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_items_order    ON public.order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product  ON public.order_items(product_id);
CREATE INDEX IF NOT EXISTS idx_payments_order       ON public.payments(order_id);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
ALTER TABLE public.profiles          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments          ENABLE ROW LEVEL SECURITY;

-- Helper: is current user an admin?
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN LANGUAGE sql SECURITY DEFINER AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- ---- DROP existing policies first (safe re-run) ----
DROP POLICY IF EXISTS "Users can view own profile"          ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile"        ON public.profiles;
DROP POLICY IF EXISTS "Admins can view all profiles"        ON public.profiles;
DROP POLICY IF EXISTS "Admins can update all profiles"      ON public.profiles;
DROP POLICY IF EXISTS "Public can view active categories"   ON public.categories;
DROP POLICY IF EXISTS "Admins manage categories"            ON public.categories;
DROP POLICY IF EXISTS "Public can view active products"     ON public.products;
DROP POLICY IF EXISTS "Admins manage products"              ON public.products;
DROP POLICY IF EXISTS "Public can view product images"      ON public.product_images;
DROP POLICY IF EXISTS "Admins manage product images"        ON public.product_images;
DROP POLICY IF EXISTS "Public can view variants"            ON public.product_variants;
DROP POLICY IF EXISTS "Admins manage variants"              ON public.product_variants;
DROP POLICY IF EXISTS "Admins manage inventory history"     ON public.inventory_history;
DROP POLICY IF EXISTS "Admins manage coupons"               ON public.coupons;
DROP POLICY IF EXISTS "Customers can view active coupons"   ON public.coupons;
DROP POLICY IF EXISTS "Customers see own orders"            ON public.orders;
DROP POLICY IF EXISTS "Customers create orders"             ON public.orders;
DROP POLICY IF EXISTS "Admins manage all orders"            ON public.orders;
DROP POLICY IF EXISTS "Customers see own order items"       ON public.order_items;
DROP POLICY IF EXISTS "Admins manage order items"           ON public.order_items;
DROP POLICY IF EXISTS "Customers see own payments"          ON public.payments;
DROP POLICY IF EXISTS "Admins manage payments"              ON public.payments;

-- ---- PROFILES ----
CREATE POLICY "Users can view own profile"     ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile"   ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Admins can view all profiles"   ON public.profiles FOR SELECT USING (public.is_admin());
CREATE POLICY "Admins can update all profiles" ON public.profiles FOR UPDATE USING (public.is_admin());

-- ---- CATEGORIES ----
CREATE POLICY "Public can view active categories" ON public.categories FOR SELECT USING (is_active = TRUE OR public.is_admin());
CREATE POLICY "Admins manage categories"          ON public.categories FOR ALL    USING (public.is_admin());

-- ---- PRODUCTS ----
CREATE POLICY "Public can view active products"   ON public.products FOR SELECT USING (status = 'active' OR public.is_admin());
CREATE POLICY "Admins manage products"            ON public.products FOR ALL    USING (public.is_admin());

-- ---- PRODUCT IMAGES ----
CREATE POLICY "Public can view product images"    ON public.product_images FOR SELECT USING (TRUE);
CREATE POLICY "Admins manage product images"      ON public.product_images FOR ALL USING (public.is_admin());

-- ---- PRODUCT VARIANTS ----
CREATE POLICY "Public can view variants"          ON public.product_variants FOR SELECT USING (TRUE);
CREATE POLICY "Admins manage variants"            ON public.product_variants FOR ALL USING (public.is_admin());

-- ---- INVENTORY HISTORY ----
CREATE POLICY "Admins manage inventory history"   ON public.inventory_history FOR ALL USING (public.is_admin());

-- ---- COUPONS ----
CREATE POLICY "Admins manage coupons"             ON public.coupons FOR ALL USING (public.is_admin());
CREATE POLICY "Customers can view active coupons" ON public.coupons FOR SELECT USING (is_active = TRUE AND (expires_at IS NULL OR expires_at > NOW()));

-- ---- ORDERS ----
CREATE POLICY "Customers see own orders"          ON public.orders FOR SELECT USING (auth.uid() = customer_id);
CREATE POLICY "Customers create orders"           ON public.orders FOR INSERT WITH CHECK (auth.uid() = customer_id);
CREATE POLICY "Admins manage all orders"          ON public.orders FOR ALL USING (public.is_admin());

-- ---- ORDER ITEMS ----
CREATE POLICY "Customers see own order items"     ON public.order_items FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.customer_id = auth.uid()));
CREATE POLICY "Admins manage order items"         ON public.order_items FOR ALL USING (public.is_admin());

-- ---- PAYMENTS ----
CREATE POLICY "Customers see own payments"        ON public.payments FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.customer_id = auth.uid()));
CREATE POLICY "Admins manage payments"            ON public.payments FOR ALL USING (public.is_admin());

-- ============================================================
-- STORAGE BUCKET for product images
-- ============================================================
-- Run these in Supabase Dashboard > Storage > New Bucket
-- OR uncomment if using service role:
--
-- INSERT INTO storage.buckets (id, name, public) VALUES ('product-images', 'product-images', true)
-- ON CONFLICT DO NOTHING;
--
-- CREATE POLICY "Public read product images"
--   ON storage.objects FOR SELECT USING (bucket_id = 'product-images');
-- CREATE POLICY "Admins upload product images"
--   ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'product-images' AND public.is_admin());
-- CREATE POLICY "Admins delete product images"
--   ON storage.objects FOR DELETE USING (bucket_id = 'product-images' AND public.is_admin());

-- ============================================================
-- SEED: Default categories for NOOR Menswear
-- ============================================================
INSERT INTO public.categories (name, slug, description, is_active, sort_order) VALUES
  ('Shirts',      'shirts',      'Premium men''s shirts',           TRUE, 1),
  ('Trousers',    'trousers',    'Tailored men''s trousers',         TRUE, 2),
  ('Waistcoats',  'waistcoats',  'Elegant waistcoats',               TRUE, 3),
  ('Sherwanis',   'sherwanis',   'Traditional sherwanis',            TRUE, 4),
  ('Suits',       'suits',       'Premium men''s suits',             TRUE, 5),
  ('Accessories', 'accessories', 'Men''s accessories',               TRUE, 6)
ON CONFLICT (slug) DO NOTHING;

-- ============================================================
-- DONE ✓
-- After running this:
-- 1. Go to Storage → create bucket "product-images" (public)
-- 2. Create your admin user via Supabase Auth → Users → Invite user
-- 3. Then run: UPDATE public.profiles SET role = 'admin' WHERE email = 'your@email.com';
-- ============================================================
