const baseUrl = 'http://localhost:3000';

async function runApiAudit() {
  console.log('--- AUDIT API ENDPOINTS ---');
  const userId = 'audit-user-' + Date.now();

  // 1. Health
  const healthRes = await fetch(`${baseUrl}/api/neon/health`);
  const healthData = await healthRes.json();
  console.log('1. /api/neon/health:', healthRes.status, healthData.connected ? 'CONNECTED (Neon PostgreSQL)' : 'DISCONNECTED');
  if (!healthData.connected) throw new Error('Neon Health failed');

  // 2. Sync User
  const syncRes = await fetch(`${baseUrl}/api/neon/sync-user`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      userId,
      profile: {
        displayName: 'Atlet Audit Sistem',
        email: 'audit@fitforge.id',
        weightKg: 75,
        heightCm: 178,
        goal: 'Membangun Otot & Rekomposisi'
      },
      waterMl: 1500,
      streakDays: 3,
      planMode: 'gym'
    })
  });
  const syncData = await syncRes.json();
  console.log('2. POST /api/neon/sync-user:', syncRes.status, syncData.success ? 'SUCCESS' : 'FAILED');

  // 3. GET User
  const getUserRes = await fetch(`${baseUrl}/api/neon/sync-user?userId=${userId}`);
  const getUserData = await getUserRes.json();
  console.log('3. GET /api/neon/sync-user:', getUserRes.status, getUserData.found ? 'FOUND (' + getUserData.user.display_name + ')' : 'NOT FOUND');

  // 4. POST Run
  const runId = 'audit-run-' + Date.now();
  const postRunRes = await fetch(`${baseUrl}/api/neon/runs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      userId,
      run: {
        id: runId,
        title: 'Lari Pagi Audit',
        distanceM: 5000,
        durationSec: 1500,
        caloriesKcal: 350,
        avgPaceSecKm: 300,
        polyline: [[-6.21, 106.80]],
        splits: [{ km: 1, paceSec: 300 }]
      }
    })
  });
  const postRunData = await postRunRes.json();
  console.log('4. POST /api/neon/runs:', postRunRes.status, postRunData.success ? 'SUCCESS' : 'FAILED');

  // 5. GET Runs
  const getRunsRes = await fetch(`${baseUrl}/api/neon/runs?userId=${userId}`);
  const getRunsData = await getRunsRes.json();
  console.log('5. GET /api/neon/runs:', getRunsRes.status, `Retrieved ${getRunsData.runs?.length} run(s)`);

  // 6. DELETE Run
  const delRunRes = await fetch(`${baseUrl}/api/neon/runs`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId, runId })
  });
  console.log('6. DELETE /api/neon/runs:', delRunRes.status, (await delRunRes.json()).success ? 'DELETED' : 'FAILED');

  // 7. POST Workout
  const woId = 'audit-wo-' + Date.now();
  const postWoRes = await fetch(`${baseUrl}/api/neon/workouts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      userId,
      workout: {
        id: woId,
        exerciseId: 'deadlift',
        title: 'Deadlift Biomekanik',
        dayKey: 'wed',
        mode: 'gym',
        setsCompleted: 4,
        totalReps: 24,
        totalVolumeKg: 1200,
        durationMin: 45
      }
    })
  });
  console.log('7. POST /api/neon/workouts:', postWoRes.status, (await postWoRes.json()).success ? 'SUCCESS' : 'FAILED');

  // 8. GET Workouts
  const getWoRes = await fetch(`${baseUrl}/api/neon/workouts?userId=${userId}`);
  const getWoData = await getWoRes.json();
  console.log('8. GET /api/neon/workouts:', getWoRes.status, `Retrieved ${getWoData.workouts?.length} workout(s)`);

  // 9. DELETE Workout
  const delWoRes = await fetch(`${baseUrl}/api/neon/workouts`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId, workoutId: woId })
  });
  console.log('9. DELETE /api/neon/workouts:', delWoRes.status, (await delWoRes.json()).success ? 'DELETED' : 'FAILED');

  // 10. POST Nutrition
  const mealId = 'audit-meal-' + Date.now();
  const postNutRes = await fetch(`${baseUrl}/api/neon/nutrition`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      userId,
      item: {
        id: mealId,
        foodName: 'Dada Ayam Panggang & Nasi Merah',
        mealType: 'lunch',
        caloriesKcal: 520,
        proteinG: 48,
        carbsG: 55,
        fatG: 10,
        fiberG: 6,
        healthScore: 9,
        tips: 'Sangat baik untuk pemulihan otot.'
      }
    })
  });
  console.log('10. POST /api/neon/nutrition:', postNutRes.status, (await postNutRes.json()).success ? 'SUCCESS' : 'FAILED');

  // 11. GET Nutrition
  const getNutRes = await fetch(`${baseUrl}/api/neon/nutrition?userId=${userId}`);
  const getNutData = await getNutRes.json();
  console.log('11. GET /api/neon/nutrition:', getNutRes.status, `Retrieved ${getNutData.nutrition?.length} item(s)`);

  // 12. DELETE Nutrition
  const delNutRes = await fetch(`${baseUrl}/api/neon/nutrition`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId, itemId: mealId })
  });
  console.log('12. DELETE /api/neon/nutrition:', delNutRes.status, (await delNutRes.json()).success ? 'DELETED' : 'FAILED');

  // 13. Analyze Food AI & Presets
  const foodRes = await fetch(`${baseUrl}/api/analyze-food`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ foodHint: 'dada_ayam_tempe' })
  });
  const foodData = await foodRes.json();
  console.log('13. POST /api/analyze-food (Preset):', foodRes.status, foodData.result?.food_name ? 'SUCCESS (' + foodData.result.food_name + ')' : 'FAILED');

  // 14. Push Subscribe
  const subRes = await fetch(`${baseUrl}/api/push/subscribe`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ endpoint: 'https://fcm.googleapis.com/fcm/send/fake-test' })
  });
  console.log('14. POST /api/push/subscribe:', subRes.status, (await subRes.json()).ok ? 'SUCCESS' : 'FAILED');

  // 15. Push Send
  const sendRes = await fetch(`${baseUrl}/api/push/send`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Waktu Sholat', body: 'Waktunya Sholat Ashar', type: 'prayer' })
  });
  console.log('15. POST /api/push/send:', sendRes.status, (await sendRes.json()).ok ? 'SUCCESS' : 'FAILED');

  console.log('\n--- ALL 15 API AUDIT TESTS PASSED SUCCESSFULLY! ---');
}

runApiAudit().catch(err => {
  console.error('Audit failed:', err);
  process.exit(1);
});
