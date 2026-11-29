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
    const nutrition = await sql`
      SELECT * FROM nutrition_logs 
      WHERE user_id = ${userId}
      ORDER BY logged_at DESC
    `;
    return NextResponse.json({ success: true, nutrition });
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
    const { userId, item } = body;
    if (!userId || !item || !item.id) {
      return NextResponse.json({ error: 'Missing userId or item data' }, { status: 400 });
    }

    const safeId = item.id;
    const mealName = item.foodName || item.mealName || 'Makanan Harian';
    const mealType = item.mealType || 'lunch';
    const timeStr = item.loggedAt || item.timeStr || '12:00';
    const dateIso = new Date().toISOString().slice(0, 10);
    const caloriesKcal = Math.round(Number(item.caloriesKcal) || 0);
    const proteinG = Math.round(Number(item.proteinG) || 0);
    const carbsG = Math.round(Number(item.carbsG) || 0);
    const fatG = Math.round(Number(item.fatG) || 0);
    const fiberG = Math.round(Number(item.fiberG) || 0);
    const healthScore = Math.max(0, Math.min(10, Math.round(Number(item.healthScore) || 8)));
    const tips = item.tips || 'Pertahankan gizi seimbang harian.';

    const result = (await sql`
      INSERT INTO nutrition_logs (
        id, user_id, meal_name, meal_type, time_str, date_iso,
        calories_kcal, protein_g, carbs_g, fat_g, fiber_g, health_score,
        tips, updated_at
      ) VALUES (
        ${safeId}, ${userId}, ${mealName}, ${mealType}, ${timeStr}, ${dateIso},
        ${caloriesKcal}, ${proteinG}, ${carbsG}, ${fatG}, ${fiberG}, ${healthScore},
        ${tips}, NOW()
      )
      ON CONFLICT (id) DO UPDATE SET
        meal_name = EXCLUDED.meal_name,
        meal_type = EXCLUDED.meal_type,
        time_str = EXCLUDED.time_str,
        date_iso = EXCLUDED.date_iso,
        calories_kcal = EXCLUDED.calories_kcal,
        protein_g = EXCLUDED.protein_g,
        carbs_g = EXCLUDED.carbs_g,
        fat_g = EXCLUDED.fat_g,
        fiber_g = EXCLUDED.fiber_g,
        health_score = EXCLUDED.health_score,
        tips = EXCLUDED.tips,
        updated_at = NOW()
      RETURNING *
    `) as Array<Record<string, any>>;

    return NextResponse.json({ success: true, item: result[0] });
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
    const { userId, itemId } = body;
    if (!userId || !itemId) {
      return NextResponse.json({ error: 'Missing userId or itemId' }, { status: 400 });
    }

    await sql`
      DELETE FROM nutrition_logs
      WHERE id = ${itemId} AND user_id = ${userId}
    `;

    return NextResponse.json({ success: true });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
