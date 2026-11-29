'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  MapPin,
  Dumbbell,
  Flame,
  Droplets,
  TrendingUp,
  Play,
  CheckCircle2,
  Clock,
  Plus,
  Utensils,
  ArrowUpRight,
  Trash2,
  Shield,
  Activity,
  Layers,
  ChevronRight,
  Maximize2,
  Sparkles,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { AppShell } from '@/components/layout/AppShell';
import { useFitForgeStore } from '@/store/useFitForgeStore';
import { getExercisesForDay, GOLDEN_RULES, WEEKLY_PLAN } from '@/data/weeklyPlan';
import { MUSCLE_LABELS_ID } from '@/data/exerciseClipMap';
import { Athlete3DMannequin } from '@/components/dashboard/Athlete3DMannequin';
import {
  DEFAULT_PRAYER_SCHEDULE,
  fetchPrayerTimes,
  getNextPrayerCountdown,
  type PrayerSchedule,
} from '@/lib/prayer';

type ChartMetric = 'runKm' | 'caloriesBurned' | 'workoutVolumeKg';

export default function DashboardPage() {
  const router = useRouter();
  const {
    userRole,
    profile,
    planMode,
    selectedDayKey,
    setSelectedDayKey,
    setSelectedExerciseId,
    waterMl,
    addWaterMl,
    goldenRules,
    toggleGoldenRule,
    runSessions,
    deleteRunSession,
    workouts,
    deleteWorkoutRecord,
    nutritionLogs,
    deleteNutritionLog,
    weeklyPerformance,
  } = useFitForgeStore();

  const [chartMetric, setChartMetric] = useState<ChartMetric>('runKm');
  const [periodRange, setPeriodRange] = useState<'week' | 'month'>('week');
  const [prayerSchedule, setPrayerSchedule] = useState<PrayerSchedule>(DEFAULT_PRAYER_SCHEDULE);
  const [nowDate, setNowDate] = useState<Date | null>(null);

  useEffect(() => {
    fetchPrayerTimes(profile.lat, profile.lng, profile.prayerMethod, profile.city).then(
      setPrayerSchedule
    );
    const initTimer = window.setTimeout(() => setNowDate(new Date()), 0);
    const timer = window.setInterval(() => setNowDate(new Date()), 1000);
    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(timer);
    };
  }, [profile.lat, profile.lng, profile.prayerMethod, profile.city]);

  const nextPrayer = getNextPrayerCountdown(prayerSchedule, nowDate || new Date(0));

  // Time-aware greeting
  const getGreeting = () => {
    const hour = (nowDate || new Date()).getHours();
    if (hour >= 4 && hour < 11) return 'Selamat Pagi';
    if (hour >= 11 && hour < 15) return 'Selamat Siang';
    if (hour >= 15 && hour < 18) return 'Selamat Sore';
    return 'Selamat Malam';
  };

  // KPI calculations
  const totalRunKmWeek = weeklyPerformance.reduce((acc, item) => acc + item.runKm, 0);
  const totalVolumeWeek = weeklyPerformance.reduce((acc, item) => acc + item.workoutVolumeKg, 0);
  const totalCaloriesToday = nutritionLogs.reduce((acc, item) => acc + item.caloriesKcal, 0);
  const totalProteinToday = nutritionLogs.reduce((acc, item) => acc + item.proteinG, 0);
  const totalCarbsToday = nutritionLogs.reduce((acc, item) => acc + item.carbsG, 0);
  const totalFatToday = nutritionLogs.reduce((acc, item) => acc + item.fatG, 0);
  const totalFiberToday = nutritionLogs.reduce((acc, item) => acc + item.fiberG, 0);

  const completedRulesCount = Object.values(goldenRules).filter(Boolean).length;
  const recoveryScore = completedRulesCount * 20;

  const todayExercises = getExercisesForDay(selectedDayKey, planMode);
  const currentDayPlan = WEEKLY_PLAN.find((d) => d.key === selectedDayKey) || WEEKLY_PLAN[0];

  const macroData = [
    {
      name: 'Protein',
      grams: totalProteinToday,
      color: '#F97316',
      pct: totalCaloriesToday > 0 ? Math.round(((totalProteinToday * 4) / totalCaloriesToday) * 100) : 0,
    },
    {
      name: 'Karbohidrat',
      grams: totalCarbsToday,
      color: '#F59E0B',
      pct: totalCaloriesToday > 0 ? Math.round(((totalCarbsToday * 4) / totalCaloriesToday) * 100) : 0,
    },
    {
      name: 'Lemak',
      grams: totalFatToday,
      color: '#3B82F6',
      pct: totalCaloriesToday > 0 ? Math.round(((totalFatToday * 9) / totalCaloriesToday) * 100) : 0,
    },
    {
      name: 'Serat',
      grams: totalFiberToday,
      color: '#10B981',
      pct: totalCaloriesToday > 0 ? Math.min(100, Math.round(((totalFiberToday * 2) / totalCaloriesToday) * 100)) : 0,
    },
  ];

  const metricLabelMap: Record<ChartMetric, { label: string; unit: string }> = {
    runKm: { label: 'Jarak Lari', unit: 'km' },
    caloriesBurned: { label: 'Kalori Terbakar', unit: 'kkal' },
    workoutVolumeKg: { label: 'Volume Latihan', unit: 'kg' },
  };

  return (
    <AppShell
      title={`${getGreeting()}, ${profile.displayName}`}
      subtitle={`Ringkasan Performa Mingguan · ${profile.city} · Target: ${profile.goal}`}
      ctaLabel="Mulai Latihan Hari Ini"
      ctaHref={`/workout?exercise=${todayExercises[0]?.id || 'pushup'}`}
    >
      {/* STATUS BAR: ROLE BADGE + NEON CLOUD STATUS */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 p-3 rounded-2xl bg-white dark:bg-[#161618] border border-[#E5E7EB] dark:border-[#27272A] text-xs shadow-xs">
        <div className="flex items-center gap-2">
          <Link
            href="/roles"
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#F4F4F5] dark:bg-[#222226] hover:bg-neutral-200 dark:hover:bg-[#2c2c33] border border-[#E4E4E7] dark:border-[#33333a] text-neutral-700 dark:text-neutral-300 transition"
          >
            <Shield className="w-3.5 h-3.5 text-[#F59E0B]" />
            <span>
              Peran: <strong className="text-[#111111] dark:text-white uppercase">{userRole}</strong>
            </span>
            <span className="text-neutral-400 dark:text-neutral-500 text-[11px]">Kelola →</span>
          </Link>
          <span className="text-neutral-300 dark:text-neutral-600 hidden sm:inline">|</span>
          <span className="text-neutral-600 dark:text-neutral-400 hidden sm:inline">
            Mode Latihan: <strong className="text-[#111111] dark:text-white uppercase">{planMode}</strong>
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Neon DB Terhubung</span>
          </div>
          <Link
            href="/workout"
            className="hidden md:inline-flex items-center gap-1 font-semibold text-[#F97316] hover:underline"
          >
            <span>Studio 3D Penuh</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* ROW 1: 4 KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        {/* KPI 1: Jarak Lari Mingguan */}
        <div className="rounded-2xl bg-white dark:bg-[#161618] p-5 border border-[#E5E7EB] dark:border-[#27272A] shadow-card flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div className="w-9 h-9 rounded-xl bg-[#FEF3C7] dark:bg-[#262626] flex items-center justify-center">
              <MapPin className="w-4 h-4 text-[#B45309] dark:text-[#F59E0B]" />
            </div>
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {totalRunKmWeek > 0 ? `${runSessions.length} sesi aktif` : '0.0 km minggu ini'}
            </span>
          </div>

          <div className="my-3">
            <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">Jarak Lari Mingguan</p>
            <div className="flex items-baseline justify-between gap-2 mt-1">
              <p className="text-[32px] leading-[38px] font-bold tracking-tight tabular-nums text-[#111111] dark:text-white">
                {totalRunKmWeek.toFixed(1)} <span className="text-base font-semibold text-neutral-400">km</span>
              </p>
              {/* Amber SVG Sparkline */}
              <svg className="w-20 h-8 overflow-visible" viewBox="0 0 80 28">
                <path
                  d="M2 22 L15 18 L28 24 L42 12 L55 15 L68 5 L78 8"
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-[#E5E7EB] dark:border-[#27272A] text-xs text-neutral-500 dark:text-neutral-400">
            <span>{runSessions.length} sesi tercatat</span>
            <Link href="/run" className="text-[#F59E0B] font-semibold hover:underline">
              Lacak GPS →
            </Link>
          </div>
        </div>

        {/* KPI 2: Latihan Selesai (Sesi + Volume) */}
        <div className="rounded-2xl bg-white dark:bg-[#161618] p-5 border border-[#E5E7EB] dark:border-[#27272A] shadow-card flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div className="w-9 h-9 rounded-xl bg-[#FEF3C7] dark:bg-[#262626] flex items-center justify-center">
              <Dumbbell className="w-4 h-4 text-[#B45309] dark:text-[#F59E0B]" />
            </div>
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {totalVolumeWeek > 0 ? `${totalVolumeWeek.toLocaleString('id-ID')} kg` : '0 kg volume'}
            </span>
          </div>

          <div className="my-3">
            <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
              Latihan Selesai & Volume
            </p>
            <div className="flex items-baseline justify-between gap-2 mt-1">
              <p className="text-[32px] leading-[38px] font-bold tracking-tight tabular-nums text-[#111111] dark:text-white">
                {workouts.length}{' '}
                <span className="text-sm font-semibold text-neutral-400">
                  sesi · {(totalVolumeWeek / 1000).toFixed(1)}t
                </span>
              </p>
              <svg className="w-16 h-8 overflow-visible" viewBox="0 0 64 28">
                <path
                  d="M2 20 L16 16 L30 18 L44 9 L62 4"
                  fill="none"
                  stroke="#F97316"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-[#E5E7EB] dark:border-[#27272A] text-xs text-neutral-500 dark:text-neutral-400">
            <span>Total beban: {totalVolumeWeek.toLocaleString('id-ID')} kg</span>
            <Link href="/workout" className="text-[#F97316] font-semibold hover:underline">
              Studio 3D →
            </Link>
          </div>
        </div>

        {/* KPI 3: Kalori & Protein Hari Ini */}
        <div className="rounded-2xl bg-white dark:bg-[#161618] p-5 border border-[#E5E7EB] dark:border-[#27272A] shadow-card flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div className="w-9 h-9 rounded-xl bg-[#FFE4E6] dark:bg-[#262626] flex items-center justify-center">
              <Flame className="w-4 h-4 text-[#BE123C] dark:text-[#EF4444]" />
            </div>
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {Math.round((totalProteinToday / profile.dailyProteinTargetG) * 100)}% target protein
            </span>
          </div>

          <div className="my-3">
            <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
              Kalori & Protein Hari Ini
            </p>
            <div className="flex items-baseline justify-between gap-2 mt-1">
              <p className="text-[32px] leading-[38px] font-bold tracking-tight tabular-nums text-[#111111] dark:text-white">
                {totalProteinToday}g{' '}
                <span className="text-sm font-semibold text-neutral-400">
                  / {totalCaloriesToday} kkal
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-[#E5E7EB] dark:border-[#27272A] text-xs text-neutral-500 dark:text-neutral-400">
            <span>Target: {profile.dailyProteinTargetG}g protein</span>
            <Link href="/nutrisi" className="text-[#F97316] font-semibold hover:underline">
              Scan AI →
            </Link>
          </div>
        </div>

        {/* KPI 4: Hidrasi & Skor Pemulihan */}
        <div className="rounded-2xl bg-white dark:bg-[#161618] p-5 border border-[#E5E7EB] dark:border-[#27272A] shadow-card flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div className="w-9 h-9 rounded-xl bg-[#E0F2FE] dark:bg-[#262626] flex items-center justify-center">
              <Droplets className="w-4 h-4 text-[#0369A1] dark:text-sky-400" />
            </div>
            <span className="text-xs font-semibold text-[#0369A1] dark:text-sky-400 tabular-nums">
              Pemulihan {recoveryScore}%
            </span>
          </div>

          <div className="my-3">
            <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
              Hidrasi & Skor Pemulihan
            </p>
            <div className="flex items-baseline justify-between gap-2 mt-1">
              <p className="text-[32px] leading-[38px] font-bold tracking-tight tabular-nums text-[#111111] dark:text-white">
                {(waterMl / 1000).toFixed(2)}L{' '}
                <span className="text-sm font-semibold text-neutral-400">
                  / {(profile.dailyWaterTargetMl / 1000).toFixed(1)}L
                </span>
              </p>
              <button
                type="button"
                onClick={() => addWaterMl(250)}
                className="px-2.5 py-1 rounded-lg bg-[#FEF3C7] text-[#B45309] text-xs font-bold hover:opacity-90 transition cursor-pointer"
              >
                +250ml
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-[#E5E7EB] dark:border-[#27272A] text-xs text-neutral-500 dark:text-neutral-400">
            <span>Tidur: {useFitForgeStore.getState().sleepHoursToday} jam</span>
            <Link href="/jadwal" className="text-[#F97316] font-semibold hover:underline">
              Jadwal →
            </Link>
          </div>
        </div>
      </div>

      {/* ROW 2: (5 cols) 3D ANATOMICAL ATHLETE MANNEQUIN + (7 cols) WEEKLY PERFORMANCE OVERVIEW */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-6">
        {/* Left Column: Interactive 3D Mannequin Card (5 cols) */}
        <div className="lg:col-span-5 flex flex-col">
          <Athlete3DMannequin
            dayName={currentDayPlan.dayNameId}
            splitTitle={currentDayPlan.titleEn}
            primaryMuscles={currentDayPlan.primaryMuscles}
            secondaryMuscles={currentDayPlan.secondaryMuscles}
            readinessScore={Math.min(98, Math.max(70, recoveryScore + 25))}
          />
        </div>

        {/* Right Column: Weekly Performance Area Chart (7 cols) */}
        <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#161618] p-5 border border-[#E5E7EB] dark:border-[#27272A] shadow-card flex flex-col justify-between">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
              <div>
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-[#F97316]" />
                  <h2 className="text-sm font-semibold text-[#111111] dark:text-white">
                    Tren Performa 7 Hari
                  </h2>
                </div>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                  Visualisasi metrik harian {metricLabelMap[chartMetric].label.toLowerCase()}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Segmented Toggle */}
                <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F4F4F5] dark:bg-[#0E0E10] border border-[#E5E7EB] dark:border-[#27272A]">
                  {(
                    [
                      { key: 'runKm', label: 'Lari' },
                      { key: 'caloriesBurned', label: 'Kalori' },
                      { key: 'workoutVolumeKg', label: 'Beban kg' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setChartMetric(tab.key)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
                        chartMetric === tab.key
                          ? 'bg-white dark:bg-[#27272A] text-[#111111] dark:text-white shadow-xs'
                          : 'text-neutral-500 hover:text-black dark:text-neutral-400 dark:hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <select
                  aria-label="Pilih rentang waktu grafik"
                  value={periodRange}
                  onChange={(e) => setPeriodRange(e.target.value as 'week' | 'month')}
                  className="px-2.5 py-1.5 rounded-xl bg-[#F4F4F5] dark:bg-[#0E0E10] border border-[#E5E7EB] dark:border-[#27272A] text-xs font-medium text-[#111111] dark:text-white"
                >
                  <option value="week">Minggu ini</option>
                  <option value="month">Bulan ini</option>
                </select>
              </div>
            </div>

            <div className="h-64 sm:h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weeklyPerformance} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="fitforgeOrangeGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#F97316" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#F59E0B" stopOpacity={0.03} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" opacity={0.15} />
                  <XAxis
                    dataKey="day"
                    tick={{ fontSize: 12, fill: '#6B7280' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#6B7280' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#161618',
                      borderColor: '#27272A',
                      borderRadius: '12px',
                      color: '#FFFFFF',
                      fontSize: '12px',
                      boxShadow: '0 8px 24px rgba(0,0,0,0.28)',
                    }}
                    formatter={(value: unknown) => [
                      `${Number(value).toLocaleString('id-ID')} ${metricLabelMap[chartMetric].unit}`,
                      metricLabelMap[chartMetric].label,
                    ]}
                  />
                  <Area
                    type="monotone"
                    dataKey={chartMetric}
                    stroke="#F97316"
                    strokeWidth={2.8}
                    fillOpacity={1}
                    fill="url(#fitforgeOrangeGrad)"
                    activeDot={{ r: 6, fill: '#F59E0B', stroke: '#161618', strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="pt-3 border-t border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
            <span>
              Total Minggu Ini: {chartMetric === 'runKm' ? `${totalRunKmWeek.toFixed(1)} km` : chartMetric === 'caloriesBurned' ? `${weeklyPerformance.reduce((a, b) => a + b.caloriesBurned, 0).toLocaleString('id-ID')} kkal` : `${totalVolumeWeek.toLocaleString('id-ID')} kg`}
            </span>
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
              Sinkronisasi Otomatis Cloud
            </span>
          </div>
        </div>
      </div>

      {/* ROW 3: MAKRO NUTRISI & RENCANA LATIHAN */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-6">
        {/* Donut Makro Nutrisi (5 cols) */}
        <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#161618] p-5 border border-[#E5E7EB] dark:border-[#27272A] shadow-card flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[#111111] dark:text-white">
              Komposisi Makronutrisi Hari Ini
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
              Distribusi nutrisi dari {nutritionLogs.length} makanan terdaftar
            </p>
          </div>

          <div className="flex items-center justify-between gap-4 my-4">
            <div className="relative w-36 h-36 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={macroData}
                    dataKey="grams"
                    nameKey="name"
                    innerRadius={44}
                    outerRadius={64}
                    paddingAngle={4}
                    stroke="none"
                  >
                    {macroData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-lg font-extrabold text-[#111111] dark:text-white tabular-nums">
                  {totalCaloriesToday}
                </span>
                <span className="text-[10px] text-neutral-500 dark:text-neutral-400">
                  kkal masuk
                </span>
              </div>
            </div>

            <div className="flex-1 space-y-2">
              {macroData.map((m) => (
                <div key={m.name} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: m.color }}
                    />
                    <span className="font-medium text-[#111111] dark:text-neutral-200">
                      {m.name}
                    </span>
                  </div>
                  <span className="font-bold tabular-nums text-[#111111] dark:text-white">
                    {m.grams}g ({m.pct}%)
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-between text-xs">
            <span className="text-neutral-500 dark:text-neutral-400 tabular-nums">
              Sisa budget: {Math.max(0, profile.dailyCalorieTarget - totalCaloriesToday)} kkal
            </span>
            <Link
              href="/nutrisi"
              className="inline-flex items-center gap-1 font-semibold text-[#F97316] hover:underline"
            >
              <span>Scan Makanan AI</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Rencana Latihan Hari Ini (7 cols) */}
        <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#161618] p-5 border border-[#E5E7EB] dark:border-[#27272A] shadow-card flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-sm font-semibold text-[#111111] dark:text-white">
                  Rencana Latihan Hari Ini
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  {currentDayPlan.dayNameId} · {currentDayPlan.titleEn} ({planMode === 'gym' ? 'Gym' : 'Rumah'})
                </p>
              </div>
              <select
                aria-label="Pilih hari latihan"
                value={selectedDayKey}
                onChange={(e) => setSelectedDayKey(e.target.value as typeof selectedDayKey)}
                className="px-2.5 py-1 rounded-lg bg-[#F4F4F5] dark:bg-[#0E0E10] border border-[#E5E7EB] dark:border-[#27272A] text-xs font-semibold text-[#111111] dark:text-white"
              >
                {WEEKLY_PLAN.map((d) => (
                  <option key={d.key} value={d.key}>
                    {d.dayNameId}
                  </option>
                ))}
              </select>
            </div>

            <div className="divide-y divide-[#E5E7EB] dark:divide-[#27272A]">
              {todayExercises.slice(0, 5).map((ex, idx) => (
                <div
                  key={ex.id}
                  className="py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#111111] dark:text-white truncate">
                      {idx + 1}. {ex.name}
                    </p>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums">
                      {ex.sets} set × {ex.reps} · {MUSCLE_LABELS_ID[ex.primaryMuscles[0]].split(' ')[0]}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedExerciseId(ex.id);
                      router.push(`/workout?exercise=${ex.id}`);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-[#F4F4F5] hover:bg-neutral-200 dark:bg-[#161618] dark:hover:bg-[#26262a] text-[#111111] dark:text-white text-xs font-semibold flex items-center gap-1 shrink-0 cursor-pointer border border-[#E5E7EB] dark:border-[#27272a] transition"
                  >
                    <Play className="w-3 h-3 text-[#F59E0B] fill-[#F59E0B]" />
                    <span>Mulai</span>
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 mt-2 border-t border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-between text-xs">
            <Link href="/plan" className="text-neutral-500 dark:text-neutral-400 hover:underline">
              Lihat Poster 7 Hari
            </Link>
            <Link href="/workout" className="font-semibold text-[#F97316] hover:underline">
              Buka Studio 3D →
            </Link>
          </div>
        </div>
      </div>

      {/* ROW 4: AKTIVITAS TERBARU & GOLDEN RULES + SHOLAT */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Left: Aktivitas & Makanan Terbaru */}
        <div className="rounded-2xl bg-white dark:bg-[#161618] p-5 border border-[#E5E7EB] dark:border-[#27272A] shadow-card flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-sm font-semibold text-[#111111] dark:text-white">
                  Aktivitas & Log Terbaru
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Riwayat lari GPS, latihan beban 3D, dan kuliner tercatat
                </p>
              </div>
              <Utensils className="w-4 h-4 text-[#F59E0B]" />
            </div>

            <div className="divide-y divide-[#E5E7EB] dark:divide-[#27272A]">
              {runSessions.length === 0 && workouts.length === 0 && nutritionLogs.length === 0 && (
                <div className="py-8 text-center">
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Belum ada riwayat lari, latihan, atau makanan yang tercatat.
                  </p>
                </div>
              )}

              {runSessions.slice(0, 3).map((run) => (
                <div key={run.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#111111] dark:text-white truncate">
                      {run.title}
                    </p>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums">
                      {(run.distanceM / 1000).toFixed(2)} km · {run.caloriesKcal} kkal terbakar
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                      Lari
                    </span>
                    <button
                      type="button"
                      onClick={() => deleteRunSession(run.id)}
                      aria-label={`Hapus riwayat lari ${run.title}`}
                      title="Hapus sesi lari ini"
                      className="p-1 rounded-lg text-neutral-400 hover:text-[#EF4444] hover:bg-[#EF4444]/10 transition cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}

              {workouts.slice(0, 2).map((wo) => (
                <div key={wo.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#111111] dark:text-white truncate">
                      {wo.title}
                    </p>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums">
                      {wo.setsCompleted} set · {wo.totalVolumeKg.toLocaleString('id-ID')} kg volume
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] font-semibold text-[#F97316]">
                      Studio 3D
                    </span>
                    <button
                      type="button"
                      onClick={() => deleteWorkoutRecord(wo.id)}
                      aria-label={`Hapus riwayat latihan ${wo.title}`}
                      title="Hapus sesi latihan ini"
                      className="p-1 rounded-lg text-neutral-400 hover:text-[#EF4444] hover:bg-[#EF4444]/10 transition cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}

              {nutritionLogs.slice(0, 2).map((meal) => (
                <div key={meal.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#111111] dark:text-white truncate">
                      {meal.foodName}
                    </p>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums">
                      {meal.caloriesKcal} kkal · {meal.proteinG}g protein · {meal.loggedAt}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] font-semibold text-[#0369A1] dark:text-sky-400">
                      Nutrisi
                    </span>
                    <button
                      type="button"
                      onClick={() => deleteNutritionLog(meal.id)}
                      aria-label={`Hapus makanan ${meal.foodName}`}
                      title="Hapus log makanan ini"
                      className="p-1 rounded-lg text-neutral-400 hover:text-[#EF4444] hover:bg-[#EF4444]/10 transition cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 mt-2 border-t border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-between text-xs">
            <Link href="/run" className="text-neutral-500 dark:text-neutral-400 hover:underline">
              Riwayat GPS Lengkap
            </Link>
            <Link href="/nutrisi" className="font-semibold text-[#F97316] hover:underline">
              Catat Makanan Baru →
            </Link>
          </div>
        </div>

        {/* Right: Waktu Sholat + Checklist 5 Golden Rules + Hidrasi */}
        <div className="rounded-2xl bg-white dark:bg-[#161618] p-5 border border-[#E5E7EB] dark:border-[#27272A] shadow-card flex flex-col justify-between">
          <div>
            {/* Prayer Countdown Banner */}
            <div className="rounded-xl bg-[#F4F4F5] dark:bg-[#0E0E10] text-[#111111] dark:text-white p-3.5 border border-[#E4E4E7] dark:border-[#27272A] mb-4 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-1.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                  <Clock className="w-3.5 h-3.5 text-[#F59E0B]" />
                  <span>Sholat Berikutnya · {prayerSchedule.city}</span>
                </div>
                <p className="text-sm font-bold text-[#111111] dark:text-white mt-0.5">
                  {nowDate ? `${nextPrayer.label} (${nextPrayer.timeStr} WIB)` : 'Memuat Jadwal...'}
                </p>
              </div>
              <div className="text-right">
                <span className="text-base font-extrabold text-[#F59E0B] tabular-nums block">
                  {nowDate ? `-${nextPrayer.formattedCountdown}` : '--:--:--'}
                </span>
                <Link href="/jadwal" className="text-[11px] text-neutral-500 dark:text-neutral-400 hover:underline">
                  Detail Jadwal
                </Link>
              </div>
            </div>

            {/* Quick Hydration Row */}
            <div className="flex items-center justify-between mb-3 pb-3 border-b border-[#E5E7EB] dark:border-[#27272A]">
              <div>
                <p className="text-xs font-semibold text-[#111111] dark:text-white">
                  Hidrasi Cepat Harian
                </p>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums">
                  Tercatat: {waterMl} ml / {profile.dailyWaterTargetMl} ml
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => addWaterMl(250)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs font-bold transition cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>250ml</span>
                </button>
                <button
                  type="button"
                  onClick={() => addWaterMl(500)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-neutral-200 dark:bg-[#26262a] text-[#111111] dark:text-white text-xs font-bold hover:bg-neutral-300 dark:hover:bg-[#333333] transition cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>500ml</span>
                </button>
              </div>
            </div>

            {/* 5 Golden Rules Checklist */}
            <div>
              <p className="text-xs font-semibold text-[#111111] dark:text-white mb-2">
                Checklist 5 Golden Rules Hari Ini
              </p>
              <div className="space-y-1.5">
                {GOLDEN_RULES.map((rule) => {
                  const checked = goldenRules[rule.key];
                  return (
                    <button
                      key={rule.key}
                      type="button"
                      onClick={() => toggleGoldenRule(rule.key)}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-[#F8F9FA] dark:bg-[#121214] hover:bg-neutral-100 dark:hover:bg-[#1E1E22] border border-[#E5E7EB] dark:border-[#27272A] text-left transition cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <CheckCircle2
                          className={`w-4 h-4 shrink-0 ${
                            checked
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-neutral-300 dark:text-neutral-600'
                          }`}
                        />
                        <span
                          className={`text-xs font-medium ${
                            checked
                              ? 'text-[#111111] dark:text-white font-semibold'
                              : 'text-[#6B7280] dark:text-neutral-400'
                          }`}
                        >
                          {rule.title}
                        </span>
                      </div>
                      <span className="text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums">
                        {rule.target}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="pt-3 mt-2 border-t border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-between text-xs">
            <span className="text-neutral-500 dark:text-neutral-400">
              Kepatuhan: {completedRulesCount}/5 Target
            </span>
            <Link href="/jadwal" className="font-semibold text-[#F97316] hover:underline">
              Konfigurasi Alarm →
            </Link>
          </div>
        </div>
      </div>
    </AppShell>
  );
}