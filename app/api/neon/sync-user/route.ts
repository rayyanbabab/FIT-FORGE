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
    const rows = (await sql`
      SELECT * FROM profiles WHERE id = ${userId} LIMIT 1
    `) as Array<Record<string, any>>;
    if (rows.length === 0) {
      return NextResponse.json({ found: false, user: null });
    }
    return NextResponse.json({ found: true, user: rows[0] });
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
    const {
      userId,
      profile = {},
      onboardingComplete = false,
      guideDismissed = false,
      planMode = 'gym',
      waterMl = 0,
      streakDays = 0,
      goldenRules = {},
      prayersCompleted = {},
      scheduleConfig = {},
    } = body;

    if (!userId) {
      return NextResponse.json({ error: 'Missing userId' }, { status: 400 });
    }

    const displayName = profile.displayName || 'Atlet FitForge';
    const email = profile.email || null;
    const weightKg = Number(profile.weightKg) || 70;
    const heightCm = Number(profile.heightCm) || 170;
    const goal = profile.goal || 'Membangun Otot & Rekomposisi';
    const wakeTime = profile.wakeTime || '04:30';
    const sleepTime = profile.sleepTime || '22:00';
    const city = profile.city || 'Jakarta Selatan';
    const lat = Number(profile.lat) || -6.2183;
    const lng = Number(profile.lng) || 106.8025;
    const prayerMethod = Number(profile.prayerMethod) || 20;
    const dailyCalorieTarget = Number(profile.dailyCalorieTarget) || 2200;
    const dailyProteinTargetG = Number(profile.dailyProteinTargetG) || 140;
    const dailyWaterTargetMl = Number(profile.dailyWaterTargetMl) || 3000;
    const role = (body.role || profile.role || 'athlete').toString();

    const rows = (await sql`
      INSERT INTO profiles (
        id, display_name, email, weight_kg, height_cm, goal,
        wake_time, sleep_time, city, lat, lng, prayer_method,
        daily_calorie_target, daily_protein_target_g, daily_water_target_ml,
        onboarding_complete, guide_dismissed, plan_mode, role,
        water_ml, streak_days, golden_rules, prayers_completed, schedule_config,
        updated_at
      ) VALUES (
        ${userId}, ${displayName}, ${email}, ${weightKg}, ${heightCm}, ${goal},
        ${wakeTime}, ${sleepTime}, ${city}, ${lat}, ${lng}, ${prayerMethod},
        ${dailyCalorieTarget}, ${dailyProteinTargetG}, ${dailyWaterTargetMl},
        ${Boolean(onboardingComplete)}, ${Boolean(guideDismissed)}, ${planMode}, ${role},
        ${Number(waterMl)}, ${Number(streakDays)}, ${JSON.stringify(goldenRules)},
        ${JSON.stringify(prayersCompleted)}, ${JSON.stringify(scheduleConfig)},
        NOW()
      )
      ON CONFLICT (id) DO UPDATE SET
        display_name = EXCLUDED.display_name,
        email = COALESCE(EXCLUDED.email, profiles.email),
        weight_kg = EXCLUDED.weight_kg,
        height_cm = EXCLUDED.height_cm,
        goal = EXCLUDED.goal,
        wake_time = EXCLUDED.wake_time,
        sleep_time = EXCLUDED.sleep_time,
        city = EXCLUDED.city,
        lat = EXCLUDED.lat,
        lng = EXCLUDED.lng,
        prayer_method = EXCLUDED.prayer_method,
        daily_calorie_target = EXCLUDED.daily_calorie_target,
        daily_protein_target_g = EXCLUDED.daily_protein_target_g,
        daily_water_target_ml = EXCLUDED.daily_water_target_ml,
        onboarding_complete = EXCLUDED.onboarding_complete,
        guide_dismissed = EXCLUDED.guide_dismissed,
        plan_mode = EXCLUDED.plan_mode,
        role = EXCLUDED.role,
        water_ml = EXCLUDED.water_ml,
        streak_days = EXCLUDED.streak_days,
        golden_rules = EXCLUDED.golden_rules,
        prayers_completed = EXCLUDED.prayers_completed,
        schedule_config = EXCLUDED.schedule_config,
        updated_at = NOW()
      RETURNING *
    `) as Array<Record<string, any>>;

    return NextResponse.json({ success: true, user: rows[0] });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
