# FitForge 3D — Performance OS

Platform web kebugaran, biomekanik 3D, pelacak lari GPS, dan nutrisi cerdas berbahasa Indonesia. Dilengkapi studio latihan karakter 3D ber-skeleton penuh (**53-bone Anatomical Pro Rig** & **84-bone HD Human Rig**) dengan solver *Analytical 2-Bone Inverse Kinematics (IK)*, pendaran 25 sub-material otot yang tersinkronisasi dengan fase kontraksi, analisis nutrisi kuliner Nusantara berbasis Google Gemini AI, serta penjadwalan latihan dan hidrasi yang adaptif terhadap jadwal waktu sholat (Kemenag RI).

## Modul

| Rute | Modul | Isi |
|---|---|---|
| `/` | Landing & Hero Sprinter 3D | Eksplorasi fitur interaktif dengan karakter pelari anatomi 3D (*multi-phase running gait cycle*), tema visual kulit/cyber-obsidian, dan navigasi cepat |
| `/dashboard` | Ringkasan Performa & Manekin 3D | Grafik metrik mingguan (jarak lari, kalori, volume latihan), indikator hidrasi, hitung mundur waktu sholat, *5 Golden Rules*, serta inspeksi hover otot 3D hari ini |
| `/workout` | Studio Biomekanik 3D | Viewport latihan 3D interaktif dengan 12 klip gerakan & 8 varian biomekanik, *Analytical 2-Bone IK*, sorotan otot primer/sekunder real-time, *dumbbell prop* 3D otomatis, *rest timer* bersuara, dan unggah model `.glb`/`.fbx`/`.obj` |
| `/plan` | Rencana Latihan Mingguan | Program latihan 7 hari (mode **Gym** & **Rumah**) terintegrasi dengan peta anatomi 2D anterior/posterior |
| `/run` | Pelacak Lari GPS | Pelacakan rute lari luar ruang menggunakan rumus *Haversine* dan peredam *1D Kalman Filter*, pemisahan *split* per kilometer, pace rata-rata, dan estimasi kalori |
| `/nutrisi` | Nutrisi AI Nusantara | Analisis foto makanan & estimasi makronutrien (kalori, protein, karbohidrat, lemak, serat) kontekstual masakan Indonesia menggunakan Gemini AI beserta preset cerdas |
| `/jadwal` | Jadwal Adaptif & Sholat | Sinkronisasi jam bangun, pengingat hidrasi berkala, *quiet hours*, dan waktu sholat 5 waktu otomatis berdasarkan koordinat kota (Aladhan API Metode Kemenag RI) |
| `/analitik` | Analitik Progres | Visualisasi tren volume beban, distribusi kelompok otot, konsistensi kebiasaan harian, dan riwayat lari |
| `/roles` | Manajemen Peran (RBAC) | Panel peran **Athlete**, **Coach**, dan **Admin** beserta matriks hak akses dan pemantauan status koneksi Neon PostgreSQL |
| `/pengaturan` | Profil & Konfigurasi | Pengaturan target berat/tinggi badan, kebutuhan kalori & protein harian, lokasi kota, tema terang/gelap, dan instalasi PWA |

## Engine Karakter & Biomekanik 3D

- **Dual Built-in Rigged Characters + Procedural Fallback:**
  - `public/models/athlete.glb` — **Atlet Anatomi Pro (53-Bone Rig)** dengan 19 sub-material kelompok otot anatomi (`M_Muscle_chest`, `M_Muscle_lats`, `M_Muscle_abs`, `M_Muscle_quads`, dll.) dan 6 sub-material celana kompresi (`M_Shorts*`).
  - `public/models/trainer.glb` — **Trainer Manusia HD (84-Bone Mixamo/HumanIK Rig)** lengkap dengan tekstur kulit PBR, mata, gigi, dan artikulasi jari.
- **Analytical 2-Bone Inverse Kinematics (IK):** Menjaga telapak tangan, jari, dan kaki menapak presisi di lantai arena pada gerakan *push-up* (*rigid plank* tanpa lutut turun), *diamond push-up*, *pike push-up*, *plank*, *mountain climber*, *squat*, *Romanian deadlift*, *split lunge*, *crunch*, *glute bridge*, dan *burpee*, lengkap dengan genggaman *dumbbell* 3D otomatis.
- **Reactive Linear-sRGB & Fresnel Muscle Shader:** Ekstensi shader `onBeforeCompile` (`color_fragment` + `emissivemap_fragment`) pada `MeshStandardMaterial` yang memancarkan gradasi merah-oranye tegas pada otot primer dan amber pada otot sekunder selaras puncak kontraksi repetisi, ditambah inspeksi *raycast hover* per otot dan 3 tema visual (*Kulit Atletis Natural*, *Perunggu Kompetisi Pro*, *Cyber-Anatomy Obsidian*).

