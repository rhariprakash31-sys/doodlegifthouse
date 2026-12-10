-- Stage 7 Migration 0002: Row Level Security (RLS) & Access Control Policies
-- Follows Supabase security checklist:
-- - RLS enabled on all public tables
-- - Uses explicit TO anon / TO authenticated clauses (no deprecated auth.role())
-- - Wraps auth.uid() in scalar subqueries for query planner caching
-- - Admin check lives in unexposed private schema

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users au
    where au.user_id = (select auth.uid())
      and au.is_active = true
  );
$$;

revoke execute on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated;

-- Enable RLS across all 10 tables
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.product_images enable row level security;
alter table public.product_models enable row level security;
alter table public.customer_profiles enable row level security;
alter table public.custom_designs enable row level security;
alter table public.customer_orders enable row level security;
alter table public.order_items enable row level security;
alter table public.admin_users enable row level security;

-- 1. categories: Public read for active categories; Admin full write
create policy categories_public_read on public.categories
  for select to anon, authenticated
  using (is_active = true or (select private.is_admin()));

create policy categories_admin_insert on public.categories
  for insert to authenticated
  with check ((select private.is_admin()));

create policy categories_admin_update on public.categories
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy categories_admin_delete on public.categories
  for delete to authenticated
  using ((select private.is_admin()));

-- 2. products: Public read for available products; Admin full write
create policy products_public_read on public.products
  for select to anon, authenticated
  using (is_available = true or (select private.is_admin()));

create policy products_admin_insert on public.products
  for insert to authenticated
  with check ((select private.is_admin()));

create policy products_admin_update on public.products
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy products_admin_delete on public.products
  for delete to authenticated
  using ((select private.is_admin()));

-- 3. product_variants: Public read; Admin full write
create policy product_variants_public_read on public.product_variants
  for select to anon, authenticated
  using (true);

create policy product_variants_admin_insert on public.product_variants
  for insert to authenticated
  with check ((select private.is_admin()));

create policy product_variants_admin_update on public.product_variants
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy product_variants_admin_delete on public.product_variants
  for delete to authenticated
  using ((select private.is_admin()));

-- 4. product_images: Public read; Admin full write
create policy product_images_public_read on public.product_images
  for select to anon, authenticated
  using (true);

create policy product_images_admin_insert on public.product_images
  for insert to authenticated
  with check ((select private.is_admin()));

create policy product_images_admin_update on public.product_images
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy product_images_admin_delete on public.product_images
  for delete to authenticated
  using ((select private.is_admin()));

-- 5. product_models: Public read for active 3D models; Admin full write
create policy product_models_public_read on public.product_models
  for select to anon, authenticated
  using (is_active = true or (select private.is_admin()));

create policy product_models_admin_insert on public.product_models
  for insert to authenticated
  with check ((select private.is_admin()));

create policy product_models_admin_update on public.product_models
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy product_models_admin_delete on public.product_models
  for delete to authenticated
  using ((select private.is_admin()));

-- 6. customer_profiles: Strict owner-only read/write (plus admin read)
create policy customer_profiles_select on public.customer_profiles
  for select to authenticated
  using ((select auth.uid()) = id or (select private.is_admin()));

create policy customer_profiles_insert on public.customer_profiles
  for insert to authenticated
  with check ((select auth.uid()) = id);

create policy customer_profiles_update on public.customer_profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- 7. custom_designs: Strict owner-only access (plus admin review)
create policy custom_designs_select on public.custom_designs
  for select to authenticated
  using ((select auth.uid()) = customer_id or (select private.is_admin()));

create policy custom_designs_insert on public.custom_designs
  for insert to authenticated
  with check ((select auth.uid()) = customer_id);

create policy custom_designs_update on public.custom_designs
  for update to authenticated
  using ((select auth.uid()) = customer_id or (select private.is_admin()))
  with check ((select auth.uid()) = customer_id or (select private.is_admin()));

create policy custom_designs_delete on public.custom_designs
  for delete to authenticated
  using ((select auth.uid()) = customer_id or (select private.is_admin()));

-- 8. customer_orders: Owner & Admin read only; mutations strictly via RPC or Admin
create policy customer_orders_select on public.customer_orders
  for select to authenticated
  using ((select auth.uid()) = customer_id or (select private.is_admin()));

create policy customer_orders_admin_update on public.customer_orders
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy customer_orders_admin_delete on public.customer_orders
  for delete to authenticated
  using ((select private.is_admin()));

-- 9. order_items: Visible only if parent order is owned by user or Admin
create policy order_items_select on public.order_items
  for select to authenticated
  using (
    (select private.is_admin())
    or exists (
      select 1 from public.customer_orders o
      where o.id = order_id and o.customer_id = (select auth.uid())
    )
  );

create policy order_items_admin_update on public.order_items
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy order_items_admin_delete on public.order_items
  for delete to authenticated
  using ((select private.is_admin()));

-- 10. admin_users: User may read own admin row to verify admin status; mutations blocked for non-service roles
create policy admin_users_self_read on public.admin_users
  for select to authenticated
  using ((select auth.uid()) = user_id or (select private.is_admin()));

-- Explicit PostgREST Data API privileges
grant usage on schema public to anon, authenticated;
grant select on public.categories, public.products, public.product_variants, public.product_images, public.product_models to anon, authenticated;
grant insert, update, delete on public.categories, public.products, public.product_variants, public.product_images, public.product_models to authenticated;
grant select, insert, update on public.customer_profiles to authenticated;
grant select, insert, update, delete on public.custom_designs to authenticated;
grant select, update, delete on public.customer_orders, public.order_items to authenticated;
grant select on public.admin_users to authenticated;
