import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/neon';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const sql = getDb();
  if (!sql) {
    return NextResponse.json({ error: 'Database not connected' }, { status: 503 });
  }

  const { searchParams } = new URL(req.url);
  const userId = searchParams.get('userId');
  if (!userId) {
    return NextResponse.json({ error: 'Missing userId parameter' }, { status: 400 });
  }

  try {
    const runs = await sql`
      SELECT * FROM run_sessions 
      WHERE user_id = ${userId}
      ORDER BY started_at DESC
    `;
    return NextResponse.json({ success: true, runs });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const sql = getDb();
  if (!sql) {
    return NextResponse.json({ error: 'Database not connected' }, { status: 503 });
  }

  try {
    const body = await req.json();
    const { userId, run } = body;
    if (!userId || !run || !run.id) {
      return NextResponse.json({ error: 'Missing userId or run data' }, { status: 400 });
    }

    const safeId = run.id;
    const title = run.title || 'Sesi Lari GPS';
    const dateIso = run.startedAt ? run.startedAt.slice(0, 10) : new Date().toISOString().slice(0, 10);
    const startedAt = run.startedAt ? new Date(run.startedAt).toISOString() : new Date().toISOString();
    const durationSec = Math.round(Number(run.durationSec) || 0);
    const distanceM = Number(run.distanceM) || 0;
    const distanceKm = Number((distanceM / 1000).toFixed(2));
    const avgPaceSecKm = Math.round(Number(run.avgPaceSecKm) || 0);
    const elevationGainM = Math.round(Number(run.elevationGainM) || 0);
    const caloriesKcal = Math.round(Number(run.caloriesKcal) || 0);
    const polyline = JSON.stringify(run.polyline || []);
    const splits = JSON.stringify(run.splits || []);

    const result = (await sql`
      INSERT INTO run_sessions (
        id, user_id, title, date_iso, started_at, duration_sec,
        distance_m, distance_km, avg_pace_sec_km, elevation_gain_m, calories_kcal,
        polyline, splits, updated_at
      ) VALUES (
        ${safeId}, ${userId}, ${title}, ${dateIso}, ${startedAt}, ${durationSec},
        ${distanceM}, ${distanceKm}, ${avgPaceSecKm}, ${elevationGainM}, ${caloriesKcal},
        ${polyline}, ${splits}, NOW()
      )
      ON CONFLICT (id) DO UPDATE SET
        title = EXCLUDED.title,
        date_iso = EXCLUDED.date_iso,
        started_at = EXCLUDED.started_at,
        duration_sec = EXCLUDED.duration_sec,
        distance_m = EXCLUDED.distance_m,
        distance_km = EXCLUDED.distance_km,
        avg_pace_sec_km = EXCLUDED.avg_pace_sec_km,
        elevation_gain_m = EXCLUDED.elevation_gain_m,
        calories_kcal = EXCLUDED.calories_kcal,
        polyline = EXCLUDED.polyline,
        splits = EXCLUDED.splits,
        updated_at = NOW()
      RETURNING *
    `) as Array<Record<string, any>>;

    return NextResponse.json({ success: true, run: result[0] });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const sql = getDb();
  if (!sql) {
    return NextResponse.json({ error: 'Database not connected' }, { status: 503 });
  }

  try {
    const body = await req.json();
    const { userId, runId } = body;
    if (!userId || !runId) {
      return NextResponse.json({ error: 'Missing userId or runId' }, { status: 400 });
    }

    await sql`
      DELETE FROM run_sessions
      WHERE id = ${runId} AND user_id = ${userId}
    `;

    return NextResponse.json({ success: true });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
