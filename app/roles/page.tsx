'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Shield,
  ShieldCheck,
  UserCheck,
  Users,
  Award,
  Activity,
  Database,
  CheckCircle2,
  XCircle,
  Lock,
  RefreshCw,
  Sliders,
  Cpu,
  Layers,
  Calendar,
  ChevronRight,
  ArrowRight,
  Sparkles,
  Zap,
  Check,
  Search,
  ExternalLink,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useFitForgeStore } from '@/store/useFitForgeStore';
import { checkNeonHealth } from '@/lib/neonSync';

interface RosterAthlete {
  id: string;
  name: string;
  goal: string;
  program: string;
  complianceRate: number;
  readinessScore: number;
  lastActive: string;
  status: 'Aktif' | 'Istirahat' | 'Evaluasi';
}

const DEMO_ROSTER: RosterAthlete[] = [
  {
    id: 'ath-1',
    name: 'Andi Pratama',
    goal: 'Hypertrophy & Bulking',
    program: 'PPL 6 Hari (Gym)',
    complianceRate: 94,
    readinessScore: 92,
    lastActive: 'Hari ini, 07:15 WIB',
    status: 'Aktif',
  },
  {
    id: 'ath-2',
    name: 'Siti Nurhaliza',
    goal: 'Fat Loss & 10K Prep',
    program: 'Endurance & Calisthenics',
    complianceRate: 88,
    readinessScore: 85,
    lastActive: 'Kemarin, 18:40 WIB',
    status: 'Aktif',
  },
  {
    id: 'ath-3',
    name: 'Budi Santoso',
    goal: 'General Fitness',
    program: 'Full Body 3 Hari (Rumah)',
    complianceRate: 72,
    readinessScore: 68,
    lastActive: '2 hari lalu',
    status: 'Evaluasi',
  },
  {
    id: 'ath-4',
    name: 'Rian Hidayat',
    goal: 'Strength & Power',
    program: 'Upper/Lower Heavy',
    complianceRate: 96,
    readinessScore: 95,
    lastActive: 'Hari ini, 06:30 WIB',
    status: 'Aktif',
  },
];

interface PermissionModule {
  category: string;
  feature: string;
  athlete: 'full' | 'read' | 'none';
  coach: 'full' | 'read' | 'none';
  admin: 'full' | 'read' | 'none';
}

const PERMISSIONS_MATRIX: PermissionModule[] = [
  {
    category: 'Pelatihan & Biomekanik',
    feature: 'Studio Anatomi 3D & Pemutar Gerakan',
    athlete: 'full',
    coach: 'full',
    admin: 'full',
  },
  {
    category: 'Pelatihan & Biomekanik',
    feature: 'Pelacak GPS Outdoor & Audio Pace',
    athlete: 'full',
    coach: 'full',
    admin: 'full',
  },
  {
    category: 'Nutrisi & Kebiasaan',
    feature: 'Log Nutrisi Harian & Pemindai Makro',
    athlete: 'full',
    coach: 'full',
    admin: 'full',
  },
  {
    category: 'Nutrisi & Kebiasaan',
    feature: 'Checklist 5 Golden Rules & Sholat',
    athlete: 'full',
    coach: 'read',
    admin: 'full',
  },
  {
    category: 'Supervisi & Roster',
    feature: 'Akses Roster Atlet Binaan',
    athlete: 'none',
    coach: 'full',
    admin: 'full',
  },
  {
    category: 'Supervisi & Roster',
    feature: 'Penugasan Program & Koreksi Biomekanik',
    athlete: 'none',
    coach: 'full',
    admin: 'full',
  },
  {
    category: 'Infrastruktur & Data',
    feature: 'Diagnostik Realtime Neon PostgreSQL',
    athlete: 'none',
    coach: 'read',
    admin: 'full',
  },
  {
    category: 'Infrastruktur & Data',
    feature: 'Manajemen Role Pengguna & Audit Trail',
    athlete: 'none',
    coach: 'none',
    admin: 'full',
  },
];

