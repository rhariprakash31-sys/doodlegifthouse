-- Fix anon SELECT policies so anonymous storefront reads never evaluate private.is_admin()
-- while authenticated users and admins retain full admin-override SELECT visibility.

alter policy categories_public_read on public.categories to authenticated;
create policy categories_anon_read on public.categories
  for select to anon
  using (is_active = true);

alter policy products_public_read on public.products to authenticated;
create policy products_anon_read on public.products
  for select to anon
  using (is_available = true);

alter policy product_models_public_read on public.product_models to authenticated;
create policy product_models_anon_read on public.product_models
  for select to anon
  using (is_active = true);
