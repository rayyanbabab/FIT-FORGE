import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans, Bebas_Neue } from 'next/font/google';
import { FirebaseAuthProvider } from '@/components/auth/FirebaseAuthProvider';
import { WelcomeGuideModal } from '@/components/guide/WelcomeGuideModal';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-jakarta',
});

const bebasNeue = Bebas_Neue({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-poster',
});

export const viewport: Viewport = {
  themeColor: '#0E0E0E',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  title: 'FitForge - AI Fitness, 3D Workout & GPS Run Tracker',
  description:
    'Platform kebugaran & biomekanik 3D terpadu dengan studio latihan skeletal IK (53-bone & 84-bone HD rig), sorotan 25 sub-otot real-time, pelacak lari GPS (Kalman & Haversine), analisis nutrisi AI kuliner Indonesia, serta jadwal sholat & hidrasi.',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'FitForge',
  },
  icons: {
    icon: '/icon.svg',
    apple: '/icon.svg',
  },
  openGraph: {
    title: 'FitForge - AI Fitness, 3D Workout & GPS Run Tracker',
    description:
      'Platform kebugaran & biomekanik 3D terpadu dengan studio latihan skeletal IK (53-bone & 84-bone HD rig), sorotan 25 sub-otot real-time, pelacak lari GPS (Kalman & Haversine), analisis nutrisi AI kuliner Indonesia, serta jadwal sholat & hidrasi.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'FitForge - AI Fitness, 3D Workout & GPS Run Tracker',
    description:
      'Platform kebugaran & biomekanik 3D terpadu dengan studio latihan skeletal IK (53-bone & 84-bone HD rig), sorotan 25 sub-otot real-time, pelacak lari GPS (Kalman & Haversine), analisis nutrisi AI kuliner Indonesia, serta jadwal sholat & hidrasi.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`dark ${plusJakarta.variable} ${bebasNeue.variable}`}>
      <body
        suppressHydrationWarning
        className="font-sans antialiased selection:bg-[#F97316] selection:text-black"
        style={{ fontFamily: 'var(--font-jakarta), sans-serif' }}
      >
        <FirebaseAuthProvider>
          {children}
          <WelcomeGuideModal />
        </FirebaseAuthProvider>
      </body>
    </html>
  );
}
