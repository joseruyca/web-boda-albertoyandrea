-- Provider-specific size cap. Nothing is copied, removed or made public.
alter table public.wedding_media
  add column if not exists remote_upload_id text;
alter table public.wedding_media
  drop constraint if exists wedding_media_size_check,
  add constraint wedding_media_size_check check (
   size >= 1 and (size <= 52428800 or
   (object_key like 'r2/album/%' and mime in ('video/mp4','video/quicktime','video/webm') and size <= 2147483648))
  );
