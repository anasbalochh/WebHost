import pg from 'pg';

const { Pool } = pg;

const DATABASE_URL = process.env.DATABASE_URL;

let pool;

export async function initDb() {
  if (!DATABASE_URL) {
    throw new Error('DATABASE_URL is not set — point it at your Supabase Postgres connection string');
  }

  // Supabase (and most managed Postgres) require TLS; their pooled endpoint uses
  // a cert chain Node doesn't bundle, so we disable strict verification. For a
  // local Postgres container, set DB_SSL=false to connect without TLS.
  const useSsl = process.env.DB_SSL !== 'false';

  pool = new Pool({
    connectionString: DATABASE_URL,
    ssl: useSsl ? { rejectUnauthorized: false } : false,
    max: 10,
  });

  // Fail fast if the database is unreachable / misconfigured.
  const client = await pool.connect();
  try {
    await client.query('SELECT 1');
  } finally {
    client.release();
  }

  return pool;
}

export function getPool() {
  if (!pool) throw new Error('db not initialized');
  return pool;
}

// Run a query and return all rows.
export async function queryAll(text, params = []) {
  const { rows } = await getPool().query(text, params);
  return rows;
}

// Run a query and return the first row (or undefined).
export async function queryOne(text, params = []) {
  const { rows } = await getPool().query(text, params);
  return rows[0];
}

// Run a query for its side effect; returns the pg result.
export async function execute(text, params = []) {
  return getPool().query(text, params);
}
