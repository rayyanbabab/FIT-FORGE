import { NextResponse } from 'next/server';
import { getDb } from '@/lib/neon';

export const dynamic = 'force-dynamic';

export async function GET() {
  const sql = getDb();
  if (!sql) {
    return NextResponse.json(
      {
        connected: false,
        error: 'DATABASE_URL environment variable is not configured',
      },
      { status: 503 }
    );
  }

  const start = Date.now();
  try {
    const result = (await sql`
      SELECT 
        current_database() as database_name,
        current_user as db_user,
        version() as db_version
    `) as Array<{ database_name?: string; db_user?: string; db_version?: string }>;
    const latencyMs = Date.now() - start;

    return NextResponse.json({
      connected: true,
      provider: 'Neon Serverless PostgreSQL',
      database: result[0]?.database_name,
      user: result[0]?.db_user,
      version: result[0]?.db_version,
      latencyMs,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      {
        connected: false,
        error: message,
      },
      { status: 500 }
    );
  }
}
