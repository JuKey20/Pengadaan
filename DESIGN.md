# DESIGN.md — Identitas Visual Resmi Pengadaan

Dokumen ini adalah sumber kebenaran arah visual (**direction**) untuk seluruh halaman web, mobile, email, dan PDF di proyek **Pengadaan**. Gunakan dokumen ini bersama filter `antislop` (Mode `during`) sebelum merancang atau mengedit komponen UI apa pun.

## 1. Identitas & Karakter Visual

- **Nama Sistem Desain:** **Swiss Editorial Ledger**
- **Kepribadian Produk:** Tenang, presisi, akuntabel, dan cepat dipindai. Dibangun khusus untuk tim Finance, Operasional, dan Pemilik Bisnis (15 hingga 150 staf) yang meninjau anggaran, PO, GRN, dan invoice setiap hari dari desktop maupun layar HP `375px`.
- **Prinsip Utama:** Tidak meniru atau mengkloning tata letak produk lain. Setiap garis, ruang kosong, dan warna hadir untuk mempercepat pengambilan keputusan belanja yang aman dan dapat diaudit.

## 2. Sistem Warna: Trust Ledger (Proporsi 60 / 30 / 10)

| Proporsi          | Peran                                      | Light Mode                                             | Dark Mode                                                     | Alasan (R-31)                                                                                    |
| ----------------- | ------------------------------------------ | ------------------------------------------------------ | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| **60% Main**      | Kanvas & kartu data                        | `#F8FAFC` (canvas), `#FFFFFF` (surface)                | `#0B1120` (canvas), `#111827` (surface)                       | Mengurangi kelelahan mata saat tim Finance membaca tabel angka panjang seharian.                 |
| **30% Secondary** | Struktur, sidebar, teks utama, garis tipis | `#0F172A` (teks/sidebar), `#E2E8F0` (border `1px`)     | `#F8FAFC` (teks), `#1E293B` (surface nav), `#334155` (border) | Memberi kontras struktur tinggi (WCAG AA >= 4.5:1) dan memisahkan hierarki navigasi dari data.   |
| **10% Action**    | CTA utama, fokus, status disetujui         | `#059669` (hover `#047857`)                            | `#10B981` (hover `#059669`)                                   | Menarik perhatian ke satu aksi keputusan utama (Ajukan, Setujui, Simpan) tanpa membanjiri layar. |
| **Semantik**      | Status bisnis                              | Bahaya `#DC2626`, Peringatan `#D97706`, Info `#2563EB` | Bahaya `#EF4444`, Peringatan `#F59E0B`, Info `#3B82F6`        | Membedakan kondisi over-budget, selisih invoice, dan status menunggu secara instan tanpa ambigu. |

- Seluruh kode UI wajib memakai CSS design tokens (`bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `bg-primary`, `text-destructive`, `border-border`) agar Light Mode dan Dark Mode sama-sama bekerja utuh.

## 3. Tipografi & Pembacaan Angka

- **Font Utama:** `Instrument Sans` (weights `400`, `500`, `600`), di-host lokal lewat plugin Vite font untuk stabilitas render dan tanpa ketergantungan jaringan eksternal saat runtime.
- **Alasan (R-31):** Geometris bersih dengan keterbacaan angka dan label formulir yang tegas pada ukuran `14px` hingga `16px`.
- **Angka Keuangan Wajib Tabular:** Seluruh nominal IDR/USD/SGD/EUR, persentase anggaran, qty, dan ukuran file wajib memakai `tabular-nums` dan rata kanan pada kolom tabel agar digit sejajar vertikal.
- **Hierarki Heading:** Tepat satu `<h1>` per halaman, tanpa melompati level heading (`h1` -> `h2` -> `h3`).

## 4. Permukaan, Radius & Spasi

- **Permukaan Crisp Flat:** Gunakan border presisi `1px` (`border-border`) sebagai pemisah utama kartu, baris tabel, dan panel form. Hindari shadow tebal atau efek blur kaca di atas tabel angka agar angka tetap tajam.
- **Radius Sudut:** Gunakan token terkendali `--radius: 0.5rem` (`8px`). Jangan memberi radius pil (`rounded-full` / `rounded-3xl`) pada kartu, input, atau panel form.
- **Touch Target Mobile (`375px`):** Seluruh tombol aksi, tab, input form, dan kontrol unggah wajib memiliki tinggi minimal `44px` (`min-h-11`), ukuran teks input minimal `16px` (`text-base` di mobile agar iOS tidak auto-zoom), serta bebas overflow horizontal.

## 5. Dials (`antislop` Part 3)

- **ENERGY: `1`** (Tenang dan fokus data; tidak ada dekorasi berlebihan, glow, atau gradien pelangi).
- **RHYTHM: `2`** (Komposisi terstruktur dengan variasi nyata antara halaman publik/landing dan ruang kerja operasional, mengikuti kebutuhan konten aktual).
- **MOTION: `1`** (Transisi fungsional cepat `150ms` untuk hover, fokus, dan dialog; hanya properti composite-friendly; berhenti penuh pada `prefers-reduced-motion: reduce`).

## 6. Standar Copywriting, Ikon, Media & Aksesibilitas

- **Copywriting UI:** Gunakan Bahasa Indonesia / English yang lugas, spesifik, dan berbasis fakta. Dilarang karakter em dash (`—`) di teks antarmuka (gunakan koma, titik, titik dua, atau tanda kurung). Dilarang buzzword kosong (_AI Powered_, _Revolutionary_, _Seamless_, _Cutting Edge_) dan dilarang angka/testimoni fiktif.
- **Ikon:** Hanya tampilkan ikon jika benar-benar memperjelas aksi atau status; beri `aria-hidden="true"` pada ikon dekoratif dan `aria-label` pada tombol khusus ikon.
- **Media & Gambar:** Seluruh gambar wajib melalui komponen `OptimizedImage` dengan `width`, `height`, dan `alt` eksplisit. Jangan pernah memakai logo atau avatar palsu sebagai data final; tampilkan empty state yang jujur jika belum ada aset.
- **Keadaan UI Lengkap:** Setiap tampilan data dan unggahan wajib menangani empty state, loading state, dan error state secara nyata.
- **Aksesibilitas Interaksi:** Elemen interaktif aktif menampilkan `cursor-pointer`, elemen nonaktif `cursor-not-allowed`, seluruh kontrol bisa dioperasikan via keyboard (`Tab`, `Enter`, `Space`, `Escape`), dan focus indicator selalu terlihat jelas.

## 7. Komponen Reusable Wajib (`resources/js/components/pengadaan/`)

Selalu gunakan dan perluas komponen bersama berikut sebelum membuat komponen baru:
`PageHeader`, `FormField`, `FormDialog`, `RadioCardGroup`, `BudgetProgressBar`, `StatusBadge`, `LocaleToggle`, `EmptyState`, dan `OptimizedImage`.
