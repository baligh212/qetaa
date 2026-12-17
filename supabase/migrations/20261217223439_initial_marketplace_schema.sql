-- QETAA initial marketplace schema
-- Additive MVP foundation. All public-schema tables use explicit grants and RLS.

create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  phone_e164 text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.seller_profiles (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null unique references auth.users(id) on delete cascade,
  display_name text not null,
  legal_name text,
  contact_phone text,
  city text not null default 'Aden',
  status text not null default 'pending_review'
    check (status in ('pending_review', 'approved', 'rejected', 'suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.categories(id) on delete set null,
  slug text not null unique,
  name_ar text not null,
  name_en text,
  scope text not null check (scope in ('automotive', 'phones', 'general')),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid references public.seller_profiles(id) on delete restrict,
  category_id uuid not null references public.categories(id) on delete restrict,
  created_by uuid references auth.users(id) on delete set null,
  sku text unique,
  title_ar text not null,
  title_en text,
  description text,
  brand text,
  condition text not null default 'new'
    check (condition in ('new', 'used', 'refurbished')),
  status text not null default 'draft'
    check (status in ('draft', 'pending_review', 'active', 'rejected', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.product_prices (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  currency_code text not null check (currency_code ~ '^[A-Z]{3}$'),
  amount numeric(14,2) not null check (amount >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (product_id, currency_code)
);

create table public.product_part_numbers (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  part_number text not null,
  normalized_part_number text not null,
  number_type text not null default 'oem'
    check (number_type in ('oem', 'manufacturer', 'aftermarket', 'cross_reference')),
  created_at timestamptz not null default now(),
  unique (product_id, normalized_part_number)
);

create table public.vehicle_fitments (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  make text not null,
  model text not null,
  year_start smallint,
  year_end smallint,
  engine_code text,
  trim text,
  notes text,
  check (year_start is null or year_start between 1900 and 2200),
  check (year_end is null or year_end between 1900 and 2200),
  check (year_start is null or year_end is null or year_end >= year_start),
  created_at timestamptz not null default now()
);

create table public.phone_compatibilities (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  manufacturer text not null,
  model text not null,
  variant text,
  notes text,
  created_at timestamptz not null default now()
);

create table public.inventory_levels (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  location_code text not null default 'default',
  quantity integer not null default 0 check (quantity >= 0),
  reserved_quantity integer not null default 0 check (reserved_quantity >= 0),
  updated_at timestamptz not null default now(),
  check (reserved_quantity <= quantity),
  unique (product_id, location_code)
);

create table public.sourcing_requests (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  part_name text not null,
  part_number text,
  description text,
  scope text not null check (scope in ('automotive', 'phones')),
  vehicle_make text,
  vehicle_model text,
  vehicle_year smallint,
  vehicle_engine text,
  phone_manufacturer text,
  phone_model text,
  city text not null default 'Aden',
  status text not null default 'submitted'
    check (status in ('submitted', 'reviewing', 'quoted', 'accepted', 'unavailable', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.sourcing_request_contacts (
  request_id uuid primary key references public.sourcing_requests(id) on delete cascade,
  contact_name text,
  phone_e164 text not null,
  email text,
  created_at timestamptz not null default now()
);

create table public.sourcing_quotes (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.sourcing_requests(id) on delete cascade,
  seller_id uuid not null references public.seller_profiles(id) on delete restrict,
  product_id uuid references public.products(id) on delete set null,
  amount numeric(14,2) not null check (amount >= 0),
  currency_code text not null check (currency_code ~ '^[A-Z]{3}$'),
  quantity_available integer not null default 1 check (quantity_available > 0),
  notes text,
  valid_until timestamptz,
  status text not null default 'quoted'
    check (status in ('quoted', 'accepted', 'rejected', 'withdrawn')),
  created_at timestamptz not null default now(),
  unique (request_id, seller_id)
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references auth.users(id) on delete restrict,
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded')),
  currency_code text not null check (currency_code ~ '^[A-Z]{3}$'),
  subtotal numeric(14,2) not null check (subtotal >= 0),
  delivery_fee numeric(14,2) not null default 0 check (delivery_fee >= 0),
  total numeric(14,2) not null check (total >= 0),
  shipping_address jsonb not null default '{}'::jsonb,
  customer_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (total = subtotal + delivery_fee)
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  seller_id uuid references public.seller_profiles(id) on delete set null,
  product_title_snapshot text not null,
  part_number_snapshot text,
  quantity integer not null check (quantity > 0),
  unit_price numeric(14,2) not null check (unit_price >= 0),
  line_total numeric(14,2) not null check (line_total >= 0),
  currency_code text not null check (currency_code ~ '^[A-Z]{3}$'),
  created_at timestamptz not null default now(),
  check (line_total = unit_price * quantity)
);

create index products_category_status_idx on public.products(category_id, status);
create index products_seller_status_idx on public.products(seller_id, status);
create index product_prices_currency_idx on public.product_prices(currency_code, is_active);
create index part_numbers_normalized_idx on public.product_part_numbers(normalized_part_number);
create index vehicle_fitments_lookup_idx on public.vehicle_fitments(make, model, year_start, year_end);
create index phone_compatibility_lookup_idx on public.phone_compatibilities(manufacturer, model);
create index sourcing_requests_status_scope_idx on public.sourcing_requests(status, scope, created_at desc);
create index sourcing_quotes_request_idx on public.sourcing_quotes(request_id, status);
create index orders_customer_created_idx on public.orders(customer_id, created_at desc);
create index order_items_order_idx on public.order_items(order_id);

alter table public.profiles enable row level security;
alter table public.seller_profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_prices enable row level security;
alter table public.product_part_numbers enable row level security;
alter table public.vehicle_fitments enable row level security;
alter table public.phone_compatibilities enable row level security;
alter table public.inventory_levels enable row level security;
alter table public.sourcing_requests enable row level security;
alter table public.sourcing_request_contacts enable row level security;
alter table public.sourcing_quotes enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

revoke all on all tables in schema public from anon, authenticated;
grant all on all tables in schema public to service_role;

grant select, insert on public.profiles to authenticated;
grant update (display_name, phone_e164) on public.profiles to authenticated;
grant select, insert on public.seller_profiles to authenticated;
grant select on public.categories to anon, authenticated;
grant select, insert on public.products to authenticated;
grant select, insert on public.product_prices to authenticated;
grant select, insert on public.product_part_numbers to authenticated;
grant select, insert on public.vehicle_fitments to authenticated;
grant select, insert on public.phone_compatibilities to authenticated;
grant select, insert on public.inventory_levels to authenticated;
grant select, insert on public.sourcing_requests to authenticated;
grant select, insert on public.sourcing_request_contacts to authenticated;
grant select, insert on public.sourcing_quotes to authenticated;
grant select on public.orders, public.order_items to authenticated;

create policy "profiles_select_own" on public.profiles
for select to authenticated using ((select auth.uid()) = user_id);
create policy "profiles_insert_own" on public.profiles
for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "profiles_update_own" on public.profiles
for update to authenticated using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "seller_profiles_select_approved_or_own" on public.seller_profiles
for select to anon, authenticated
using (status = 'approved' or (select auth.uid()) = owner_user_id);
create policy "seller_profiles_insert_own_pending" on public.seller_profiles
for insert to authenticated
with check ((select auth.uid()) = owner_user_id and status = 'pending_review');

create policy "categories_read_active" on public.categories
for select to anon, authenticated using (is_active = true);

create policy "products_read_active_or_own_draft" on public.products
for select to anon, authenticated
using (
  status = 'active'
  or (
    (select auth.uid()) is not null
    and exists (
      select 1 from public.seller_profiles s
      where s.id = products.seller_id
        and s.owner_user_id = (select auth.uid())
    )
  )
);
create policy "products_insert_own_draft" on public.products
for insert to authenticated
with check (
  status = 'draft'
  and created_by = (select auth.uid())
  and seller_id is not null
  and exists (
    select 1 from public.seller_profiles s
    where s.id = products.seller_id
      and s.owner_user_id = (select auth.uid())
      and s.status = 'approved'
  )
);

create policy "product_prices_read_visible_product" on public.product_prices
for select to anon, authenticated
using (exists (
  select 1 from public.products p
  where p.id = product_prices.product_id
    and (
      p.status = 'active'
      or exists (
        select 1 from public.seller_profiles s
        where s.id = p.seller_id and s.owner_user_id = (select auth.uid())
      )
    )
));
create policy "product_prices_insert_own_draft" on public.product_prices
for insert to authenticated
with check (exists (
  select 1 from public.products p
  join public.seller_profiles s on s.id = p.seller_id
  where p.id = product_prices.product_id
    and p.status = 'draft'
    and s.owner_user_id = (select auth.uid())
    and s.status = 'approved'
));

create policy "part_numbers_read_visible_product" on public.product_part_numbers
for select to anon, authenticated
using (exists (
  select 1 from public.products p
  where p.id = product_part_numbers.product_id
    and (p.status = 'active' or exists (
      select 1 from public.seller_profiles s
      where s.id = p.seller_id and s.owner_user_id = (select auth.uid())
    ))
));
create policy "part_numbers_insert_own_draft" on public.product_part_numbers
for insert to authenticated
with check (exists (
  select 1 from public.products p
  join public.seller_profiles s on s.id = p.seller_id
  where p.id = product_part_numbers.product_id
    and p.status = 'draft'
    and s.owner_user_id = (select auth.uid())
    and s.status = 'approved'
));

create policy "vehicle_fitments_read_visible_product" on public.vehicle_fitments
for select to anon, authenticated
using (exists (
  select 1 from public.products p
  where p.id = vehicle_fitments.product_id
    and (p.status = 'active' or exists (
      select 1 from public.seller_profiles s
      where s.id = p.seller_id and s.owner_user_id = (select auth.uid())
    ))
));
create policy "vehicle_fitments_insert_own_draft" on public.vehicle_fitments
for insert to authenticated
with check (exists (
  select 1 from public.products p
  join public.seller_profiles s on s.id = p.seller_id
  where p.id = vehicle_fitments.product_id
    and p.status = 'draft'
    and s.owner_user_id = (select auth.uid())
    and s.status = 'approved'
));

create policy "phone_compat_read_visible_product" on public.phone_compatibilities
for select to anon, authenticated
using (exists (
  select 1 from public.products p
  where p.id = phone_compatibilities.product_id
    and (p.status = 'active' or exists (
      select 1 from public.seller_profiles s
      where s.id = p.seller_id and s.owner_user_id = (select auth.uid())
    ))
));
create policy "phone_compat_insert_own_draft" on public.phone_compatibilities
for insert to authenticated
with check (exists (
  select 1 from public.products p
  join public.seller_profiles s on s.id = p.seller_id
  where p.id = phone_compatibilities.product_id
    and p.status = 'draft'
    and s.owner_user_id = (select auth.uid())
    and s.status = 'approved'
));

create policy "inventory_read_visible_product" on public.inventory_levels
for select to anon, authenticated
using (exists (
  select 1 from public.products p
  where p.id = inventory_levels.product_id
    and (p.status = 'active' or exists (
      select 1 from public.seller_profiles s
      where s.id = p.seller_id and s.owner_user_id = (select auth.uid())
    ))
));
create policy "inventory_insert_own_draft" on public.inventory_levels
for insert to authenticated
with check (exists (
  select 1 from public.products p
  join public.seller_profiles s on s.id = p.seller_id
  where p.id = inventory_levels.product_id
    and p.status = 'draft'
    and s.owner_user_id = (select auth.uid())
    and s.status = 'approved'
));

create policy "sourcing_requests_customer_or_seller_read" on public.sourcing_requests
for select to authenticated
using (
  customer_id = (select auth.uid())
  or status in ('submitted', 'reviewing', 'quoted')
);
create policy "sourcing_requests_insert_own" on public.sourcing_requests
for insert to authenticated
with check (customer_id = (select auth.uid()) and status = 'submitted');
create policy "sourcing_contacts_customer_read" on public.sourcing_request_contacts
for select to authenticated
using (exists (
  select 1 from public.sourcing_requests r
  where r.id = sourcing_request_contacts.request_id
    and r.customer_id = (select auth.uid())
));
create policy "sourcing_contacts_customer_insert" on public.sourcing_request_contacts
for insert to authenticated
with check (exists (
  select 1 from public.sourcing_requests r
  where r.id = sourcing_request_contacts.request_id
    and r.customer_id = (select auth.uid())
));

create policy "sourcing_quotes_seller_or_customer_read" on public.sourcing_quotes
for select to authenticated
using (
  exists (
    select 1 from public.seller_profiles s
    where s.id = sourcing_quotes.seller_id
      and s.owner_user_id = (select auth.uid())
  )
  or exists (
    select 1 from public.sourcing_requests r
    where r.id = sourcing_quotes.request_id
      and r.customer_id = (select auth.uid())
  )
);
create policy "sourcing_quotes_insert_approved_seller" on public.sourcing_quotes
for insert to authenticated
with check (
  status = 'quoted'
  and exists (
    select 1 from public.seller_profiles s
    where s.id = sourcing_quotes.seller_id
      and s.owner_user_id = (select auth.uid())
      and s.status = 'approved'
  )
  and exists (
    select 1 from public.sourcing_requests r
    where r.id = sourcing_quotes.request_id
      and r.status in ('submitted', 'reviewing', 'quoted')
  )
  and (
    sourcing_quotes.product_id is null
    or exists (
      select 1 from public.products p
      where p.id = sourcing_quotes.product_id
        and p.seller_id = sourcing_quotes.seller_id
        and p.status = 'active'
    )
  )
);

create policy "orders_customer_read_own" on public.orders
for select to authenticated using (customer_id = (select auth.uid()));
create policy "order_items_customer_read_own" on public.order_items
for select to authenticated using (exists (
  select 1 from public.orders o
  where o.id = order_items.order_id
    and o.customer_id = (select auth.uid())
));
