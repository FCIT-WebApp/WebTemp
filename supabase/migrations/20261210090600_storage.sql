-- ============================================================================
-- 20261210090600 — Storage buckets and policies
-- ----------------------------------------------------------------------------
-- public-media       Public website images (hero, news covers, gallery).
--                    Anyone can read; uploads need create/edit on a CMS module.
--                    Path: <module>/<yyyy>/<file>   e.g. news/2026/cover.jpg
-- private-documents  Evidence, internal documents, quality reports.
--                    NEVER public. Path: <module>/<record_id>/<file>
--                    Read/write is checked against the record's own RLS
--                    (evidence visibility, document visibility, …).
-- The V2 bucket "fcit-files" was public; it is not used by V3.
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('public-media', 'public-media', true, 10485760,
   array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/svg+xml']),
  ('private-documents', 'private-documents', false, 52428800,
   array['application/pdf', 'application/zip', 'image/jpeg', 'image/png',
         'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
         'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
         'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
         'text/csv'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- First path segment = module key.
create or replace function public.storage_module(p_name text) returns text
language sql immutable as $$ select split_part(p_name, '/', 1) $$;

-- Second path segment = record id (private bucket).
create or replace function public.storage_record(p_name text) returns text
language sql immutable as $$ select split_part(p_name, '/', 2) $$;

create or replace function public.can_read_private_object(p_name text) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare
  m text := public.storage_module(p_name);
  r text := public.storage_record(p_name);
begin
  if auth.uid() is null then return false; end if;
  if m = 'evidence' then
    return public.can_see_evidence(r);
  elsif m = 'documents' then
    -- documents RLS (incl. restricted visibility) evaluated as the caller
    return exists (
      select 1 from public.documents d
      where d.id = r and (d.created_by = auth.uid()
        or public.can_access('documents', 'view', d.department_id, d.created_by)
        or public.is_publicly_visible(d.status, d.deleted_at, d.publish_at, d.expires_at) and d.visibility = 'public')
      and (d.visibility <> 'restricted' or d.created_by = auth.uid()
           or public.can_access('documents', 'approve', d.department_id, d.created_by)));
  elsif m = 'quality_reports' then
    return exists (select 1 from public.quality_reports q
                   where q.id = r and public.can_access('quality_reports', 'view', q.department_id, q.created_by));
  else
    return public.has_permission(m, 'view');
  end if;
end $$;

create or replace function public.can_write_private_object(p_name text) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare
  m text := public.storage_module(p_name);
  r text := public.storage_record(p_name);
begin
  if auth.uid() is null then return false; end if;
  if m = 'evidence' then
    return public.can_contribute_evidence(r);
  elsif m = 'documents' then
    return exists (select 1 from public.documents d
                   where d.id = r and d.status in ('draft', 'under_review')
                     and public.can_access('documents', 'edit', d.department_id, d.created_by));
  elsif m = 'quality_reports' then
    return exists (select 1 from public.quality_reports q
                   where q.id = r and q.status in ('draft', 'under_review')
                     and public.can_access('quality_reports', 'edit', q.department_id, q.created_by));
  else
    return public.has_permission(m, 'create') or public.has_permission(m, 'edit');
  end if;
end $$;

-- ---- public-media ---------------------------------------------------------
drop policy if exists "public media read" on storage.objects;
create policy "public media read" on storage.objects for select to anon, authenticated
  using (bucket_id = 'public-media');

drop policy if exists "public media insert" on storage.objects;
create policy "public media insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'public-media'
              and (public.has_permission(public.storage_module(name), 'create')
                   or public.has_permission(public.storage_module(name), 'edit')));

drop policy if exists "public media update" on storage.objects;
create policy "public media update" on storage.objects for update to authenticated
  using (bucket_id = 'public-media' and public.has_permission(public.storage_module(name), 'edit'))
  with check (bucket_id = 'public-media' and public.has_permission(public.storage_module(name), 'edit'));

drop policy if exists "public media delete" on storage.objects;
create policy "public media delete" on storage.objects for delete to authenticated
  using (bucket_id = 'public-media' and public.has_permission(public.storage_module(name), 'delete'));

-- ---- private-documents ----------------------------------------------------
drop policy if exists "private documents read" on storage.objects;
create policy "private documents read" on storage.objects for select to authenticated
  using (bucket_id = 'private-documents' and public.can_read_private_object(name));

drop policy if exists "private documents insert" on storage.objects;
create policy "private documents insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'private-documents' and public.can_write_private_object(name));

-- Versions are immutable: no update policy. Deletion only by module deleters.
drop policy if exists "private documents delete" on storage.objects;
create policy "private documents delete" on storage.objects for delete to authenticated
  using (bucket_id = 'private-documents' and public.has_permission(public.storage_module(name), 'delete'));
