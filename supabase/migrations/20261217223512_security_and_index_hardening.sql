-- QETAA security and foreign-key index hardening

-- Index every foreign key identified by the Supabase database linter.
create index categories_parent_id_idx on public.categories(parent_id);
create index products_created_by_idx on public.products(created_by);
create index sourcing_requests_category_id_idx on public.sourcing_requests(category_id);
create index sourcing_requests_customer_id_idx on public.sourcing_requests(customer_id);
create index sourcing_quotes_product_id_idx on public.sourcing_quotes(product_id);
create index sourcing_quotes_seller_id_idx on public.sourcing_quotes(seller_id);
create index order_items_product_id_idx on public.order_items(product_id);
create index order_items_seller_id_idx on public.order_items(seller_id);
create index vehicle_fitments_product_id_idx on public.vehicle_fitments(product_id);
create index phone_compatibilities_product_id_idx on public.phone_compatibilities(product_id);

-- Keep seller legal/contact details outside the publicly readable seller directory.
create table public.seller_private_details (
  seller_id uuid primary key references public.seller_profiles(id) on delete cascade,
  legal_name text,
  contact_phone text,
  contact_email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.seller_private_details enable row level security;
grant select, insert on public.seller_private_details to authenticated;
grant update (legal_name, contact_phone, contact_email) on public.seller_private_details to authenticated;

create policy "seller_private_details_select_own" on public.seller_private_details
for select to authenticated
using (exists (
  select 1 from public.seller_profiles s
  where s.id = seller_private_details.seller_id
    and s.owner_user_id = (select auth.uid())
));
create policy "seller_private_details_insert_own" on public.seller_private_details
for insert to authenticated
with check (exists (
  select 1 from public.seller_profiles s
  where s.id = seller_private_details.seller_id
    and s.owner_user_id = (select auth.uid())
));
create policy "seller_private_details_update_own" on public.seller_private_details
for update to authenticated
using (exists (
  select 1 from public.seller_profiles s
  where s.id = seller_private_details.seller_id
    and s.owner_user_id = (select auth.uid())
))
with check (exists (
  select 1 from public.seller_profiles s
  where s.id = seller_private_details.seller_id
    and s.owner_user_id = (select auth.uid())
));

-- Restrict the public seller directory to non-sensitive business listing fields.
revoke select, insert on public.seller_profiles from anon, authenticated;
grant select (id, owner_user_id, display_name, city, status, created_at, updated_at)
  on public.seller_profiles to anon, authenticated;
grant insert (owner_user_id, display_name, city)
  on public.seller_profiles to authenticated;

-- Only approved sellers may discover open sourcing requests.
drop policy "sourcing_requests_customer_or_seller_read" on public.sourcing_requests;
create policy "sourcing_requests_customer_or_approved_seller_read" on public.sourcing_requests
for select to authenticated
using (
  customer_id = (select auth.uid())
  or (
    status in ('submitted', 'reviewing', 'quoted')
    and exists (
      select 1 from public.seller_profiles s
      where s.owner_user_id = (select auth.uid())
        and s.status = 'approved'
    )
  )
);

-- Keep request contact data private to the customer. Sellers only see the request specification.
revoke select, insert on public.sourcing_requests from authenticated;
grant select (
  id, category_id, part_name, part_number, description, scope,
  vehicle_make, vehicle_model, vehicle_year, vehicle_engine,
  phone_manufacturer, phone_model, city, status, created_at, updated_at
) on public.sourcing_requests to authenticated;
grant insert (
  customer_id, category_id, part_name, part_number, description, scope,
  vehicle_make, vehicle_model, vehicle_year, vehicle_engine,
  phone_manufacturer, phone_model, city
) on public.sourcing_requests to authenticated;


-- Do not expose internal user identifiers in the public seller directory.
revoke select (owner_user_id) on public.seller_profiles from anon, authenticated;
