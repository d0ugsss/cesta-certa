import postgres from 'postgres';

/**
 * Tabelas ficam no schema "cesta", que não é exposto pela API pública do Supabase.
 * Só as funções do servidor (com a senha do banco) leem e gravam.
 */
const SCHEMA = `
create schema if not exists cesta;

create table if not exists cesta.settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

create table if not exists cesta.lists (
  id text primary key,
  name text not null,
  kind text not null default 'rapida',
  items jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists cesta.products (
  id text primary key,
  name text not null,
  brand text,
  size numeric,
  unit text,
  ean text,
  section text
);

create table if not exists cesta.price_readings (
  id bigserial primary key,
  product_id text not null,
  store_id text not null,
  found boolean not null,
  price numeric(10, 2),
  kind text,
  source text not null,
  source_label text not null,
  read_at timestamptz not null,
  valid_until date
);
create index if not exists price_readings_recent on cesta.price_readings (store_id, product_id, read_at desc);
alter table cesta.price_readings add column if not exists source_url text;
alter table cesta.price_readings add column if not exists reference_price numeric(10,2);
alter table cesta.products add column if not exists image_url text;

create table if not exists cesta.store_syncs (
  store_id text primary key,
  status text not null,
  last_run_at timestamptz,
  message text,
  account text
);

create table if not exists cesta.store_accounts (
  store_id text primary key,
  login text not null,
  secret_enc text not null,
  updated_at timestamptz not null default now()
);

alter table cesta.settings enable row level security;
alter table cesta.lists enable row level security;
alter table cesta.products enable row level security;
alter table cesta.price_readings enable row level security;
alter table cesta.store_syncs enable row level security;
alter table cesta.store_accounts enable row level security;
`;

let client: ReturnType<typeof postgres> | null = null;
let ready: Promise<void> | null = null;

export function dbUrl(): string | undefined {
  return process.env.POSTGRES_URL_NON_POOLING || process.env.POSTGRES_URL;
}

export function db() {
  const raw = dbUrl();
  if (!raw) throw new Error('Banco não configurado: faltam as variáveis do Supabase no Vercel.');
  if (!client) {
    // Tira parâmetros extras da URL (ex.: "supa=...") que o Postgres não reconhece.
    const url = new URL(raw);
    url.search = '';
    client = postgres(url.toString(), { ssl: 'require', prepare: false, max: 1, idle_timeout: 20, connect_timeout: 10 });
  }
  return client;
}

/** Cria as tabelas na primeira chamada. Pode rodar várias vezes sem problema. */
export function ensureSchema(): Promise<void> {
  if (!ready) {
    ready = db()
      .unsafe(SCHEMA)
      .then(() => undefined)
      .catch((e) => {
        ready = null;
        throw e;
      });
  }
  return ready;
}

export async function getSetting(key: string): Promise<string | null> {
  const rows = await db()`select value from cesta.settings where key = ${key}`;
  return rows[0]?.value ?? null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  await db()`
    insert into cesta.settings (key, value) values (${key}, ${value})
    on conflict (key) do update set value = excluded.value, updated_at = now()
  `;
}
