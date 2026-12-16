import "server-only";
import pg from "pg";

// Keep DATE columns as "YYYY-MM-DD" text. The driver would otherwise build a
// local-time Date, which can land on the previous day in another timezone.
pg.types.setTypeParser(pg.types.builtins.DATE, (value) => value);

// Reuse the pool across hot reloads in development.
const store = globalThis as unknown as { pool?: pg.Pool };

// Created on first use, so `next build` works without a database.
function pool() {
  if (!store.pool) {
    if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set. See README.md.");
    store.pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 3 });
  }
  return store.pool;
}

export async function query<T>(sql: string, params: unknown[] = []): Promise<T[]> {
  return (await pool().query(sql, params)).rows as T[];
}

export async function transaction<T>(work: (client: pg.PoolClient) => Promise<T>): Promise<T> {
  const client = await pool().connect();
  try {
    await client.query("begin");
    const result = await work(client);
    await client.query("commit");
    return result;
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}
