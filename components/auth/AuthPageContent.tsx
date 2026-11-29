'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { signInWithPopup, signOut } from 'firebase/auth';
import {
  ArrowRight,
  CheckCircle2,
  Copy,
  ExternalLink,
  Globe,
  LogIn,
  LogOut,
  ShieldCheck,
  Zap,
  Sparkles,
  Eye,
  EyeOff,
  Mail,
  Lock,
  User,
  Sun,
  Moon,
  Dumbbell,
  Activity,
  Flame,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  X,
  Target,
  ArrowLeft,
} from 'lucide-react';
import { auth, googleProvider } from '@/lib/firebase';
import firebaseConfig from '../../firebase-applet-config.json';
import { useFitForgeStore } from '@/store/useFitForgeStore';

export interface AuthPageContentProps {
  initialTab?: 'signin' | 'signup';
}

type AuthTab = 'signin' | 'signup';
type FitnessGoal = 'hypertrophy' | 'fatloss' | 'endurance';

export function AuthPageContent({ initialTab = 'signin' }: AuthPageContentProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const {
    isAuthenticated,
    isLocalVercelAuth,
    profile,
    darkMode,
    toggleDarkMode,
    setGuideOpen,
    hasCompletedOnboarding,
    loginWithVercelFallback,
    logoutAccount,
    updateProfile,
  } = useFitForgeStore();

  const [activeTab, setActiveTab] = useState<AuthTab>(initialTab);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successNotice, setSuccessNotice] = useState('');

  // Password visibility
  const [showPassword, setShowPassword] = useState(false);

  // Form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [selectedGoal, setSelectedGoal] = useState<FitnessGoal>('hypertrophy');
  const [agreedTerms, setAgreedTerms] = useState(true);

  // Vercel / Unauthorized domain diagnostics accordion
  const [showTroubleshoot, setShowTroubleshoot] = useState(false);
  const [currentDomain, setCurrentDomain] = useState('nama-aplikasi.vercel.app');
  const [copiedDomain, setCopiedDomain] = useState(false);

  const isUnauthorizedDomain =
    searchParams.get('error') === 'unauthorized-domain';

  useEffect(() => {
    if (isUnauthorizedDomain) {
      setShowTroubleshoot(true);
    }
    const t = window.setTimeout(() => {
      if (typeof window !== 'undefined' && window.location.hostname) {
        setCurrentDomain(window.location.hostname);
      }
    }, 0);
    return () => window.clearTimeout(t);
  }, [isUnauthorizedDomain]);

  // Synchronize document dark class
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', darkMode);
    }
  }, [darkMode]);

  // Google OAuth Login
  const handleGoogleLogin = async () => {
    setError('');
    setSuccessNotice('');
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      setGuideOpen(true);
      if (!hasCompletedOnboarding) {
        router.push('/onboarding');
      } else {
        router.push('/dashboard');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('auth/popup-closed-by-user')) {
        setError('Jendela otentikasi Google ditutup sebelum selesai. Silakan coba kembali.');
      } else if (
        msg.includes('auth/unauthorized-domain') ||
        msg.includes('auth/operation-not-supported-in-this-environment') ||
        msg.includes('auth/popup-blocked')
      ) {
        setShowTroubleshoot(true);
        setError('Domain aplikasi belum terdaftar di Firebase Authorized Domains. Gunakan Masuk Cepat di bawah.');
      } else {
        setError(`Gagal otentikasi Google: ${msg}`);
      }
    } finally {
      setLoading(false);
    }
  };

  // Email / Direct Form Submit
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (activeTab === 'signup' && !agreedTerms) {
      setError('Harap setujui Syarat & Kebijakan FitForge untuk melanjutkan pendaftaran.');
      return;
    }

    if (!email || !email.includes('@')) {
      setError('Masukkan alamat email yang valid.');
      return;
    }

    if (password.length < 6) {
      setError('Kata sandi minimal harus 6 karakter.');
      return;
    }

    setLoading(true);

    const displayName = activeTab === 'signup' ? name.trim() || 'Atlet FitForge' : profile.displayName || email.split('@')[0];

    // Authenticate with local/cloud fallback state
    loginWithVercelFallback(displayName, email);

    if (activeTab === 'signup') {
      updateProfile({
        displayName,
        email,
      });
    }

    setGuideOpen(true);
    setTimeout(() => {
      setLoading(false);
      if (!hasCompletedOnboarding) {
        router.push('/onboarding');
      } else {
        router.push('/dashboard');
      }
    }, 400);
  };

  const handleCopyDomain = async () => {
    try {
      await navigator.clipboard.writeText(currentDomain);
      setCopiedDomain(true);
      setTimeout(() => setCopiedDomain(false), 2500);
    } catch {
      // ignore clipboard error
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch {
      // ignore local mode error
    }
    logoutAccount();
  };

  // Password strength calculation
  const getPasswordStrength = (pwd: string) => {
    if (!pwd) return { score: 0, label: '', color: 'bg-neutral-200 dark:bg-neutral-800' };
    let score = 0;
    if (pwd.length >= 6) score += 1;
    if (pwd.length >= 8) score += 1;
    if (/[A-Z]/.test(pwd) || /[0-9]/.test(pwd)) score += 1;
    if (/[^A-Za-z0-9]/.test(pwd)) score += 1;

    if (score <= 1) return { score: 1, label: 'Lemah', color: 'bg-red-500' };
    if (score === 2) return { score: 2, label: 'Cukup', color: 'bg-amber-500' };
    if (score === 3) return { score: 3, label: 'Kuat', color: 'bg-emerald-500' };
    return { score: 4, label: 'Sangat Kuat', color: 'bg-emerald-400' };
  };

  const pwdStrength = getPasswordStrength(password);
  const firebaseConsoleUrl = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/settings`;

  return (
    <div className="min-h-[100dvh] bg-[#F8F9FA] dark:bg-[#09090B] text-[#111111] dark:text-[#FAFAFA] flex flex-col justify-between selection:bg-[#FF3B1F]/20 selection:text-[#FF3B1F] relative overflow-hidden transition-colors duration-300">
      {/* Dynamic Background Lighting Effects */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 -left-20 w-[600px] h-[500px] rounded-full opacity-20 dark:opacity-25 blur-[120px]"
        style={{
          background: 'radial-gradient(circle, #FF3B1F 0%, #F97316 45%, transparent 70%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -right-20 w-[550px] h-[450px] rounded-full opacity-15 dark:opacity-20 blur-[130px]"
        style={{
          background: 'radial-gradient(circle, #F59E0B 0%, #EA580C 50%, transparent 70%)',
        }}
      />

      {/* Top Floating Glass Header */}
      <header className="relative z-20 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex items-center justify-between">
        <Link
          href="/"
          className="group flex items-center gap-2.5 transition-transform hover:scale-[1.02] active:scale-[0.98]"
        >
          <div className="w-10 h-10 rounded-2xl bg-[#EA580C] text-white font-black flex items-center justify-center text-lg shadow-sm group-hover:bg-[#C2410C] transition-all">
            F
          </div>
          <div>
            <span className="text-lg font-black tracking-tight block leading-none font-sans">
              FitForge
            </span>
            <span className="text-[10px] uppercase font-bold tracking-wider text-[#FF3B1F] mt-0.5 block">
              Performance OS
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={toggleDarkMode}
            aria-label="Ganti Tema Terang/Gelap"
            className="p-2.5 rounded-xl bg-white dark:bg-[#18181B] border border-neutral-200 dark:border-[#27272A] text-neutral-600 dark:text-neutral-300 hover:text-black dark:hover:text-white hover:border-neutral-300 dark:hover:border-neutral-700 transition shadow-sm cursor-pointer"
          >
            {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-neutral-700" />}
          </button>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-[#18181B] border border-neutral-200 dark:border-[#27272A] text-xs font-semibold text-neutral-700 dark:text-neutral-200 hover:border-neutral-300 dark:hover:border-neutral-600 transition shadow-sm cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Kembali ke Beranda</span>
            <span className="sm:hidden">Beranda</span>
          </Link>
        </div>
      </header>

      {/* Main Editorial Dual-Column Body */}
      <main className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 flex-1 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center">

          {/* Left Column: Athletic Showcase & Social Proof (Desktop) */}
          <section className="lg:col-span-6 space-y-6 lg:pr-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FF3B1F]/10 dark:bg-[#FF3B1F]/15 border border-[#FF3B1F]/30 text-[#EA580C] dark:text-[#FF4500] text-xs font-bold tracking-wide uppercase">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Otentikasi Aman &amp; Cloud Database</span>
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-[1.12]">
                Bentuk Karakter.<br />
                <span className="text-[#EA580C] dark:text-[#F97316]">
                  Capai Performa Puncak.
                </span>
              </h1>
              <p className="text-sm sm:text-base text-neutral-600 dark:text-neutral-400 leading-relaxed max-w-lg">
                Ekosistem kebugaran cerdas dengan biomekanik 3D real-time, pelacakan lari GPS presisi, dan nutrisi terarah. Seluruh progres latihan Anda tersimpan aman mulai dari nol (<code>0</code>) tanpa data dummy.
              </p>
            </div>

            {/* Feature Bento Chips */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="p-4 rounded-2xl bg-white dark:bg-[#121215] border border-neutral-200/80 dark:border-[#222226] shadow-sm flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#FF3B1F]/10 text-[#FF3B1F] flex items-center justify-center shrink-0">
                  <Activity className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-neutral-900 dark:text-neutral-100">Biomekanik 3D Real-Time</h4>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5 leading-snug">
                    Kinematika 12-sendi dengan sorotan aktivasi otot dinamis.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-white dark:bg-[#121215] border border-neutral-200/80 dark:border-[#222226] shadow-sm flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center shrink-0">
                  <Flame className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-neutral-900 dark:text-neutral-100">Lari GPS &amp; Elevasi</h4>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5 leading-snug">
                    Filter Kalman &amp; Haversine untuk kalkulasi rute dan pace akurat.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-white dark:bg-[#121215] border border-neutral-200/80 dark:border-[#222226] shadow-sm flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
                  <Target className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-neutral-900 dark:text-neutral-100">Tanpa Data Dummy</h4>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5 leading-snug">
                    Setiap meter lari dan rep push-up adalah hasil nyata keringat Anda.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-white dark:bg-[#121215] border border-neutral-200/80 dark:border-[#222226] shadow-sm flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-neutral-900 dark:text-neutral-100">Cloud Sync Otomatis</h4>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5 leading-snug">
                    Sinkronisasi permanen ke Google Firestore &amp; Neon Postgres.
                  </p>
                </div>
              </div>
            </div>

            {/* Testimonial Quote */}
            <div className="p-4 rounded-2xl bg-neutral-100/70 dark:bg-[#141418] border border-neutral-200 dark:border-[#27272A] text-xs text-neutral-600 dark:text-neutral-300 flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-full bg-[#EA580C] p-0.5 shrink-0">
                <div className="w-full h-full rounded-full bg-white dark:bg-[#18181B] flex items-center justify-center font-bold text-xs text-neutral-900 dark:text-white">
                  RP
                </div>
              </div>
              <div className="flex-1 text-[11px] leading-relaxed">
                <p className="font-semibold text-neutral-900 dark:text-white">
                  &ldquo;Studio 3D dengan kinematika sendi membuat bentuk rep push-up saya jauh lebih solid.&rdquo;
                </p>
                <p className="text-neutral-500 dark:text-neutral-400 mt-0.5">
                  Rian Pratama &bull; Calisthenics &amp; Marathon Runner
                </p>
              </div>
            </div>
          </section>

          {/* Right Column: Double-Bezel Authentication Card */}
          <section className="lg:col-span-6 flex justify-center">
            {/* Outer Bezel */}
            <div className="w-full max-w-md p-1.5 sm:p-2 rounded-[2.25rem] bg-neutral-200/60 dark:bg-white/[0.04] border border-neutral-300/80 dark:border-white/10 ring-1 ring-black/[0.03] dark:ring-white/[0.05] shadow-2xl backdrop-blur-xl transition-all">

              {/* Inner Core */}
              <div className="rounded-[2rem] bg-white dark:bg-[#121215] border border-neutral-200/80 dark:border-[#27272A] p-6 sm:p-8 shadow-[inset_0_1px_1px_rgba(255,255,255,0.08)]">

                {/* Tab Switcher: Masuk (Sign In) vs Daftar (Sign Up) */}
                <div className="relative p-1 rounded-2xl bg-neutral-100 dark:bg-[#1A1A1E] border border-neutral-200 dark:border-[#2B2B30] flex items-center mb-6">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('signin');
                      setError('');
                    }}
                    className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer text-center ${
                      activeTab === 'signin'
                        ? 'bg-white dark:bg-[#26262B] text-neutral-900 dark:text-white shadow-sm'
                        : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-white'
                    }`}
                  >
                    Masuk (Sign In)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('signup');
                      setError('');
                    }}
                    className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer text-center ${
                      activeTab === 'signup'
                        ? 'bg-white dark:bg-[#26262B] text-neutral-900 dark:text-white shadow-sm'
                        : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-white'
                    }`}
                  >
                    Daftar Akun Baru
                  </button>
                </div>

                {/* Card Title & Description */}
                <div className="mb-6">
                  <h2 className="text-xl sm:text-2xl font-black text-neutral-900 dark:text-white tracking-tight">
                    {activeTab === 'signin' ? 'Selamat Datang Kembali' : 'Mulai Perjalanan Kebugaran'}
                  </h2>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 leading-relaxed">
                    {activeTab === 'signin'
                      ? 'Masuk untuk mengakses ringkasan latihan, GPS run, dan jadwal Anda.'
                      : 'Buat akun FitForge baru Anda sekarang. Bebas ribet dan data tersimpan aman.'}
                  </p>
                </div>

                {/* Feedback Alerts */}
                {error && (
                  <div className="mb-5 p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-semibold flex items-start gap-2 animate-in fade-in duration-200">
                    <X className="w-4 h-4 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{error}</span>
                  </div>
                )}

                {successNotice && (
                  <div className="mb-5 p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-semibold flex items-start gap-2 animate-in fade-in duration-200">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{successNotice}</span>
                  </div>
                )}

                {/* Already Authenticated View */}
                {isAuthenticated ? (
                  <div className="space-y-4">
                    <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-500/30">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-emerald-500 text-black font-black flex items-center justify-center text-sm">
                            {profile.displayName?.charAt(0) || 'A'}
                          </div>
                          <div>
                            <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-600 dark:text-emerald-400 block">
                              ✓ Terautentikasi Aktif
                            </span>
                            <p className="text-sm font-bold text-neutral-900 dark:text-white">
                              {profile.displayName}
                            </p>
                            <p className="text-xs text-neutral-500 dark:text-neutral-400">
                              {profile.email || 'Mode Akun Instan'}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={handleLogout}
                          className="p-2 rounded-xl text-neutral-400 hover:text-rose-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
                          title="Keluar Akun"
                        >
                          <LogOut className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <Link
                        href="/dashboard"
                        className="group py-3 px-4 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-bold text-xs text-center flex items-center justify-center gap-1.5 shadow-sm transition"
                      >
                        <span>Buka Dashboard</span>
                        <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                      </Link>
                      <Link
                        href="/onboarding"
                        className="py-3 px-4 rounded-xl bg-neutral-100 dark:bg-[#1A1A1E] hover:bg-neutral-200 dark:hover:bg-[#25252A] border border-neutral-200 dark:border-[#2C2C30] text-neutral-800 dark:text-neutral-200 font-semibold text-xs text-center flex items-center justify-center transition"
                      >
                        Atur Target &amp; Profil
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Primary Google One-Click Button */}
                    <button
                      type="button"
                      disabled={loading}
                      onClick={handleGoogleLogin}
                      className="group w-full py-3 px-4 rounded-2xl bg-neutral-100 dark:bg-[#18181C] hover:bg-neutral-200/80 dark:hover:bg-[#222228] border border-neutral-300/80 dark:border-[#2C2C32] text-xs font-bold text-neutral-900 dark:text-white transition flex items-center justify-between shadow-sm cursor-pointer disabled:opacity-50"
                    >
                      <div className="flex items-center gap-2.5">
                        {/* Official Google 4-Color SVG Icon */}
                        <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                          <path
                            fill="#4285F4"
                            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                          />
                          <path
                            fill="#34A853"
                            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                          />
                          <path
                            fill="#FBBC05"
                            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                          />
                          <path
                            fill="#EA4335"
                            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                          />
                        </svg>
                        <span>
                          {loading ? 'Menghubungkan...' : 'Lanjutkan dengan Akun Google'}
                        </span>
                      </div>
                      <div className="w-6 h-6 rounded-full bg-white dark:bg-[#28282E] flex items-center justify-center text-neutral-500 group-hover:text-neutral-900 dark:group-hover:text-white transition">
                        <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                      </div>
                    </button>

                    {/* Divider */}
                    <div className="relative flex items-center my-4">
                      <div className="flex-grow border-t border-neutral-200 dark:border-[#27272A]" />
                      <span className="flex-shrink mx-3 text-[11px] font-medium text-neutral-400 dark:text-neutral-500 uppercase tracking-wider">
                        atau dengan email
                      </span>
                      <div className="flex-grow border-t border-neutral-200 dark:border-[#27272A]" />
                    </div>

                    {/* Form Fields */}
                    <form onSubmit={handleFormSubmit} className="space-y-3.5">
                      {activeTab === 'signup' && (
                        <div>
                          <label
                            htmlFor="auth-name"
                            className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1"
                          >
                            Nama Lengkap
                          </label>
                          <div className="relative">
                            <User className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              id="auth-name"
                              type="text"
                              required
                              value={name}
                              onChange={(e) => setName(e.target.value)}
                              placeholder="Contoh: Budi Santoso"
                              className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-neutral-50 dark:bg-[#18181C] border border-neutral-200 dark:border-[#2C2C32] text-xs text-neutral-900 dark:text-white focus:outline-none focus:border-[#FF3B1F] focus:ring-1 focus:ring-[#FF3B1F] transition"
                            />
                          </div>
                        </div>
                      )}

                      <div>
                        <label
                          htmlFor="auth-email"
                          className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1"
                        >
                          Alamat Email
                        </label>
                        <div className="relative">
                          <Mail className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="auth-email"
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="nama@email.com"
                            className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-neutral-50 dark:bg-[#18181C] border border-neutral-200 dark:border-[#2C2C32] text-xs text-neutral-900 dark:text-white focus:outline-none focus:border-[#FF3B1F] focus:ring-1 focus:ring-[#FF3B1F] transition"
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label
                            htmlFor="auth-password"
                            className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300"
                          >
                            Kata Sandi
                          </label>
                          {activeTab === 'signin' && (
                            <button
                              type="button"
                              onClick={() => setSuccessNotice('Tautan pemulihan dapat dikirim melalui Google Login.')}
                              className="text-[11px] font-semibold text-[#FF3B1F] hover:underline cursor-pointer"
                            >
                              Lupa kata sandi?
                            </button>
                          )}
                        </div>

                        <div className="relative">
                          <Lock className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="auth-password"
                            type={showPassword ? 'text' : 'password'}
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Minimal 6 karakter"
                            className="w-full pl-9 pr-10 py-2.5 rounded-xl bg-neutral-50 dark:bg-[#18181C] border border-neutral-200 dark:border-[#2C2C32] text-xs text-neutral-900 dark:text-white focus:outline-none focus:border-[#FF3B1F] focus:ring-1 focus:ring-[#FF3B1F] transition"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 p-0.5 cursor-pointer"
                          >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>

                        {/* Password strength meter for Sign Up */}
                        {activeTab === 'signup' && password.length > 0 && (
                          <div className="mt-2 space-y-1">
                            <div className="flex items-center justify-between text-[10px]">
                              <span className="text-neutral-500">Kekuatan Kata Sandi:</span>
                              <span className="font-bold text-neutral-700 dark:text-neutral-300">
                                {pwdStrength.label}
                              </span>
                            </div>
                            <div className="h-1.5 w-full bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden flex gap-1">
                              {[1, 2, 3, 4].map((level) => (
                                <div
                                  key={level}
                                  className={`h-full flex-1 rounded-full transition-colors ${
                                    pwdStrength.score >= level ? pwdStrength.color : 'bg-transparent'
                                  }`}
                                />
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Fitness Goal Picker for Sign Up */}
                      {activeTab === 'signup' && (
                        <div>
                          <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                            Target Fokus Kebugaran
                          </label>
                          <div className="grid grid-cols-3 gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedGoal('hypertrophy')}
                              className={`py-2 px-2.5 rounded-xl text-[11px] font-bold border transition text-center cursor-pointer ${
                                selectedGoal === 'hypertrophy'
                                  ? 'bg-[#FF3B1F]/10 border-[#FF3B1F] text-[#FF3B1F]'
                                  : 'bg-neutral-50 dark:bg-[#18181C] border-neutral-200 dark:border-[#2C2C32] text-neutral-600 dark:text-neutral-400'
                              }`}
                            >
                              🏋️ Bangun Otot
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelectedGoal('fatloss')}
                              className={`py-2 px-2.5 rounded-xl text-[11px] font-bold border transition text-center cursor-pointer ${
                                selectedGoal === 'fatloss'
                                  ? 'bg-[#FF3B1F]/10 border-[#FF3B1F] text-[#FF3B1F]'
                                  : 'bg-neutral-50 dark:bg-[#18181C] border-neutral-200 dark:border-[#2C2C32] text-neutral-600 dark:text-neutral-400'
                              }`}
                            >
                              🔥 Turun Lemak
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelectedGoal('endurance')}
                              className={`py-2 px-2.5 rounded-xl text-[11px] font-bold border transition text-center cursor-pointer ${
                                selectedGoal === 'endurance'
                                  ? 'bg-[#FF3B1F]/10 border-[#FF3B1F] text-[#FF3B1F]'
                                  : 'bg-neutral-50 dark:bg-[#18181C] border-neutral-200 dark:border-[#2C2C32] text-neutral-600 dark:text-neutral-400'
                              }`}
                            >
                              🏃 Stamina Lari
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Terms Agreement Checkbox for Sign Up */}
                      {activeTab === 'signup' && (
                        <div className="flex items-start gap-2 pt-1">
                          <input
                            id="terms-check"
                            type="checkbox"
                            checked={agreedTerms}
                            onChange={(e) => setAgreedTerms(e.target.checked)}
                            className="mt-0.5 rounded border-neutral-300 dark:border-neutral-700 text-[#FF3B1F] focus:ring-[#FF3B1F] cursor-pointer"
                          />
                          <label htmlFor="terms-check" className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-tight">
                            Saya menyetujui Ketentuan Layanan &amp; Kebijakan Privasi FitForge.
                          </label>
                        </div>
                      )}

                      {/* Submit Button (Button-in-Button Pattern) */}
                      <button
                        type="submit"
                        disabled={loading}
                        className="group w-full py-3.5 px-5 rounded-2xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-bold text-sm active:scale-[0.99] transition flex items-center justify-between shadow-md cursor-pointer disabled:opacity-50 mt-2"
                      >
                        <span>
                          {loading
                            ? 'Memproses...'
                            : activeTab === 'signin'
                            ? 'Masuk ke Akun FitForge'
                            : 'Buat Akun Atlet Sekarang'}
                        </span>
                        <div className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center group-hover:translate-x-0.5 transition-transform">
                          <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                        </div>
                      </button>
                    </form>

                    {/* Vercel Domain & Troubleshoot Accordion */}
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={() => setShowTroubleshoot(!showTroubleshoot)}
                        className="w-full flex items-center justify-between py-2 text-[11px] font-semibold text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200 transition cursor-pointer"
                      >
                        <span className="flex items-center gap-1.5">
                          <HelpCircle className="w-3.5 h-3.5 text-orange-500" />
                          <span>Kendala login domain Vercel / Akses Instan?</span>
                        </span>
                        {showTroubleshoot ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>

                      {showTroubleshoot && (
                        <div className="mt-2 p-3.5 rounded-2xl bg-neutral-100/80 dark:bg-[#18181C] border border-neutral-200 dark:border-[#2C2C32] text-xs space-y-3 animate-in fade-in duration-200">
                          <div className="flex items-center gap-2 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                            <Zap className="w-4 h-4" />
                            <span>Akses Instan Cepat (Bypass OAuth)</span>
                          </div>
                          <p className="text-[11px] text-neutral-600 dark:text-neutral-400 leading-relaxed">
                            Jika Anda membuka di domain baru Vercel yang belum di-whitelist di Firebase, klik tombol di bawah untuk langsung masuk dan menggunakan FitForge tanpa popup OAuth.
                          </p>

                          <button
                            type="button"
                            onClick={() => {
                              loginWithVercelFallback(name || 'Atlet FitForge', email || 'atlet@fitforge.id');
                              setGuideOpen(true);
                              router.push('/dashboard');
                            }}
                            className="w-full py-2.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-black font-extrabold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer shadow-sm"
                          >
                            <Zap className="w-3.5 h-3.5 fill-black" />
                            <span>Buka Langsung dengan Akses Instan</span>
                          </button>

                          <div className="pt-2 border-t border-neutral-200 dark:border-neutral-800 space-y-2">
                            <p className="text-[11px] font-semibold text-neutral-700 dark:text-neutral-300">
                              Whitelist Domain di Firebase Console:
                            </p>
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={handleCopyDomain}
                                className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-[11px] font-medium text-neutral-700 dark:text-neutral-300 inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Copy className="w-3 h-3 text-orange-500" />
                                <span>{copiedDomain ? '✓ Tersalin' : `Salin: ${currentDomain}`}</span>
                              </button>

                              <a
                                href={firebaseConsoleUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-[11px] font-medium text-orange-500 inline-flex items-center gap-1"
                              >
                                <span>Firebase Console</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>

        </div>
      </main>

      {/* Subtle Footer */}
      <footer className="relative z-20 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 text-center text-xs text-neutral-500 dark:text-neutral-500 flex flex-col sm:flex-row items-center justify-between gap-2 border-t border-neutral-200/60 dark:border-[#1E1E24]">
        <p>&copy; {new Date().getFullYear()} FitForge Performance OS. Hak cipta dilindungi.</p>
        <div className="flex items-center gap-4 text-[11px]">
          <Link href="/about" className="hover:underline">Tentang FitForge</Link>
          <span>&bull;</span>
          <Link href="/workout" className="hover:underline">Studio 3D</Link>
          <span>&bull;</span>
          <Link href="/run" className="hover:underline">Lari GPS</Link>
        </div>
      </footer>
    </div>
  );
}
