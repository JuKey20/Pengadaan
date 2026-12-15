# DESIGN.md — Sistem Desain & Arah Visual **Pengadaan** (v2.0)

> **Status:** Aktif & Wajib Dipatuhi (Refaktor v2.0 — _Warm Editorial Ledger_)
> **Target Kualitas:** Anti-AI-Slop (`antislop` + `antislop-ui` + `antislop-copywriting` + `antislop-human`), Tactile Craft (`emil-design-eng`), Design Intelligence (`ui-ux-pro-max`), dan Web Platform Standards (`modern-web-guidance`).
> **Tujuan:** Menjadikan **Pengadaan** terasa seperti sistem kontrol finansial modern yang hangat, editorial, responsif di ujung jari, dan berwibawa — bukan template dashboard generik atau warna gelap kaku bawaan AI.

---

## 1. Karakter Visual & Filosofi (_Warm Editorial Ledger_)

Pengadaan berada di persimpangan antara **disiplin pembukuan finansial** dan **kecepatan operasional tim**. Permukaan yang terlalu dingin/steril terasa seperti form pemerintah yang membosankan; permukaan yang penuh gradien neon atau kotak seragam terasa seperti template AI.

**Tiga Prinsip Inti v2.0:**

1. **Hangat seperti Kertas Ledger, Tajam seperti Instrumen Audit:** Mode terang memakai kanvas kertas porselen hangat (`#FAF8F4`) dengan kartu kertas putih bersih (`#FFFFFF`) dan tinta arang pekat (`#17191C`). Mode gelap memakai obsidian hangat (`#111315`) dengan kartu batu arang (`#181B1E`), bukan biru-slate dingin generik.
2. **Hierarki Permukaan yang Terukur, Bukan Kotak di Dalam Kotak:** Pisahkan data dengan garis tipis (`1px`), ruang napas tipografi, dan satu lapis elevasi halus pada permukaan interaktif. Hindari menumpuk 3–4 kotak ber-border di dalam satu kartu.
3. **Ada _Feel_ di Setiap Interaksi:** Tombol merespons tekanan jari (`scale(0.97)` dalam `160ms`), tab dan bilah anggaran bergerak mulus dengan kurva `cubic-bezier(0.23, 1, 0.32, 1)`, dan efek hover hanya aktif pada perangkat mouse (`@media (hover: hover) and (pointer: fine)`).

### Skala Ritme (_Rhythm Scale_)

- **Landing Page & Auth (`RHYTHM: 3` — Editorial & Terarah):** Judul serif editorial (`Newsreader`), ruang vertikal lega, komposisi bervariasi per seksi, dan _Live Ledger Playground_ interaktif di Hero.
- **Workspace Operasional (`RHYTHM: 2` — Tenang, Scannable, Cepat):** Navigasi sidebar terkelompok 4 seksi, tipografi UI bersih (`Plus Jakarta Sans`), angka `tabular-nums`, dan transisi instan pada aksi harian tanpa animasi penghambat.

---

## 2. Sistem Warna (Proporsi 60 / 30 / 10 — WCAG AA Terverifikasi)

Seluruh pasangan warna telah dirancang memenuhi kontras teks normal minimal **4.5:1** dan batas komponen non-teks minimal **3:1** (WCAG 1.4.3 & 1.4.11) pada **Mode Terang** maupun **Mode Gelap**.

