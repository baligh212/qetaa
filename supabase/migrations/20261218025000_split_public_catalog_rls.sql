-- Public catalog access is limited to active products.
-- Keep seller owner identifiers private: product read policies must not query
-- seller_profiles.owner_user_id, which is intentionally column-restricted.

grant select on public.products to anon;

drop policy if exists "products_read_active_or_own_draft" on public.products;

create policy "products_read_active_public" on public.products
for select to anon
using (status = 'active');

create policy "products_read_active_or_own" on public.products
for select to authenticated
using (
  status = 'active'
  or (
    (select auth.uid()) is not null
    and created_by = (select auth.uid())
    and status in ('draft', 'pending_review', 'rejected', 'archived')
  )
);
