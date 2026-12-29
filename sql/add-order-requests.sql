-- ============================================================================
-- Migración: Tabla de solicitudes de pedido / cotización (vendedores independientes)
-- Ejecutar en el SQL Editor de Supabase (idempotente y no destructivo)
-- ============================================================================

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

-- Solo el servidor (service_role) gestiona las solicitudes.
grant all on public.order_requests to service_role;

drop policy if exists "No public access to order_requests" on public.order_requests;
create policy "No public access to order_requests"
  on public.order_requests
  for all
  to anon, authenticated
  using (false);
