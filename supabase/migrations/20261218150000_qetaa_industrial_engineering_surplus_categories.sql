-- Extend QETAA catalog and sourcing requests with industrial, engineering and surplus scopes.
alter table public.categories drop constraint if exists categories_scope_check;
alter table public.categories
  add constraint categories_scope_check
  check (scope in ('automotive', 'phones', 'equipment', 'engineering', 'surplus', 'general'));

alter table public.sourcing_requests drop constraint if exists sourcing_requests_scope_check;
alter table public.sourcing_requests
  add constraint sourcing_requests_scope_check
  check (scope in ('automotive', 'phones', 'equipment', 'engineering', 'surplus'));

insert into public.categories (slug, name_ar, name_en, scope, sort_order)
values
  ('industrial-equipment', 'قطع المعدات والآلات', 'Industrial Equipment & Machinery Parts', 'equipment', 30),
  ('engineering-tools', 'الأجهزة والأدوات الهندسية', 'Engineering Devices & Tools', 'engineering', 40),
  ('used-surplus', 'قطع مستعملة وفائضة', 'Used & Surplus Parts', 'surplus', 50)
on conflict (slug) do update
set name_ar = excluded.name_ar,
    name_en = excluded.name_en,
    scope = excluded.scope,
    sort_order = excluded.sort_order;

insert into public.categories (parent_id, slug, name_ar, name_en, scope, sort_order)
select parent.id, child.slug, child.name_ar, child.name_en, child.scope, child.sort_order
from (values
  ('industrial-equipment', 'industrial-machinery', 'المعدات الصناعية', 'Industrial machinery', 'equipment', 31),
  ('industrial-equipment', 'hydraulics', 'الهيدروليك والمضخات', 'Hydraulics & pumps', 'equipment', 32),
  ('industrial-equipment', 'pneumatics', 'النيوماتيك والهواء المضغوط', 'Pneumatics & compressed air', 'equipment', 33),
  ('industrial-equipment', 'factory-workshop-equipment', 'معدات المصانع والورش', 'Factory & workshop equipment', 'equipment', 34),
  ('engineering-tools', 'measurement-instruments', 'أجهزة القياس والمعايرة', 'Measurement & calibration instruments', 'engineering', 41),
  ('engineering-tools', 'inspection-testing', 'معدات الفحص والاختبار', 'Inspection & testing equipment', 'engineering', 42),
  ('engineering-tools', 'engineering-tools', 'أدوات المهندسين', 'Engineering tools', 'engineering', 43),
  ('engineering-tools', 'laboratory-equipment', 'معدات المختبرات', 'Laboratory equipment', 'engineering', 44),
  ('used-surplus', 'used-parts', 'قطع مستعملة', 'Used parts', 'surplus', 51),
  ('used-surplus', 'unused-new-parts', 'قطع جديدة لم تستخدم', 'Unused new parts', 'surplus', 52),
  ('used-surplus', 'project-surplus', 'فائض المشاريع والورش', 'Project & workshop surplus', 'surplus', 53)
) as child(parent_slug, slug, name_ar, name_en, scope, sort_order)
join public.categories parent on parent.slug = child.parent_slug
on conflict (slug) do update
set parent_id = excluded.parent_id,
    name_ar = excluded.name_ar,
    name_en = excluded.name_en,
    scope = excluded.scope,
    sort_order = excluded.sort_order,
    is_active = true;
