-- Consolidate seller/customer/admin order visibility and keep definer logic in the private schema.
create or replace function private.seller_has_order_access(p_order_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.order_items oi
    join public.seller_profiles sp on sp.id = oi.seller_id
    where oi.order_id = p_order_id
      and sp.owner_user_id = (select auth.uid())
      and sp.status = 'approved'
  );
$$;
revoke all on function private.seller_has_order_access(uuid) from public, anon;
grant execute on function private.seller_has_order_access(uuid) to authenticated;

drop policy if exists orders_customer_or_admin_read on public.orders;
drop policy if exists orders_seller_read_own on public.orders;
create policy orders_customer_admin_or_seller_read on public.orders
for select to authenticated
using (
  customer_id = (select auth.uid())
  or (select private.is_platform_admin())
  or (select private.seller_has_order_access(id))
);

drop policy if exists order_items_customer_or_admin_read on public.order_items;
drop policy if exists order_items_seller_read_own on public.order_items;
create policy order_items_customer_admin_or_seller_read on public.order_items
for select to authenticated
using (
  (select private.is_platform_admin())
  or (seller_id is not null and (select private.is_seller_owner(seller_id)))
  or exists (
    select 1 from public.orders o
    where o.id = order_items.order_id
      and o.customer_id = (select auth.uid())
  )
);

-- Keep the public RPC invoker-safe; the narrowly scoped private function owns the transaction.
create or replace function private.accept_sourcing_quote_internal(p_quote_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_customer_id uuid;
  v_request_id uuid;
  v_request_status text;
  v_quote_status text;
  v_valid_until timestamptz;
begin
  if (select auth.uid()) is null then
    raise exception 'authentication_required';
  end if;

  select r.customer_id, r.id, r.status, q.status, q.valid_until
    into v_customer_id, v_request_id, v_request_status, v_quote_status, v_valid_until
  from public.sourcing_quotes q
  join public.sourcing_requests r on r.id = q.request_id
  where q.id = p_quote_id
  for update of r, q;

  if not found or v_customer_id <> (select auth.uid()) then
    raise exception 'quote_not_found';
  end if;

  if v_request_status not in ('submitted', 'reviewing', 'quoted')
     or v_quote_status <> 'quoted'
     or (v_valid_until is not null and v_valid_until <= now()) then
    raise exception 'quote_unavailable';
  end if;

  update public.sourcing_quotes
  set status = case when id = p_quote_id then 'accepted' else 'rejected' end
  where request_id = v_request_id and status = 'quoted';

  update public.sourcing_requests
  set status = 'accepted', updated_at = now()
  where id = v_request_id;

  return v_request_id;
end;
$$;
revoke all on function private.accept_sourcing_quote_internal(uuid) from public, anon;
grant execute on function private.accept_sourcing_quote_internal(uuid) to authenticated;

create or replace function public.accept_sourcing_quote(p_quote_id uuid)
returns uuid
language sql
security invoker
set search_path = ''
as $$ select private.accept_sourcing_quote_internal(p_quote_id); $$;
revoke all on function public.accept_sourcing_quote(uuid) from public, anon;
grant execute on function public.accept_sourcing_quote(uuid) to authenticated;
