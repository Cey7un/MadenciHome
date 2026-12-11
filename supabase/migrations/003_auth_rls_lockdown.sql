-- MadenciHome — Supabase Auth + RLS Erişim Kilidi
-- Yalnızca Supabase Auth ile giriş yapmış (yetkili aile) kullanıcılar verilere erişebilir.
-- Dışarıdan kayıt (disable_signup = true) kapalıdır.

do $$
declare
  pol record;
  tbl text;
  protected_tables text[] := array[
    'families',
    'members',
    'calendar_events',
    'tasks',
    'shopping_items',
    'push_subscriptions',
    'finance_transactions',
    'bills',
    'savings_goals',
    'meal_plans',
    'pantry_items',
    'health_profiles',
    'medications',
    'vault_documents',
    'rewards',
    'custom_lists',
    'documents',
    'fuel_records',
    'items'
  ];
begin
  foreach tbl in array protected_tables loop
    if exists (
      select 1 from pg_tables
      where schemaname = 'public' and tablename = tbl
    ) then
      -- RLS'i zorunlu kıl
      execute format('alter table public.%I enable row level security', tbl);

      -- Eski tüm herkese açık (public/anon) politikaları temizle
      for pol in
        select policyname from pg_policies
        where schemaname = 'public' and tablename = tbl
      loop
        execute format('drop policy if exists %I on public.%I', pol.policyname, tbl);
      end loop;

      -- Yalnızca giriş yapmış (authenticated) aile kullanıcılarına izin ver
      execute format(
        'create policy %I on public.%I for all to authenticated using (auth.role() = ''authenticated'') with check (auth.role() = ''authenticated'')',
        'MadenciHome authenticated only - ' || tbl,
        tbl
      );
    end if;
  end loop;
end $$;

-- system_heartbeat yalnızca okuma (GitHub Actions 6 saatlik keep-alive cron için)
alter table public.system_heartbeat enable row level security;
drop policy if exists "MadenciHome heartbeat read" on public.system_heartbeat;
create policy "MadenciHome heartbeat read" on public.system_heartbeat
  for select to anon, authenticated using (true);
