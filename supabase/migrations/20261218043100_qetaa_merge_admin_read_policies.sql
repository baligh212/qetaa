-- Consolidate admin and customer read paths to avoid overlapping permissive SELECT policies.
drop policy if exists categories_read_active on public.categories;
drop policy if exists categories_admin_read_all on public.categories;
create policy categories_read_anon_active on public.categories
for select to anon using (is_active = true);
create policy categories_read_authenticated on public.categories
for select to authenticated
using (is_active = true or (select private.is_platform_admin()));

drop policy if exists sourcing_requests_customer_or_approved_seller_read on public.sourcing_requests;
drop policy if exists sourcing_requests_admin_read_all on public.sourcing_requests;
create policy sourcing_requests_customer_seller_admin_read on public.sourcing_requests
for select to authenticated
using (
  customer_id = (select auth.uid())
  or (
    status = any (array['submitted','reviewing','quoted']::text[])
    and exists (
      select 1 from public.seller_profiles s
      where s.owner_user_id = (select auth.uid()) and s.status = 'approved'
    )
  )
  or (select private.is_platform_admin())
);

drop policy if exists sourcing_contacts_customer_read on public.sourcing_request_contacts;
drop policy if exists sourcing_contacts_admin_read_all on public.sourcing_request_contacts;
create policy sourcing_contacts_customer_admin_read on public.sourcing_request_contacts
for select to authenticated
using (
  exists (
    select 1 from public.sourcing_requests r
    where r.id = sourcing_request_contacts.request_id
      and r.customer_id = (select auth.uid())
  )
  or (select private.is_platform_admin())
);
