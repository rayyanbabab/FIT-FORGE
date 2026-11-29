import fs from 'node:fs';
import path from 'node:path';
import { neon } from '@neondatabase/serverless';

function resolveDatabaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (fs.existsSync(envPath)) {
    const match = fs.readFileSync(envPath, 'utf8').match(/^DATABASE_URL=["']?([^"'\r\n]+)["']?/m);
    if (match?.[1]) return match[1];
  }
  throw new Error('DATABASE_URL environment variable is not set.');
}

const sql = neon(resolveDatabaseUrl());

async function migrate() {
  console.log('Starting Neon database migration...');

  try {
    // 1. Extensions
    await sql`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`;

    // 2. Profiles / Users Table
    await sql`
      CREATE TABLE IF NOT EXISTS profiles (
        id TEXT PRIMARY KEY,
        display_name TEXT DEFAULT 'Atlet FitForge',
        email TEXT,
        weight_kg NUMERIC DEFAULT 70,
        height_cm NUMERIC DEFAULT 170,
        goal TEXT DEFAULT 'Membangun Otot & Rekomposisi',
        wake_time TEXT DEFAULT '04:30',
        sleep_time TEXT DEFAULT '22:00',
        city TEXT DEFAULT 'Jakarta Selatan',
        lat DOUBLE PRECISION DEFAULT -6.2183,
        lng DOUBLE PRECISION DEFAULT 106.8025,
        prayer_method INT DEFAULT 20,
        daily_calorie_target NUMERIC DEFAULT 2200,
        daily_protein_target_g NUMERIC DEFAULT 140,
        daily_water_target_ml NUMERIC DEFAULT 3000,
        onboarding_complete BOOLEAN DEFAULT FALSE,
        guide_dismissed BOOLEAN DEFAULT FALSE,
        plan_mode TEXT DEFAULT 'gym',
        water_ml INT DEFAULT 0,
        streak_days INT DEFAULT 0,
        golden_rules JSONB DEFAULT '{"protein":false,"water":false,"sleep":false,"overload":false,"steps":false}',
        prayers_completed JSONB DEFAULT '{"subuh":false,"dzuhur":false,"ashar":false,"maghrib":false,"isya":false}',
        schedule_config JSONB DEFAULT '{"wakeAlarmEnabled":false,"wakeAlarmTime":"05:00","hydrationEnabled":true,"hydrationIntervalMin":60,"quietStart":"22:00","quietEnd":"04:30","prayerToggles":{"subuh":true,"dzuhur":true,"ashar":true,"maghrib":true,"isya":true}}',
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      )
    `;
    console.log('✓ profiles table created/verified');

    // 3. Workouts Table
    await sql`
      CREATE TABLE IF NOT EXISTS workouts (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
        exercise_id TEXT NOT NULL,
        exercise_name TEXT DEFAULT 'Latihan Beban 3D',
        day_key TEXT NOT NULL,
        mode TEXT DEFAULT 'home',
        sets_completed INT DEFAULT 1,
        reps_per_set TEXT DEFAULT '10-12',
        volume_kg NUMERIC DEFAULT 0,
        duration_sec INT DEFAULT 0,
        date_iso TEXT,
        started_at TIMESTAMPTZ DEFAULT NOW(),
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      )
    `;
    console.log('✓ workouts table created/verified');

    // 4. Run Sessions Table
    await sql`
      CREATE TABLE IF NOT EXISTS run_sessions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
        title TEXT DEFAULT 'Sesi Lari GPS',
        date_iso TEXT,
        started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        duration_sec INT DEFAULT 0,
        distance_m NUMERIC DEFAULT 0,
        distance_km NUMERIC DEFAULT 0,
        avg_pace_sec_km NUMERIC DEFAULT 0,
        elevation_gain_m NUMERIC DEFAULT 0,
        calories_kcal NUMERIC DEFAULT 0,
        polyline JSONB DEFAULT '[]',
        splits JSONB DEFAULT '[]',
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      )
    `;
    console.log('✓ run_sessions table created/verified');

    // 5. Nutrition Logs Table
    await sql`
      CREATE TABLE IF NOT EXISTS nutrition_logs (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
        meal_name TEXT DEFAULT 'Makanan Sehat',
        meal_type TEXT DEFAULT 'lunch',
        time_str TEXT DEFAULT '12:00',
        date_iso TEXT,
        calories_kcal NUMERIC DEFAULT 0,
        protein_g NUMERIC DEFAULT 0,
        carbs_g NUMERIC DEFAULT 0,
        fat_g NUMERIC DEFAULT 0,
        fiber_g NUMERIC DEFAULT 0,
        health_score INT DEFAULT 8,
        tips TEXT,
        logged_at TIMESTAMPTZ DEFAULT NOW(),
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      )
    `;
    console.log('✓ nutrition_logs table created/verified');

    // 6. Daily Habits Table
    await sql`
      CREATE TABLE IF NOT EXISTS daily_habits (
        id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
        user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
        day DATE NOT NULL DEFAULT CURRENT_DATE,
        water_ml INT DEFAULT 0,
        steps INT DEFAULT 0,
        sleep_hours NUMERIC DEFAULT 0,
        rules JSONB DEFAULT '{"protein":false,"water":false,"sleep":false,"overload":false,"steps":false}',
        prayers JSONB DEFAULT '{"subuh":false,"dzuhur":false,"ashar":false,"maghrib":false,"isya":false}',
        created_at TIMESTAMPTZ DEFAULT NOW(),
        UNIQUE (user_id, day)
      )
    `;
    console.log('✓ daily_habits table created/verified');

    // 7. Push Subscriptions Table
    await sql`
      CREATE TABLE IF NOT EXISTS push_subscriptions (
        id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
        user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
        endpoint TEXT UNIQUE NOT NULL,
        p256dh TEXT NOT NULL,
        auth TEXT NOT NULL,
        created_at TIMESTAMPTZ DEFAULT NOW()
      )
    `;
    console.log('✓ push_subscriptions table created/verified');

    // 8. Create Indexes
    await sql`CREATE INDEX IF NOT EXISTS idx_workouts_user_started ON workouts (user_id, started_at DESC)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_runs_user_started ON run_sessions (user_id, started_at DESC)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_nutrition_user_logged ON nutrition_logs (user_id, logged_at DESC)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_habits_user_day ON daily_habits (user_id, day DESC)`;
    console.log('✓ Indexes created/verified');

    // List all tables
    const tables = await sql`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
      ORDER BY table_name
    `;
    console.log('Tables successfully established in Neon:');
    console.log(tables.map((t) => t.table_name).join(', '));
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  }
}

migrate();
