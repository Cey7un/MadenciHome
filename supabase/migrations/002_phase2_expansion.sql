-- MadenciHome — Faz 2 (Evre 3: Modüler Genişleme) Veritabanı Şeması
-- Aile Finansı, Faturalar, Birikim, Yemek Planı, Kiler, Sağlık, İlaç, Şifreli Belge Kasası, Çocuk Ödülleri

-- 1. Gelir / Gider İşlemleri
create table if not exists public.finance_transactions (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  title text not null,
  amount numeric(12, 2) not null,
  type text not null check (type in ('income', 'expense')),
  category text not null default 'other',
  paid_by uuid references public.members(id) on delete set null,
  tx_date date not null default current_date,
  created_at timestamptz not null default now()
);

-- 2. Faturalar
create table if not exists public.bills (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  title text not null,
  amount numeric(12, 2) not null,
  due_date date not null,
  paid boolean not null default false,
  created_at timestamptz not null default now()
);

-- 3. Birikim Hedefleri
create table if not exists public.savings_goals (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  title text not null,
  target_amount numeric(12, 2) not null,
  current_amount numeric(12, 2) not null default 0,
  created_at timestamptz not null default now()
);

-- 4. Haftalık Yemek Planı
create table if not exists public.meal_plans (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  day_index integer not null check (day_index between 0 and 6),
  meal_type text not null check (meal_type in ('breakfast', 'dinner')),
  title text not null,
  ingredients text[] not null default '{}',
  created_at timestamptz not null default now()
);

-- 5. Kiler / Stok Takibi
create table if not exists public.pantry_items (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  name text not null,
  quantity text not null default '1 adet',
  status text not null check (status in ('ok', 'low', 'out')) default 'ok',
  created_at timestamptz not null default now()
);

-- 6. Sağlık Profilleri
create table if not exists public.health_profiles (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  blood_type text default '',
  allergies text default '',
  notes text default '',
  created_at timestamptz not null default now()
);

-- 7. İlaç Takibi
create table if not exists public.medications (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  member_id uuid references public.members(id) on delete set null,
  name text not null,
  dosage text not null,
  schedule_time text not null,
  taken_today boolean not null default false,
  created_at timestamptz not null default now()
);

-- 8. Güvenli Belge Kasası (İstemci tarafında AES-GCM ile şifrelenmiş içerik)
create table if not exists public.vault_documents (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  title text not null,
  doc_type text not null check (doc_type in ('identity', 'passport', 'insurance', 'health', 'other')) default 'other',
  encrypted_payload text not null,
  salt text not null,
  iv text not null,
  created_at timestamptz not null default now()
);

-- 9. Çocuk Ödül & Harçlık Kataloğu
create table if not exists public.rewards (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  title text not null,
  cost_points integer not null default 20,
  allowance_tl numeric(10, 2) not null default 0,
  created_at timestamptz not null default now()
);

-- RLS & Politikalar
alter table public.finance_transactions enable row level security;
alter table public.bills enable row level security;
alter table public.savings_goals enable row level security;
alter table public.meal_plans enable row level security;
alter table public.pantry_items enable row level security;
alter table public.health_profiles enable row level security;
alter table public.medications enable row level security;
alter table public.vault_documents enable row level security;
alter table public.rewards enable row level security;

create policy "MadenciHome finance access" on public.finance_transactions for all using (true) with check (true);
create policy "MadenciHome bills access" on public.bills for all using (true) with check (true);
create policy "MadenciHome savings access" on public.savings_goals for all using (true) with check (true);
create policy "MadenciHome meals access" on public.meal_plans for all using (true) with check (true);
create policy "MadenciHome pantry access" on public.pantry_items for all using (true) with check (true);
create policy "MadenciHome health_profiles access" on public.health_profiles for all using (true) with check (true);
create policy "MadenciHome medications access" on public.medications for all using (true) with check (true);
create policy "MadenciHome vault access" on public.vault_documents for all using (true) with check (true);
create policy "MadenciHome rewards access" on public.rewards for all using (true) with check (true);
