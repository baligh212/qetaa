alter table public.products
  add column if not exists image_url text,
  add column if not exists is_demo boolean not null default false;

update public.products
set is_demo = true
where sku like 'QETAA-DEMO-%'
   or title_ar like '[تجريبي]%';
