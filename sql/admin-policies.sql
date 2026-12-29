-- ============================================================================
-- Permisos y políticas RLS del administrador autorizado
-- ---------------------------------------------------------------------------
-- IMPORTANTE: hacen falta las DOS cosas.
--   1) GRANT: el rol necesita el privilegio sobre la tabla (si no, Postgres
--      responde "permission denied for table categories").
--   2) CREATE POLICY: RLS decide qué filas puede tocar ese rol.
-- Sin los GRANT, las políticas no se llegan a evaluar.
--
-- El panel escribe con la sesión del usuario (clave anon + cookies), por eso
-- los permisos van al rol "authenticated". Solo el correo administrador puede
-- escribir; el resto de la lectura pública sigue igual.
--
-- Script idempotente: se puede ejecutar varias veces.
-- Si cambias el correo administrador, actualiza también DEFAULT_ADMIN_EMAIL
-- en lib/admin-config.ts y este archivo.
-- ============================================================================

-- ---------------------------- 1. Privilegios -------------------------------

grant usage on schema public to anon, authenticated, service_role;

-- Categorías
grant select on public.categories to anon, authenticated, service_role;
grant insert, update, delete on public.categories to authenticated, service_role;

-- Productos
grant select on public.products to anon, authenticated, service_role;
grant insert, update, delete on public.products to authenticated, service_role;

-- Eventos de clic (solo el administrador los inserta)
grant insert on public.click_events to authenticated, service_role;
grant usage, select, update on all sequences in schema public to authenticated, service_role;

-- service_role con privilegios completos sobre las tablas existentes y futuras
grant all on all tables in schema public to service_role;
alter default privileges in schema public grant all on tables to service_role;

-- --------------------------- 2. Políticas RLS ------------------------------

-- Productos: el administrador ve también los inactivos
drop policy if exists "Admin can select all products" on public.products;
create policy "Admin can select all products" on public.products
  for select to authenticated
  using (lower(auth.jwt() ->> 'email') = 'franc3483ofi@gmail.com');

drop policy if exists "Admin can insert products" on public.products;
create policy "Admin can insert products" on public.products
  for insert to authenticated
  with check (lower(auth.jwt() ->> 'email') = 'franc3483ofi@gmail.com');

drop policy if exists "Admin can update products" on public.products;
create policy "Admin can update products" on public.products
  for update to authenticated
  using (lower(auth.jwt() ->> 'email') = 'franc3483ofi@gmail.com')
  with check (lower(auth.jwt() ->> 'email') = 'franc3483ofi@gmail.com');

drop policy if exists "Admin can delete products" on public.products;
create policy "Admin can delete products" on public.products
  for delete to authenticated
  using (lower(auth.jwt() ->> 'email') = 'franc3483ofi@gmail.com');

-- Categorías
drop policy if exists "Admin can select all categories" on public.categories;
create policy "Admin can select all categories" on public.categories
  for select to authenticated
  using (lower(auth.jwt() ->> 'email') = 'franc3483ofi@gmail.com');

drop policy if exists "Admin can insert categories" on public.categories;
create policy "Admin can insert categories" on public.categories
  for insert to authenticated
  with check (lower(auth.jwt() ->> 'email') = 'franc3483ofi@gmail.com');

drop policy if exists "Admin can update categories" on public.categories;
create policy "Admin can update categories" on public.categories
  for update to authenticated
  using (lower(auth.jwt() ->> 'email') = 'franc3483ofi@gmail.com')
  with check (lower(auth.jwt() ->> 'email') = 'franc3483ofi@gmail.com');

drop policy if exists "Admin can delete categories" on public.categories;
create policy "Admin can delete categories" on public.categories
  for delete to authenticated
  using (lower(auth.jwt() ->> 'email') = 'franc3483ofi@gmail.com');

-- Eventos de clic: sin lectura pública; escritura solo del administrador
drop policy if exists "No public access to click_events" on public.click_events;
create policy "No public access to click_events" on public.click_events
  for select to anon, authenticated
  using (false);

drop policy if exists "Admin can insert click events" on public.click_events;
create policy "Admin can insert click events" on public.click_events
  for insert to authenticated
  with check (lower(auth.jwt() ->> 'email') = 'franc3483ofi@gmail.com');

-- --------------------------- 3. Verificación -------------------------------
-- Esta consulta debe devolverte filas. Compártela si algo sigue fallando.
select grantee, table_name, privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name in ('categories', 'products', 'click_events')
  and grantee in ('anon', 'authenticated', 'service_role')
order by table_name, grantee, privilege_type;