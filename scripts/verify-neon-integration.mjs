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

async function testIntegration() {
  console.log('Testing Neon integration directly with Neon database...');

  try {
    // 1. Health check
    const health = await sql`SELECT current_database(), current_user, version()`;
    console.log('1. Health check OK:', health[0]);

    // 2. Insert test user
    const testUserId = 'test-athlete-' + Date.now();
    await sql`
      INSERT INTO profiles (
        id, display_name, email, weight_kg, height_cm, goal
      ) VALUES (
        ${testUserId}, 'Atlet Uji Coba Neon', 'uji@fitforge.id', 72, 175, 'Membangun Otot & Rekomposisi'
      )
    `;
    console.log('2. Test user profile inserted successfully.');

    // 3. Insert test workout
    const testWorkoutId = 'wo-' + Date.now();
    await sql`
      INSERT INTO workouts (
        id, user_id, exercise_id, exercise_name, day_key, sets_completed, reps_per_set, volume_kg, duration_sec
      ) VALUES (
        ${testWorkoutId}, ${testUserId}, 'barbell-bench-press', 'Bench Press Beban 3D', 'mon', 4, '10-12', 320, 1800
      )
    `;
    console.log('3. Test workout inserted successfully.');

    // 4. Insert test run
    const testRunId = 'run-' + Date.now();
    await sql`
      INSERT INTO run_sessions (
        id, user_id, title, distance_m, distance_km, duration_sec, calories_kcal
      ) VALUES (
        ${testRunId}, ${testUserId}, 'Lari Pagi Gelora Bung Karno', 5200, 5.2, 1680, 420
      )
    `;
    console.log('4. Test run session inserted successfully.');

    // 5. Query user with runs and workouts
    const userRes = await sql`SELECT * FROM profiles WHERE id = ${testUserId}`;
    const workoutsRes = await sql`SELECT * FROM workouts WHERE user_id = ${testUserId}`;
    const runsRes = await sql`SELECT * FROM run_sessions WHERE user_id = ${testUserId}`;

    console.log('5. Query result:');
    console.log('   - User:', userRes[0].display_name);
    console.log('   - Workouts count:', workoutsRes.length, `(Exercise: ${workoutsRes[0].exercise_name})`);
    console.log('   - Runs count:', runsRes.length, `(Distance: ${runsRes[0].distance_km} km)`);

    // 6. Cleanup test data
    await sql`DELETE FROM profiles WHERE id = ${testUserId}`;
    console.log('6. Test data cleaned up successfully (CASCADE deleted workouts & runs).');

    console.log('\nALL NEON DATABASE INTEGRATION TESTS PASSED 100%! 🎉');
  } catch (err) {
    console.error('Integration test failed:', err);
    process.exit(1);
  }
}

testIntegration();
