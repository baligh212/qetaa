-- Public product photos; writes are limited to approved sellers' own pending products.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images','product-images',true,4194304,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update
set public = true,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

grant update (image_url) on public.products to authenticated;

drop policy if exists product_images_upload_approved_owner on storage.objects;
create policy product_images_upload_approved_owner
on storage.objects for insert to authenticated
with check (
  bucket_id = 'product-images'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and exists (
    select 1
    from public.products p
    where p.id::text = (storage.foldername(name))[2]
      and p.created_by = (select auth.uid())
      and p.status = 'pending_review'
      and p.seller_id is not null
      and (select private.is_seller_owner(p.seller_id))
  )
);

drop policy if exists product_images_delete_own_pending on storage.objects;
create policy product_images_delete_own_pending
on storage.objects for delete to authenticated
using (
  bucket_id = 'product-images'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and exists (
    select 1
    from public.products p
    where p.id::text = (storage.foldername(name))[2]
      and p.created_by = (select auth.uid())
      and p.seller_id is not null
      and (select private.is_seller_owner(p.seller_id))
  )
);
