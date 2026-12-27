-- ============================================================================
-- Políticas RLS del administrador autorizado
-- ---------------------------------------------------------------------------
-- El panel de administración escribe usando la sesión del usuario (clave anon +
-- cookies), no la service role key. Por eso necesita políticas que permitan
-- insertar, actualizar y borrar.
--
-- SOLO el correo administrador puede escribir. La comparación no distingue
-- mayúsculas y usa el claim `email` del JWT de Supabase Auth.
--
-- Este script es idempotente: se puede ejecutar varias veces.
-- Si cambias el correo administrador, actualiza también DEFAULT_ADMIN_EMAIL en
-- lib/admin-config.ts y este archivo.
-- ============================================================================

-- ------------------------------ Productos ---------------------------------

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

-- ----------------------------- Categorías ---------------------------------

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

-- ---------------------------- Eventos de clic ------------------------------

drop policy if exists "Admin can insert click events" on public.click_events;
create policy "Admin can insert click events" on public.click_events
  for insert to authenticated
  with check (lower(auth.jwt() ->> 'email') = 'franc3483ofi@gmail.com');