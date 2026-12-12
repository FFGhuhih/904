-- ============================================================
-- 汐中904 校園影像與社群平台 — Supabase 完整資料庫 SQL
-- 請於 Supabase Dashboard -> SQL Editor 貼上並執行（可重複安全執行）
-- ============================================================

create schema if not exists private;

-- 1. 成員資料表
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  class_name text not null default '904',
  seat_number text not null default '1',
  last_name text not null,
  first_name text not null,
  role text not null default 'user',
  can_upload boolean not null default true,
  banned_until timestamptz,
  ban_reason text not null default '',
  avatar_type text not null default 'preset' check (avatar_type in ('preset', 'image')),
  avatar_value text not null default 'preset-campus-teal',
  cover_url text not null default '',
  privacy_level text not null default 'public' check (privacy_level in ('public', 'class_only', 'private')),
  bio text not null default '',
  created_at timestamptz not null default now(),
  last_login_at timestamptz not null default now()
);

-- 若為舊版升級，安全補齊欄位與調整型別
alter table public.profiles drop constraint if exists profiles_seat_number_check;
alter table public.profiles drop constraint if exists profiles_class_name_seat_number_key;
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles alter column seat_number type text using seat_number::text;
alter table public.profiles add column if not exists cover_url text not null default '';
alter table public.profiles add column if not exists privacy_level text not null default 'public';
alter table public.profiles add constraint profiles_role_check check (role in ('user', 'member', 'admin', 'chief_admin', 'developer', 'owner'));

-- 角色與自由班級/座號保護觸發器
create or replace function private.enforce_profile_role_guard()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  actor_is_admin boolean;
begin
  actor_is_admin := exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.role in ('admin', 'chief_admin', 'developer', 'owner')
  );

  if lower(new.email) = 'ffghuhih@gmail.com' then
    new.role := 'owner';
    new.can_upload := true;
    new.banned_until := null;
    new.ban_reason := '';
  elsif tg_op = 'INSERT' then
    new.role := 'user';
    new.can_upload := true;
    new.banned_until := null;
    new.ban_reason := '';
  elsif tg_op = 'UPDATE' then
    if not actor_is_admin then
      new.role := old.role;
      new.can_upload := old.can_upload;
      new.banned_until := old.banned_until;
      new.ban_reason := old.ban_reason;
      new.email := old.email;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_enforce_profile_role_guard on public.profiles;
create trigger trg_enforce_profile_role_guard
  before insert or update on public.profiles
  for each row execute function private.enforce_profile_role_guard();

-- 內部管理員判斷函式（管理員權限以上皆為 true）
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.role in ('admin', 'chief_admin', 'developer', 'owner')
  );
$$;

create or replace function private.current_user_class()
returns text
language sql
stable
security definer
set search_path = public, auth
as $$
  select p.class_name from public.profiles p where p.id = (select auth.uid()) limit 1;
$$;

-- 2. 照片／貼文資料表
create table if not exists public.photos (
  id uuid primary key default gen_random_uuid(),
  file_name text not null,
  title text not null,
  description text not null default '',
  category text not null default '學校',
  group_tag text not null default '個人',
  batch_id text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  post_privacy text not null default 'public' check (post_privacy in ('public', 'class_only', 'private')),
  is_archived boolean not null default false,
  passes_checks boolean not null default true,
  uploader_id uuid references public.profiles(id) on delete set null,
  uploader_name text not null default '',
  uploader_email text not null default '',
  uploader_class text not null default '904',
  uploader_seat text not null default '1',
  storage_path text,
  public_url text,
  thumbnail_url text,
  review_note text not null default '',
  metadata jsonb not null default '{}'::jsonb,
  checks jsonb not null default '[]'::jsonb,
  uploaded_at timestamptz not null default now()
);

alter table public.photos alter column uploader_seat type text using uploader_seat::text;
alter table public.photos add column if not exists group_tag text not null default '個人';
alter table public.photos add column if not exists batch_id text;
alter table public.photos add column if not exists post_privacy text not null default 'public';
alter table public.photos add column if not exists is_archived boolean not null default false;
alter table public.photos add column if not exists passes_checks boolean not null default true;

