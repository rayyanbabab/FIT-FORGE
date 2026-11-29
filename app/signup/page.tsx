import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { AuthPageContent } from '@/components/auth/AuthPageContent';

export const metadata: Metadata = {
  title: 'Daftar Akun Baru — FitForge Performance OS',
  description: 'Daftar akun atlet FitForge baru untuk memulai pelacakan biomekanik 3D, lari GPS, dan nutrisi presisi.',
};

export default function SignUpPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[100dvh] bg-[#F8F9FA] dark:bg-[#09090B] flex items-center justify-center text-xs font-semibold text-neutral-500">
          Memuat Halaman Pendaftaran FitForge...
        </div>
      }
    >
      <AuthPageContent initialTab="signup" />
    </Suspense>
  );
}
