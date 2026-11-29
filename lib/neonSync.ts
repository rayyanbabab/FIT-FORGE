import type {
  UserProfile,
  RunSessionRecord,
  WorkoutRecord,
  NutritionLogItem,
} from '@/data/demoData';

export interface NeonUserSyncPayload {
  profile: UserProfile;
  userRole?: 'athlete' | 'coach' | 'admin';
  onboardingComplete: boolean;
  guideDismissed: boolean;
  planMode: 'gym' | 'home';
  waterMl: number;
  streakDays: number;
  goldenRules: Record<string, boolean>;
  prayersCompleted: Record<string, boolean>;
  scheduleConfig: {
    wakeAlarmEnabled: boolean;
    wakeAlarmTime: string;
    prayerToggles: Record<string, boolean>;
    hydrationEnabled: boolean;
    hydrationIntervalMin: number;
    quietStart: string;
    quietEnd: string;
  };
}

export async function checkNeonHealth(): Promise<{
  connected: boolean;
  provider?: string;
  database?: string;
  user?: string;
  version?: string;
  latencyMs?: number;
  error?: string;
}> {
  try {
    const res = await fetch('/api/neon/health');
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      return { connected: false, error: err.error || 'Gagal terhubung ke Neon' };
    }
    return await res.json();
  } catch (error) {
    return {
      connected: false,
      error: error instanceof Error ? error.message : 'Koneksi gagal',
    };
  }
}

export async function syncUserToNeon(
  userId: string,
  state: NeonUserSyncPayload
): Promise<void> {
  try {
    await fetch('/api/neon/sync-user', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId,
        profile: state.profile,
        role: state.userRole || 'athlete',
        onboardingComplete: state.onboardingComplete,
        guideDismissed: state.guideDismissed,
        planMode: state.planMode,
        waterMl: state.waterMl,
        streakDays: state.streakDays,
        goldenRules: state.goldenRules,
        prayersCompleted: state.prayersCompleted,
        scheduleConfig: state.scheduleConfig,
      }),
    });
  } catch (err) {
    console.warn('[Neon Sync] syncUserToNeon error:', err);
  }
}

export async function fetchUserDataFromNeon(userId: string): Promise<{
  user?: Record<string, unknown>;
  runs?: RunSessionRecord[];
  workouts?: WorkoutRecord[];
  nutrition?: NutritionLogItem[];
} | null> {
  try {
    const [userRes, runsRes, workoutsRes, nutritionRes] = await Promise.all([
      fetch(`/api/neon/sync-user?userId=${encodeURIComponent(userId)}`),
      fetch(`/api/neon/runs?userId=${encodeURIComponent(userId)}`),
      fetch(`/api/neon/workouts?userId=${encodeURIComponent(userId)}`),
      fetch(`/api/neon/nutrition?userId=${encodeURIComponent(userId)}`),
    ]);

    const userData = userRes.ok ? await userRes.json() : null;
    const runsData = runsRes.ok ? await runsRes.json() : null;
    const workoutsData = workoutsRes.ok ? await workoutsRes.json() : null;
    const nutritionData = nutritionRes.ok ? await nutritionRes.json() : null;

    return {
      user: userData?.found ? userData.user : undefined,
      runs: runsData?.runs?.map((r: Record<string, unknown>) => ({
        id: String(r.id),
        title: String(r.title || 'Sesi Lari GPS'),
        startedAt: String(r.started_at || new Date().toISOString()),
        durationSec: Number(r.duration_sec || 0),
        distanceM: Number(r.distance_m || 0),
        avgPaceSecKm: Number(r.avg_pace_sec_km || 0),
        elevationGainM: Number(r.elevation_gain_m || 0),
        caloriesKcal: Number(r.calories_kcal || 0),
        polyline: Array.isArray(r.polyline) ? r.polyline : [],
        splits: Array.isArray(r.splits) ? r.splits : [],
      })),
      workouts: workoutsData?.workouts?.map((w: Record<string, unknown>) => ({
        id: String(w.id),
        exerciseId: String(w.exercise_id || w.id),
        title: String(w.exercise_name || 'Latihan Beban 3D'),
        dayKey: String(w.day_key || 'mon'),
        setsCompleted: Number(w.sets_completed || 1),
        totalReps: Number(String(w.reps_per_set || '').replace(/\D+/g, '') || 20),
        totalVolumeKg: Number(w.volume_kg || 0),
        durationMin: Number(w.duration_sec ? Number(w.duration_sec) / 60 : 30),
        startedAt: String(w.started_at || new Date().toISOString()),
      })),
      nutrition: nutritionData?.nutrition?.map((n: Record<string, unknown>) => ({
        id: String(n.id),
        foodName: String(n.meal_name || 'Makanan Sehat'),
        portionEstimate: '1 porsi',
        caloriesKcal: Number(n.calories_kcal || 0),
        proteinG: Number(n.protein_g || 0),
        carbsG: Number(n.carbs_g || 0),
        fatG: Number(n.fat_g || 0),
        fiberG: Number(n.fiber_g || 0),
        healthScore: Number(n.health_score || 8),
        tips: String(n.tips || ''),
        loggedAt: String(n.time_str || '12:00'),
      })),
    };
  } catch (err) {
    console.warn('[Neon Sync] fetchUserDataFromNeon error:', err);
    return null;
  }
}

export async function saveRunToNeon(userId: string, run: RunSessionRecord): Promise<void> {
  try {
    await fetch('/api/neon/runs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, run }),
    });
  } catch (err) {
    console.warn('[Neon Sync] saveRunToNeon error:', err);
  }
}

export async function deleteRunFromNeon(userId: string, runId: string): Promise<void> {
  try {
    await fetch('/api/neon/runs', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, runId }),
    });
  } catch (err) {
    console.warn('[Neon Sync] deleteRunFromNeon error:', err);
  }
}

export async function saveWorkoutToNeon(userId: string, workout: WorkoutRecord): Promise<void> {
  try {
    await fetch('/api/neon/workouts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, workout }),
    });
  } catch (err) {
    console.warn('[Neon Sync] saveWorkoutToNeon error:', err);
  }
}

export async function deleteWorkoutFromNeon(userId: string, workoutId: string): Promise<void> {
  try {
    await fetch('/api/neon/workouts', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, workoutId }),
    });
  } catch (err) {
    console.warn('[Neon Sync] deleteWorkoutFromNeon error:', err);
  }
}

export async function saveNutritionToNeon(userId: string, item: NutritionLogItem): Promise<void> {
  try {
    await fetch('/api/neon/nutrition', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, item }),
    });
  } catch (err) {
    console.warn('[Neon Sync] saveNutritionToNeon error:', err);
  }
}

export async function deleteNutritionFromNeon(userId: string, itemId: string): Promise<void> {
  try {
    await fetch('/api/neon/nutrition', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, itemId }),
    });
  } catch (err) {
    console.warn('[Neon Sync] deleteNutritionFromNeon error:', err);
  }
}
