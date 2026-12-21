-- QETAA private sourcing request media (photos and voice notes)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'sourcing-attachments',
  'sourcing-attachments',
  false,
  4194304,
  array['image/jpeg','image/png','image/webp','audio/webm','audio/mp4','audio/ogg','audio/mpeg','audio/wav','audio/x-wav']
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create table public.sourcing_request_attachments (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.sourcing_requests(id) on delete cascade,
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('image', 'audio')),
  storage_path text not null unique,
  mime_type text not null,
  file_size_bytes bigint not null check (file_size_bytes > 0 and file_size_bytes <= 4194304),
  created_at timestamptz not null default now()
);
create index sourcing_request_attachments_request_idx on public.sourcing_request_attachments(request_id, created_at);
alter table public.sourcing_request_attachments enable row level security;
grant select, insert on public.sourcing_request_attachments to authenticated;

create policy sourcing_request_attachments_read_customer_seller_admin
on public.sourcing_request_attachments for select to authenticated
using (
  exists (
    select 1 from public.sourcing_requests r
    where r.id = sourcing_request_attachments.request_id
      and (
        r.customer_id = (select auth.uid())
        or (r.status in ('submitted', 'reviewing', 'quoted') and (select private.is_approved_seller_owner()))
        or (select private.is_platform_admin())
      )
  )
);

create policy sourcing_request_attachments_insert_customer
on public.sourcing_request_attachments for insert to authenticated
with check (
  owner_user_id = (select auth.uid())
  and storage_path like ((select auth.uid())::text || '/' || request_id::text || '/%')
  and exists (
    select 1 from public.sourcing_requests r
    where r.id = sourcing_request_attachments.request_id and r.customer_id = (select auth.uid())
  )
);

drop policy if exists sourcing_attachments_upload_owner on storage.objects;
create policy sourcing_attachments_upload_owner
on storage.objects for insert to authenticated
with check (
  bucket_id = 'sourcing-attachments'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and exists (
    select 1 from public.sourcing_requests r
    where r.id::text = (storage.foldername(name))[2] and r.customer_id = (select auth.uid())
  )
);

drop policy if exists sourcing_attachments_read_request_participants on storage.objects;
create policy sourcing_attachments_read_request_participants
on storage.objects for select to authenticated
using (
  bucket_id = 'sourcing-attachments'
  and exists (
    select 1
    from public.sourcing_request_attachments a
    join public.sourcing_requests r on r.id = a.request_id
    where a.storage_path = storage.objects.name
      and (
        r.customer_id = (select auth.uid())
        or (r.status in ('submitted', 'reviewing', 'quoted') and (select private.is_approved_seller_owner()))
        or (select private.is_platform_admin())
      )
  )
);

drop policy if exists sourcing_attachments_delete_owner on storage.objects;
create policy sourcing_attachments_delete_owner
on storage.objects for delete to authenticated
using (
  bucket_id = 'sourcing-attachments'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
