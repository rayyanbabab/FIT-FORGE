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
    const workouts = await sql`
      SELECT * FROM workouts 
      WHERE user_id = ${userId}
      ORDER BY started_at DESC
    `;
    return NextResponse.json({ success: true, workouts });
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
    const { userId, workout } = body;
    if (!userId || !workout || !workout.id) {
      return NextResponse.json({ error: 'Missing userId or workout data' }, { status: 400 });
    }

    const safeId = workout.id;
    const exerciseId = workout.exerciseId || workout.id;
    const exerciseName = workout.title || workout.exerciseName || 'Latihan Beban 3D';
    const dayKey = workout.dayKey || 'mon';
    const mode = workout.mode || 'home';
    const setsCompleted = Math.max(1, Math.round(Number(workout.setsCompleted) || 1));
    const repsPerSet = String(workout.totalReps ? `${workout.totalReps} total reps` : '10-12');
    const volumeKg = Math.round(Number(workout.totalVolumeKg) || 0);
    const durationSec = Math.round((Number(workout.durationMin) || 0) * 60);
    const dateIso = workout.startedAt ? workout.startedAt.slice(0, 10) : new Date().toISOString().slice(0, 10);
    const startedAt = workout.startedAt ? new Date(workout.startedAt).toISOString() : new Date().toISOString();

    const result = (await sql`
      INSERT INTO workouts (
        id, user_id, exercise_id, exercise_name, day_key, mode,
        sets_completed, reps_per_set, volume_kg, duration_sec, date_iso, started_at,
        updated_at
      ) VALUES (
        ${safeId}, ${userId}, ${exerciseId}, ${exerciseName}, ${dayKey}, ${mode},
        ${setsCompleted}, ${repsPerSet}, ${volumeKg}, ${durationSec}, ${dateIso}, ${startedAt},
        NOW()
      )
      ON CONFLICT (id) DO UPDATE SET
        exercise_id = EXCLUDED.exercise_id,
        exercise_name = EXCLUDED.exercise_name,
        day_key = EXCLUDED.day_key,
        mode = EXCLUDED.mode,
        sets_completed = EXCLUDED.sets_completed,
        reps_per_set = EXCLUDED.reps_per_set,
        volume_kg = EXCLUDED.volume_kg,
        duration_sec = EXCLUDED.duration_sec,
        date_iso = EXCLUDED.date_iso,
        started_at = EXCLUDED.started_at,
        updated_at = NOW()
      RETURNING *
    `) as Array<Record<string, any>>;

    return NextResponse.json({ success: true, workout: result[0] });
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
    const { userId, workoutId } = body;
    if (!userId || !workoutId) {
      return NextResponse.json({ error: 'Missing userId or workoutId' }, { status: 400 });
    }

    await sql`
      DELETE FROM workouts
      WHERE id = ${workoutId} AND user_id = ${userId}
    `;

    return NextResponse.json({ success: true });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
