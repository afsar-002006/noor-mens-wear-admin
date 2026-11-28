-- ============================================================
-- NOOR MENSWEAR – Seed existing products into Supabase
-- Run this in Supabase SQL Editor AFTER the main schema
-- This seeds the existing hardcoded products from the customer website
-- ============================================================

-- Ensure categories exist first
INSERT INTO public.categories (name, slug, description, is_active, sort_order) VALUES
  ('Shirts',   'shirts',   'Premium men''s shirts',      TRUE, 1),
  ('T-Shirts', 't-shirts', 'Casual men''s t-shirts',     TRUE, 2),
  ('Jeans',    'jeans',    'Men''s denim jeans',          TRUE, 3),
  ('Pants',    'pants',    'Men''s trousers and pants',   TRUE, 4)
ON CONFLICT (slug) DO NOTHING;

-- Seed products
INSERT INTO public.products (name, slug, description, price, sizes, colors, status, is_featured, stock_quantity, category_id)
SELECT
  p.name, p.slug, p.description, p.price, p.sizes, p.colors, 'active', p.is_featured, 50,
  c.id
FROM (
  VALUES
    ('Hyperfab Striped Cotton Shirts',      'hyperfab-striped-cotton-shirts',
     'Premium cotton striped shirts by Hyperfab. Features vertical designer stripes, a modern spread collar, and exceptional wear comfort.',
     999,  ARRAY['M','L','XL'], ARRAY['Teal Stripe','Grey Stripe'], TRUE,  'shirts'),

    ('Hyperfab Pastel Striped Shirts',      'hyperfab-pastel-striped-shirts',
     'Premium cotton pastel orange and sandy-khaki striped designer shirts by Hyperfab.',
     999,  ARRAY['M','L','XL'], ARRAY['Orange Stripe','Khaki Stripe'], TRUE, 'shirts'),

    ('John Luther Viscose Patterned Shirts','john-luther-viscose-patterned-shirts',
     'Intricately detailed viscose patterned shirts by John Luther. Lightweight, soft drape fabric for hot summer evenings.',
     1199, ARRAY['M','L','XL'], ARRAY['Black Mandala','Olive Floral','White Mandala'], TRUE, 'shirts'),

    ('Vintage Graphic Tee',                 'vintage-graphic-tee',
     'Retro-inspired comfortable cotton graphic t-shirt with dynamic colors.',
     699,  ARRAY['M','L','XL'], ARRAY[]::TEXT[], FALSE, 't-shirts'),

    ('Distressed Light Wash Denim',         'distressed-light-wash-denim',
     'Modern light wash denim jeans with subtle distressing for a rugged streetwear style.',
     1899, ARRAY['30','32','34','36'], ARRAY[]::TEXT[], TRUE, 'jeans'),

    ('Slim Fit Indigo Jeans',               'slim-fit-indigo-jeans',
     'Deep indigo raw-look slim fit denim jeans. Offers exceptional stretch and structure.',
     1999, ARRAY['28','30','32','34','36'], ARRAY[]::TEXT[], FALSE, 'jeans'),

    ('Khaki Tailored Chinos',               'khaki-tailored-chinos',
     'Classic stretch cotton chino pants in sand khaki. Tailored fit for all-day comfort.',
     1599, ARRAY['30','32','34','36'], ARRAY[]::TEXT[], FALSE, 'pants'),

    ('Premium Lycra Polo Fit Pants',        'premium-lycra-polo-fit-pants',
     'Premium stretchable Lycra Polo Fit pants, available in a variety of classic colors.',
     1299, ARRAY['30','32','34','36'], ARRAY[]::TEXT[], TRUE, 'pants'),

    ('H&M Premium Mom Fit Jeans',           'hm-premium-mom-fit-jeans',
     'Classic high-waist mom fit denim jeans. Relaxed fit through the thighs with a tapered leg.',
     1499, ARRAY['28','30','32','34','36'], ARRAY[]::TEXT[], TRUE, 'jeans'),

    ('Black & White Tie-Dye Drop Shoulder Tee', 'black-white-tie-dye-drop-shoulder-tee',
     'Premium cotton drop shoulder t-shirt in a bold white and brown tie-dye print.',
     799,  ARRAY['S','M','L','XL'], ARRAY[]::TEXT[], TRUE, 't-shirts'),

    ('H&M Denim Banana Fit Jeans',          'hm-denim-banana-fit-jeans',
     'Vintage-inspired H&M banana fit wide-leg jeans. Curved silhouette with a relaxed loose fit.',
     1699, ARRAY['28','30','32','34'], ARRAY[]::TEXT[], TRUE, 'jeans')
) AS p(name, slug, description, price, sizes, colors, is_featured, cat_slug)
JOIN public.categories c ON c.slug = p.cat_slug
ON CONFLICT (slug) DO NOTHING;

-- ============================================================
-- DONE ✓  Products are now in Supabase!
-- The customer website will show these products from Supabase.
-- Use the NOOR Admin Dashboard to add/edit/delete products.
-- ============================================================
