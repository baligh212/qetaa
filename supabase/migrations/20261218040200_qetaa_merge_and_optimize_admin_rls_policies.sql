-- Merge overlapping authenticated RLS policies while preserving their effective access.
-- This removes duplicate permissive-policy checks and wraps auth.uid() in scalar subqueries.

drop policy if exists platform_admin_read_products on public.products;
drop policy if exists products_read_active_or_own on public.products;
create policy products_read_active_own_or_admin
on public.products for select to authenticated
using (
  private.is_platform_admin()
  or status = 'active'
  or (
    (select auth.uid()) is not null
    and created_by = (select auth.uid())
    and status = any(array['draft','pending_review','rejected','archived']::text[])
  )
);

drop policy if exists platform_admin_update_products on public.products;
drop policy if exists products_update_own on public.products;
create policy products_update_own_or_admin
on public.products for update to authenticated
using (
  private.is_platform_admin()
  or (
    created_by = (select auth.uid())
    and seller_id is not null
    and private.is_seller_owner(seller_id)
    and status = any(array['active','draft','rejected','archived']::text[])
  )
)
with check (
  (
    private.is_platform_admin()
    and status = any(array['pending_review','active','rejected','archived']::text[])
  )
  or (
    created_by = (select auth.uid())
    and seller_id is not null
    and private.is_seller_owner(seller_id)
    and status = any(array['draft','pending_review','rejected','archived']::text[])
  )
);

drop policy if exists platform_admin_read_seller_private_details on public.seller_private_details;
drop policy if exists seller_private_details_select_own on public.seller_private_details;
create policy seller_private_details_read_own_or_admin
on public.seller_private_details for select to authenticated
using (
  private.is_platform_admin()
  or private.is_seller_owner(seller_id)
);

drop policy if exists platform_admin_read_sellers on public.seller_profiles;
drop policy if exists seller_profiles_read_own on public.seller_profiles;
create policy seller_profiles_read_own_or_admin
on public.seller_profiles for select to authenticated
using (
  private.is_platform_admin()
  or owner_user_id = (select auth.uid())
);
