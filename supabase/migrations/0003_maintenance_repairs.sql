-- Zakazana održavanja uređaja i istorija popravki ("Moje popravke").
-- Pokreće se u Supabase SQL Editoru POSLE 0002_profiles_devices.sql.

-- ---------------------------------------------------------------------------
-- Održavanja: jedan red po zadatku po uređaju. Kad se odradi, next_due se pomera za interval_days.
-- ---------------------------------------------------------------------------
create table if not exists public.maintenance_tasks (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users (id) on delete cascade default auth.uid(),
  device_id      uuid not null references public.devices (id) on delete cascade,
  title          text not null,
  interval_days  integer not null check (interval_days between 1 and 3650),
  steps          jsonb not null default '[]'::jsonb,
  next_due       date not null,
  last_done      date,
  created_at     timestamptz not null default now()
);

create index if not exists maintenance_tasks_user_due_idx on public.maintenance_tasks (user_id, next_due);
create index if not exists maintenance_tasks_device_idx on public.maintenance_tasks (device_id);

alter table public.maintenance_tasks enable row level security;

drop policy if exists "maintenance_select_own" on public.maintenance_tasks;
create policy "maintenance_select_own" on public.maintenance_tasks
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "maintenance_insert_own" on public.maintenance_tasks;
create policy "maintenance_insert_own" on public.maintenance_tasks
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.devices d where d.id = device_id and d.user_id = (select auth.uid()))
  );

drop policy if exists "maintenance_update_own" on public.maintenance_tasks;
create policy "maintenance_update_own" on public.maintenance_tasks
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "maintenance_delete_own" on public.maintenance_tasks;
create policy "maintenance_delete_own" on public.maintenance_tasks
  for delete to authenticated using (user_id = (select auth.uid()));

grant select, insert, update, delete on public.maintenance_tasks to authenticated;

-- ---------------------------------------------------------------------------
-- Popravke: AI sažetak razgovora koji je rešio problem.
-- ---------------------------------------------------------------------------
create table if not exists public.repairs (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null references auth.users (id) on delete cascade default auth.uid(),
  device_id            uuid not null references public.devices (id) on delete cascade,
  maintenance_task_id  uuid references public.maintenance_tasks (id) on delete set null,
  title                text not null,
  problem              text not null,
  solution             text not null,
  steps                jsonb not null default '[]'::jsonb,
  tools                jsonb not null default '[]'::jsonb,
  created_at           timestamptz not null default now()
);

create index if not exists repairs_device_idx on public.repairs (device_id, created_at desc);
create index if not exists repairs_task_idx on public.repairs (maintenance_task_id);

alter table public.repairs enable row level security;

drop policy if exists "repairs_select_own" on public.repairs;
create policy "repairs_select_own" on public.repairs
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "repairs_insert_own" on public.repairs;
create policy "repairs_insert_own" on public.repairs
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.devices d where d.id = device_id and d.user_id = (select auth.uid()))
  );

drop policy if exists "repairs_delete_own" on public.repairs;
create policy "repairs_delete_own" on public.repairs
  for delete to authenticated using (user_id = (select auth.uid()));

grant select, insert, delete on public.repairs to authenticated;