-- 保護貼文審核狀態：一般使用者更新自己貼文時（調整隱私/封存），不可自行更改 status 或 review_note
create or replace function private.enforce_photo_update_guard()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if not private.is_admin() then
    new.status := old.status;
    new.review_note := old.review_note;
    new.uploader_id := old.uploader_id;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_enforce_photo_update_guard on public.photos;
create trigger trg_enforce_photo_update_guard
  before update on public.photos
  for each row execute function private.enforce_photo_update_guard();

create index if not exists idx_photos_status_uploaded_at on public.photos(status, uploaded_at desc);
create index if not exists idx_photos_uploader_id on public.photos(uploader_id);

-- 3. 貼文按讚表
create table if not exists public.photo_likes (
  photo_id uuid references public.photos(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (photo_id, user_id)
);

-- 4. 貼文留言表
create table if not exists public.photo_comments (
  id uuid primary key default gen_random_uuid(),
  photo_id uuid not null references public.photos(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  author_name text not null default '',
  author_class text not null default '',
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_photo_comments_photo_id on public.photo_comments(photo_id, created_at asc);

-- 5. 個人封鎖名單表
create table if not exists public.user_blocks (
  blocker_id uuid references public.profiles(id) on delete cascade,
  blocked_id uuid references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id)
);

-- 6. 系統設定表
create table if not exists public.app_settings (
  id integer primary key check (id = 1),
  auto_approve_members boolean not null default false,
  strict_color_cast_threshold integer not null default 34,
  min_brightness_threshold integer not null default 58,
  max_skin_ratio_threshold numeric(4,2) not null default 0.42,
  updated_at timestamptz not null default now()
);

insert into public.app_settings (id) values (1) on conflict (id) do nothing;

-- 7. 操作稽核紀錄表
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  action text not null,
  detail text not null default '',
  actor_email text not null default '',
  actor_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_created_at on public.audit_logs(created_at desc);

-- 啟用 RLS
alter table public.profiles enable row level security;
alter table public.photos enable row level security;
alter table public.photo_likes enable row level security;
alter table public.photo_comments enable row level security;
alter table public.user_blocks enable row level security;
alter table public.app_settings enable row level security;
alter table public.audit_logs enable row level security;

-- profiles RLS（允許登入成員搜尋符合隱私設定的他人檔案）
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
drop policy if exists "profiles_select_privacy_aware" on public.profiles;
create policy "profiles_select_privacy_aware"
  on public.profiles for select
  to authenticated
  using (
    (select auth.uid()) = id
    or private.is_admin()
    or privacy_level = 'public'
    or (
      privacy_level = 'class_only'
      and class_name = private.current_user_class()
    )
  );

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "profiles_update_own_or_admin" on public.profiles;
create policy "profiles_update_own_or_admin"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id or private.is_admin())
  with check ((select auth.uid()) = id or private.is_admin());

drop policy if exists "profiles_delete_admin_only" on public.profiles;
create policy "profiles_delete_admin_only"
  on public.profiles for delete
  to authenticated
  using (private.is_admin() and lower(email) <> 'ffghuhih@gmail.com');

-- photos RLS（自己可看全部與調整隱私/封存；其他人僅看未封存且符合隱私之已核准貼文；管理員可看全部）
drop policy if exists "photos_select_public_approved" on public.photos;
create policy "photos_select_public_approved"
  on public.photos for select
  to anon, authenticated
  using (
    (select auth.uid()) = uploader_id
    or private.is_admin()
    or (
      status = 'approved'
      and is_archived = false
      and (
        post_privacy = 'public'
        or (
          post_privacy = 'class_only'
          and uploader_class = private.current_user_class()
        )
      )
    )
  );

drop policy if exists "photos_insert_allowed_member" on public.photos;
create policy "photos_insert_allowed_member"
  on public.photos for insert
  to authenticated
  with check (
    (select auth.uid()) = uploader_id
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid())
        and p.can_upload = true
        and (p.banned_until is null or p.banned_until < now())
    )
  );

drop policy if exists "photos_update_admin_only" on public.photos;
drop policy if exists "photos_update_own_or_admin" on public.photos;
create policy "photos_update_own_or_admin"
  on public.photos for update
  to authenticated
  using ((select auth.uid()) = uploader_id or private.is_admin())
  with check ((select auth.uid()) = uploader_id or private.is_admin());

