'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { signInWithPopup } from 'firebase/auth';
import { motion, useScroll, useSpring, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  Box,
  MapPin,
  Utensils,
  BellRing,
  Play,
  Activity,
  BookOpen,
  LogIn,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
  Flame,
  Zap,
  Award,
  TrendingUp,
  Sun,
  Moon,
  ChevronRight,
  Heart,
  Compass,
} from 'lucide-react';
import { auth, googleProvider } from '@/lib/firebase';
import { useFitForgeStore } from '@/store/useFitForgeStore';

const HeroRunner3D = dynamic(
  () => import('@/components/landing/HeroRunner3D').then((m) => m.HeroRunner3D),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[420px] rounded-3xl bg-[#121215] border border-neutral-800 flex flex-col items-center justify-center text-xs text-neutral-400 gap-2">
        <div className="w-8 h-8 rounded-full border-2 border-orange-500 border-t-transparent animate-spin" />
        <span>Memuat Siluet 3D Pelari...</span>
      </div>
    ),
  }
);

export default function LandingPage() {
  const router = useRouter();
  const {
    isAuthenticated,
    profile,
    darkMode,
    toggleDarkMode,
    setGuideOpen,
    hasCompletedOnboarding,
  } = useFitForgeStore();

  const [activePreviewTab, setActivePreviewTab] = useState<'workout' | 'run' | 'nutrition'>('workout');

  // Scroll Progress Bar
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001,
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        router.replace('/dashboard');
      }
    }
  }, [router]);

  // Synchronize document dark class
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', darkMode);
    }
  }, [darkMode]);

  const handleQuickGoogleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      setGuideOpen(true);
      router.push(hasCompletedOnboarding ? '/dashboard' : '/onboarding');
    } catch {
      router.push('/login');
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] dark:bg-[#09090B] text-[#111111] dark:text-[#FAFAFA] relative overflow-hidden transition-colors duration-300 selection:bg-orange-500/20 selection:text-orange-600">
      {/* Top Scroll Progress Indicator (Solid Athletic Accent) */}
      <motion.div
        className="fixed top-0 left-0 right-0 h-[2.5px] bg-[#EA580C] dark:bg-[#F97316] z-50 origin-left"
        style={{ scaleX }}
      />

      {/* Floating Glass Navigation Island */}
      <header className="sticky top-4 z-40 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="p-1.5 sm:p-2 rounded-2xl sm:rounded-3xl bg-white/90 dark:bg-[#121215]/90 backdrop-blur-xl border border-neutral-200/80 dark:border-white/10 shadow-lg shadow-black/[0.03] dark:shadow-black/20 flex items-center justify-between gap-3 sm:gap-6"
        >
          {/* Brand Logo (Solid Crisp Tile) */}
          <Link
            href="/"
            className="flex items-center gap-2.5 pl-2 transition-transform hover:scale-[1.02] active:scale-[0.98]"
          >
            <div className="w-9 h-9 rounded-xl bg-[#EA580C] dark:bg-[#F97316] text-white font-black flex items-center justify-center text-base shadow-sm">
              F
            </div>
            <div className="flex flex-col">
              <span className="text-base sm:text-lg font-black tracking-tight leading-none">
                FitForge
              </span>
              <span className="text-[10px] uppercase font-bold tracking-wider text-[#EA580C] dark:text-[#F97316] mt-0.5">
                Performance OS
              </span>
            </div>
          </Link>

          {/* Desktop Nav Links */}
          <nav
            className="hidden md:flex items-center gap-1 text-xs font-semibold text-neutral-600 dark:text-neutral-300"
            aria-label="Navigasi Utama"
          >
            <Link
              href="/dashboard"
              className="px-3 py-1.5 rounded-xl hover:text-black dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/5 transition"
            >
              Dashboard
            </Link>
            <Link
              href="/workout"
              className="px-3 py-1.5 rounded-xl hover:text-black dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/5 transition"
            >
              Studio 3D
            </Link>
            <Link
              href="/run"
              className="px-3 py-1.5 rounded-xl hover:text-black dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/5 transition"
            >
              Lari GPS
            </Link>
            <Link
              href="/nutrisi"
              className="px-3 py-1.5 rounded-xl hover:text-black dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/5 transition"
            >
              Nutrisi AI
            </Link>
            <Link
              href="/plan"
              className="px-3 py-1.5 rounded-xl hover:text-black dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/5 transition"
            >
              Rencana 7 Hari
            </Link>
          </nav>

          {/* Action Zone: Theme Toggle + Guide + Auth */}
          <div className="flex items-center gap-2 shrink-0 pr-1">
            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label="Ganti Tema Terang/Gelap"
              className="p-2 rounded-xl text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-white/5 transition cursor-pointer"
            >
              {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-neutral-700" />}
            </button>

            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neutral-100 dark:bg-white/5 hover:bg-neutral-200 dark:hover:bg-white/10 text-xs font-semibold text-[#F59E0B] transition cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Panduan</span>
            </button>

            {isAuthenticated ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs font-bold shadow-sm transition"
              >
                <span>Dashboard ({profile.displayName.split(' ')[0]})</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <div className="flex items-center gap-1.5">
                <Link
                  href="/login"
                  className="px-2.5 sm:px-3 py-1.5 rounded-xl text-neutral-600 dark:text-neutral-300 hover:text-black dark:hover:text-white text-xs font-semibold transition"
                >
                  Masuk
                </Link>
                <Link
                  href="/signup"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs font-bold shadow-sm transition whitespace-nowrap"
                >
                  <span>Daftar Akun</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
          </div>
        </motion.div>
      </header>

      {/* HERO SECTION WITH FLUID ENTRANCE */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-16 pb-16 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">

          {/* Left Column: Kinetic Editorial Headline + CTAs */}
          <div className="lg:col-span-7 space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-orange-500/10 border border-orange-500/30 text-[#EA580C] dark:text-[#F97316] text-xs font-bold tracking-wide uppercase"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Sistem Kebugaran Biomekanik 3D &amp; GPS Real-Time</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.08]"
            >
              Tubuh Nyata Anda.<br />
              Data Tanpa Manipulasi.<br />
              <span className="text-[#EA580C] dark:text-[#F97316]">
                Mulai Bersih dari Nol.
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="text-base sm:text-lg text-neutral-600 dark:text-neutral-400 max-w-xl leading-relaxed"
            >
              Platform performa atlet terintegrasi tanpa data dummy. Pantau aktivasi otot di Studio 3D 12-sendi, rekam rute lari GPS dengan filter Kalman, analisis nutrisi masakan Indonesia via Gemini AI, dan jaga konsistensi dengan jadwal sholat &amp; hidrasi.
            </motion.p>

            {/* Kinetic CTA Button Cluster */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className="flex flex-wrap items-center gap-3.5 pt-2"
            >
              {isAuthenticated ? (
                <Link
                  href="/dashboard"
                  className="group inline-flex items-center justify-between gap-3 px-6 py-3.5 rounded-2xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-bold text-sm shadow-md transition-transform hover:scale-[1.02] active:scale-[0.98]"
                >
                  <span>Buka Dashboard Atlet</span>
                  <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center group-hover:translate-x-0.5 transition-transform">
                    <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
                  </div>
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={handleQuickGoogleLogin}
                  className="group inline-flex items-center justify-between gap-3 px-6 py-3.5 rounded-2xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-bold text-sm shadow-md transition-transform hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <LogIn className="w-4 h-4 stroke-[2.5]" />
                    <span>Masuk dengan Google &amp; Mulai</span>
                  </div>
                  <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center group-hover:translate-x-0.5 transition-transform">
                    <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
                  </div>
                </button>
              )}

              <button
                type="button"
                onClick={() => setGuideOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-white dark:bg-[#141416] hover:bg-neutral-100 dark:hover:bg-[#1C1C20] border border-neutral-200 dark:border-[#2C2C32] text-neutral-800 dark:text-neutral-200 font-semibold text-sm transition shadow-sm cursor-pointer"
              >
                <BookOpen className="w-4 h-4 text-[#F59E0B]" />
                <span>Panduan FitForge</span>
              </button>

              <Link
                href="/workout"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-[#EA580C] dark:text-[#F97316] hover:underline"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Coba Studio 3D Langsung →</span>
              </Link>
            </motion.div>

            {/* 3 Haptic Stat Cards with Double-Bezel */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.5 }}
              className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-4"
            >
              <div className="p-1 rounded-2xl bg-neutral-200/50 dark:bg-white/[0.03] border border-neutral-200 dark:border-white/10">
                <div className="p-3.5 rounded-xl bg-white dark:bg-[#121215]">
                  <p className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">Database Cloud</p>
                  <p className="text-2xl font-black text-neutral-900 dark:text-white mt-1 tabular-nums">
                    Mulai dari 0
                  </p>
                  <p className="text-[10px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                    100% data riil &bull; Bebas dummy
                  </p>
                </div>
              </div>

              <div className="p-1 rounded-2xl bg-neutral-200/50 dark:bg-white/[0.03] border border-neutral-200 dark:border-white/10">
                <div className="p-3.5 rounded-xl bg-white dark:bg-[#121215]">
                  <p className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">Anatomi Studio 3D</p>
                  <p className="text-2xl font-black text-[#FF3B1F] mt-1 tabular-nums">
                    11 Grup Otot
                  </p>
                  <p className="text-[10px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                    Rig kinematik PBR aktif
                  </p>
                </div>
              </div>

              <div className="p-1 rounded-2xl bg-neutral-200/50 dark:bg-white/[0.03] border border-neutral-200 dark:border-white/10">
                <div className="p-3.5 rounded-xl bg-white dark:bg-[#121215]">
                  <p className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">Rencana Latihan</p>
                  <p className="text-2xl font-black text-[#F59E0B] mt-1 tabular-nums">
                    7 Hari Penuh
                  </p>
                  <p className="text-[10px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                    Gym &amp; Home Workouts
                  </p>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Right Column: Interactive 3D Runner Silhouette */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="lg:col-span-5 relative"
          >
            {/* Double-Bezel Hardware Wrapper */}
            <div className="p-2 sm:p-2.5 rounded-[2.5rem] bg-neutral-200/70 dark:bg-white/[0.04] border border-neutral-300 dark:border-white/10 ring-1 ring-black/[0.03] dark:ring-white/[0.05] shadow-2xl backdrop-blur-xl">
              <div className="relative rounded-[2rem] bg-neutral-900 border border-neutral-800 overflow-hidden p-2">
                <HeroRunner3D />

                {/* Floating Metric Badges over 3D Canvas */}
                <motion.div
                  animate={{ y: [0, -6, 0] }}
                  transition={{ repeat: Infinity, duration: 4, ease: 'easeInOut' }}
                  className="absolute top-5 left-5 px-3 py-2 rounded-xl bg-black/75 backdrop-blur-md border border-white/10 text-white shadow-xl flex items-center gap-2 pointer-events-none"
                >
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                  <div className="text-[11px] leading-tight">
                    <span className="block font-bold">Kalman GPS Filter</span>
                    <span className="text-[10px] text-neutral-400">Pace 4:32 /km &bull; Presisi Tinggi</span>
                  </div>
                </motion.div>

                <motion.div
                  animate={{ y: [0, 6, 0] }}
                  transition={{ repeat: Infinity, duration: 4.5, ease: 'easeInOut', delay: 1 }}
                  className="absolute bottom-14 right-5 px-3 py-2 rounded-xl bg-black/75 backdrop-blur-md border border-white/10 text-white shadow-xl flex items-center gap-2 pointer-events-none"
                >
                  <Flame className="w-4 h-4 text-[#FF3B1F]" />
                  <div className="text-[11px] leading-tight">
                    <span className="block font-bold text-[#FF3B1F]">Aktivasi Biomekanik</span>
                    <span className="text-[10px] text-neutral-400">Pectoralis &amp; Triceps 92%</span>
                  </div>
                </motion.div>

                <div className="flex items-center justify-between px-3 py-2.5 border-t border-neutral-800 text-xs text-neutral-400">
                  <span className="flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-orange-400" />
                    <span>Siluet Pelari 3D Emissive</span>
                  </span>
                  <span className="text-amber-400 font-semibold text-[11px]">Gerakkan kursor untuk rotasi</span>
                </div>
              </div>
            </div>
          </motion.div>

        </div>
      </section>

      {/* INTERACTIVE FEATURE SIMULATOR & PREVIEWS (SCROLL-TRIGGERED) */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 border-t border-neutral-200/80 dark:border-neutral-800/80">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.6 }}
          className="text-center max-w-2xl mx-auto space-y-3 mb-10"
        >
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-500/10 border border-orange-500/30 text-orange-600 dark:text-orange-400 text-xs font-bold uppercase tracking-wide">
            <Zap className="w-3.5 h-3.5" />
            <span>Simulasi Fitur Utama</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black tracking-tight">
            Eksplorasi Teknologi Kebugaran FitForge
          </h2>
          <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
            Pilih modul di bawah ini untuk melihat pratinjau bagaimana FitForge mengoptimalkan setiap aspek latihan fisik Anda.
          </p>

          {/* Interactive Mode Pills */}
          <div className="p-1.5 rounded-2xl bg-neutral-200/60 dark:bg-[#161618] border border-neutral-300 dark:border-neutral-800 inline-flex items-center gap-1 mt-4">
            <button
              type="button"
              onClick={() => setActivePreviewTab('workout')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activePreviewTab === 'workout'
                  ? 'bg-white dark:bg-[#25252A] text-black dark:text-white shadow-sm'
                  : 'text-neutral-500 hover:text-black dark:hover:text-white'
              }`}
            >
              🏋️ Studio Latihan 3D
            </button>
            <button
              type="button"
              onClick={() => setActivePreviewTab('run')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activePreviewTab === 'run'
                  ? 'bg-white dark:bg-[#25252A] text-black dark:text-white shadow-sm'
                  : 'text-neutral-500 hover:text-black dark:hover:text-white'
              }`}
            >
              🏃 GPS Run Tracker
            </button>
            <button
              type="button"
              onClick={() => setActivePreviewTab('nutrition')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activePreviewTab === 'nutrition'
                  ? 'bg-white dark:bg-[#25252A] text-black dark:text-white shadow-sm'
                  : 'text-neutral-500 hover:text-black dark:hover:text-white'
              }`}
            >
              🥗 Nutrisi AI Nusantara
            </button>
          </div>
        </motion.div>

        {/* Tab Content Display */}
        <div className="relative">
          <AnimatePresence mode="wait">
            {activePreviewTab === 'workout' && (
              <motion.div
                key="tab-workout"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.4 }}
                className="p-1.5 sm:p-2 rounded-[2.25rem] bg-neutral-200/60 dark:bg-white/[0.04] border border-neutral-300 dark:border-white/10"
              >
                <div className="p-6 sm:p-8 rounded-[2rem] bg-white dark:bg-[#121215] border border-neutral-200 dark:border-neutral-800 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                  <div className="lg:col-span-7 space-y-4">
                    <span className="px-3 py-1 rounded-lg bg-red-500/10 text-red-600 dark:text-red-400 text-xs font-extrabold uppercase">
                      12-Sendi Biomekanik
                    </span>
                    <h3 className="text-2xl sm:text-3xl font-black">
                      Gerakan Presisi Menapak Lantai Tanpa Melayang
                    </h3>
                    <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                      Studio 3D FitForge menghitung rotasi sendi bahu, siku, dan pinggul secara matematis. Lengan menekuk 45 derajat alami ke luar-belakang saat push-up, ujung kaki menapak lantai rata, dan otot primer menyala merah-oranye berdenyut secara sinkron.
                    </p>
                    <div className="flex flex-wrap gap-2 pt-2">
                      <span className="px-3 py-1 rounded-full bg-neutral-100 dark:bg-neutral-800 text-xs font-semibold">
                        ✓ Sudut Kamera Depan/Samping/Belakang
                      </span>
                      <span className="px-3 py-1 rounded-full bg-neutral-100 dark:bg-neutral-800 text-xs font-semibold">
                        ✓ Kecepatan 0.5× hingga 1.5×
                      </span>
                      <span className="px-3 py-1 rounded-full bg-neutral-100 dark:bg-neutral-800 text-xs font-semibold">
                        ✓ Dukung Unggah FBX &amp; OBJ Kustom
                      </span>
                    </div>
                    <div className="pt-3">
                      <Link
                        href="/workout"
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FF3B1F] text-white font-bold text-xs hover:bg-[#e0341b] transition shadow-md"
                      >
                        <span>Coba Latihan di Studio 3D</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                  <div className="lg:col-span-5 rounded-2xl bg-neutral-100 dark:bg-[#18181C] p-6 border border-neutral-200 dark:border-neutral-800 text-center space-y-3">
                    <div className="w-16 h-16 rounded-2xl bg-red-500/10 text-red-500 mx-auto flex items-center justify-center font-black text-2xl">
                      3D
                    </div>
                    <h4 className="font-bold text-sm">Visualisasi Anatomi PBR</h4>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">
                      11 kelompok otot dengan shader dinamis mendeteksi aktivasi primer (merah) dan sekunder (oranye).
                    </p>
                  </div>
                </div>
              </motion.div>
            )}

            {activePreviewTab === 'run' && (
              <motion.div
                key="tab-run"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.4 }}
                className="p-1.5 sm:p-2 rounded-[2.25rem] bg-neutral-200/60 dark:bg-white/[0.04] border border-neutral-300 dark:border-white/10"
              >
                <div className="p-6 sm:p-8 rounded-[2rem] bg-white dark:bg-[#121215] border border-neutral-200 dark:border-neutral-800 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                  <div className="lg:col-span-7 space-y-4">
                    <span className="px-3 py-1 rounded-lg bg-orange-500/10 text-orange-600 dark:text-orange-400 text-xs font-extrabold uppercase">
                      GPS Kalman 1D + Haversine
                    </span>
                    <h3 className="text-2xl sm:text-3xl font-black">
                      Pelacakan Rute Lari Bebas Lompatan Sinyal
                    </h3>
                    <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                      Filter Kalman secara cerdas meredam jitter sinyal GPS di area perkotaan. Dilengkapi Voice Coach berbahasa Indonesia setiap kilometer dan ekspor kartu prestasi PNG berkualitas tinggi untuk dibagikan ke media sosial.
                    </p>
                    <div className="flex flex-wrap gap-2 pt-2">
                      <span className="px-3 py-1 rounded-full bg-neutral-100 dark:bg-neutral-800 text-xs font-semibold">
                        ✓ Checkpoint Offline IndexedDB
                      </span>
                      <span className="px-3 py-1 rounded-full bg-neutral-100 dark:bg-neutral-800 text-xs font-semibold">
                        ✓ Voice Coach Bahasa Indonesia
                      </span>
                      <span className="px-3 py-1 rounded-full bg-neutral-100 dark:bg-neutral-800 text-xs font-semibold">
                        ✓ Simulasi Rute GBK &amp; Monas
                      </span>
                    </div>
                    <div className="pt-3">
                      <Link
                        href="/run"
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F97316] text-white font-bold text-xs hover:bg-[#ea580c] transition shadow-md"
                      >
                        <span>Mulai Pelacak Lari GPS</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                  <div className="lg:col-span-5 rounded-2xl bg-neutral-100 dark:bg-[#18181C] p-6 border border-neutral-200 dark:border-neutral-800 text-center space-y-3">
                    <div className="w-16 h-16 rounded-2xl bg-orange-500/10 text-orange-500 mx-auto flex items-center justify-center font-black text-2xl">
                      GPS
                    </div>
                    <h4 className="font-bold text-sm">Elevasi &amp; Split Pace</h4>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">
                      Grafik ketinggian elevasi real-time dan tabel split kecepatan per 1 kilometer otomatis.
                    </p>
                  </div>
                </div>
              </motion.div>
            )}

            {activePreviewTab === 'nutrition' && (
              <motion.div
                key="tab-nutrition"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.4 }}
                className="p-1.5 sm:p-2 rounded-[2.25rem] bg-neutral-200/60 dark:bg-white/[0.04] border border-neutral-300 dark:border-white/10"
              >
                <div className="p-6 sm:p-8 rounded-[2rem] bg-white dark:bg-[#121215] border border-neutral-200 dark:border-neutral-800 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                  <div className="lg:col-span-7 space-y-4">
                    <span className="px-3 py-1 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 text-xs font-extrabold uppercase">
                      Gemini Vision AI
                    </span>
                    <h3 className="text-2xl sm:text-3xl font-black">
                      Analisis Cerdas Khusus Kuliner Nusantara
                    </h3>
                    <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                      Kamera AI mengenali hidangan khas Indonesia seperti rendang, ayam bakar, soto, tempe mendoan, hingga gado-gado. Menghitung protein, karbohidrat, dan lemak sesuai profil target kalori latihan Anda.
                    </p>
                    <div className="flex flex-wrap gap-2 pt-2">
                      <span className="px-3 py-1 rounded-full bg-neutral-100 dark:bg-neutral-800 text-xs font-semibold">
                        ✓ Pengenalan Makanan Lokal Akurat
                      </span>
                      <span className="px-3 py-1 rounded-full bg-neutral-100 dark:bg-neutral-800 text-xs font-semibold">
                        ✓ Sinkronisasi Budget Kalori Lari
                      </span>
                      <span className="px-3 py-1 rounded-full bg-neutral-100 dark:bg-neutral-800 text-xs font-semibold">
                        ✓ Log Harian Tanpa Data Dummy
                      </span>
                    </div>
                    <div className="pt-3">
                      <Link
                        href="/nutrisi"
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F59E0B] text-black font-extrabold text-xs hover:bg-[#d97706] transition shadow-md"
                      >
                        <span>Coba Pindai Makanan AI</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                  <div className="lg:col-span-5 rounded-2xl bg-neutral-100 dark:bg-[#18181C] p-6 border border-neutral-200 dark:border-neutral-800 text-center space-y-3">
                    <div className="w-16 h-16 rounded-2xl bg-amber-500/10 text-amber-500 mx-auto flex items-center justify-center font-black text-2xl">
                      AI
                    </div>
                    <h4 className="font-bold text-sm">Makronutrien Terarah</h4>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">
                      Rekomendasi asupan protein optimal untuk mempercepat pemulihan jaringan otot pasca-latihan.
                    </p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* 4 CORE ECOSYSTEM BENTO PILLARS (STAGGERED SCROLL MOTION) */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 border-t border-neutral-200/80 dark:border-neutral-800/80">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-4">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <span className="text-xs font-bold uppercase tracking-wider text-[#FF3B1F] block mb-1">
              Ekosistem Lengkap
            </span>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight">
              Satu Aplikasi. Segala Kebutuhan Atlet.
            </h2>
            <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 mt-1 max-w-lg">
              Dirancang khusus untuk pegiat kebugaran di Indonesia dengan integrasi cloud mutakhir.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <Link
              href="/plan"
              className="inline-flex items-center gap-2 text-xs font-bold text-[#FF3B1F] hover:text-[#F97316] transition"
            >
              <span>Lihat Poster Rencana Latihan 7 Hari</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </motion.div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Bento Card 1: GPS Run */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-50px' }}
            transition={{ duration: 0.5, delay: 0.1 }}
            whileHover={{ y: -6, transition: { duration: 0.2 } }}
            className="group rounded-3xl bg-white dark:bg-[#121215] border border-neutral-200/80 dark:border-[#24242A] p-6 shadow-sm hover:shadow-xl dark:hover:shadow-black/40 transition-all flex flex-col justify-between"
          >
            <div>
              <div className="w-12 h-12 rounded-2xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center mb-5 text-[#F97316]">
                <MapPin className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-black group-hover:text-[#F97316] transition">
                GPS Run Tracker
              </h3>
              <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-2 leading-relaxed">
                Pelacakan presisi tinggi dengan filter Kalman 1D, perhitungan jarak Haversine, checkpoint IndexedDB tiap detik, Voice Coach Bahasa Indonesia, dan ekspor kartu PNG.
              </p>
            </div>
            <Link
              href="/run"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F97316] mt-6 group-hover:translate-x-1 transition-transform"
            >
              <span>Buka Pelacak Lari</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </motion.div>

          {/* Bento Card 2: Studio 3D */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-50px' }}
            transition={{ duration: 0.5, delay: 0.2 }}
            whileHover={{ y: -6, transition: { duration: 0.2 } }}
            className="group rounded-3xl bg-white dark:bg-[#121215] border border-neutral-200/80 dark:border-[#24242A] p-6 shadow-sm hover:shadow-xl dark:hover:shadow-black/40 transition-all flex flex-col justify-between"
          >
            <div>
              <div className="w-12 h-12 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center mb-5 text-[#FF3B1F]">
                <Box className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-black group-hover:text-[#FF3B1F] transition">
                Studio Latihan 3D
              </h3>
              <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-2 leading-relaxed">
                Kinematika 12-sendi dengan posisi tumpuan menapak lantai alami. Sorotan otot primer &amp; sekunder menyala dinamis, sudut pandang kamera 360°, dan panduan form rep.
              </p>
            </div>
            <Link
              href="/workout"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FF3B1F] mt-6 group-hover:translate-x-1 transition-transform"
            >
              <span>Jelajahi Studio 3D</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </motion.div>

          {/* Bento Card 3: Nutrisi AI */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-50px' }}
            transition={{ duration: 0.5, delay: 0.3 }}
            whileHover={{ y: -6, transition: { duration: 0.2 } }}
            className="group rounded-3xl bg-white dark:bg-[#121215] border border-neutral-200/80 dark:border-[#24242A] p-6 shadow-sm hover:shadow-xl dark:hover:shadow-black/40 transition-all flex flex-col justify-between"
          >
            <div>
              <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mb-5 text-[#F59E0B]">
                <Utensils className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-black group-hover:text-[#F59E0B] transition">
                Nutrisi AI Nusantara
              </h3>
              <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-2 leading-relaxed">
                Pindai foto makanan Anda dengan Gemini Vision AI. Terlatih mengenali masakan Indonesia seperti rendang, soto, tempe, dan sate dengan estimasi gram protein akurat.
              </p>
            </div>
            <Link
              href="/nutrisi"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F59E0B] mt-6 group-hover:translate-x-1 transition-transform"
            >
              <span>Mulai Pindai Nutrisi</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </motion.div>

          {/* Bento Card 4: Sholat & Hidrasi */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-50px' }}
            transition={{ duration: 0.5, delay: 0.4 }}
            whileHover={{ y: -6, transition: { duration: 0.2 } }}
            className="group rounded-3xl bg-white dark:bg-[#121215] border border-neutral-200/80 dark:border-[#24242A] p-6 shadow-sm hover:shadow-xl dark:hover:shadow-black/40 transition-all flex flex-col justify-between"
          >
            <div>
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mb-5 text-emerald-500">
                <BellRing className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-black group-hover:text-emerald-500 transition">
                Sholat, Alarm &amp; Hidrasi
              </h3>
              <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-2 leading-relaxed">
                Jadwal sholat Kemenag RI otomatis berdasarkan kota domisili Anda, alarm bangun sintetis Web Audio, dan pelacak hidrasi air +250ml untuk pemulihan optimal.
              </p>
            </div>
            <Link
              href="/jadwal"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-500 mt-6 group-hover:translate-x-1 transition-transform"
            >
              <span>Atur Jadwal &amp; Alarm</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </motion.div>
        </div>
      </section>

      {/* 4-STEP ONBOARDING ROADMAP (SCROLL-TRIGGERED PROGRESS) */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 border-t border-neutral-200/80 dark:border-neutral-800/80">
        <div className="p-1.5 sm:p-2 rounded-[2.5rem] bg-neutral-200/60 dark:bg-white/[0.04] border border-neutral-300 dark:border-white/10">
          <div className="p-6 sm:p-10 rounded-[2rem] bg-white dark:bg-[#121215] border border-neutral-200 dark:border-neutral-800">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-8 border-b border-neutral-200 dark:border-neutral-800">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#F59E0B] block">
                  Alur Progres Nyata
                </span>
                <h2 className="text-2xl sm:text-3xl font-black mt-1">
                  Bagaimana Cara FitForge Berjalan dari Nol (0)?
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setGuideOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-xs font-bold text-neutral-900 dark:text-white transition cursor-pointer self-start md:self-auto"
              >
                <BookOpen className="w-4 h-4 text-[#F59E0B]" />
                <span>Buka Panduan Interaktif</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-8">
              {[
                {
                  step: '1',
                  title: 'Masuk dengan Akun',
                  desc: 'Login via Google atau daftar langsung. Database cloud Firestore pribadi Anda aktif otomatis dengan seluruh angka mulai dari nol.',
                  icon: LogIn,
                  color: 'text-orange-500',
                  bg: 'bg-orange-500/10',
                },
                {
                  step: '2',
                  title: 'Atur Profil & Target',
                  desc: 'Isi berat badan, tinggi badan, kota domisili, dan target kebugaran Anda. Jadwal sholat dan target kalori terhitung otomatis.',
                  icon: Compass,
                  color: 'text-amber-500',
                  bg: 'bg-amber-500/10',
                },
                {
                  step: '3',
                  title: 'Latihan 3D & Lari GPS',
                  desc: 'Praktekkan gerakan push-up/squat di Studio 3D atau rekam sesi lari Anda. Klik simpan untuk mencatat progres ke database.',
                  icon: Activity,
                  color: 'text-red-500',
                  bg: 'bg-red-500/10',
                },
                {
                  step: '4',
                  title: 'Nutrisi & Golden Rules',
                  desc: 'Pindai makanan harian, pantau asupan air minum +250ml, dan penuhi 5 Golden Rules setiap hari untuk membangun streak juara.',
                  icon: CheckCircle2,
                  color: 'text-emerald-500',
                  bg: 'bg-emerald-500/10',
                },
              ].map((item, idx) => {
                const IconComponent = item.icon;
                return (
                  <motion.div
                    key={item.step}
                    initial={{ opacity: 0, y: 25 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.5, delay: idx * 0.12 }}
                    className="p-5 rounded-2xl bg-neutral-50 dark:bg-[#18181C] border border-neutral-200/80 dark:border-neutral-800 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <span className="w-7 h-7 rounded-lg bg-[#FF3B1F]/10 text-[#FF3B1F] text-xs font-black flex items-center justify-center">
                          {item.step}
                        </span>
                        <div className={`p-1.5 rounded-lg ${item.bg} ${item.color}`}>
                          <IconComponent className="w-4 h-4" />
                        </div>
                      </div>
                      <h4 className="text-sm font-bold">{item.title}</h4>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1.5 leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* GRAND FINALE ACTION BANNER */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
          className="relative rounded-[2.5rem] bg-neutral-900 dark:bg-[#121215] border border-neutral-700/80 dark:border-neutral-800 p-8 sm:p-14 overflow-hidden text-center text-white shadow-2xl"
        >
          <div className="relative z-10 max-w-2xl mx-auto space-y-5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-500/10 border border-orange-500/30 text-orange-400 text-xs font-bold uppercase tracking-wider">
              <Flame className="w-3.5 h-3.5" />
              <span>Mulai Perjalanan Kebugaran Hari Ini</span>
            </span>

            <h2 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
              Siap Membentuk Tubuh Impian Anda dengan Data Riil?
            </h2>

            <p className="text-sm sm:text-base text-neutral-300 leading-relaxed">
              Bergabunglah dengan ribuan atlet yang melatih otot dengan panduan 3D presisi dan rute lari GPS akurat. 100% gratis tanpa kompromi.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3.5 pt-3">
              {isAuthenticated ? (
                <Link
                  href="/dashboard"
                  className="px-8 py-4 rounded-2xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-bold text-sm shadow-md transition-transform hover:scale-[1.03] active:scale-[0.98]"
                >
                  Buka Dashboard Sekarang →
                </Link>
              ) : (
                <>
                  <Link
                    href="/signup"
                    className="px-8 py-4 rounded-2xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-bold text-sm shadow-md transition-transform hover:scale-[1.03] active:scale-[0.98]"
                  >
                    Daftar Akun Gratis Sekarang
                  </Link>
                  <Link
                    href="/login"
                    className="px-6 py-4 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/20 text-white font-bold text-sm transition"
                  >
                    Masuk Akun
                  </Link>
                </>
              )}
            </div>
          </div>
        </motion.div>
      </section>

      {/* FOOTER */}
      <footer className="relative z-10 border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#0A0A0C] py-10 px-4 sm:px-6 lg:px-8 transition-colors">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6 text-xs text-neutral-500 dark:text-neutral-400">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-lg bg-[#EA580C] flex items-center justify-center text-white font-black text-xs shadow-sm">
              F
            </div>
            <span className="font-bold text-neutral-900 dark:text-white">FitForge Performance OS</span>
            <span>&bull;</span>
            <span>Stay Consistent, Stay Disciplined, See The Results.</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-5 text-neutral-600 dark:text-neutral-400 text-[11px] font-medium">
            <Link href="/about" className="hover:text-black dark:hover:text-white transition">
              Tentang FitForge
            </Link>
            <Link href="/workout" className="hover:text-black dark:hover:text-white transition">
              Studio 3D
            </Link>
            <Link href="/run" className="hover:text-black dark:hover:text-white transition">
              Lari GPS
            </Link>
            <Link href="/nutrisi" className="hover:text-black dark:hover:text-white transition">
              Nutrisi AI
            </Link>
            <Link href="/plan" className="hover:text-black dark:hover:text-white transition">
              Rencana 7 Hari
            </Link>
            <Link href="/about/credits" className="hover:text-black dark:hover:text-white transition">
              Kredit &amp; Lisensi
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
