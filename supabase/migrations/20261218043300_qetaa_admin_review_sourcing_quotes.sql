-- Admin visibility for sourcing quotes is merged into the seller/customer read policy.
drop policy if exists sourcing_quotes_seller_or_customer_read on public.sourcing_quotes;
create policy sourcing_quotes_seller_customer_or_admin_read
on public.sourcing_quotes
for select to authenticated
using (
  exists (
    select 1 from public.seller_profiles s
    where s.id = sourcing_quotes.seller_id
      and s.owner_user_id = (select auth.uid())
  )
  or exists (
    select 1 from public.sourcing_requests r
    where r.id = sourcing_quotes.request_id
      and r.customer_id = (select auth.uid())
  )
  or (select private.is_platform_admin())
);
comment on policy sourcing_quotes_seller_customer_or_admin_read on public.sourcing_quotes
is 'Sellers see their offers, customers see offers for their requests, and platform admins can review all offers.';
