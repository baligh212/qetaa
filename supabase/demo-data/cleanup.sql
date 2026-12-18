-- Removes ONLY QETAA demo records created by supabase/demo-data/seed.sql.
begin;
delete from public.order_items oi using public.orders o
 where oi.order_id=o.id and o.customer_note like '[QETAA-DEMO] seed-run-2026-12-18%';
delete from public.orders where customer_note like '[QETAA-DEMO] seed-run-2026-12-18%';
delete from public.product_prices pp using public.products p
 where pp.product_id=p.id and p.sku like 'QETAA-DEMO-%';
delete from public.inventory_levels il using public.products p
 where il.product_id=p.id and p.sku like 'QETAA-DEMO-%';
delete from public.products where sku like 'QETAA-DEMO-%';
commit;
