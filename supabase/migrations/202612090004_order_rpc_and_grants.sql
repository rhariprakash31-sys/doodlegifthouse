-- Stage 7 Migration 0004: Server-Side Validated Order Creation RPC
-- Computes prices strictly from DB product/variant records; rejects invalid quantities or unavailable stock.

create or replace function public.create_validated_order(
  p_customer_name text,
  p_customer_phone text,
  p_customer_email text default null,
  p_customer_note text default null,
  p_items jsonb default '[]'::jsonb,
  p_shipping_address jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_clean_name text;
  v_clean_phone text;
  v_order_id uuid;
  v_order_number text;
  v_subtotal numeric(12, 2) := 0;
  v_has_quote boolean := false;
  v_item jsonb;
  v_product public.products%ROWTYPE;
  v_variant public.product_variants%ROWTYPE;
  v_qty integer;
  v_unit_price numeric(12, 2);
  v_line_total numeric(12, 2);
  v_variant_title text;
  v_design_id uuid;
  v_caller_uid uuid;
begin
  v_caller_uid := (select auth.uid());
  v_clean_name := trim(coalesce(p_customer_name, ''));
  v_clean_phone := regexp_replace(coalesce(p_customer_phone, ''), '[^0-9+]', '', 'g');

  if length(v_clean_name) < 2 then
    raise exception 'Customer name must be at least 2 characters';
  end if;

  if length(regexp_replace(v_clean_phone, '[^0-9]', '', 'g')) < 8 then
    raise exception 'Valid customer WhatsApp/phone number is required';
  end if;

  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Order must contain at least one item';
  end if;

  if jsonb_array_length(p_items) > 100 then
    raise exception 'Order cannot exceed 100 line items';
  end if;

  v_order_number := 'DGH-' || to_char(timezone('utc', now()), 'YYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  insert into public.customer_orders (
    order_number,
    customer_id,
    customer_name,
    customer_phone,
    customer_email,
    order_channel,
    status,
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
    nullif(trim(coalesce(p_customer_email, '')), ''),
    'whatsapp',
    'pending_whatsapp',
    0,
    false,
    nullif(trim(coalesce(p_customer_note, '')), ''),
    coalesce(p_shipping_address, '{}'::jsonb)
  )
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_qty := coalesce((v_item->>'quantity')::integer, 0);
    if v_qty <= 0 then
      raise exception 'Item quantity must be positive';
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

    v_variant := null;
    v_variant_title := nullif(trim(coalesce(v_item->>'variant_title', '')), '');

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
      v_variant_title := v_variant.title;
    end if;

    -- Authoritative server-side price lookup (never trust client price)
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
        and (cd.customer_id is null or cd.customer_id = v_caller_uid);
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
      nullif(trim(coalesce(v_item->>'custom_note', '')), '')
    );
  end loop;

  update public.customer_orders
  set subtotal_inr = v_subtotal,
      has_quote_items = v_has_quote
  where id = v_order_id;

  return jsonb_build_object(
    'order_id', v_order_id,
    'order_number', v_order_number,
    'subtotal_inr', v_subtotal,
    'has_quote_items', v_has_quote,
    'status', 'pending_whatsapp'
  );
end;
$$;

grant execute on function public.create_validated_order(text, text, text, text, jsonb, jsonb) to anon, authenticated;