| Peran & Token CSS                       | Light Mode (_Warm Ivory Paper_)                       | Dark Mode (_Warm Obsidian Ink_)                    | Kegunaan & Catatan Kontras                                                |
| :-------------------------------------- | :---------------------------------------------------- | :------------------------------------------------- | :------------------------------------------------------------------------ |
| **Canvas (`--background`)**             | `#FAF8F4`                                             | `#111315`                                          | 60% — Latar utama halaman yang hangat dan nyaman dibaca lama              |
| **Surface (`--card`, `--popover`)**     | `#FFFFFF`                                             | `#181B1E`                                          | Kartu data, dialog, popover (dengan border hairline + shadow halus)       |
| **Trough / Band (`--muted`)**           | `#F2EFE8`                                             | `#202428`                                          | Header tabel, seksi kontras halus, latar meteran progres                  |
| **Border (`--border`)**                 | `#E6E0D6`                                             | `#2A2F34`                                          | Garis pemisah presisi `1px` dengan nuansa batu hangat                     |
| **Ink Utama (`--foreground`)**          | `#17191C`                                             | `#F4F2ED`                                          | Teks judul & nominal angka (rasio kontras > 15:1)                         |
| **Ink Sekunder (`--muted-foreground`)** | `#57534E`                                             | `#A39E95`                                          | Deskripsi, metadata, label kolom (rasio kontras > 6.5:1)                  |
| **Sidebar (`--sidebar`)**               | `#141D1B`                                             | `#0C100F`                                          | 30% — Kanvas navigasi arsitektural hijau-arang gelap (teks `#EFECE6`)     |
| **Aksi Utama (`--primary`)**            | `#0F6B54` _(teks `#FFFFFF`, 6.3:1)_                   | `#22B892` _(teks `#062019`, 8.4:1)_                | 10% — CTA primer, status disetujui/cocok, indikator aktif                 |
| **Aksen Hangat (`--accent-warm`)**      | `#B45309` _(tint `#FEF3C7`)_                          | `#F59E0B` _(tint `#2E2212`)_                       | Dana tertahan (_Committed_), menunggu persetujuan, peringatan kuota ≥ 80% |
| **Bahaya / Selisih (`--destructive`)**  | `#C81E1E` _(teks `#FFFFFF`, 5.9:1)_                   | `#EF4444` _(teks `#FFFFFF`)_                       | Over-budget, variance 3-Way Match terkunci, penolakan                     |
| **Grafik (`--chart-1..3`)**             | Pine `#0F6B54` · Amber `#D97706` · Charcoal `#2C3532` | Jade `#22B892` · Amber `#F59E0B` · Stone `#94A3B8` | Seluruh grafik Recharts membaca variabel CSS agar adaptif dua tema        |

> **Aturan Warna Kritis (`modern-web-guidance/color`):**
>
> - Selalu pasang `<meta name="color-scheme" content="light dark">` di `app.blade.php` dan `color-scheme` di `:root` agar scrollbar serta kontrol bawaan browser ikut selaras tanpa _flash_.
> - Dilarang menggunakan `color-mix(in oklch, ...)` saat mencampur warna dengan netral karena bug Chromium mengubah warna low-chroma menjadi kemerahan; gunakan token predefined atau `color-mix(in oklab, ...)`.
> - Jangan pernah mengandalkan warna semata untuk status — selalu padukan warna dengan label teks jelas atau ikon SVG semantik.

---

## 3. Tipografi Editorial (_Tri-Stack Self-Hosted via Bunny Fonts_)

Dimuat langsung lewat `laravel-vite-plugin/fonts` (`bunny(...)`) sehingga aman untuk privasi dan bebas latency pihak ketiga saat runtime:

1. **Display & Editorial Serif (`--font-display`):** `Newsreader` (weights `500, 600`)
    - Dipakai pada **H1 Hero Landing Page**, **H2 Judul Seksi Landing**, **angka langkah editorial (`01`–`04`)**, dan **judul halaman Auth**.
    - Memberikan kehangatan editorial, bobot finansial yang berwibawa, dan memutus kesan generik "sans-serif seragam buatan AI".
    - Gunakan `tracking-[-0.02em]` dan `leading-[1.1]` pada ukuran display.
2. **UI & Body Sans (`--font-sans`):** `Plus Jakarta Sans` (weights `400, 500, 600, 700`)
    - Dipakai untuk seluruh navigasi, tabel operasional, formulir, kartu dasbor, dan paragraf. Sangat bersih untuk teks Bahasa Indonesia dan Inggris.
3. **Ledger & Audit Mono (`--font-mono`):** `JetBrains Mono` (weights `400, 500`)
    - Dipakai untuk kode dokumen (`PR-2026-0001`, `PO-2026-0001`, `GRN-2026-0001`, `INV-041`), event audit, dan label teknis kecil (`text-[11px] uppercase tracking-[0.08em]`).
