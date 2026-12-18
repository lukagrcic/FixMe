-- Sačuvani razgovori sa AI-jem (burger meni na početnom ekranu) i popravke bez uređaja.
-- Pokreće se u Supabase SQL Editoru POSLE 0004_warranty_extension.sql.

-- ---------------------------------------------------------------------------
-- Popravke: uređaj više nije obavezan (npr. sijalica ili brava iz kataloga)
-- ---------------------------------------------------------------------------
alter table public.repairs alter column device_id drop not null;

-- Popravka urađena po uputstvu iz kataloga (id iz packages/shared/src/catalog.ts)
alter table public.repairs add column if not exists catalog_id text;

create index if not exists repairs_user_idx on public.repairs (user_id, created_at desc);

drop policy if exists "repairs_insert_own" on public.repairs;
create policy "repairs_insert_own" on public.repairs
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (
      device_id is null
      or exists (select 1 from public.devices d where d.id = device_id and d.user_id = (select auth.uid()))
    )
  );

-- ---------------------------------------------------------------------------
-- Razgovori: ceo razgovor (poruke i odgovori AI-ja) u jednom redu
-- ---------------------------------------------------------------------------
create table if not exists public.conversations (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade default auth.uid(),
  -- uređaj sa čije kartice je čet pokrenut; ako se uređaj obriše, razgovor ostaje
  device_id   uuid references public.devices (id) on delete set null,
  catalog_id  text,
  title       text not null,
  -- skriveni kontekst za AI (prethodna popravka, uputstvo iz kataloga)
  context     text,
  -- poruke i odgovori, isti oblik kao u aplikaciji (vidi apps/mobile/src/lib/conversations.ts)
  entries     jsonb not null default '[]'::jsonb check (jsonb_typeof(entries) = 'array'),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists conversations_user_idx on public.conversations (user_id, updated_at desc);

alter table public.conversations enable row level security;

drop policy if exists "conversations_select_own" on public.conversations;
create policy "conversations_select_own" on public.conversations
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "conversations_insert_own" on public.conversations;
create policy "conversations_insert_own" on public.conversations
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (
      device_id is null
      or exists (select 1 from public.devices d where d.id = device_id and d.user_id = (select auth.uid()))
    )
  );

drop policy if exists "conversations_update_own" on public.conversations;
create policy "conversations_update_own" on public.conversations
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "conversations_delete_own" on public.conversations;
create policy "conversations_delete_own" on public.conversations
  for delete to authenticated using (user_id = (select auth.uid()));

grant select, insert, update, delete on public.conversations to authenticated;
