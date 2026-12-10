-- Stage 7 Migration 0001: Core Doodle Gift House PostgreSQL Schema (10 Tables)
-- Compatible with PostgreSQL 15+ / Supabase

create extension if not exists pgcrypto;

-- Private schema for internal security helpers (never exposed via PostgREST Data API)
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- 1. categories
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null unique,
  division text not null check (division in ('finished', 'blank')),
  description text not null default '',
  model_preset text not null default 'giftbox' check (model_preset in ('mug', 'cushion', 'tumbler', 'plaque', 'giftbox')),
  accent_hex text not null default '#c5a059',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists categories_division_idx on public.categories (division, sort_order);

-- 2. products
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  sku text not null unique,
  name text not null,
  division text not null check (division in ('finished', 'blank')),
  category_id uuid references public.categories (id) on delete set null,
  category_name text not null,
  product_type text not null,
  description text not null default '',
  material text,
  dimensions text,
  weight_grams integer check (weight_grams is null or weight_grams >= 0),
  capacity text,
  colour text,
  available_sizes text[] not null default '{}',
  specifications jsonb not null default '{}'::jsonb,
  retail_price_inr numeric(12, 2) check (retail_price_inr is null or retail_price_inr >= 0),
  wholesale_price_inr numeric(12, 2) check (wholesale_price_inr is null or wholesale_price_inr >= 0),
  min_order_qty integer not null default 1 check (min_order_qty >= 1),
  moq_note text,
  stock_count integer check (stock_count is null or stock_count >= 0),
  stock_status text not null default 'in_stock' check (stock_status in ('in_stock', 'out_of_stock', 'made_to_order')),
  is_available boolean not null default true,
  customisation_available boolean not null default false,
  customisation_config jsonb not null default '{}'::jsonb,
  customisation_note text not null default '',
  production_time text not null default 'Pending confirmation',
  delivery_info text not null default 'Pan-India courier dispatch',
  model_preset text not null default 'giftbox' check (model_preset in ('mug', 'cushion', 'tumbler', 'plaque', 'giftbox')),
  accent_hex text not null default '#c5a059',
  verification_status text not null default 'verified_supplier' check (verification_status in ('verified_supplier', 'derived_template', 'imported_custom')),
  source_handle text,
  tags text[] not null default '{}',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists products_division_category_idx on public.products (division, category_name);
create index if not exists products_category_id_idx on public.products (category_id);
create index if not exists products_available_idx on public.products (is_available, stock_status);

-- 3. product_variants
create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  external_variant_id text,
  title text not null,
  sku text,
  price_inr numeric(12, 2) check (price_inr is null or price_inr >= 0),
  compare_at_inr numeric(12, 2) check (compare_at_inr is null or compare_at_inr >= 0),
  stock_count integer check (stock_count is null or stock_count >= 0),
  available boolean not null default true,
  weight_grams integer check (weight_grams is null or weight_grams >= 0),
  options text[] not null default '{}',
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists product_variants_product_id_idx on public.product_variants (product_id, sort_order);

-- 4. product_images
create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  storage_bucket text not null default 'product-images',
  storage_path text not null,
  image_url text,
  alt_text text not null default '',
  angle_label text not null default 'Front Studio View',
  is_primary boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists product_images_product_id_idx on public.product_images (product_id, sort_order);

-- 5. product_models
create table if not exists public.product_models (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products (id) on delete cascade,
  model_type text not null check (model_type in ('mug', 'bottle', 'mobile-case', 'photo-frame', 'cushion', 'keychain', 'tshirt', 'led-lamp')),
  storage_bucket text not null default 'product-models',
  storage_path text not null,
  model_url text not null,
  uv_notes text not null default 'printable_surface mesh node mapped [0..1]',
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists product_models_product_id_idx on public.product_models (product_id);
create index if not exists product_models_type_idx on public.product_models (model_type);

-- 6. customer_profiles
create table if not exists public.customer_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  phone text,
  email text,
  business_name text,
  gst_number text,
  default_shipping_address jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 7. custom_designs
create table if not exists public.custom_designs (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references auth.users (id) on delete set null,
  product_id uuid references public.products (id) on delete set null,
  product_slug text not null,
  editor_type text not null check (editor_type in ('mug', 'bottle', 'mobile-case', 'photo-frame', 'cushion', 'keychain', 'tshirt', 'led-lamp')),
  original_file_name text,
  original_storage_bucket text not null default 'customer-uploads-private',
  original_storage_path text,
  final_storage_bucket text not null default 'customer-designs-private',
  final_storage_path text,
  print_width integer not null check (print_width > 0),
  print_height integer not null check (print_height > 0),
  design_config jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists custom_designs_customer_id_idx on public.custom_designs (customer_id);
create index if not exists custom_designs_product_id_idx on public.custom_designs (product_id);

-- 8. customer_orders
create table if not exists public.customer_orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  customer_id uuid references auth.users (id) on delete set null,
  customer_name text not null,
  customer_phone text not null,
  customer_email text,
  order_channel text not null default 'whatsapp' check (order_channel in ('whatsapp', 'online_future')),
  status text not null default 'pending_whatsapp' check (status in ('pending_whatsapp', 'confirmed', 'in_production', 'dispatched', 'completed', 'cancelled')),
  subtotal_inr numeric(12, 2) not null default 0 check (subtotal_inr >= 0),
  has_quote_items boolean not null default false,
  customer_note text,
  shipping_address jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists customer_orders_customer_id_idx on public.customer_orders (customer_id, created_at desc);
create index if not exists customer_orders_status_idx on public.customer_orders (status, created_at desc);

-- 9. order_items
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.customer_orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  variant_id uuid references public.product_variants (id) on delete set null,
  custom_design_id uuid references public.custom_designs (id) on delete set null,
  product_slug text not null,
  product_name text not null,
  variant_title text,
  quantity integer not null check (quantity > 0),
  unit_price_inr numeric(12, 2) check (unit_price_inr is null or unit_price_inr >= 0),
  line_total_inr numeric(12, 2) check (line_total_inr is null or line_total_inr >= 0),
  custom_note text,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists order_items_order_id_idx on public.order_items (order_id);
create index if not exists order_items_product_id_idx on public.order_items (product_id);

-- 10. admin_users
create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  email text not null unique,
  role text not null default 'catalog_manager' check (role in ('super_admin', 'catalog_manager', 'order_manager')),
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists admin_users_user_id_active_idx on public.admin_users (user_id) where is_active = true;

-- Triggers for updated_at
drop trigger if exists trg_categories_updated_at on public.categories;
create trigger trg_categories_updated_at before update on public.categories for each row execute function private.set_updated_at();

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at before update on public.products for each row execute function private.set_updated_at();

drop trigger if exists trg_customer_profiles_updated_at on public.customer_profiles;
create trigger trg_customer_profiles_updated_at before update on public.customer_profiles for each row execute function private.set_updated_at();

drop trigger if exists trg_custom_designs_updated_at on public.custom_designs;
create trigger trg_custom_designs_updated_at before update on public.custom_designs for each row execute function private.set_updated_at();

drop trigger if exists trg_customer_orders_updated_at on public.customer_orders;
create trigger trg_customer_orders_updated_at before update on public.customer_orders for each row execute function private.set_updated_at();

drop trigger if exists trg_admin_users_updated_at on public.admin_users;
create trigger trg_admin_users_updated_at before update on public.admin_users for each row execute function private.set_updated_at();