4. **Aturan Angka Wajib:** Seluruh nominal Rupiah/USD, kuantitas, dan persentase wajib menggunakan `tabular-nums` (dan `text-right` pada kolom tabel).

---

## 4. Elevasi, Radius & Geometri Permukaan

- **Radius Terkendali:** `--radius: 0.625rem` (`10px`) untuk kartu utama, `rounded-lg` (`8px`) untuk tombol dan input, `rounded-full` khusus untuk indikator status/pil ringkas.
- **Bayangan Berlapis Halus (Bukan Flat Kaku, Bukan Shadow Berat):**
    - `--shadow-card` (Light): `0 1px 2px rgba(23, 25, 28, 0.04), 0 4px 12px -2px rgba(23, 25, 28, 0.04)`
    - `--shadow-raised` (Hover/Popover): `0 2px 6px rgba(23, 25, 28, 0.06), 0 12px 28px -6px rgba(23, 25, 28, 0.09)`
    - Dark Mode: kombinasi hairline border `#2A2F34` + `inset 0 1px 0 rgba(255, 255, 255, 0.04)` untuk kedalaman realistis tanpa _glow_ murahan.
- **Anti Kotak Bersarang (_Zero Nested Box Stacking_):** Di dalam kartu utama, pisahkan sub-bagian memakai `divide-y border-border` atau `bg-muted/50` tanpa garis tepi dobel.

---

## 5. Sistem Motion & Tactile Craft (`emil-design-eng` + `modern-web-guidance`)

Setiap transisi harus terasa cepat, pasti, dan punya alasan fisik.

### Token Easing & Durasi

```css
--ease-out: cubic-bezier(0.23, 1, 0.32, 1); /* Entrance, press release, hover */
--ease-in-out: cubic-bezier(
    0.77,
    0,
    0.175,
    1
); /* Pergerakan tab / indikator aktif */
--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1); /* Dialog, sheet, drawer */
```

### Aturan Interaksi Wajib

1. **Tactile Press Feedback:** Seluruh tombol utama, tab, dan tombol aksi cepat memakai `active:scale-[0.97]` dengan durasi `160ms` (`var(--ease-out)`).
2. **Hover Device Guard:** Efek angkat kartu (`translateY(-2px)` + `--shadow-raised`) dan perubahan warna hover dibungkus `@media (hover: hover) and (pointer: fine)` agar tidak menempel (_sticky hover_) di layar sentuh HP.
3. **Skala Masuk dari `0.96`, Bukan `0`:** Modal, dropdown, dan popover mulai dari `scale(0.96)` + `opacity: 0` (`180ms` masuk, `140ms` keluar — keluar selalu sedikit lebih cepat).
4. **Properti Compositor-Only:** Animasi hanya mengubah `transform`/`translate` dan `opacity`. Dilarang memakai `transition-all` yang memicu reflow layout atau animasi tak terduga.
5. **Opt-In Reduced Motion (`modern-web-guidance/motion`):** Animasi masuk editorial (`.animate-enter`) hanya diaktifkan di dalam `@media (prefers-reduced-motion: no-preference)`. Status default selalu statis dan terlihat penuh (`opacity: 1`), sementara perubahan warna/hover non-gerak tetap berjalan.
6. **Frekuensi Tinggi = Tanpa Delay:** Aksi operasional harian (navigasi sidebar, filter tabel, input form PR/PO) tidak diberi animasi masuk yang menunda produktivitas.

---

## 6. Pola Komposisi Halaman & Anti-AI-Slop

### Landing Page (`welcome.tsx`)

