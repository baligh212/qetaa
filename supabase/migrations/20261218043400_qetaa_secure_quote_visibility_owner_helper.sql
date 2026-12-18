drop policy if exists sourcing_quotes_seller_customer_or_admin_read on public.sourcing_quotes;
create policy sourcing_quotes_seller_customer_or_admin_read
on public.sourcing_quotes
for select to authenticated
using (
  private.is_seller_owner(sourcing_quotes.seller_id)
  or exists (
    select 1 from public.sourcing_requests r
    where r.id = sourcing_quotes.request_id
      and r.customer_id = (select auth.uid())
  )
  or (select private.is_platform_admin())
);
