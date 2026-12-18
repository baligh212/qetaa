-- QETAA demo catalog cleanup
-- Run manually ONLY after replacing the demo products with real catalog content.
-- This archives all remaining QETAA-DEMO-* records and removes their demo-only
-- prices, stock, compatibility and reference-number rows. It does not delete real products.

begin;

delete from public.product_prices pp
using public.products p
where pp.product_id = p.id
  and p.sku like 'QETAA-DEMO-%'
  and p.is_demo = true;

delete from public.inventory_levels i
using public.products p
where i.product_id = p.id
  and p.sku like 'QETAA-DEMO-%'
  and p.is_demo = true;

delete from public.vehicle_fitments f
using public.products p
where f.product_id = p.id
  and p.sku like 'QETAA-DEMO-%'
  and p.is_demo = true;

delete from public.phone_compatibilities c
using public.products p
where c.product_id = p.id
  and p.sku like 'QETAA-DEMO-%'
  and p.is_demo = true;

delete from public.product_part_numbers n
using public.products p
where n.product_id = p.id
  and p.sku like 'QETAA-DEMO-%'
  and p.is_demo = true;

update public.products
set status = 'archived',
    updated_at = now()
where sku like 'QETAA-DEMO-%'
  and is_demo = true;

commit;
