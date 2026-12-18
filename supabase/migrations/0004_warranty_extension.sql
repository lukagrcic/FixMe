-- Produžena garancija koja traži nešto od korisnika (registracija na sajtu ili servis u krug).
-- Pokreće se u Supabase SQL Editoru POSLE 0003_maintenance_repairs.sql.
-- Bez ove kolone aplikacija ne može da učita uređaje.
--
-- Primer vrednosti:
--   {"kind": "REGISTRACIJA", "extraMonths": 36, "deadlineDays": 30, "done": 0, "where": "sajt prodavca"}
--   {"kind": "SERVIS", "extraMonths": 12, "maxMonths": 60, "done": 1}

alter table public.devices
  add column if not exists warranty_extension jsonb
  check (warranty_extension is null or jsonb_typeof(warranty_extension) = 'object');

-- Dozvole za tabelu devices već postoje (0002), nova kolona ih nasleđuje; RLS se ne menja.