- **Tanpa Eyebrow Pill di Atas `<h1>`:** Gunakan _typographic kicker_ polos berjarak huruf lebar (`font-mono text-xs uppercase`) dengan garis aksen horizontal kecil — bukan kotak pill ber-border.
- **Hero dengan Live Ledger Playground Interaktif:** Pengunjung dapat mencoba langsung _Guardrail Anggaran Simulator_ (simulasi tambah PR aman vs over-budget dengan bilah anggaran bergerak) dan _3-Way Match Inspector_ (simulasi barang datang 80 kg vs 100 kg) dalam satu kartu ledger rapi.
- **Variasi Ritme Antar Seksi:**
    - _Perbandingan:_ Matriks editorial 2 kolom berbasis baris garis halus (`Cara Lama` vs `Dengan Pengadaan`), bukan dua kotak peluru identik.
    - _Alur Kerja:_ Strip 4 langkah bernomor editorial `01`–`04` (`Newsreader`) dengan garis penghubung horizontal, bukan 4 kotak ikon seragam.
    - _Harga:_ 3 paket asimetris dengan paket `Growth` beraksen tepi atas pine + latar lembut, dilengkapi toggle mata uang `IDR / USD` berindikator taktil.

### App Shell & Workspace (`app-sidebar.tsx`, `dashboard.tsx`)

- **Sidebar Terkelompok (4 Seksi Jelas):** Memecah 15 tautan menjadi `Belanja` (Dasbor, PR, Persetujuan, PO), `Keuangan` (GRN, Invoice, Export), `Master Data` (Departemen, Anggaran, Vendor, Katalog, Aturan), dan `Organisasi` (Tim, Log Audit, Billing, Pengaturan). Badge angka pending menggunakan pill kecil di kanan, bukan tanda kurung di judul.
- **Dasbor Berbasis Keputusan (_Decision-First_):** Diawali _Budget Health Hero Strip_ (bilah tersegmentasi Terpakai / Tertahan / Tersedia) diikuti 3 kartu prioritas aksi (`Persetujuan Menunggu`, `PO Terbuka`, `Selisih 3-Way Match`) dengan indikasi klik yang jelas, baru grafik analitik dan tabel aktivitas terbaru.

---

## 7. Standar Copywriting Manusiawi (`antislop-copywriting`)

- **Dilarang Em Dash (`—`)** di seluruh teks UI; ganti dengan titik, koma, titik dua, atau tanda kurung.
- **Dilarang Kosakata AI Kosong:** hindari kata kosong seperti _revolusioner, game-changer, seamless, unlock, elevate, next-level, di era digital yang serba cepat_.
- **Dilarang Testimoni atau Angka Fiktif:** gunakan skenario realistis operasional yang jelas berlabel contoh/demo (`PT Kopi Nusantara Ops`).
- **Tegas, Langsung, & Spesifik:** sebutkan efek nyata di dunia kerja (misalnya _"Dana ditahan otomatis saat PR dikirim"_ alih-alih _"Solusi anggaran terintegrasi yang memberdayakan tim"_).

---

## 8. Aturan Selera Pengguna (_Captured Taste Rules_ — `/learn-taste`)

Preferensi estetika yang telah dikunci langsung bersama pemilik proyek:

1. **Pewarnaan Hangat & Tidak Kaku:** Hindari palet gelap dingin generik (`#0B1120` slate biru) dan blok warna flat kaku. Pertahankan kanvas hangat (`#FAF8F4` Light / `#111315` Dark) dengan pasangan aksen **Deep Botanical Pine (`#0F6B54` / `#22B892`) + Warm Amber (`#B45309` / `#F59E0B`)** serta sidebar hijau-arang gelap (`#141D1B`).
2. **Tipografi Berkarakter Editorial:** Pertahankan kombinasi serif editorial (`Newsreader`) untuk headline display dengan sans bersih (`Plus Jakarta Sans`) untuk UI dan mono (`JetBrains Mono`) untuk nomor dokumen ledger.
3. **Interaktif & Terasa Hidup (_Feel_):** Setiap elemen klik harus memberi umpan balik fisik (`active:scale-[0.97]`, hover elevasi halus di desktop, kontrol interaktif nyata seperti simulator anggaran di landing page dan toggle tema di header).
4. **Susunan Rapi & Tidak Seragam AI-Slop:** Sidebar wajib terkelompok per fungsi, landing page memvariasikan struktur setiap seksi (matriks, garis waktu bernomor, paket asimetris), dan dasbor mengutamakan ringkasan kesehatan anggaran + prioritas aksi di atas kartu angka seragam.
