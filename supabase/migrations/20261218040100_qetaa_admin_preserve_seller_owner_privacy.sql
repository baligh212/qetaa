revoke select on public.seller_profiles from authenticated;
grant select (id, display_name, city, contact_phone, status, created_at, updated_at)
on public.seller_profiles to authenticated;
