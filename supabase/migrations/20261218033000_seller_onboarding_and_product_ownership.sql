-- QETAA seller onboarding, private seller details, ownership helper and catalog seed.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create or replace function private.is_seller_owner(p_seller_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select (select auth.uid()) is not null and exists (
    select 1 from public.seller_profiles sp
    where sp.id = p_seller_id and sp.owner_user_id = (select auth.uid())
  );
$$;
revoke all on function private.is_seller_owner(uuid) from public, anon;
grant execute on function private.is_seller_owner(uuid) to authenticated;

create or replace function public.register_seller(
  p_display_name text, p_city text, p_legal_name text, p_contact_phone text, p_contact_email text
)
returns uuid language plpgsql security invoker set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_seller_id uuid;
begin
  if v_user_id is null then raise exception 'Authentication required' using errcode = '28000'; end if;
  if length(trim(coalesce(p_display_name, ''))) < 2 then raise exception 'Seller display name is required' using errcode = '22023'; end if;
  if length(trim(coalesce(p_contact_phone, ''))) < 7 then raise exception 'A valid contact phone is required' using errcode = '22023'; end if;

  insert into public.seller_profiles (owner_user_id, display_name, city)
  values (v_user_id, trim(p_display_name), coalesce(nullif(trim(p_city), ''), 'عدن'))
  returning id into v_seller_id;

  insert into public.seller_private_details (seller_id, legal_name, contact_phone, contact_email)
  values (v_seller_id, nullif(trim(coalesce(p_legal_name, '')), ''),
          nullif(trim(coalesce(p_contact_phone, '')), ''),
          nullif(trim(coalesce(p_contact_email, '')), ''));
  return v_seller_id;
end;
$$;
revoke all on function public.register_seller(text,text,text,text,text) from public, anon;
grant execute on function public.register_seller(text,text,text,text,text) to authenticated;

revoke all on public.seller_private_details from anon;
grant select, insert, update on public.seller_private_details to authenticated;

drop policy if exists seller_private_details_insert_own on public.seller_private_details;
drop policy if exists seller_private_details_select_own on public.seller_private_details;
drop policy if exists seller_private_details_update_own on public.seller_private_details;
create policy seller_private_details_insert_own on public.seller_private_details
for insert to authenticated with check (private.is_seller_owner(seller_id));
create policy seller_private_details_select_own on public.seller_private_details
for select to authenticated using (private.is_seller_owner(seller_id));
create policy seller_private_details_update_own on public.seller_private_details
for update to authenticated using (private.is_seller_owner(seller_id))
with check (private.is_seller_owner(seller_id));

drop policy if exists products_insert_own_draft on public.products;
create policy products_insert_own_pending_review on public.products
for insert to authenticated with check (
  status = 'pending_review' and created_by = (select auth.uid())
  and seller_id is not null and private.is_seller_owner(seller_id)
  and exists (select 1 from public.seller_profiles sp
              where sp.id = products.seller_id and sp.status = 'approved')
);

drop policy if exists products_update_own on public.products;
create policy products_update_own on public.products
for update to authenticated
using (created_by = (select auth.uid()) and seller_id is not null
       and private.is_seller_owner(seller_id)
       and status in ('active','draft','rejected','archived'))
with check (created_by = (select auth.uid()) and seller_id is not null
            and private.is_seller_owner(seller_id)
            and status in ('draft','pending_review','rejected','archived'));

drop policy if exists products_delete_own_unpublished on public.products;
create policy products_delete_own_unpublished on public.products
for delete to authenticated
using (created_by = (select auth.uid()) and seller_id is not null
       and private.is_seller_owner(seller_id)
       and status in ('draft','rejected','archived'));

insert into public.categories (slug,name_ar,name_en,scope,is_active,sort_order) values
('auto-engine','المحرك وملحقاته','Engine & Components','automotive',true,10),
('auto-brakes','نظام الفرامل','Brake System','automotive',true,20),
('auto-suspension','التعليق والتوجيه','Suspension & Steering','automotive',true,30),
('auto-electrical','الكهرباء والإضاءة','Electrical & Lighting','automotive',true,40),
('auto-cooling','التبريد والتكييف','Cooling & AC','automotive',true,50),
('auto-body','الهيكل والداخلية','Body & Interior','automotive',true,60),
('phone-screens','الشاشات واللمس','Screens & Touch','phones',true,110),
('phone-batteries','البطاريات والطاقة','Batteries & Power','phones',true,120),
('phone-cameras','الكاميرات','Cameras','phones',true,130),
('phone-charging','الشحن والمنافذ','Charging & Ports','phones',true,140),
('phone-boards','اللوحات والدوائر','Boards & Circuits','phones',true,150),
('phone-parts','الهياكل والأزرار','Housing & Buttons','phones',true,160)
on conflict (slug) do nothing;
grant select on public.categories to anon, authenticated;
