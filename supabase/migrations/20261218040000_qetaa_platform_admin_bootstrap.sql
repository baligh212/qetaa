create table if not exists private.platform_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table private.platform_admins enable row level security;
revoke all on private.platform_admins from anon, authenticated;
insert into private.platform_admins (user_id)
values ('6a3d3b76-88d4-461c-97c0-ee8e0c754e97')
on conflict (user_id) do nothing;

create or replace function private.is_platform_admin()
returns boolean language sql stable security definer
set search_path = pg_catalog
as $$
  select exists (select 1 from private.platform_admins a where a.user_id = (select auth.uid()));
$$;
revoke all on function private.is_platform_admin() from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.is_platform_admin() to authenticated;

create or replace function public.is_platform_admin()
returns boolean language sql stable security invoker
set search_path = pg_catalog
as $$ select private.is_platform_admin(); $$;
revoke all on function public.is_platform_admin() from public, anon;
grant execute on function public.is_platform_admin() to authenticated;

create policy platform_admin_read_sellers on public.seller_profiles
for select to authenticated using ((select private.is_platform_admin()));
create policy platform_admin_update_sellers on public.seller_profiles
for update to authenticated using ((select private.is_platform_admin()))
with check (status in ('pending_review','approved','rejected','suspended') and (select private.is_platform_admin()));
create policy platform_admin_read_seller_private_details on public.seller_private_details
for select to authenticated using ((select private.is_platform_admin()));
create policy platform_admin_read_products on public.products
for select to authenticated using ((select private.is_platform_admin()));
create policy platform_admin_update_products on public.products
for update to authenticated using ((select private.is_platform_admin()))
with check (status in ('pending_review','active','rejected','archived') and (select private.is_platform_admin()));

grant select on public.seller_profiles, public.seller_private_details, public.products to authenticated;
grant update (status, updated_at) on public.seller_profiles to authenticated;
grant update (status, updated_at) on public.products to authenticated;
