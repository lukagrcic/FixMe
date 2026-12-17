// Pravi supabase/seed/appliance_knowledge.sql iz apps/api/src/knowledge/data/*.json
// Pokretanje iz korena projekta: npm run knowledge:sql
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..', '..', '..');
const dataDir = join(root, 'apps', 'api', 'src', 'knowledge', 'data');
const outFile = join(root, 'supabase', 'seed', 'appliance_knowledge.sql');

const quote = (value) => (value === null ? 'null' : `'${String(value).replaceAll("'", "''")}'`);

const rows = readdirSync(dataDir)
  .filter((f) => f.endsWith('.json'))
  .sort()
  .map((file) => {
    const entry = JSON.parse(readFileSync(join(dataDir, file), 'utf8'));
    return `(${quote(entry.id)}, ${quote(entry.category)}, ${quote(entry.brand)}, ${quote(entry.modelHint)}, ${quote(JSON.stringify(entry))}::jsonb)`;
  });

const sql = `-- Generisano komandom: npm run knowledge:sql (ne menjati ručno)
insert into public.appliance_knowledge (id, category, brand, model_hint, data) values
${rows.join(',\n')}
on conflict (id) do update set
  category = excluded.category,
  brand = excluded.brand,
  model_hint = excluded.model_hint,
  data = excluded.data,
  updated_at = now();
`;

writeFileSync(outFile, sql);
console.log(`Upisano ${rows.length} zapisa u ${outFile}`);
