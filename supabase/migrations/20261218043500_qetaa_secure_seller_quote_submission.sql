create or replace function private.is_approved_seller_owner(p_seller_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select (select auth.uid()) is not null
     and exists (
       select 1 from public.seller_profiles sp
       where sp.id = p_seller_id
         and sp.owner_user_id = (select auth.uid())
         and sp.status = 'approved'
     );
$function$;

revoke all on function private.is_approved_seller_owner(uuid) from public;
grant execute on function private.is_approved_seller_owner(uuid) to authenticated;

drop policy if exists sourcing_quotes_insert_approved_seller on public.sourcing_quotes;
create policy sourcing_quotes_insert_approved_seller
on public.sourcing_quotes
for insert to authenticated
with check (
  status = 'quoted'
  and (select private.is_approved_seller_owner(seller_id))
  and exists (
    select 1 from public.sourcing_requests r
    where r.id = sourcing_quotes.request_id
      and r.status = any (array['submitted','reviewing','quoted']::text[])
  )
  and (
    product_id is null
    or exists (
      select 1 from public.products p
      where p.id = sourcing_quotes.product_id
        and p.seller_id = sourcing_quotes.seller_id
        and p.status = 'active'
    )
  )
);
comment on policy sourcing_quotes_insert_approved_seller on public.sourcing_quotes
is 'Only the owner of an approved seller account can submit a quote for an open sourcing request.';
