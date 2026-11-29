import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { AuthPageContent } from '@/components/auth/AuthPageContent';

export const metadata: Metadata = {
  title: 'Masuk Akun — FitForge Performance OS',
  description: 'Masuk ke akun FitForge Anda untuk menyinkronkan progres biomekanik 3D, pelacak lari GPS, dan nutrisi AI.',
};

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[100dvh] bg-[#F8F9FA] dark:bg-[#09090B] flex items-center justify-center text-xs font-semibold text-neutral-500">
          Memuat Halaman Masuk FitForge...
        </div>
      }
    >
      <AuthPageContent initialTab="signin" />
    </Suspense>
  );
}
