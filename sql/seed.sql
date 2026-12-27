-- ============================================================================
-- Carga inicial de categorías (idempotente: se puede ejecutar varias veces)
-- Ejecuta este archivo DESPUÉS de sql/schema.sql
-- ============================================================================

insert into public.categories (name, slug, sort_order) values
  ('Tecnología y Audio', 'tecnologia-audio', 1),
  ('Hogar y Cocina', 'hogar-cocina', 2),
  ('Belleza y Cuidado Personal', 'belleza-cuidado-personal', 3),
  ('Deportes y Fitness', 'deportes-fitness', 4),
  ('Oficina y Estudio', 'oficina-estudio', 5)
on conflict (slug) do nothing;

-- ============================================================================
-- Ejemplo de producto
-- ---------------------------------------------------------------------------
-- Reemplaza la URL por tu enlace real de afiliado de Mercado Libre.
-- IMPORTANTE: el enlace debe empezar con https:// y ser el enlace de afiliado
-- que te entrega Mercado Libre, de lo contrario no se contabilizará la visita.
-- ============================================================================

-- insert into public.products
--   (title, category_id, short_description, price_ref, currency, image_url,
--    affiliate_url, badge_text, is_featured, is_active, sort_order)
-- select
--   'Ejemplo de producto',
--   c.id,
--   'Descripción corta del producto.',
--   999.00,
--   'MXN',
--   'https://http2.mlstatic.com/.../imagen.jpg',
--   'https://mercadolibre.com.mx/sec/...',
--   'Oferta',
--   true,
--   true,
--   0
-- from public.categories c
-- where c.slug = 'tecnologia-audio'
-- on conflict (slug) do nothing;