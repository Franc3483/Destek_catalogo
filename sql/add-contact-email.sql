-- ============================================================================
-- Migración: Correo de contacto para pedidos / disponibilidad (vendedor independiente)
-- Ejecutar en el SQL Editor de Supabase (idempotente y no destructivo)
-- ============================================================================

alter table public.products
  add column if not exists contact_email text;

comment on column public.products.contact_email is
  'Correo opcional para realizar pedidos o solicitar disponibilidad cuando el producto es de un vendedor independiente.';
