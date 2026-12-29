-- ============================================================================
-- Migración: Permitir una segunda imagen por producto (URL o imagen comprimida)
-- Ejecutar en el SQL Editor de Supabase (idempotente y no destructivo)
-- ============================================================================

alter table public.products
  add column if not exists image_url_2 text;

comment on column public.products.image_url_2 is
  'Segunda imagen opcional del producto (URL https:// o data URL comprimida en base64).';
