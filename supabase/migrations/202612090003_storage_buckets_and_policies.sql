-- Stage 7 Migration 0003: Separate Storage Buckets & Private Customer Media Policies

-- 1. Public catalog buckets (read-only for shoppers; admin-only writes)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('product-images', 'product-images', true, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']),
  ('product-models', 'product-models', true, 26214400, array['model/gltf-binary', 'model/gltf+json', 'application/octet-stream'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- 2. Private customer buckets (public = false; signed URLs required for authorised access)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('customer-uploads-private', 'customer-uploads-private', false, 10485760, array['image/jpeg', 'image/png', 'image/webp']),
  ('customer-designs-private', 'customer-designs-private', false, 20971520, array['image/png', 'application/json'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- Public Catalog Bucket Policies
create policy catalog_storage_public_read on storage.objects
  for select to anon, authenticated
  using (bucket_id in ('product-images', 'product-models'));

create policy catalog_storage_admin_insert on storage.objects
  for insert to authenticated
  with check (bucket_id in ('product-images', 'product-models') and (select private.is_admin()));

create policy catalog_storage_admin_update on storage.objects
  for update to authenticated
  using (bucket_id in ('product-images', 'product-models') and (select private.is_admin()))
  with check (bucket_id in ('product-images', 'product-models') and (select private.is_admin()));

create policy catalog_storage_admin_delete on storage.objects
  for delete to authenticated
  using (bucket_id in ('product-images', 'product-models') and (select private.is_admin()));

-- Private Customer Buckets: scoped strictly to owner folder (<auth.uid()>/...) or active admin
create policy customer_private_storage_select on storage.objects
  for select to authenticated
  using (
    bucket_id in ('customer-uploads-private', 'customer-designs-private')
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or (select private.is_admin())
    )
  );

create policy customer_private_storage_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id in ('customer-uploads-private', 'customer-designs-private')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy customer_private_storage_update on storage.objects
  for update to authenticated
  using (
    bucket_id in ('customer-uploads-private', 'customer-designs-private')
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or (select private.is_admin())
    )
  )
  with check (
    bucket_id in ('customer-uploads-private', 'customer-designs-private')
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or (select private.is_admin())
    )
  );

create policy customer_private_storage_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id in ('customer-uploads-private', 'customer-designs-private')
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or (select private.is_admin())
    )
  );