## Stack

- **Framework:** Next.js 15 (App Router) & React 19
- **Bahasa:** TypeScript 5.9
- **3D & WebGL:** Three.js (`GLTFLoader`, `FBXLoader`, `OBJLoader`, `OrbitControls`, `RoomEnvironment`, Custom GLSL `onBeforeCompile`)
- **Styling & Animasi UI:** Tailwind CSS v4, Motion (`motion/react`), Lucide Icons
- **State & Penyimpanan:** Zustand, IndexedDB (`idb`), Neon Serverless PostgreSQL (`@neondatabase/serverless`), Firebase Auth & Firestore
- **AI & Visualisasi Data:** Google GenAI SDK (`@google/genai`), Recharts, Zod

## Struktur Penting

```text
fit-forge/
  app/
    page.tsx                       landing page & hero sprinter 3D
    dashboard/page.tsx             ringkasan KPI, waktu sholat, & manekin kesiapan 3D
    workout/page.tsx               studio latihan 3D, set tracker, & rest timer
    run/page.tsx                   pelacak lari GPS real-time
    nutrisi/page.tsx               pemindai makanan AI & log makronutrien
    plan/page.tsx                  program 7 hari Gym/Rumah & peta anatomi 2D
    jadwal/page.tsx                pengingat sholat, bangun tidur, & hidrasi
    analitik/page.tsx              grafik progres latihan & kebugaran
    roles/page.tsx                 manajemen peran Athlete / Coach / Admin
    api/
      analyze-food/route.ts        endpoint analisis nutrisi Gemini AI + fallback Nusantara
      neon/                        endpoint REST sinkronisasi Neon PostgreSQL
  components/
    workout3d/TrainerStudio3D.tsx  viewport studio latihan 3D multi-rig & shader otot
    landing/HeroRunner3D.tsx       animasi pelari sprint anatomi 3D interaktif
    dashboard/Athlete3DMannequin.tsx inspektor kesiapan otot 3D dengan raycast hover
    plan/BodyHighlighter2D.tsx     diagram anatomi otot SVG 2D
  lib/
    characterRig.ts                kalibrasi rig humanoid, solver 2-Bone IK, & shader otot
    characterRig.test.ts           unit test kalibrasi rig & biomekanik 12 klip latihan
    haversine.ts & kalman.ts       perhitungan jarak GPS & filter peredam noise
    gps.test.ts                    unit test akurasi GPS, pace, & kalori
    neon.ts & neonSync.ts          koneksi dan sinkronisasi data Neon PostgreSQL
    prayer.ts                      integrasi jadwal sholat Kemenag RI
  neon/
    schema.sql                     skema tabel PostgreSQL (profiles, workouts, runs, nutrition)
  public/models/
    athlete.glb                    model karakter atlet anatomi 53-bone + 25 sub-material otot
    trainer.glb                    model karakter manusia HD 84-bone bertekstur PBR
    manifest.json                  manifes model, sub-mesh otot, & daftar klip gerakan
```

## Variabel Lingkungan

Salin `.env.example` menjadi `.env.local` dan sesuaikan nilainya:

```env
DATABASE_URL="postgresql://user:password@ep-xyz.ap-southeast-1.aws.neon.tech/neondb?sslmode=require"
GEMINI_API_KEY="API_KEY_GEMINI_ANDA"
APP_URL="http://localhost:3000"
```

- Jika `DATABASE_URL` belum diisi, aplikasi tetap berjalan lancar menggunakan penyimpanan lokal (*Zustand + IndexedDB*).
- Jika `GEMINI_API_KEY` belum diisi, modul nutrisi otomatis memakai estimasi cerdas kuliner Nusantara.

## Menjalankan Project

Prasyarat: **Node.js 20+** dan **npm**.

```bash
npm install
npm run dev        # http://localhost:3000
```

| Perintah | Guna |
|---|---|
| `npm run dev` | Menjalankan server pengembangan Next.js |
| `npm test` | Menjalankan unit test GPS Kalman Filter & biomekanik rig 3D (`tsx --test`) |
| `npm run build` | Kompilasi produksi dan validasi tipe TypeScript |
| `npm run inspect:model` | Memeriksa daftar mesh dan struktur model `.glb` di `public/models/` |

## Catatan

- Mendukung pemasangan sebagai **Progressive Web App (PWA)** di perangkat mobile maupun desktop.
- Untuk mengimpor model karakter tambahan di Studio 3D (`/workout`), gunakan tombol **Unggah (.glb/.fbx/.obj)** di sudut kanan atas viewport; karakter ber-skeleton Mixamo atau Unreal akan otomatis dikenali dan digerakkan oleh solver IK.
