-- QETAA admin access for category management and sourcing requests.
grant select on public.sourcing_requests to authenticated;
grant update (status, updated_at) on public.sourcing_requests to authenticated;
grant update (is_active, sort_order) on public.categories to authenticated;
grant select on public.sourcing_request_contacts to authenticated;

drop policy if exists categories_admin_read_all on public.categories;
create policy categories_admin_read_all on public.categories
for select to authenticated using ((select private.is_platform_admin()));

drop policy if exists categories_admin_update on public.categories;
create policy categories_admin_update on public.categories
for update to authenticated using ((select private.is_platform_admin()))
with check ((select private.is_platform_admin()));

drop policy if exists sourcing_requests_admin_read_all on public.sourcing_requests;
create policy sourcing_requests_admin_read_all on public.sourcing_requests
for select to authenticated using ((select private.is_platform_admin()));

drop policy if exists sourcing_requests_admin_update_status on public.sourcing_requests;
create policy sourcing_requests_admin_update_status on public.sourcing_requests
for update to authenticated using ((select private.is_platform_admin()))
with check ((select private.is_platform_admin()));

drop policy if exists sourcing_contacts_admin_read_all on public.sourcing_request_contacts;
create policy sourcing_contacts_admin_read_all on public.sourcing_request_contacts
for select to authenticated using ((select private.is_platform_admin()));

comment on policy categories_admin_update on public.categories is 'Platform admins can change category visibility and ordering.';
comment on policy sourcing_requests_admin_update_status on public.sourcing_requests is 'Platform admins can manage sourcing request workflow status.';
