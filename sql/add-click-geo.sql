-- ============================================================================
-- Migración: Guardar ubicación aproximada (país, región, ciudad) en click_events
-- Ejecutar en el SQL Editor de Supabase (idempotente y no destructivo)
-- ============================================================================

alter table public.click_events
  add column if not exists country text,
  add column if not exists region text,
  add column if not exists city text;

comment on column public.click_events.country is 'Código ISO de país enviado por Vercel (x-vercel-ip-country).';
comment on column public.click_events.region is 'Región/estado enviado por Vercel (x-vercel-ip-country-region).';
comment on column public.click_events.city is 'Ciudad aproximada enviada por Vercel (x-vercel-ip-city).';
