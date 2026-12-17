-- Sažeci uputstava proizvođača (veš mašine, sudomašine, frižideri).
-- Kolona data ima isti oblik kao ApplianceKnowledgeSchema u packages/shared/src/knowledge.ts.

create table if not exists public.appliance_knowledge (
  id          text primary key,
  category    text not null check (category in ('VES_MASINA', 'SUDOMASINA', 'FRIZIDER')),
  brand       text,
  model_hint  text not null,
  data        jsonb not null,
  updated_at  timestamptz not null default now()
);

create index if not exists appliance_knowledge_category_brand_idx
  on public.appliance_knowledge (category, brand);

-- Brza pretraga po kodu greške, npr. data @> '{"errorCodes":[{"codes":["E:07"]}]}'
create index if not exists appliance_knowledge_data_idx
  on public.appliance_knowledge using gin (data jsonb_path_ops);

-- Podaci su javni (sažeci javnih uputstava): svi mogu da čitaju, menja samo service role.
alter table public.appliance_knowledge enable row level security;

drop policy if exists "appliance_knowledge_read" on public.appliance_knowledge;
create policy "appliance_knowledge_read"
  on public.appliance_knowledge for select
  using (true);
