-- QETAA DEMO DATA ONLY — do not use these prices or products as real offers.
-- Target: the QETAA Supabase project. The sample records are visibly labeled [تجريبي].
-- Safe to rerun: fixed product IDs/SKUs and ON CONFLICT DO NOTHING preserve live test stock/orders.

insert into public.products
(id,seller_id,category_id,created_by,sku,title_ar,title_en,description,brand,condition,status)
values
('d1000000-0000-4000-8000-000000000001','fea1f30e-0d36-4a18-890a-c12739295f9a','bd722cc6-2496-4725-ae54-4fdb553d74c4','6a3d3b76-88d4-461c-97c0-ee8e0c754e97','QETAA-DEMO-AUTO-001','[تجريبي] فلتر زيت تويوتا','[DEMO] Toyota oil filter','بيانات اختبار لمنصة QETAA فقط — ليس منتجاً تجارياً حقيقياً.','Toyota','new','active'),
('d1000000-0000-4000-8000-000000000002','fea1f30e-0d36-4a18-890a-c12739295f9a','89055e51-b377-4960-8ecc-99c4163bdc0f','6a3d3b76-88d4-461c-97c0-ee8e0c754e97','QETAA-DEMO-AUTO-002','[تجريبي] فحمات فرامل أمامية','[DEMO] Front brake pads','بيانات اختبار لمنصة QETAA فقط — ليس منتجاً تجارياً حقيقياً.','Generic','new','active'),
('d1000000-0000-4000-8000-000000000003','fea1f30e-0d36-4a18-890a-c12739295f9a','632c28dd-438f-4df8-9494-771249ed7bde','6a3d3b76-88d4-461c-97c0-ee8e0c754e97','QETAA-DEMO-PHN-001','[تجريبي] شاشة سامسونج A-series','[DEMO] Samsung A-series display','بيانات اختبار لمنصة QETAA فقط — ليس منتجاً تجارياً حقيقياً.','Samsung','new','active'),
('d1000000-0000-4000-8000-000000000004','fea1f30e-0d36-4a18-890a-c12739295f9a','aea54404-573e-4c5d-b0b8-fa9fd90142fd','6a3d3b76-88d4-461c-97c0-ee8e0c754e97','QETAA-DEMO-PHN-002','[تجريبي] بطارية آيفون بديلة','[DEMO] iPhone replacement battery','بيانات اختبار لمنصة QETAA فقط — ليس منتجاً تجارياً حقيقياً.','Apple compatible','new','active')
on conflict (id) do nothing;

insert into public.product_prices(product_id,currency_code,amount,is_active)
values
('d1000000-0000-4000-8000-000000000001','YER',2500,true),('d1000000-0000-4000-8000-000000000001','USD',5,true),('d1000000-0000-4000-8000-000000000001','SAR',19,true),
('d1000000-0000-4000-8000-000000000002','YER',8500,true),('d1000000-0000-4000-8000-000000000002','USD',17,true),('d1000000-0000-4000-8000-000000000002','SAR',64,true),
('d1000000-0000-4000-8000-000000000003','YER',18000,true),('d1000000-0000-4000-8000-000000000003','USD',36,true),('d1000000-0000-4000-8000-000000000003','SAR',135,true),
('d1000000-0000-4000-8000-000000000004','YER',12000,true),('d1000000-0000-4000-8000-000000000004','USD',24,true),('d1000000-0000-4000-8000-000000000004','SAR',90,true)
on conflict (product_id,currency_code) do nothing;

insert into public.inventory_levels(product_id,location_code,quantity,reserved_quantity)
values
('d1000000-0000-4000-8000-000000000001','default',10,0),
('d1000000-0000-4000-8000-000000000002','default',10,0),
('d1000000-0000-4000-8000-000000000003','default',10,0),
('d1000000-0000-4000-8000-000000000004','default',10,0)
on conflict (product_id,location_code) do nothing;

-- Create sample orders through the real checkout RPC and exercise confirmation/cancellation.
do $$
declare v_confirmed uuid; v_cancelled uuid;
begin
  perform set_config('request.jwt.claim.sub','6a3d3b76-88d4-461c-97c0-ee8e0c754e97',false);
  perform set_config('request.jwt.claims','{"sub":"6a3d3b76-88d4-461c-97c0-ee8e0c754e97","role":"authenticated"}',false);
  if not exists (select 1 from public.orders where customer_note like '[QETAA-DEMO] seed-run-2026-12-18%') then
    perform public.create_customer_order(
      '[{"product_id":"d1000000-0000-4000-8000-000000000001","quantity":1},{"product_id":"d1000000-0000-4000-8000-000000000003","quantity":2}]'::jsonb,
      'YER','{"full_name":"عميل تجريبي QETAA","phone":"+967000000000","city":"عدن (اختبار)","address":"عنوان تجريبي — لا يوجد توصيل فعلي"}'::jsonb,
      '[QETAA-DEMO] seed-run-2026-12-18 — طلب متعدد المنتجات لاختبار الحجز');
    v_confirmed := public.create_customer_order(
      '[{"product_id":"d1000000-0000-4000-8000-000000000001","quantity":2}]'::jsonb,
      'USD','{"full_name":"عميل تجريبي QETAA","phone":"+967000000000","city":"عدن (اختبار)","address":"عنوان تجريبي — لا يوجد توصيل فعلي"}'::jsonb,
      '[QETAA-DEMO] seed-run-2026-12-18 — طلب لاختبار التأكيد والخصم');
    perform public.admin_update_order_status(v_confirmed,'confirmed');
    v_cancelled := public.create_customer_order(
      '[{"product_id":"d1000000-0000-4000-8000-000000000002","quantity":1}]'::jsonb,
      'SAR','{"full_name":"عميل تجريبي QETAA","phone":"+967000000000","city":"عدن (اختبار)","address":"عنوان تجريبي — لا يوجد توصيل فعلي"}'::jsonb,
      '[QETAA-DEMO] seed-run-2026-12-18 — طلب لاختبار تحرير الحجز عند الإلغاء');
    perform public.admin_update_order_status(v_cancelled,'cancelled');
  end if;
end $$;
