import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

/**
 * Jedna konekciona "bazenska" veza (pool) za ceo proces.
 * U razvoju Next.js ponovo učitava module pri svakoj izmeni koda (HMR), pa pool
 * čuvamo na globalThis da se ne bi otvarale nove konekcije pri svakom učitavanju.
 */
const globalForDb = globalThis as unknown as { pgPool?: Pool };

const pool =
  globalForDb.pgPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 10,
  });

if (process.env.NODE_ENV !== "production") globalForDb.pgPool = pool;

export const db = drizzle(pool, { schema });
export type Db = typeof db;
/** Tip transakcije (tx) koji Drizzle prosleđuje u db.transaction(async (tx) => ...) */
export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
