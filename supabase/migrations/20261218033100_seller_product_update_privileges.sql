-- Product editing is constrained by RLS policies; never allow sellers to change ownership columns.
grant update (title_ar, title_en, description, brand, sku, condition, category_id, status, updated_at)
on public.products to authenticated;