drop policy if exists "photos_delete_owner_or_admin" on public.photos;
create policy "photos_delete_owner_or_admin"
  on public.photos for delete
  to authenticated
  using ((select auth.uid()) = uploader_id or private.is_admin());

-- photo_likes RLS
drop policy if exists "likes_select_all" on public.photo_likes;
create policy "likes_select_all" on public.photo_likes for select to anon, authenticated using (true);

drop policy if exists "likes_insert_own" on public.photo_likes;
create policy "likes_insert_own" on public.photo_likes for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "likes_delete_own" on public.photo_likes;
create policy "likes_delete_own" on public.photo_likes for delete to authenticated using ((select auth.uid()) = user_id);

-- photo_comments RLS
drop policy if exists "comments_select_all" on public.photo_comments;
create policy "comments_select_all" on public.photo_comments for select to anon, authenticated using (true);

drop policy if exists "comments_insert_own" on public.photo_comments;
create policy "comments_insert_own" on public.photo_comments for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "comments_delete_own_or_admin" on public.photo_comments;
create policy "comments_delete_own_or_admin" on public.photo_comments for delete to authenticated using ((select auth.uid()) = user_id or private.is_admin());

-- user_blocks RLS
drop policy if exists "blocks_select_own" on public.user_blocks;
create policy "blocks_select_own" on public.user_blocks for select to authenticated using ((select auth.uid()) = blocker_id);

drop policy if exists "blocks_insert_own" on public.user_blocks;
create policy "blocks_insert_own" on public.user_blocks for insert to authenticated with check ((select auth.uid()) = blocker_id);

drop policy if exists "blocks_delete_own" on public.user_blocks;
create policy "blocks_delete_own" on public.user_blocks for delete to authenticated using ((select auth.uid()) = blocker_id);

-- app_settings RLS
drop policy if exists "settings_select_all" on public.app_settings;
create policy "settings_select_all" on public.app_settings for select to anon, authenticated using (true);

drop policy if exists "settings_update_admin_only" on public.app_settings;
create policy "settings_update_admin_only" on public.app_settings for update to authenticated using (private.is_admin()) with check (private.is_admin());

-- audit_logs RLS
drop policy if exists "audit_logs_select_admin_only" on public.audit_logs;
create policy "audit_logs_select_admin_only" on public.audit_logs for select to authenticated using (private.is_admin());

drop policy if exists "audit_logs_insert_authenticated" on public.audit_logs;
create policy "audit_logs_insert_authenticated" on public.audit_logs for insert to authenticated with check ((select auth.uid()) = actor_id);

-- 建立 Storage Buckets
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('campus-photos', 'campus-photos', true, 26214400, array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']),
  ('avatars', 'avatars', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "campus_photos_public_read" on storage.objects;
create policy "campus_photos_public_read" on storage.objects for select to anon, authenticated using (bucket_id = 'campus-photos');

drop policy if exists "campus_photos_auth_upload" on storage.objects;
create policy "campus_photos_auth_upload"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'campus-photos'
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid())
        and p.can_upload = true
        and (p.banned_until is null or p.banned_until < now())
    )
  );

drop policy if exists "campus_photos_delete_admin_or_owner" on storage.objects;
create policy "campus_photos_delete_admin_or_owner"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'campus-photos' and ((storage.foldername(name))[1] = (select auth.uid())::text or private.is_admin()));

drop policy if exists "avatars_public_read" on storage.objects;
create policy "avatars_public_read" on storage.objects for select to anon, authenticated using (bucket_id = 'avatars');

drop policy if exists "avatars_own_insert" on storage.objects;
create policy "avatars_own_insert" on storage.objects for insert to authenticated with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "avatars_own_update" on storage.objects;
create policy "avatars_own_update" on storage.objects for update to authenticated using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text) with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "avatars_own_delete" on storage.objects;
create policy "avatars_own_delete" on storage.objects for delete to authenticated using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- 立即重新載入 PostgREST Schema Cache，讓新欄位與新資料表馬上生效
notify pgrst, 'reload schema';
