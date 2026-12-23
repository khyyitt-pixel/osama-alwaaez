-- أسامة الواعظ — مخطط قاعدة البيانات (Supabase / Postgres)
-- شغّله من SQL Editor في مشروع Supabase.

create table if not exists public.waaez_poems (
  id text primary key,
  title text not null,
  poet text,
  meter text,
  verses int,
  duration text,
  youtube text,
  audio text,
  source text,
  in_user_list boolean default false,
  released boolean default true,
  updated_at timestamptz default now()
);

create table if not exists public.waaez_favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  poem_id text not null references public.waaez_poems(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (user_id, poem_id)
);

create table if not exists public.waaez_playlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  created_at timestamptz default now()
);

create table if not exists public.waaez_playlist_items (
  playlist_id uuid not null references public.waaez_playlists(id) on delete cascade,
  poem_id text not null references public.waaez_poems(id) on delete cascade,
  position int default 0,
  primary key (playlist_id, poem_id)
);

alter table public.waaez_poems enable row level security;
alter table public.waaez_favorites enable row level security;
alter table public.waaez_playlists enable row level security;
alter table public.waaez_playlist_items enable row level security;

drop policy if exists waaez_poems_read on public.waaez_poems;
create policy waaez_poems_read on public.waaez_poems for select using (true);

drop policy if exists waaez_fav_own on public.waaez_favorites;
create policy waaez_fav_own on public.waaez_favorites for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists waaez_pl_own on public.waaez_playlists;
create policy waaez_pl_own on public.waaez_playlists for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists waaez_pli_own on public.waaez_playlist_items;
create policy waaez_pli_own on public.waaez_playlist_items for all
  using (exists (select 1 from public.waaez_playlists p where p.id = playlist_id and p.user_id = auth.uid()))
  with check (exists (select 1 from public.waaez_playlists p where p.id = playlist_id and p.user_id = auth.uid()));
