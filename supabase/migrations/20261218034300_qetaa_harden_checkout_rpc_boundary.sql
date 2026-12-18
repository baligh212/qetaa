
create or replace function private.create_customer_order_internal(
  p_items jsonb, p_currency_code text, p_shipping_address jsonb, p_customer_note text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, private, pg_temp
as $$
declare
  v_customer_id uuid := auth.uid();
  v_currency text := upper(trim(coalesce(p_currency_code, '')));
  v_item jsonb;
  v_product_id uuid;
  v_quantity integer;
  v_product record;
  v_stock record;
  v_unit_price numeric;
  v_subtotal numeric := 0;
  v_order_id uuid;
  v_seen uuid[] := array[]::uuid[];
begin
  if v_customer_id is null then raise exception 'authentication_required' using errcode = '42501'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 20 then raise exception 'invalid_items'; end if;
  if v_currency not in ('YER', 'USD', 'SAR') then raise exception 'unsupported_currency'; end if;
  if jsonb_typeof(p_shipping_address) <> 'object'
     or nullif(trim(p_shipping_address->>'full_name'), '') is null
     or nullif(trim(p_shipping_address->>'phone'), '') is null
     or nullif(trim(p_shipping_address->>'city'), '') is null
     or nullif(trim(p_shipping_address->>'address'), '') is null then raise exception 'invalid_shipping_address'; end if;

  for v_item in select value from jsonb_array_elements(p_items) loop
    if coalesce(v_item->>'product_id', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
       or coalesce(v_item->>'quantity', '') !~ '^[1-9][0-9]{0,3}$' then raise exception 'invalid_item'; end if;
    v_product_id := (v_item->>'product_id')::uuid;
    v_quantity := (v_item->>'quantity')::integer;
    if v_product_id = any(v_seen) then raise exception 'duplicate_product'; end if;
    v_seen := array_append(v_seen, v_product_id);

    select p.id, p.title_ar, p.sku, p.seller_id into v_product
      from public.products p where p.id = v_product_id and p.status = 'active' for share;
    if not found then raise exception 'product_unavailable'; end if;

    select il.id, il.quantity, il.reserved_quantity into v_stock
      from public.inventory_levels il where il.product_id = v_product_id and il.location_code = 'default' for update;
    if not found or (v_stock.quantity - v_stock.reserved_quantity) < v_quantity then raise exception 'insufficient_stock'; end if;

    select pp.amount into v_unit_price from public.product_prices pp
      where pp.product_id = v_product_id and pp.currency_code = v_currency and pp.is_active = true for share;
    if not found or v_unit_price is null or v_unit_price <= 0 then raise exception 'price_unavailable'; end if;
    v_subtotal := v_subtotal + (v_unit_price * v_quantity);
  end loop;

  insert into public.orders (customer_id,status,currency_code,subtotal,delivery_fee,total,shipping_address,customer_note)
  values (v_customer_id,'pending',v_currency,v_subtotal,0,v_subtotal,p_shipping_address,nullif(left(trim(coalesce(p_customer_note,'')),1000),'')) returning id into v_order_id;

  for v_item in select value from jsonb_array_elements(p_items) loop
    v_product_id := (v_item->>'product_id')::uuid;
    v_quantity := (v_item->>'quantity')::integer;
    select p.id,p.title_ar,p.sku,p.seller_id into v_product from public.products p where p.id = v_product_id;
    select pp.amount into v_unit_price from public.product_prices pp where pp.product_id=v_product_id and pp.currency_code=v_currency and pp.is_active=true;
    insert into public.order_items (order_id,product_id,seller_id,product_title_snapshot,part_number_snapshot,quantity,unit_price,line_total,currency_code)
    values (v_order_id,v_product_id,v_product.seller_id,v_product.title_ar,v_product.sku,v_quantity,v_unit_price,v_unit_price*v_quantity,v_currency);
    update public.inventory_levels set reserved_quantity=reserved_quantity+v_quantity,updated_at=now()
      where product_id=v_product_id and location_code='default';
  end loop;
  return v_order_id;
end;
$$;
revoke all on function private.create_customer_order_internal(jsonb,text,jsonb,text) from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.create_customer_order_internal(jsonb,text,jsonb,text) to authenticated;

create or replace function public.create_customer_order(
  p_items jsonb, p_currency_code text, p_shipping_address jsonb, p_customer_note text default null
)
returns uuid
language sql
security invoker
set search_path = public, private, pg_temp
as $$
  select private.create_customer_order_internal(p_items,p_currency_code,p_shipping_address,p_customer_note);
$$;
revoke all on function public.create_customer_order(jsonb,text,jsonb,text) from public, anon;
grant execute on function public.create_customer_order(jsonb,text,jsonb,text) to authenticated;
