-- =====================================================================
-- Gallery videos
-- Videos are uploaded by the browser straight to the public "videos" bucket
-- using a one-time signed upload URL that the server issues only after a
-- role check. The server then checks the file's first bytes before saving
-- the gallery row. Same consent / safeguarding rules as photographs.
-- =====================================================================

alter table public.gallery_items
  add column media_type text not null default 'image',
  add column video_path text,
  add column video_url  text;

-- A video may have no poster image (the browser could not read a frame).
alter table public.gallery_items
  alter column image_path drop not null,
  alter column image_url  drop not null;

alter table public.gallery_items
  add constraint gallery_media_type check (media_type in ('image', 'video')),
  add constraint gallery_media_present check (
    (media_type = 'image' and image_url is not null and image_path is not null)
    or (media_type = 'video' and video_url is not null and video_path is not null)
  );

-- 50 MB is the largest single file the Supabase free plan accepts.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('videos', 'videos', true, 52428800, array['video/mp4', 'video/quicktime', 'video/webm'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
