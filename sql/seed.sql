-- ============================================================================
-- Categorias del catálogo (idempotente: se puede ejecutar varias veces)
-- Ejecuta este archivo DESPUÉS de sql/schema.sql
-- ============================================================================

insert into public.categories (name, slug, sort_order) values
  ('Recomendaciones', 'recomendaciones', 1),
  ('Hogar, Muebles y Jardín', 'hogar-muebles-y-jardin', 2),
  ('Ropa, Bolsas y Calzado', 'ropa-bolsas-y-calzado', 3),
  ('Belleza y Cuidado Personal', 'belleza-y-cuidado-personal', 4),
  ('Deportes y Fitness', 'deportes-y-fitness', 5),
  ('Salud y Equipamiento Médico', 'salud-y-equipamiento-medico', 6),
  ('Cámaras y Accesorios', 'camaras-y-accesorios', 7),
  ('Recuerdos, Cotillón y Fiestas', 'recuerdos-cotillon-y-fiestas', 8),
  ('Electrodomésticos', 'electrodomesticos', 9),
  ('Herramientas', 'herramientas', 10),
  ('Arte, Papelería y Mercería', 'arte-papeleria-y-merceria', 11),
  ('Joyas y Relojes', 'joyas-y-relojes', 12),
  ('Celulares y Telefonía', 'celulares-y-telefonia', 13),
  ('Juegos y Juguetes', 'juegos-y-juguetes', 14),
  ('Computación', 'computacion', 15),
  ('Accesorios para Vehículos', 'accesorios-para-vehiculos', 16),
  ('Consolas y Videojuegos', 'consolas-y-videojuegos', 17),
  ('Agro', 'agro', 18),
  ('Instrumentos Musicales', 'instrumentos-musicales', 19),
  ('Libros, Revistas y Comics', 'libros-revistas-y-comics', 20),
  ('Electrónica, Audio y Video', 'electronica-audio-y-video', 21),
  ('Industrias y Oficinas', 'industrias-y-oficinas', 22),
  ('Bebés', 'bebes', 23),
  ('Mascotas', 'mascotas', 24),
  ('Construcción', 'construccion', 25),
  ('Alimentos y Bebidas', 'alimentos-y-bebidas', 26),
  ('Antigüedades y Colecciones', 'antiguedades-y-colecciones', 27),
  ('Servicios', 'servicios', 28)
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
-- where c.slug = 'recomendaciones'
-- on conflict (slug) do nothing;