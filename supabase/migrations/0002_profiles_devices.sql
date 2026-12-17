-- Profili korisnika, uređaji ("Moji uređaji") i privatni storage za slike.
-- Pokreće se u Supabase SQL Editoru POSLE 0001_appliance_knowledge.sql.
-- Podešavanje projekta ne daje automatske dozvole za nove tabele, zato su ovde navedene izričito.

-- ---------------------------------------------------------------------------
-- Baza znanja: javno čitanje (sažeci javnih uputstava)
-- ---------------------------------------------------------------------------
grant select on public.appliance_knowledge to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Profil (odgovori iz ankete), jedan red po korisniku
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id                 uuid primary key references auth.users (id) on delete cascade,
  age_group          text not null check (age_group in ('DO_25', 'OD_26_DO_40', 'OD_41_DO_60', 'PREKO_60')),
  repair_experience  text not null check (repair_experience in ('POCETNIK', 'OSNOVNO', 'SREDNJE', 'NAPREDNO')),
  tech_literacy      text not null check (tech_literacy in ('NISKA', 'SREDNJA', 'VISOKA')),
  -- Režim interfejsa (Jednostavni / Standardni / Napredni); ekran dolazi u kasnijem koraku
  ui_mode            text not null default 'STANDARDNI' check (ui_mode in ('JEDNOSTAVNI', 'STANDARDNI', 'NAPREDNI')),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated using (id = (select auth.uid()));

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated with check (id = (select auth.uid()));

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

grant select, insert, update on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- Moji uređaji
-- ---------------------------------------------------------------------------
create table if not exists public.devices (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references auth.users (id) on delete cascade default auth.uid(),
  category            text not null check (category in ('VES_MASINA', 'SUDOMASINA', 'FRIZIDER', 'DRUGO')),
  brand               text,
  model               text,
  serial_number       text,
  nickname            text,                 -- npr. "Frižider u kuhinji"
  purchase_date       date,
  warranty_months     integer check (warranty_months is null or warranty_months between 0 and 240),
  label_photo_path    text,                 -- putanja u bucketu device-photos
  receipt_photo_path  text,                 -- putanja u bucketu device-photos
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index if not exists devices_user_idx on public.devices (user_id);

alter table public.devices enable row level security;

drop policy if exists "devices_select_own" on public.devices;
create policy "devices_select_own" on public.devices
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "devices_insert_own" on public.devices;
create policy "devices_insert_own" on public.devices
  for insert to authenticated with check (user_id = (select auth.uid()));

drop policy if exists "devices_update_own" on public.devices;
create policy "devices_update_own" on public.devices
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "devices_delete_own" on public.devices;
create policy "devices_delete_own" on public.devices
  for delete to authenticated using (user_id = (select auth.uid()));

grant select, insert, update, delete on public.devices to authenticated;

-- ---------------------------------------------------------------------------
-- Storage: privatni bucket za slike natpisnih pločica i računa.
-- Putanja fajla mora početi ID-jem korisnika: <user_id>/<device_id>/label.jpg
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('device-photos', 'device-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "device_photos_select_own" on storage.objects;
create policy "device_photos_select_own" on storage.objects
  for select to authenticated
  using (bucket_id = 'device-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "device_photos_insert_own" on storage.objects;
create policy "device_photos_insert_own" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'device-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "device_photos_update_own" on storage.objects;
create policy "device_photos_update_own" on storage.objects
  for update to authenticated
  using (bucket_id = 'device-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "device_photos_delete_own" on storage.objects;
create policy "device_photos_delete_own" on storage.objects
  for delete to authenticated
  using (bucket_id = 'device-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