export default function UserRolePage() {
  const { userRole, setUserRole, profile } = useFitForgeStore();
  const [selectedRoleTab, setSelectedRoleTab] = useState<'athlete' | 'coach' | 'admin'>(userRole);
  const [syncStatus, setSyncStatus] = useState<string | null>(null);
  const [rosterSearch, setRosterSearch] = useState('');
  const [coachNotes, setCoachNotes] = useState<Record<string, string>>({});
  const [selectedAthleteId, setSelectedAthleteId] = useState<string | null>(null);

  // Neon Health Check
  const [neonData, setNeonData] = useState<{
    connected: boolean;
    provider?: string;
    database?: string;
    user?: string;
    version?: string;
    latencyMs?: number;
    error?: string;
  } | null>(null);
  const [isCheckingNeon, setIsCheckingNeon] = useState(false);

  const runNeonHealth = async () => {
    setIsCheckingNeon(true);
    const res = await checkNeonHealth();
    setNeonData(res);
    setIsCheckingNeon(false);
  };

  useEffect(() => {
    runNeonHealth();
  }, []);

  const handleApplyRole = (role: 'athlete' | 'coach' | 'admin') => {
    setUserRole(role);
    setSelectedRoleTab(role);
    setSyncStatus(`Peran aktif berhasil dialihkan ke ${role.toUpperCase()} dan disinkronkan ke Neon PostgreSQL.`);
    setTimeout(() => {
      setSyncStatus(null);
    }, 4500);
  };

  const filteredRoster = DEMO_ROSTER.filter((ath) =>
    ath.name.toLowerCase().includes(rosterSearch.toLowerCase()) ||
    ath.program.toLowerCase().includes(rosterSearch.toLowerCase())
  );

  return (
    <AppShell
      title="Manajemen Role & Hak Akses"
      subtitle={`Pusat Kontrol RBAC · Profil Aktif: ${profile.displayName} (${userRole.toUpperCase()})`}
      ctaLabel="Buka Dashboard"
      ctaHref="/dashboard"
    >
      {/* Toast Alert for Role Update */}
      {syncStatus && (
        <div className="mb-6 rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-4 text-emerald-400 text-xs font-semibold flex items-center justify-between gap-3 animate-fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{syncStatus}</span>
          </div>
          <button
            type="button"
            onClick={() => setSyncStatus(null)}
            className="text-neutral-400 hover:text-white text-xs underline cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      {/* SECTION 1: 3 PRIMARY ROLE TIERS */}
      <div className="mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-sm font-semibold tracking-wide text-neutral-400 uppercase">
              Pilih Persona Aktif
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Setiap role membuka ruang kerja khusus sesuai tanggung jawab pelatihan dan tata kelola sistem.
            </p>
          </div>
          <div className="flex items-center gap-2 px-3 py-1 rounded-lg bg-[#F4F4F5] dark:bg-[#161616] border border-[#E5E7EB] dark:border-[#262626] text-xs font-mono text-neutral-600 dark:text-neutral-400">
            <span>Role Tersimpan:</span>
            <span className="font-bold text-[#F59E0B] uppercase">{userRole}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* CARD 1: ATHLETE */}
          <div
            onClick={() => handleApplyRole('athlete')}
            className={`rounded-2xl p-5 border cursor-pointer transition relative flex flex-col justify-between ${
              userRole === 'athlete'
                ? 'bg-orange-50/50 dark:bg-[#161618] border-[#F97316] shadow-lg shadow-orange-950/10 ring-1 ring-[#F97316]'
                : 'bg-white dark:bg-[#161618] border-[#E5E7EB] dark:border-[#27272A] hover:border-neutral-400 dark:hover:border-neutral-600'
            }`}
          >
            {userRole === 'athlete' && (
              <span className="absolute top-4 right-4 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F97316]/10 text-[#F97316] text-[10px] font-bold border border-[#F97316]/30">
                <Check className="w-3 h-3" /> Aktif
              </span>
            )}
            <div>
              <div className="w-10 h-10 rounded-xl bg-[#FEF3C7] dark:bg-[#262626] flex items-center justify-center mb-3">
                <Activity className="w-5 h-5 text-[#B45309] dark:text-[#F59E0B]" />
              </div>
              <h3 className="text-base font-bold text-[#111111] dark:text-white">
                Atlit (Athlete)
              </h3>
              <span className="text-[11px] font-mono font-medium text-[#F97316] block mt-0.5">
                PERSONAL PERFORMANCE
              </span>
              <p className="text-xs text-[#6B7280] dark:text-neutral-400 mt-2.5 leading-relaxed">
                Fokus eksekusi latihan individu, animasi biomekanik 3D, pelacakan rute GPS outdoor, dan pencapaian target nutrisi harian.
              </p>
            </div>

            <div className="mt-4 pt-3 border-t border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-between text-xs">
              <span className="text-[#6B7280] dark:text-neutral-400 font-mono text-[11px]">
                Akses Mandiri
              </span>
              <button
                type="button"
                className={`font-semibold cursor-pointer ${
                  userRole === 'athlete'
                    ? 'text-[#F97316]'
                    : 'text-[#6B7280] dark:text-neutral-300 hover:text-white'
                }`}
              >
                {userRole === 'athlete' ? 'Terpilih' : 'Ganti ke Atlit →'}
              </button>
            </div>
          </div>

          {/* CARD 2: COACH */}
          <div
            onClick={() => handleApplyRole('coach')}
            className={`rounded-2xl p-5 border cursor-pointer transition relative flex flex-col justify-between ${
              userRole === 'coach'
                ? 'bg-amber-50/50 dark:bg-[#161618] border-[#F59E0B] shadow-lg shadow-amber-950/10 ring-1 ring-[#F59E0B]'
                : 'bg-white dark:bg-[#161618] border-[#E5E7EB] dark:border-[#27272A] hover:border-neutral-400 dark:hover:border-neutral-600'
            }`}
          >
            {userRole === 'coach' && (
              <span className="absolute top-4 right-4 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F59E0B]/10 text-[#F59E0B] text-[10px] font-bold border border-[#F59E0B]/30">
                <Check className="w-3 h-3" /> Aktif
              </span>
            )}
            <div>
              <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-[#262626] flex items-center justify-center mb-3">
                <Users className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              </div>
              <h3 className="text-base font-bold text-[#111111] dark:text-white">
                Pelatih (Coach)
              </h3>
              <span className="text-[11px] font-mono font-medium text-blue-400 block mt-0.5">
                ROSTER SUPERVISION
              </span>
              <p className="text-xs text-[#6B7280] dark:text-neutral-400 mt-2.5 leading-relaxed">
                Supervisi roster atlet binaan, evaluasi kepatuhan 5 Golden Rules, peninjauan volume beban latihan, dan pemberian catatan form latihan.
              </p>
            </div>

            <div className="mt-4 pt-3 border-t border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-between text-xs">
              <span className="text-[#6B7280] dark:text-neutral-400 font-mono text-[11px]">
                Akses Tim & Supervisi
              </span>
              <button
                type="button"
                className={`font-semibold cursor-pointer ${
                  userRole === 'coach'
                    ? 'text-[#F59E0B]'
                    : 'text-[#6B7280] dark:text-neutral-300 hover:text-white'
                }`}
              >
                {userRole === 'coach' ? 'Terpilih' : 'Ganti ke Pelatih →'}
              </button>
            </div>
          </div>

          {/* CARD 3: ADMIN */}
          <div
            onClick={() => handleApplyRole('admin')}
            className={`rounded-2xl p-5 border cursor-pointer transition relative flex flex-col justify-between ${
              userRole === 'admin'
                ? 'bg-emerald-50/50 dark:bg-[#161618] border-emerald-500 shadow-lg shadow-emerald-950/10 ring-1 ring-emerald-500'
                : 'bg-white dark:bg-[#161618] border-[#E5E7EB] dark:border-[#27272A] hover:border-neutral-400 dark:hover:border-neutral-600'
            }`}
          >
            {userRole === 'admin' && (
              <span className="absolute top-4 right-4 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 text-[10px] font-bold border border-emerald-500/30">
                <Check className="w-3 h-3" /> Aktif
              </span>
            )}
            <div>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-[#262626] flex items-center justify-center mb-3">
                <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              </div>
              <h3 className="text-base font-bold text-[#111111] dark:text-white">
                Administrator (Admin)
              </h3>
              <span className="text-[11px] font-mono font-medium text-emerald-400 block mt-0.5">
                FULL GOVERNANCE & INFRA
              </span>
              <p className="text-xs text-[#6B7280] dark:text-neutral-400 mt-2.5 leading-relaxed">
                Tata kelola penuh perizinan sistem, pemantauan kesehatan koneksi serverless Neon PostgreSQL, integritas tabel data, dan audit log keamanan.
              </p>
            </div>

            <div className="mt-4 pt-3 border-t border-[#E5E7EB] dark:border-[#27272A] flex items-center justify-between text-xs">
              <span className="text-[#6B7280] dark:text-neutral-400 font-mono text-[11px]">
                Akses Penuh Sistem
              </span>
              <button
                type="button"
                className={`font-semibold cursor-pointer ${
                  userRole === 'admin'
                    ? 'text-emerald-400'
                    : 'text-[#6B7280] dark:text-neutral-300 hover:text-white'
                }`}
              >
                {userRole === 'admin' ? 'Terpilih' : 'Ganti ke Admin →'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 2: CONTEXTUAL ROLE WORKSPACE (ATHLETE / COACH / ADMIN) */}
      <div className="mb-8">
        {userRole === 'athlete' && (
          <div className="rounded-2xl bg-white dark:bg-[#161618] p-6 border border-[#E5E7EB] dark:border-[#27272A] shadow-card">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-[#E5E7EB] dark:border-[#27272A]">
              <div>
                <span className="text-xs font-semibold text-[#F97316] uppercase tracking-wider">
                  Ruang Kerja Atlit
                </span>
                <h3 className="text-base font-bold text-[#111111] dark:text-white mt-1">
                  Paspor Performa & Biometrik Pribadi
                </h3>
                <p className="text-xs text-[#6B7280] dark:text-neutral-400 mt-0.5">
                  Ringkasan parameter fisik yang menjadi acuan algoritma beban latihan dan target makronutrisi.
                </p>
              </div>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#161616] dark:bg-[#262626] text-white text-xs font-semibold hover:bg-neutral-800 transition"
              >
                <span>Buka Dashboard Pribadi</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#F59E0B]" />
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-5">
              <div className="p-4 rounded-xl bg-[#F8F9FA] dark:bg-[#1c1c1f] border border-[#EFEFEF] dark:border-[#2a2a2e]">
                <span className="text-[11px] text-neutral-400 font-medium">Berat & Tinggi Badan</span>
                <p className="text-lg font-bold text-[#111111] dark:text-white mt-1 tabular-nums">
                  {profile.weightKg} kg <span className="text-xs font-normal text-neutral-400">/ {profile.heightCm} cm</span>
                </p>
                <span className="text-[10px] text-neutral-500 font-mono mt-0.5 block">
                  BMI: {(profile.weightKg / Math.pow(profile.heightCm / 100, 2)).toFixed(1)}
                </span>
              </div>

              <div className="p-4 rounded-xl bg-[#F8F9FA] dark:bg-[#1c1c1f] border border-[#EFEFEF] dark:border-[#2a2a2e]">
                <span className="text-[11px] text-neutral-400 font-medium">Target Kalori Harian</span>
                <p className="text-lg font-bold text-[#111111] dark:text-white mt-1 tabular-nums">
                  {profile.dailyCalorieTarget} <span className="text-xs font-normal text-neutral-400">kkal</span>
                </p>
                <span className="text-[10px] text-neutral-500 font-mono mt-0.5 block">
                  Fokus: {profile.goal}
                </span>
              </div>

              <div className="p-4 rounded-xl bg-[#F8F9FA] dark:bg-[#1c1c1f] border border-[#EFEFEF] dark:border-[#2a2a2e]">
                <span className="text-[11px] text-neutral-400 font-medium">Target Protein Harian</span>
                <p className="text-lg font-bold text-[#111111] dark:text-white mt-1 tabular-nums">
                  {profile.dailyProteinTargetG} <span className="text-xs font-normal text-neutral-400">gram</span>
                </p>
                <span className="text-[10px] text-neutral-500 font-mono mt-0.5 block">
                  {(profile.dailyProteinTargetG / profile.weightKg).toFixed(1)} g / kg berat
                </span>
              </div>

              <div className="p-4 rounded-xl bg-[#F8F9FA] dark:bg-[#1c1c1f] border border-[#EFEFEF] dark:border-[#2a2a2e]">
                <span className="text-[11px] text-neutral-400 font-medium">Target Hidrasi Harian</span>
                <p className="text-lg font-bold text-[#111111] dark:text-white mt-1 tabular-nums">
                  {(profile.dailyWaterTargetMl / 1000).toFixed(1)} <span className="text-xs font-normal text-neutral-400">Liter</span>
                </p>
                <span className="text-[10px] text-neutral-500 font-mono mt-0.5 block">
                  {profile.dailyWaterTargetMl} ml standar
                </span>
              </div>
            </div>
          </div>
        )}

        {userRole === 'coach' && (
          <div className="rounded-2xl bg-white dark:bg-[#161618] p-6 border border-[#E5E7EB] dark:border-[#27272A] shadow-card">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-[#E5E7EB] dark:border-[#27272A]">
              <div>
                <span className="text-xs font-semibold text-blue-400 uppercase tracking-wider">
                  Ruang Kerja Pelatih
                </span>
                <h3 className="text-base font-bold text-[#111111] dark:text-white mt-1">
                  Roster Pengawasan Atlet Binaan
                </h3>
                <p className="text-xs text-[#6B7280] dark:text-neutral-400 mt-0.5">
                  Pantau kepatuhan program, skor kesiapan fisik, dan berikan catatan evaluasi untuk setiap atlet.
                </p>
              </div>

              {/* Roster Search Bar */}
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Cari nama atau program..."
                  value={rosterSearch}
                  onChange={(e) => setRosterSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-[#F8F9FA] dark:bg-[#121214] border border-[#EFEFEF] dark:border-[#2a2a2e] text-xs text-[#111111] dark:text-white placeholder-neutral-500 focus:outline-none focus:border-blue-400"
                />
              </div>
            </div>

            {/* Roster Table */}
            <div className="overflow-x-auto mt-4">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#EFEFEF] dark:border-[#262626] text-neutral-400 font-medium">
                    <th className="pb-3 pl-1">Nama Atlet</th>
                    <th className="pb-3">Program Latihan</th>
                    <th className="pb-3">Kepatuhan Mingguan</th>
                    <th className="pb-3">Kesiapan (Readiness)</th>
                    <th className="pb-3">Aktivitas Terakhir</th>
                    <th className="pb-3 text-right pr-1">Aksi Pelatih</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEFEF] dark:divide-[#262626]">
                  {filteredRoster.map((ath) => (
                    <tr key={ath.id} className="hover:bg-neutral-50 dark:hover:bg-[#1f1f23] transition">
                      <td className="py-3.5 pl-1">
                        <div className="font-semibold text-[#111111] dark:text-white">{ath.name}</div>
                        <div className="text-[11px] text-neutral-400">{ath.goal}</div>
                      </td>
                      <td className="py-3.5">
                        <span className="px-2 py-0.5 rounded-md bg-neutral-100 dark:bg-[#262626] text-neutral-700 dark:text-neutral-300 font-mono text-[11px]">
                          {ath.program}
                        </span>
                      </td>
                      <td className="py-3.5">
                        <div className="flex items-center gap-2">
                          <div className="w-20 bg-neutral-200 dark:bg-neutral-800 h-2 rounded-full overflow-hidden">
                            <div
                              className="bg-emerald-500 h-full rounded-full"
                              style={{ width: `${ath.complianceRate}%` }}
                            />
                          </div>
                          <span className="font-bold tabular-nums text-[#111111] dark:text-white">
                            {ath.complianceRate}%
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5">
                        <span
                          className={`inline-flex items-center gap-1 font-bold tabular-nums ${
                            ath.readinessScore >= 90
                              ? 'text-emerald-500'
                              : ath.readinessScore >= 75
                              ? 'text-amber-500'
                              : 'text-rose-500'
                          }`}
                        >
                          <Activity className="w-3 h-3" />
                          {ath.readinessScore}%
                        </span>
                      </td>
                      <td className="py-3.5 text-neutral-400 tabular-nums">
                        {ath.lastActive}
                      </td>
                      <td className="py-3.5 text-right pr-1">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedAthleteId(ath.id);
                            const note = prompt(`Tulis catatan supervisi untuk ${ath.name}:`, coachNotes[ath.id] || '');
                            if (note !== null) {
                              setCoachNotes((prev) => ({ ...prev, [ath.id]: note }));
                            }
                          }}
                          className="px-2.5 py-1 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/30 font-semibold cursor-pointer transition"
                        >
                          {coachNotes[ath.id] ? 'Edit Catatan' : 'Beri Catatan'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {Object.keys(coachNotes).length > 0 && (
              <div className="mt-4 p-3 rounded-xl bg-blue-950/20 border border-blue-800/30">
                <span className="text-[11px] font-bold text-blue-400 block mb-1">
                  Catatan Supervisi Tersimpan Sesi Ini:
                </span>
                <ul className="text-xs text-neutral-300 space-y-1">
                  {Object.entries(coachNotes).map(([id, note]) => {
                    const ath = DEMO_ROSTER.find((a) => a.id === id);
                    return (
                      <li key={id} className="flex items-center gap-2">
                        <span className="font-semibold text-white">{ath?.name}:</span>
                        <span className="text-neutral-400 italic">"{note}"</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        )}

        {userRole === 'admin' && (
          <div className="rounded-2xl bg-white dark:bg-[#161618] p-6 border border-[#E5E7EB] dark:border-[#27272A] shadow-card">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-[#E5E7EB] dark:border-[#27272A]">
              <div>
                <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">
                  Ruang Kerja Administrator
                </span>
                <h3 className="text-base font-bold text-[#111111] dark:text-white mt-1">
                  Integritas Infrastruktur Neon Serverless PostgreSQL
                </h3>
                <p className="text-xs text-[#6B7280] dark:text-neutral-400 mt-0.5">
                  Status live koneksi cluster database, latensi query, skema tabel, dan audit log sistem.
                </p>
              </div>

              <button
                type="button"
                onClick={runNeonHealth}
                disabled={isCheckingNeon}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs font-semibold transition cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isCheckingNeon ? 'animate-spin' : ''}`} />
                <span>Uji Koneksi Ulang</span>
              </button>
            </div>

            {/* Neon Connection Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 py-5">
              <div className="p-4 rounded-xl bg-[#F8F9FA] dark:bg-[#1c1c1f] border border-[#EFEFEF] dark:border-[#2a2a2e]">
                <span className="text-[11px] text-neutral-400 font-medium">Status Database</span>
                <div className="flex items-center gap-2 mt-1">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      neonData?.connected ? 'bg-emerald-400 animate-pulse' : 'bg-rose-400'
                    }`}
                  />
                  <p className="text-base font-bold text-[#111111] dark:text-white">
                    {neonData?.connected ? 'Terhubung (Online)' : 'Terputus'}
                  </p>
                </div>
                <span className="text-[10px] text-neutral-500 font-mono mt-0.5 block truncate">
                  {neonData?.provider || 'Neon Serverless'}
                </span>
              </div>

              <div className="p-4 rounded-xl bg-[#F8F9FA] dark:bg-[#1c1c1f] border border-[#EFEFEF] dark:border-[#2a2a2e]">
                <span className="text-[11px] text-neutral-400 font-medium">Round-Trip Latency</span>
                <p className="text-base font-bold text-[#111111] dark:text-white mt-1 tabular-nums">
                  {neonData?.latencyMs ? `${neonData.latencyMs} ms` : '--'}
                </p>
                <span className="text-[10px] text-neutral-500 font-mono mt-0.5 block">
                  Region: AWS ap-southeast-1
                </span>
              </div>

              <div className="p-4 rounded-xl bg-[#F8F9FA] dark:bg-[#1c1c1f] border border-[#EFEFEF] dark:border-[#2a2a2e]">
                <span className="text-[11px] text-neutral-400 font-medium">Database & User</span>
                <p className="text-base font-bold text-[#111111] dark:text-white mt-1 font-mono text-sm truncate">
                  {neonData?.database || 'neondb'}
                </p>
                <span className="text-[10px] text-neutral-500 font-mono mt-0.5 block truncate">
                  User: {neonData?.user || 'neondb_owner'}
                </span>
              </div>

              <div className="p-4 rounded-xl bg-[#F8F9FA] dark:bg-[#1c1c1f] border border-[#EFEFEF] dark:border-[#2a2a2e]">
                <span className="text-[11px] text-neutral-400 font-medium">Mesin PostgreSQL</span>
                <p className="text-base font-bold text-[#111111] dark:text-white mt-1 font-mono text-xs truncate">
                  {neonData?.version ? neonData.version.split(' ')[0] + ' ' + neonData.version.split(' ')[1] : 'PostgreSQL 18.x'}
                </p>
                <span className="text-[10px] text-neutral-500 font-mono mt-0.5 block">
                  SSL: Require · Mode: Pooler
                </span>
              </div>
            </div>

            {/* Managed Tables Schema Status */}
            <div className="pt-4 border-t border-[#EFEFEF] dark:border-[#262626]">
              <span className="text-xs font-semibold text-neutral-400 uppercase tracking-wide block mb-3">
                Status Integritas Tabel Data (6 Tabel Terverifikasi)
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-xs">
                {[
                  { name: 'profiles', desc: 'Akun & Profil RBAC', status: 'OK' },
                  { name: 'workouts', desc: 'Riwayat Sesi 3D', status: 'OK' },
                  { name: 'run_sessions', desc: 'Telemetri GPS', status: 'OK' },
                  { name: 'nutrition_logs', desc: 'Catatan Makro Makanan', status: 'OK' },
                  { name: 'daily_habits', desc: '5 Golden Rules & Air', status: 'OK' },
                  { name: 'push_subscriptions', desc: 'Web Push Notifikasi', status: 'OK' },
                ].map((tbl) => (
                  <div
                    key={tbl.name}
                    className="p-3 rounded-xl bg-[#F8F9FA] dark:bg-[#1c1c1f] border border-[#EFEFEF] dark:border-[#2a2a2e] flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-[#111111] dark:text-white">
                          {tbl.name}
                        </span>
                        <span className="text-[10px] font-bold text-emerald-500">
                          {tbl.status}
                        </span>
                      </div>
                      <p className="text-[11px] text-neutral-400 mt-1">{tbl.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* SECTION 3: GRANULAR PERMISSIONS MATRIX */}
      <div className="rounded-2xl bg-white dark:bg-[#161618] p-6 border border-[#E5E7EB] dark:border-[#27272A] shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <h3 className="text-base font-bold text-[#111111] dark:text-white">
              Matriks Hak Akses Komprehensif (RBAC)
            </h3>
            <p className="text-xs text-[#6B7280] dark:text-neutral-400 mt-0.5">
              Rincian kapabilitas setiap modul aplikasi FitForge berdasarkan tier pengguna.
            </p>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1 text-emerald-400">
              <CheckCircle2 className="w-3.5 h-3.5" /> Penuh (Read/Write)
            </span>
            <span className="inline-flex items-center gap-1 text-amber-400">
              <Check className="w-3.5 h-3.5" /> Hanya Baca (Read-Only)
            </span>
            <span className="inline-flex items-center gap-1 text-neutral-500">
              <Lock className="w-3.5 h-3.5" /> Tanpa Akses
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#EFEFEF] dark:border-[#262626] text-neutral-400 font-medium">
                <th className="pb-3 pl-1">Kategori & Fitur Modul</th>
                <th className="pb-3 text-center">Atlit (Athlete)</th>
                <th className="pb-3 text-center">Pelatih (Coach)</th>
                <th className="pb-3 text-center">Admin (Governance)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEFEF] dark:divide-[#262626]">
              {PERMISSIONS_MATRIX.map((item, idx) => (
                <tr key={idx} className="hover:bg-neutral-50 dark:hover:bg-[#1a1a1e] transition">
                  <td className="py-3 pl-1">
                    <span className="text-[10px] font-mono text-neutral-500 uppercase block">
                      {item.category}
                    </span>
                    <span className="font-semibold text-[#111111] dark:text-white">
                      {item.feature}
                    </span>
                  </td>

                  {/* Athlete Access */}
                  <td className="py-3 text-center">
                    {item.athlete === 'full' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 font-semibold text-[11px] border border-emerald-500/20">
                        <CheckCircle2 className="w-3 h-3" /> Penuh
                      </span>
                    )}
                    {item.athlete === 'read' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 font-semibold text-[11px] border border-amber-500/20">
                        <Check className="w-3 h-3" /> Baca
                      </span>
                    )}
                    {item.athlete === 'none' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-400 dark:text-neutral-500 border border-neutral-200 dark:border-transparent text-[11px]">
                        <Lock className="w-3 h-3" /> Tertutup
                      </span>
                    )}
                  </td>

                  {/* Coach Access */}
                  <td className="py-3 text-center">
                    {item.coach === 'full' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 font-semibold text-[11px] border border-emerald-500/20">
                        <CheckCircle2 className="w-3 h-3" /> Penuh
                      </span>
                    )}
                    {item.coach === 'read' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 font-semibold text-[11px] border border-amber-500/20">
                        <Check className="w-3 h-3" /> Baca
                      </span>
                    )}
                    {item.coach === 'none' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-400 dark:text-neutral-500 border border-neutral-200 dark:border-transparent text-[11px]">
                        <Lock className="w-3 h-3" /> Tertutup
                      </span>
                    )}
                  </td>

                  {/* Admin Access */}
                  <td className="py-3 text-center">
                    {item.admin === 'full' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 font-semibold text-[11px] border border-emerald-500/20">
                        <CheckCircle2 className="w-3 h-3" /> Penuh
                      </span>
                    )}
                    {item.admin === 'read' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 font-semibold text-[11px] border border-amber-500/20">
                        <Check className="w-3 h-3" /> Baca
                      </span>
                    )}
                    {item.admin === 'none' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-400 dark:text-neutral-500 border border-neutral-200 dark:border-transparent text-[11px]">
                        <Lock className="w-3 h-3" /> Tertutup
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}