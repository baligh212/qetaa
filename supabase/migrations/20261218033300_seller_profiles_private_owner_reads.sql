-- Keep approved seller cards public to anonymous visitors, but limit authenticated
-- seller-profile reads to the current user's own profile.
drop policy if exists seller_profiles_select_approved_or_own on public.seller_profiles;

create policy seller_profiles_read_approved_public
on public.seller_profiles for select to anon
using (status = 'approved');

create policy seller_profiles_read_own
on public.seller_profiles for select to authenticated
using (owner_user_id = (select auth.uid()));
