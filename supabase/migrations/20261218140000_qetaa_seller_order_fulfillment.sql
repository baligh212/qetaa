-- Give approved sellers access to orders containing only their own products,
-- and let them advance fulfillment without changing customer payment or cancellation state.
grant execute on function private.is_seller_owner(uuid) to authenticated;

drop policy if exists orders_seller_read_own on public.orders;
create policy orders_seller_read_own on public.orders
for select to authenticated
using (
  exists (
    select 1
    from public.order_items oi
    where oi.order_id = orders.id
      and oi.seller_id is not null
      and private.is_seller_owner(oi.seller_id)
  )
);

drop policy if exists order_items_seller_read_own on public.order_items;
create policy order_items_seller_read_own on public.order_items
for select to authenticated
using (seller_id is not null and private.is_seller_owner(seller_id));

create or replace function private.seller_transition_order_internal(p_order_id uuid, p_new_status text)
returns void
language plpgsql
security definer
set search_path = public, private, pg_temp
as $$
declare
  v_order record;
  v_seller_id uuid;
  v_line record;
begin
  if auth.uid() is null then
    raise exception 'authentication_required' using errcode='42501';
  end if;
  if p_new_status not in ('confirmed','processing','shipped','delivered') then
    raise exception 'invalid_order_status';
  end if;

  select sp.id into v_seller_id
  from public.seller_profiles sp
  where sp.owner_user_id = auth.uid() and sp.status = 'approved';
  if not found then raise exception 'approved_seller_required' using errcode='42501'; end if;

  select o.id,o.status into v_order
  from public.orders o
  where o.id = p_order_id
    and exists (select 1 from public.order_items oi where oi.order_id=o.id and oi.seller_id=v_seller_id)
    and not exists (select 1 from public.order_items oi where oi.order_id=o.id and oi.seller_id is distinct from v_seller_id)
  for update;
  if not found then raise exception 'seller_order_not_found' using errcode='42501'; end if;

  if (v_order.status,p_new_status) not in (
    ('pending','confirmed'),('confirmed','processing'),('processing','shipped'),('shipped','delivered')
  ) then
    raise exception 'invalid_order_transition';
  end if;

  if v_order.status='pending' and p_new_status='confirmed' then
    for v_line in
      select product_id,quantity from public.order_items
      where order_id=p_order_id and product_id is not null
    loop
      update public.inventory_levels
      set quantity=quantity-v_line.quantity,
          reserved_quantity=reserved_quantity-v_line.quantity,
          updated_at=now()
      where product_id=v_line.product_id and location_code='default'
        and quantity>=v_line.quantity and reserved_quantity>=v_line.quantity;
      if not found then raise exception 'inventory_reservation_inconsistent'; end if;
    end loop;
  end if;

  update public.orders set status=p_new_status,updated_at=now() where id=p_order_id;
end;
$$;

revoke all on function private.seller_transition_order_internal(uuid,text) from public,anon;
grant execute on function private.seller_transition_order_internal(uuid,text) to authenticated;

create or replace function public.seller_update_order_status(p_order_id uuid,p_new_status text)
returns void
language sql
security invoker
set search_path=public,private,pg_temp
as $$ select private.seller_transition_order_internal(p_order_id,p_new_status); $$;
revoke all on function public.seller_update_order_status(uuid,text) from public,anon;
grant execute on function public.seller_update_order_status(uuid,text) to authenticated;
