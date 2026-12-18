create or replace function private.is_approved_seller_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select (select auth.uid()) is not null
     and exists (
       select 1 from public.seller_profiles sp
       where sp.owner_user_id = (select auth.uid())
         and sp.status = 'approved'
     );
$function$;

revoke all on function private.is_approved_seller_owner() from public;
grant execute on function private.is_approved_seller_owner() to authenticated;

drop policy if exists sourcing_requests_customer_seller_admin_read on public.sourcing_requests;
create policy sourcing_requests_customer_seller_admin_read on public.sourcing_requests
for select to authenticated
using (
  customer_id = (select auth.uid())
  or (
    status = any (array['submitted','reviewing','quoted']::text[])
    and (select private.is_approved_seller_owner())
  )
  or (select private.is_platform_admin())
);
