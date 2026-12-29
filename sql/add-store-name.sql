-- ============================================================================
-- Migración: Identificación de tienda / plataforma por producto
-- Ejecutar en el SQL Editor de Supabase (idempotente)
-- ============================================================================

alter table public.products
  add column if not exists store_name text;

comment on column public.products.store_name is
  'Nombre de la tienda o vendedor al que apunta affiliate_url (ej. Mercado Libre, Amazon, AliExpress, Vendedor independiente).';
