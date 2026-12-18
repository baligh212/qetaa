
create or replace function private.admin_transition_order_internal(p_order_id uuid,p_new_status text)
returns void
language plpgsql
security definer
set search_path = public, private, pg_temp
as $$
declare
  v_order record;
  v_line record;
  v_admin boolean := private.is_platform_admin();
begin
  if auth.uid() is null or not coalesce(v_admin,false) then
    raise exception 'admin_required' using errcode='42501';
  end if;
  if p_new_status not in ('pending','confirmed','processing','shipped','delivered','cancelled') then
    raise exception 'invalid_order_status';
  end if;
  select id,status into v_order from public.orders where id=p_order_id for update;
  if not found then raise exception 'order_not_found'; end if;
  if v_order.status=p_new_status then return; end if;

  if v_order.status='pending' and p_new_status='confirmed' then
    for v_line in select product_id,quantity from public.order_items where order_id=p_order_id and product_id is not null loop
      update public.inventory_levels
         set quantity=quantity-v_line.quantity,
             reserved_quantity=reserved_quantity-v_line.quantity,
             updated_at=now()
       where product_id=v_line.product_id and location_code='default'
         and quantity>=v_line.quantity and reserved_quantity>=v_line.quantity;
      if not found then raise exception 'inventory_reservation_inconsistent'; end if;
    end loop;
  elsif v_order.status='pending' and p_new_status='cancelled' then
    for v_line in select product_id,quantity from public.order_items where order_id=p_order_id and product_id is not null loop
      update public.inventory_levels
         set reserved_quantity=reserved_quantity-v_line.quantity,updated_at=now()
       where product_id=v_line.product_id and location_code='default'
         and reserved_quantity>=v_line.quantity;
      if not found then raise exception 'inventory_reservation_inconsistent'; end if;
    end loop;
  end if;

  update public.orders set status=p_new_status,updated_at=now() where id=p_order_id;
end;
$$;
revoke all on function private.admin_transition_order_internal(uuid,text) from public,anon;
grant execute on function private.admin_transition_order_internal(uuid,text) to authenticated;

create or replace function public.admin_update_order_status(p_order_id uuid,p_new_status text)
returns void
language sql
security invoker
set search_path=public,private,pg_temp
as $$ select private.admin_transition_order_internal(p_order_id,p_new_status); $$;
revoke all on function public.admin_update_order_status(uuid,text) from public,anon;
grant execute on function public.admin_update_order_status(uuid,text) to authenticated;
