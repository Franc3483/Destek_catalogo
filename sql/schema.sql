-- ============================================================================
-- Esquema para Supabase (Postgres)
-- Ejecutar en el SQL Editor de Supabase
-- ============================================================================

-- Extensión para UUID (ya disponible por defecto en Supabase)
-- create extension if not exists pgcrypto;

-- Tabla de categorías
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  sort_order integer default 0,
  created_at timestamptz default now()
);

-- Tabla de productos
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  title text not null,
  slug text unique not null,
  short_description text,
  price_ref numeric(12,2),
  currency text default 'MXN',
  image_url text,
  image_url_2 text,
  affiliate_url text not null default '',
  store_name text,
  contact_email text,
  badge_text text,
  is_featured boolean default false,
  is_active boolean default true,
  sort_order integer default 0,
  clicks_count bigint default 0,
  updated_at timestamptz default now(),
  created_at timestamptz default now()
);

-- Tabla de eventos de clic (analítica ligera)
create table if not exists public.click_events (
  id bigserial primary key,
  product_id uuid references public.products(id) on delete cascade,
  clicked_at timestamptz default now(),
  referer text,
  country text,
  region text,
  city text
);

-- Índices para consultas frecuentes
create index if not exists idx_products_category_id on public.products(category_id);
create index if not exists idx_products_slug on public.products(slug);
create index if not exists idx_products_is_active on public.products(is_active);
create index if not exists idx_products_sort_order on public.products(sort_order);
create index if not exists idx_click_events_product_id on public.click_events(product_id);
create index if not exists idx_click_events_clicked_at on public.click_events(clicked_at);

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================

alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.click_events enable row level security;

-- Permisos base del rol anónimo. RLS filtra *qué filas* puede ver cada rol,
-- pero el rol necesita tener el privilegio de la tabla para que la política
-- se pueda aplicar. Sin estos GRANT, la API responde:
-- "permission denied for table categories" (401).
grant usage on schema public to anon, authenticated;
grant select on public.categories to anon, authenticated;
grant select on public.products to anon, authenticated;
grant insert, update, delete on public.categories to authenticated, service_role;
grant insert, update, delete on public.products to authenticated, service_role;
grant insert on public.click_events to authenticated, service_role;
grant usage, select, update on all sequences in schema public to authenticated, service_role;
grant all on all tables in schema public to service_role;
alter default privileges in schema public grant all on tables to service_role;

-- Lectura pública: todas las categorías
drop policy if exists "Public categories are viewable by everyone" on public.categories;
create policy "Public categories are viewable by everyone"
  on public.categories
  for select
  to anon, authenticated
  using (true);

-- Lectura pública: solo productos activos
drop policy if exists "Public active products are viewable by everyone" on public.products;
create policy "Public active products are viewable by everyone"
  on public.products
  for select
  to anon, authenticated
  using (is_active = true);

-- No hay políticas de escritura pública. Todas las mutaciones se hacen desde
-- el servidor con service_role (SUPABASE_SERVICE_ROLE_KEY) tras validar la
-- sesión de administrador. Nunca exponer SUPABASE_SERVICE_ROLE_KEY al cliente.

-- Click events: sin acceso público directo (el servidor las inserta vía service_role)
drop policy if exists "No public access to click_events" on public.click_events;
create policy "No public access to click_events"
  on public.click_events
  for all
  to anon, authenticated
  using (false);

-- Tabla de solicitudes de pedido / cotización (vendedores independientes)
create table if not exists public.order_requests (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete set null,
  product_title text not null,
  product_price_ref numeric(12,2),
  currency text default 'MXN',
  seller_store text,
  seller_email text,
  customer_name text not null,
  customer_email text,
  customer_phone text,
  quantity integer not null default 1 check (quantity >= 1),
  shipping_zone text,
  notes text,
  status text not null default 'pending'
    check (status in ('pending', 'contacted', 'quoted', 'completed', 'cancelled')),
  quote_notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists idx_order_requests_status on public.order_requests(status);
create index if not exists idx_order_requests_created_at on public.order_requests(created_at desc);
create index if not exists idx_order_requests_product_id on public.order_requests(product_id);

alter table public.order_requests enable row level security;
grant all on public.order_requests to service_role;

drop policy if exists "No public access to order_requests" on public.order_requests;
create policy "No public access to order_requests"
  on public.order_requests
  for all
  to anon, authenticated
  using (false);

-- ============================================================================
-- Función RPC para incrementar clics de forma atómica
-- ============================================================================

create or replace function public.increment_product_clicks(p_product_id uuid)
returns void
language plpgsql
security definer
as $$
begin
  update public.products
  set clicks_count = clicks_count + 1
  where id = p_product_id;
end;
$$;

-- Solo el servidor (service_role) y usuarios autenticados pueden invocar la RPC.
-- No se concede a "anon": la función es SECURITY DEFINER y, de lo contrario,
-- cualquier visitante podría inflar el contador de clics de cualquier producto.
-- OJO: PostgreSQL concede EXECUTE a PUBLIC por defecto en toda función creada,
-- y el rol "anon" hereda ese privilegio. Por eso hay que revocar de "public"
-- (revocar solo de "anon" NO basta: la prueba devolvía HTTP 204 al invocarla).
revoke execute on function public.increment_product_clicks(uuid) from public;
grant execute on function public.increment_product_clicks(uuid) to authenticated, service_role;

-- ============================================================================
-- Trigger para mantener updated_at actualizado en productos
-- ============================================================================

create or replace function public.update_updated_at_column()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists update_products_updated_at on public.products;
create trigger update_products_updated_at
before update on public.products
for each row
execute function public.update_updated_at_column();