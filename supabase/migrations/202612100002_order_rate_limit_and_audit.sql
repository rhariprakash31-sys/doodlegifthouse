-- Security Hardening 0002: Server-side email syntax validation & order flood rate limiting

create or replace function public.create_validated_order(
  p_customer_name text,
  p_customer_phone text,
  p_customer_email text default null,
  p_customer_note text default null,
  p_items jsonb default '[]'::jsonb,
  p_shipping_address jsonb default '{}'::jsonb,
  p_ordering_method text default 'finished_gifts',
  p_configured_shipping_inr numeric default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_clean_name text;
  v_clean_phone text;
  v_clean_email text;
  v_clean_note text;
  v_addr_line text;
  v_city text;
  v_state text;
  v_pin text;
  v_recent_count integer := 0;
  v_order_id uuid;
  v_order_number text;
  v_subtotal numeric(12, 2) := 0;
  v_shipping numeric(12, 2) := null;
  v_total numeric(12, 2) := null;
  v_has_quote boolean := false;
  v_item jsonb;
  v_product public.products%ROWTYPE;
  v_variant public.product_variants%ROWTYPE;
  v_qty integer;
  v_unit_price numeric(12, 2);
  v_line_total numeric(12, 2);
  v_variant_title text;
  v_item_note text;
  v_design_id uuid;
  v_caller_uid uuid;
  v_method text;
begin
  v_caller_uid := (select auth.uid());
  v_clean_name := left(trim(coalesce(p_customer_name, '')), 120);
  v_clean_phone := left(regexp_replace(coalesce(p_customer_phone, ''), '[^0-9+]', '', 'g'), 20);
  v_clean_email := nullif(left(trim(coalesce(p_customer_email, '')), 120), '');
  v_clean_note := nullif(left(trim(coalesce(p_customer_note, '')), 1000), '');

  v_addr_line := left(trim(coalesce(p_shipping_address->>'address', '')), 300);
  v_city := left(trim(coalesce(p_shipping_address->>'city', '')), 80);
  v_state := left(trim(coalesce(p_shipping_address->>'state', '')), 80);
  v_pin := left(regexp_replace(coalesce(p_shipping_address->>'pincode', ''), '[^0-9A-Za-z]', '', 'g'), 12);

  if length(v_clean_name) < 2 then
    raise exception 'Customer name must be at least 2 characters';
  end if;
  if length(regexp_replace(v_clean_phone, '[^0-9]', '', 'g')) < 8 then
    raise exception 'Valid customer mobile number is required';
  end if;
  if v_clean_email is not null and v_clean_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Please provide a valid email address';
  end if;
  if length(v_addr_line) < 5 or length(v_city) < 2 or length(v_state) < 2 or length(v_pin) < 4 then
    raise exception 'Complete delivery address (address, city, state, PIN code) is required';
  end if;

  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Cart cannot be empty';
  end if;
  if jsonb_array_length(p_items) > 100 then
    raise exception 'Order cannot exceed 100 line items';
  end if;

  -- Server-side rate limiting: max 5 order submissions per phone within 10 minutes
  select count(*)
  into v_recent_count
  from public.customer_orders co
  where co.customer_phone = v_clean_phone
    and co.created_at > (timezone('utc', now()) - interval '10 minutes');

  if v_recent_count >= 5 then
    raise exception 'Too many order submissions from this mobile number. Please wait a few minutes.';
  end if;

  v_method := case
    when p_ordering_method in ('finished_gifts', 'blank_products', 'wholesale_enquiry', 'mixed') then p_ordering_method
    else 'finished_gifts'
  end;

  v_order_number := 'DGH-' || to_char(timezone('utc', now()), 'YYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  insert into public.customer_orders (
    order_number,
    customer_id,
    customer_name,
    customer_phone,
    customer_email,
    order_channel,
    ordering_method,
    status,
    payment_status,
    subtotal_inr,
    has_quote_items,
    customer_note,
    shipping_address
  )
  values (
    v_order_number,
    v_caller_uid,
    v_clean_name,
    v_clean_phone,
    v_clean_email,
    'whatsapp',
    v_method,
    'awaiting_confirmation',
    'unpaid',
    0,
    false,
    v_clean_note,
    jsonb_build_object('address', v_addr_line, 'city', v_city, 'state', v_state, 'pincode', v_pin)
  )
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_qty := coalesce((v_item->>'quantity')::integer, 0);
    if v_qty <= 0 or v_qty > 10000 then
      raise exception 'Item quantity must be between 1 and 10,000';
    end if;

    select *
    into v_product
    from public.products p
    where p.slug = v_item->>'product_slug'
      and p.is_available = true;

    if not found then
      raise exception 'Product "%" is unavailable or not found', coalesce(v_item->>'product_slug', '');
    end if;
    if v_product.stock_status = 'out_of_stock' then
      raise exception 'Product "%" is currently out of stock', v_product.name;
    end if;
    if v_qty < v_product.min_order_qty then
      raise exception 'Minimum order quantity for "%" is %', v_product.name, v_product.min_order_qty;
    end if;
    if v_product.stock_count is not null and v_qty > v_product.stock_count then
      raise exception 'Requested quantity (%) exceeds available stock (%) for "%"', v_qty, v_product.stock_count, v_product.name;
    end if;

    v_variant := null;
    v_variant_title := nullif(left(trim(coalesce(v_item->>'variant_title', '')), 120), '');
    v_item_note := nullif(left(trim(coalesce(v_item->>'custom_note', '')), 500), '');

    if nullif(trim(coalesce(v_item->>'variant_id', '')), '') is not null then
      select *
      into v_variant
      from public.product_variants pv
      where pv.product_id = v_product.id
        and (pv.id::text = v_item->>'variant_id' or pv.external_variant_id = v_item->>'variant_id');

      if not found then
        raise exception 'Selected variant not found for "%"', v_product.name;
      end if;
      if not v_variant.available then
        raise exception 'Selected variant "%" for "%" is out of stock', v_variant.title, v_product.name;
      end if;
      if v_variant.stock_count is not null and v_qty > v_variant.stock_count then
        raise exception 'Requested quantity (%) exceeds available variant stock for "%"', v_qty, v_product.name;
      end if;
      v_variant_title := v_variant.title;
    end if;

    if v_product.division = 'finished' then
      v_unit_price := v_product.retail_price_inr;
    else
      v_unit_price := coalesce(v_variant.price_inr, v_product.wholesale_price_inr, v_product.retail_price_inr);
    end if;

    if v_unit_price is null then
      v_has_quote := true;
      v_line_total := null;
    else
      v_line_total := v_unit_price * v_qty;
      v_subtotal := v_subtotal + v_line_total;
    end if;

    v_design_id := null;
    if nullif(trim(coalesce(v_item->>'custom_design_id', '')), '') is not null then
      select cd.id
      into v_design_id
      from public.custom_designs cd
      where cd.id = (v_item->>'custom_design_id')::uuid
        and v_caller_uid is not null
        and cd.customer_id = v_caller_uid;
    end if;

    insert into public.order_items (
      order_id,
      product_id,
      variant_id,
      custom_design_id,
      product_slug,
      product_name,
      variant_title,
      quantity,
      unit_price_inr,
      line_total_inr,
      custom_note
    )
    values (
      v_order_id,
      v_product.id,
      v_variant.id,
      v_design_id,
      v_product.slug,
      v_product.name,
      v_variant_title,
      v_qty,
      v_unit_price,
      v_line_total,
      v_item_note
    );
  end loop;

  -- Shipping is never trusted from client payload; confirmed manually by studio admin
  v_shipping := null;
  v_total := case when v_has_quote then null else v_subtotal end;

  update public.customer_orders
  set subtotal_inr = v_subtotal,
      shipping_inr = v_shipping,
      total_inr = v_total,
      has_quote_items = v_has_quote
  where id = v_order_id;

  return jsonb_build_object(
    'order_id', v_order_id,
    'order_number', v_order_number,
    'ordering_method', v_method,
    'subtotal_inr', v_subtotal,
    'shipping_inr', v_shipping,
    'total_inr', v_total,
    'has_quote_items', v_has_quote,
    'status', 'awaiting_confirmation',
    'payment_status', 'unpaid'
  );
end;
$$;
