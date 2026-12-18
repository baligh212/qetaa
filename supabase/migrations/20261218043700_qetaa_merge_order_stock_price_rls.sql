-- Merge customer/admin read paths and replace seller_profiles subqueries with private ownership helpers.
drop policy if exists orders_admin_read on public.orders;
drop policy if exists orders_customer_read_own on public.orders;
create policy orders_customer_or_admin_read on public.orders
for select to authenticated
using (customer_id = (select auth.uid()) or (select private.is_platform_admin()));

drop policy if exists order_items_admin_read on public.order_items;
drop policy if exists order_items_customer_read_own on public.order_items;
create policy order_items_customer_or_admin_read on public.order_items
for select to authenticated
using (
  (select private.is_platform_admin())
  or exists (
    select 1 from public.orders o
    where o.id = order_items.order_id
      and o.customer_id = (select auth.uid())
  )
);

drop policy if exists inventory_read_visible_product on public.inventory_levels;
drop policy if exists inventory_levels_admin_read on public.inventory_levels;
drop policy if exists inventory_levels_admin_insert on public.inventory_levels;
drop policy if exists inventory_insert_own_draft on public.inventory_levels;
create policy inventory_read_active_public on public.inventory_levels
for select to anon
using (exists (select 1 from public.products p where p.id = inventory_levels.product_id and p.status = 'active'));
create policy inventory_read_owner_or_admin on public.inventory_levels
for select to authenticated
using (
  exists (
    select 1 from public.products p
    where p.id = inventory_levels.product_id
      and (p.status = 'active' or private.is_seller_owner(p.seller_id) or (select private.is_platform_admin()))
  )
);
create policy inventory_insert_seller_or_admin on public.inventory_levels
for insert to authenticated
with check (
  (select private.is_platform_admin())
  or exists (
    select 1 from public.products p
    where p.id = inventory_levels.product_id
      and p.status = 'draft'
      and private.is_approved_seller_owner(p.seller_id)
  )
);

drop policy if exists product_prices_read_visible_product on public.product_prices;
drop policy if exists product_prices_admin_read on public.product_prices;
drop policy if exists product_prices_admin_insert on public.product_prices;
drop policy if exists product_prices_insert_own_draft on public.product_prices;
create policy product_prices_read_active_public on public.product_prices
for select to anon
using (exists (select 1 from public.products p where p.id = product_prices.product_id and p.status = 'active'));
create policy product_prices_read_owner_or_admin on public.product_prices
for select to authenticated
using (
  exists (
    select 1 from public.products p
    where p.id = product_prices.product_id
      and (p.status = 'active' or private.is_seller_owner(p.seller_id) or (select private.is_platform_admin()))
  )
);
create policy product_prices_insert_seller_or_admin on public.product_prices
for insert to authenticated
with check (
  (select private.is_platform_admin())
  or exists (
    select 1 from public.products p
    where p.id = product_prices.product_id
      and p.status = 'draft'
      and private.is_approved_seller_owner(p.seller_id)
  )
);
