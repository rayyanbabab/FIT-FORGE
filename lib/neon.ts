import { neon } from '@neondatabase/serverless';

let cachedSql: ReturnType<typeof neon> | null = null;

export function getDb() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    return null;
  }
  if (!cachedSql) {
    cachedSql = neon(url);
  }
  return cachedSql;
}
