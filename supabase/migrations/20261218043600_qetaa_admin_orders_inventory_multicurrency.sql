-- Admin-only operational access for orders, stock and independent currency prices.
create unique index if not exists inventory_levels_product_location_uidx
  on public.inventory_levels(product_id, location_code);
create unique index if not exists product_prices_product_currency_uidx
  on public.product_prices(product_id, currency_code);

grant select on public.orders to authenticated;
grant update (status, updated_at) on public.orders to authenticated;
grant select on public.order_items to authenticated;

grant select on public.inventory_levels to authenticated;
grant insert (product_id, location_code, quantity, reserved_quantity) on public.inventory_levels to authenticated;
grant update (quantity, updated_at) on public.inventory_levels to authenticated;

grant select on public.product_prices to authenticated;
grant insert (product_id, currency_code, amount, is_active) on public.product_prices to authenticated;
grant update (amount, is_active) on public.product_prices to authenticated;

drop policy if exists orders_admin_read on public.orders;
create policy orders_admin_read on public.orders for select to authenticated
using ((select private.is_platform_admin()));
drop policy if exists orders_admin_update_status on public.orders;
create policy orders_admin_update_status on public.orders for update to authenticated
using ((select private.is_platform_admin())) with check ((select private.is_platform_admin()));

drop policy if exists order_items_admin_read on public.order_items;
create policy order_items_admin_read on public.order_items for select to authenticated
using ((select private.is_platform_admin()));

drop policy if exists inventory_levels_admin_read on public.inventory_levels;
create policy inventory_levels_admin_read on public.inventory_levels for select to authenticated
using ((select private.is_platform_admin()));
drop policy if exists inventory_levels_admin_insert on public.inventory_levels;
create policy inventory_levels_admin_insert on public.inventory_levels for insert to authenticated
with check ((select private.is_platform_admin()));
drop policy if exists inventory_levels_admin_update on public.inventory_levels;
create policy inventory_levels_admin_update on public.inventory_levels for update to authenticated
using ((select private.is_platform_admin())) with check ((select private.is_platform_admin()));

drop policy if exists product_prices_admin_read on public.product_prices;
create policy product_prices_admin_read on public.product_prices for select to authenticated
using ((select private.is_platform_admin()));
drop policy if exists product_prices_admin_insert on public.product_prices;
create policy product_prices_admin_insert on public.product_prices for insert to authenticated
with check ((select private.is_platform_admin()));
drop policy if exists product_prices_admin_update on public.product_prices;
create policy product_prices_admin_update on public.product_prices for update to authenticated
using ((select private.is_platform_admin())) with check ((select private.is_platform_admin()));
