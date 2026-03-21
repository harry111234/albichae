import { neon, Pool } from '@neondatabase/serverless';
import { drizzle as drizzleHttp } from 'drizzle-orm/neon-http';
import { drizzle as drizzlePool } from 'drizzle-orm/neon-serverless';
import * as schema from './schema';

type HttpDB = ReturnType<typeof drizzleHttp<typeof schema>>;
type PoolDB = ReturnType<typeof drizzlePool<typeof schema>>;

let _db: HttpDB | null = null;
let _dbPool: PoolDB | null = null;

/** HTTP driver for simple queries (lower latency) */
export function getDb(): HttpDB {
  if (!_db) {
    const sql = neon(process.env.POSTGRES_URL!);
    _db = drizzleHttp(sql, { schema });
  }
  return _db;
}

/** Pool driver for transactions (WebSocket-based) */
export function getDbPool(): PoolDB {
  if (!_dbPool) {
    const pool = new Pool({ connectionString: process.env.POSTGRES_URL! });
    _dbPool = drizzlePool(pool, { schema });
  }
  return _dbPool;
}

// Convenience aliases
export const db = new Proxy({} as HttpDB, {
  get(_, prop) {
    return (getDb() as any)[prop];
  },
});

export const dbPool = new Proxy({} as PoolDB, {
  get(_, prop) {
    return (getDbPool() as any)[prop];
  },
});
