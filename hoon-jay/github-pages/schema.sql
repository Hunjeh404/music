create table public.hoon_jay_access (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique check (email = lower(email)),
  can_edit boolean not null default false
);

create table public.hoon_jay_archive (
  id text primary key check (id = 'main'),
  payload jsonb not null check (jsonb_typeof(payload) = 'array'),
  revision integer not null default 1 check (revision > 0)
);

alter table public.hoon_jay_access enable row level security;
alter table public.hoon_jay_archive enable row level security;
revoke all on public.hoon_jay_access, public.hoon_jay_archive from public, anon, authenticated;
grant select (user_id, can_edit) on public.hoon_jay_access to authenticated;
grant select on public.hoon_jay_archive to authenticated;
grant update (payload, revision) on public.hoon_jay_archive to authenticated;

create policy hoon_jay_access_self on public.hoon_jay_access
for select to authenticated
using (user_id = (select auth.uid()) and email = lower((select auth.jwt()) ->> 'email'));

create policy hoon_jay_archive_read on public.hoon_jay_archive
for select to authenticated using (exists (select user_id from public.hoon_jay_access));

create policy hoon_jay_archive_edit on public.hoon_jay_archive
for update to authenticated
using (exists (select 1 from public.hoon_jay_access where can_edit))
with check (exists (select 1 from public.hoon_jay_access where can_edit));

insert into storage.buckets (id, name, public)
values ('hoon-jay-audio', 'hoon-jay-audio', false);

create policy hoon_jay_audio_read on storage.objects
for select to authenticated
using (bucket_id = 'hoon-jay-audio' and exists (select user_id from public.hoon_jay_access));

create policy hoon_jay_audio_upload on storage.objects
for insert to authenticated
with check (bucket_id = 'hoon-jay-audio' and exists (select 1 from public.hoon_jay_access where can_edit));

create policy hoon_jay_audio_delete on storage.objects
for delete to authenticated
using (bucket_id = 'hoon-jay-audio' and exists (select 1 from public.hoon_jay_access where can_edit));
