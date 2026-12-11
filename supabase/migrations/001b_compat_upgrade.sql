-- MadenciHome — Mevcut tablolara uyumlu geçiş + eksik Faz 1 tabloları, RLS ve Realtime

-- 1. Mevcut tablolara eksik sütunları güvenle ekle (eski veriler korunur)
alter table public.families add column if not exists invite_code text;
update public.families set invite_code = coalesce(invite_code, code, upper(substr(md5(id::text), 1, 6))) where invite_code is null;

alter table public.members add column if not exists user_id uuid;
alter table public.members add column if not exists role text not null default 'parent';
alter table public.members add column if not exists color text not null default '#C95D3A';
alter table public.members add column if not exists points integer not null default 0;

alter table public.calendar_events add column if not exists start_at timestamptz not null default now();
alter table public.calendar_events add column if not exists end_at timestamptz not null default (now() + interval '1 hour');
alter table public.calendar_events add column if not exists category text not null default 'family';
alter table public.calendar_events add column if not exists member_ids uuid[] not null default '{}';
alter table public.calendar_events add column if not exists reminder_minutes integer not null default 30;
alter table public.calendar_events add column if not exists reminder_sent boolean not null default false;

-- 2. Eksik Faz 1 tablolarını oluştur
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  title text not null,
  assignee_id uuid references public.members(id) on delete set null,
  due_date date not null default current_date,
  recurrence text not null default 'once',
  completed boolean not null default false,
  points integer not null default 10,
  created_by uuid references public.members(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.shopping_items (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  name text not null,
  quantity text not null default '1 adet',
  category text not null default 'other',
  checked boolean not null default false,
  added_by uuid references public.members(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  member_id uuid references public.members(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.system_heartbeat (
  id integer primary key default 1,
  last_ping_at timestamptz not null default now()
);

insert into public.system_heartbeat (id, last_ping_at)
values (1, now())
on conflict (id) do update set last_ping_at = now();

-- 3. İndeksler
create index if not exists idx_members_family on public.members(family_id);
create index if not exists idx_events_family_start on public.calendar_events(family_id, start_at);
create index if not exists idx_tasks_family_due on public.tasks(family_id, due_date);
create index if not exists idx_shopping_family on public.shopping_items(family_id, checked);

-- 4. RLS Politikaları
alter table public.families enable row level security;
alter table public.members enable row level security;
alter table public.calendar_events enable row level security;
alter table public.tasks enable row level security;
alter table public.shopping_items enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.system_heartbeat enable row level security;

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

-- 5. Anlık Senkronizasyon (Supabase Realtime)
do $$
declare
  t text;
begin
  foreach t in array array['families','members','calendar_events','tasks','shopping_items','finance_transactions','bills','savings_goals','meal_plans','pantry_items','health_profiles','medications','vault_documents','rewards']
  loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
