-- MadenciHome — Faz 1 (Çekirdek MVP) Veritabanı Şeması
-- Supabase SQL Editor üzerinden veya CLI ile çalıştırılır.

create extension if not exists "pgcrypto";

-- 1. Aileler
create table if not exists public.families (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  invite_code text not null unique,
  created_at timestamptz not null default now()
);

-- 2. Aile Üyeleri
create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  name text not null,
  role text not null check (role in ('parent', 'child', 'caregiver')) default 'parent',
  color text not null default '#C95D3A',
  points integer not null default 0,
  created_at timestamptz not null default now()
);

-- 3. Ortak Takvim Etkinlikleri
create table if not exists public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  title text not null,
  start_at timestamptz not null,
  end_at timestamptz not null,
  category text not null check (category in ('school', 'health', 'family', 'work')) default 'family',
  member_ids uuid[] not null default '{}',
  reminder_minutes integer not null default 30,
  reminder_sent boolean not null default false,
  note text default '',
  created_by uuid references public.members(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 4. Görev ve Sorumluluklar
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  title text not null,
  assignee_id uuid references public.members(id) on delete set null,
  due_date date not null default current_date,
  recurrence text not null check (recurrence in ('once', 'daily', 'weekly')) default 'once',
  completed boolean not null default false,
  points integer not null default 10,
  created_by uuid references public.members(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 5. Ortak Alışveriş Listesi
create table if not exists public.shopping_items (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  name text not null,
  quantity text not null default '1 adet',
  category text not null check (category in ('produce', 'dairy', 'pantry', 'cleaning', 'other')) default 'other',
  checked boolean not null default false,
  added_by uuid references public.members(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 6. Anlık Bildirim (Web Push) Abonelikleri
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  member_id uuid references public.members(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

-- 7. Keep-Alive & Sistem Sağlık Tablosu (Cloudflare Worker Cron için)
create table if not exists public.system_heartbeat (
  id integer primary key default 1,
  last_ping_at timestamptz not null default now()
);

insert into public.system_heartbeat (id, last_ping_at)
values (1, now())
on conflict (id) do nothing;

-- İndeksler
create index if not exists idx_members_family on public.members(family_id);
create index if not exists idx_events_family_start on public.calendar_events(family_id, start_at);
create index if not exists idx_tasks_family_due on public.tasks(family_id, due_date);
create index if not exists idx_shopping_family on public.shopping_items(family_id, checked);

-- Row Level Security (RLS)
alter table public.families enable row level security;
alter table public.members enable row level security;
alter table public.calendar_events enable row level security;
alter table public.tasks enable row level security;
alter table public.shopping_items enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.system_heartbeat enable row level security;

-- Kendi ailesine özel pratik erişim politikaları (Aile içi kullanım için)
-- Not: Faz 2/3'te Supabase Auth zorunlu hale getirildiğinde auth.uid() ile daraltılabilir.
drop policy if exists "MadenciHome family access" on public.families;
create policy "MadenciHome family access" on public.families for all using (true) with check (true);

drop policy if exists "MadenciHome members access" on public.members;
create policy "MadenciHome members access" on public.members for all using (true) with check (true);

drop policy if exists "MadenciHome events access" on public.calendar_events;
create policy "MadenciHome events access" on public.calendar_events for all using (true) with check (true);

drop policy if exists "MadenciHome tasks access" on public.tasks;
create policy "MadenciHome tasks access" on public.tasks for all using (true) with check (true);

drop policy if exists "MadenciHome shopping access" on public.shopping_items;
create policy "MadenciHome shopping access" on public.shopping_items for all using (true) with check (true);

drop policy if exists "MadenciHome push access" on public.push_subscriptions;
create policy "MadenciHome push access" on public.push_subscriptions for all using (true) with check (true);

drop policy if exists "MadenciHome heartbeat read" on public.system_heartbeat;
create policy "MadenciHome heartbeat read" on public.system_heartbeat for select using (true);

-- Anlık Senkronizasyon (Supabase Realtime)
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'families'
  ) then
    alter publication supabase_realtime add table public.families;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'members'
  ) then
    alter publication supabase_realtime add table public.members;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'calendar_events'
  ) then
    alter publication supabase_realtime add table public.calendar_events;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'tasks'
  ) then
    alter publication supabase_realtime add table public.tasks;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'shopping_items'
  ) then
    alter publication supabase_realtime add table public.shopping_items;
  end if;
end $$;
