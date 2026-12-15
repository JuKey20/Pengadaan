# Dokumen Kebutuhan Produk (PRD v2.4) — Pengadaan

| Informasi Produk           | Keterangan                                                                                                                                        |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Nama Aplikasi**          | **Pengadaan** _(Folder proyek: `D:\Yah gtu deh\web\Bussines\pengadaan`)_                                                                          |
| **Versi Dokumen**          | v2.4 — Edisi Lengkap _(Tata Kelola Skill AI, Media Aman, Lazy Loading SSR-Safe, Quality Gate 95–99+, Memori Rekayasa & Verifikasi 6-Pilar Wajib)_ |
| **Jenis Produk**           | B2B SaaS — Aplikasi Kontrol Pengadaan & Persetujuan Belanja Perusahaan                                                                            |
| **Target Pasar**           | Bilingual (**Bahasa Indonesia & English**); mulai dari Indonesia, siap pasar Global (USD)                                                         |
| **Target Pengguna**        | Bisnis berkembang & multi-cabang (15–150 staf: F&B multi-outlet, klinik, startup, distributor/trading, agensi)                                    |
| **Cara Mendapat Customer** | 100% Online / Daftar Mandiri (_Self-Serve_) dengan **Demo Instan 1-Klik** & **Uji Coba 14 Hari**                                                  |
| **Teknologi Utama**        | **Laravel 13 (PHP 8.4+)**, Inertia v3, React 19 (TypeScript), Tailwind CSS v4, shadcn/ui, MySQL 8 / MariaDB, Redis                                |
| **Tema Warna Resmi**       | **Trust Ledger** — 60% Alabaster `#F8FAFC` / 30% Deep Navy `#0F172A` / 10% Crisp Emerald `#059669`                                                |
| **Gaya Visual (Surface)**  | **Swiss Editorial Ledger** — Crisp Flat, garis presisi `1px`, angka sejajar (_tabular-nums_), 0% AI Slop                                          |

---

## 1. Gambaran Besar: Masalah Apa yang Kita Selesaikan?

### 1.1 Masalah Nyata di Lapangan

Banyak perusahaan skala 15–150 karyawan (misalnya kafe dengan 5 cabang, klinik, distributor, atau agensi) masih mengajukan pembelian barang dan jasa lewat **chat WhatsApp, telepon, dan file Excel terpisah**. Akibatnya muncul 4 kebocoran yang bikin pusing pemilik usaha & tim Finance:

1. **Anggaran Jebol Baru Ketahuan di Akhir Bulan:** Aplikasi akuntansi (seperti Accurate, Mekari Jurnal, Xero) hanya mencatat _setelah uang keluar_, bukan mencegah _sebelum uang dibelanjakan_.
2. **Persetujuan Bos Sering Macet:** Staf menunggu berhari-hari karena manajer/direktur lupa membalas chat atau malas login ke sistem ERP yang rumit.
3. **Tagihan Vendor Sering Tidak Cocok:** Finance tanpa sadar membayar invoice yang harganya naik diam-diam atau menagih 100 barang padahal gudang baru menerima 80 barang.
4. **Tidak Ada Jejak Bukti:** Saat terjadi selisih kas atau komplain vendor, sulit melacak siapa yang minta beli, siapa yang setuju, dan siapa yang menerima barang.

### 1.2 Solusi yang Ditawarkan Pengadaan

**Pengadaan** mengubah proses belanja yang berantakan di chat menjadi alur rapi yang bisa langsung dipakai dalam 5 menit:

- **Penjaga Anggaran Otomatis (_Budget Guardrail_):** Begitu staf mengajukan permintaan beli (PR), sisa anggaran departemen langsung dihitung dan ditahan (_Committed_) agar tidak melebihi batas.
- **Persetujuan 1-Klik Tanpa Login (_Magic Link_):** Manajer/Owner cukup klik tautan dari WhatsApp, Email, atau Slack di HP untuk melihat rincian dan menekan **Setujui / Tolak** dalam 15 detik.
- **Tautan Vendor Tanpa Bikin Akun:** Supplier menerima PDF Pesanan Pembelian (PO) + tautan aman untuk mengonfirmasi tanggal kirim dan mengunggah Invoice langsung ke sistem Finance — tanpa perlu daftar akun.
- **Pencocokan Otomatis (_3-Way & 2-Way Match_):**
    - Untuk **Barang Fisik (_Goods_)** → sistem otomatis mencocokkan **3 dokumen (3-Way Match)**: Pesanan (PO) vs Bukti Terima Barang/Surat Jalan (GRN) vs Tagihan Vendor (Invoice).
    - Untuk **Jasa/Langganan (_Service_)** → sistem otomatis mencocokkan **2 dokumen (2-Way Match)**: Pesanan (PO) vs Tagihan Vendor (Invoice) + konfirmasi jasa selesai dari pemohon, tanpa memaksa buat Surat Jalan palsu.

### 1.3 Target Keberhasilan Produk

- Pengunjung landing page bisa mencoba demo interaktif lengkap dalam **< 60 detik** (1 klik tanpa isi form panjang).
- Pemilik bisnis baru bisa membuat workspace, mengisi anggaran 1 departemen, dan mengajukan PR pertama dalam **< 5 menit**.
- Approver bisa menyetujui PR dari HP lewat link WA/Email dalam **< 15 detik**.
- Mendapatkan **10 pelanggan berbayar pertama** secara online (_self-serve_ IDR & USD).

---

## 2. Identitas Visual & Sistem Warna (Aturan 60 / 30 / 10)

Tema resmi **Pengadaan** adalah **Trust Ledger**, dirancang agar nyaman dilihat tim Finance/Ops selama berjam-jam, terasa profesional seperti software kelas dunia, dan langsung mudah dibaca di layar HP maupun desktop:

| Proporsi          | Peran Visual             | Mode Terang (_Light Mode_)                                               | Mode Gelap (_Dark Mode_)                  | Fungsi di Aplikasi                                                   |
| ----------------- | ------------------------ | ------------------------------------------------------------------------ | ----------------------------------------- | -------------------------------------------------------------------- |
| **60% Main**      | Latar utama & area kerja | Alabaster `#F8FAFC` & Kartu `#FFFFFF`                                    | Deep Obsidian `#0B1120` & Kartu `#111827` | Ruang bernapas bagi tabel angka, formulir, dan rincian transaksi     |
| **30% Secondary** | Struktur & navigasi      | Deep Slate Navy `#0F172A` (Sidebar/Teks utama) & Border `#E2E8F0`        | Slate `#1E293B` & Border `#334155`        | Sidebar navigasi, header halaman, judul, panel ringkasan             |
| **10% Action**    | Tombol aksi utama        | **Crisp Emerald `#059669`** (Hover `#047857`)                            | Emerald `#10B981` (Hover `#059669`)       | Tombol utama (_Buat PR, Setujui, Terbitkan PO, Simpan_), fokus input |
| **Semantik**      | Sinyal status bisnis     | Bahaya/Selisih `#DC2626`, Peringatan/Committed `#D97706`, Info `#2563EB` | `#EF4444`, `#F59E0B`, `#3B82F6`           | Badge _Over-Budget_, _Selisih Invoice_, _Menunggu Persetujuan_       |

### 2.2 Gaya Visual Resmi: **Swiss Editorial Ledger** (Standar Anti-AI-Slop & `DESIGN.md`)

Seluruh arah visual resmi dikelola secara mandiri pada file **`DESIGN.md`** di root proyek dan disaring oleh skill **`antislop` (Mode `during`)**. **Pengadaan** tidak meniru atau mengkloning identitas produk lain, melainkan menerapkan karakter **Swiss Editorial Ledger** yang fokus pada keterbacaan angka dan kecepatan keputusan:

- **Permukaan Datar & Presisi (_Crisp Flat_):** Gunakan batas tipis tajam `1px` (`border-border`) sebagai pemisah konten, bukan bayangan tebal (_heavy drop shadows_) atau efek kaca buram (_blur_) di atas tabel angka.
- **Radius Sudut Terkendali:** Gunakan sudut rapi `6px–8px` (`--radius: 0.5rem`) yang konsisten — **dilarang** membuat semua kotak terlalu bulat (`rounded-2xl` / `rounded-3xl`) tanpa hierarki.
- **Angka Keuangan Selalu Sejajar (_Tabular Numbers_):** Semua kolom rupiah/USD, persentase anggaran, kuantitas, dan ukuran berkas wajib memakai `tabular-nums` dan rata kanan agar mudah dipindai tim Finance dalam sekali lihat.
- **Dilarang Elemen AI Slop:** Tidak ada warna ungu/indigo generik, tidak ada efek _neon glow_ di dashboard bisnis, tidak ada gradien warna-warni di belakang teks/kartu, tidak ada em dash (`—`) di teks antarmuka, tidak ada teks dummy _Lorem ipsum_, dan tidak ada klaim statistik/testimoni fiktif.
- **Interaksi Halus, Aksesibel & Cepat:** Transisi fungsional `150ms` (patuh `prefers-reduced-motion: reduce`), nyaman di layar HP `375px` dengan area sentuh minimal `44–48px`, kontras minimal WCAG AA (`>= 4.5:1`), serta penuh navigasi keyboard (`Tab`, `Enter`, `Space`, `Escape`).

---

## 3. Peran Pengguna & Hak Akses Multi-Cabang

Agar data antar cabang tetap aman dan rapi, setiap pengguna memiliki peran (_role_) dengan batasan tampilan (_Scoped Visibility_) berikut:

| Hak Akses / Kemampuan                         |       Pemohon (`requester`)        |                            Manajer (`approver`)                            | Finance (`finance`) |  Admin (`admin`)   | Pemilik (`owner`)  |
| --------------------------------------------- | :--------------------------------: | :------------------------------------------------------------------------: | :-----------------: | :----------------: | :----------------: |
| **Cakupan Data yang Terlihat**                | Hanya departemen/cabangnya sendiri | Semua cabang yang dia kelola (bisa > 1 cabang) + PR yang perlu dia setujui | Seluruh perusahaan  | Seluruh perusahaan | Seluruh perusahaan |
| Buat, Ubah Draf, & Duplikat PR Ditolak        |                 Ya                 |                                     Ya                                     |         Ya          |         Ya         |         Ya         |
| Setujui / Tolak PR sesuai alur                |               Tidak                |                                     Ya                                     |         Ya          |         Ya         |         Ya         |
| Pilih Vendor & Terbitkan PO                   |               Tidak                |                                   Tidak                                    |         Ya          |         Ya         |         Ya         |
| Catat Penerimaan Barang (GRN) / Jasa Selesai  |            PO cabangnya            |                          PO cabang yang dikelola                           |         Ya          |         Ya         |         Ya         |
| Tinjau Selisih Match, Override & Tandai Lunas |               Tidak                |                                   Tidak                                    |         Ya          |         Ya         |         Ya         |
| Kelola Departemen, Anggaran, Vendor, Katalog  |          Lihat cabangnya           |                           Lihat cabang kelolaan                            |    Kelola penuh     |    Kelola penuh    |    Kelola penuh    |
| Kelola Aturan Persetujuan & Undang Anggota    |               Tidak                |                                   Tidak                                    |        Tidak        |    Kelola penuh    |    Kelola penuh    |
| Pengaturan Perusahaan & Logo PO               |               Tidak                |                                   Tidak                                    |        Tidak        |         Ya         |         Ya         |
| Kelola Langganan & Pembayaran SaaS            |               Tidak                |                                   Tidak                                    |        Tidak        |       Tidak        |         Ya         |

---

## 4. Batasan Ruang Lingkup (Apa yang Masuk MVP v1.0 vs Tahap 2)

> [!IMPORTANT]
> **Yang Sengaja TIDAK Dibangun di Versi 1.0 (Dijadwalkan ke Tahap 2):**
>
> 1. **Portal Vendor dengan Akun Login Terpisah** → diganti _Tautan Aman Tanpa Login_ supaya vendor tidak malas pakai.
> 2. **Lelang / Perbandingan Penawaran Multi-Vendor (RFQ)** → fokus dulu ke alur beli inti.
> 3. **Pecah 1 PR menjadi Banyak PO ke Banyak Vendor** → versi 1.0 memakai aturan ringkas **1 PR = 1 Vendor / 1 PO**.
> 4. **Sinkronisasi API Langsung ke Accurate/Jurnal/Xero** → versi 1.0 menyediakan tombol **Export CSV/Excel siap import** dengan format kolom siap pakai.
> 5. **Sistem Stok Gudang Lengkap (WMS/Bin) & Resep Manufaktur** → penerimaan barang hanya mencatat jumlah barang datang terhadap PO.
> 6. **Transfer Uang Otomatis dari Bank** → versi 1.0 mencatat status pembayaran (_Belum Bayar → Dijadwalkan → Lunas_) dan unggah bukti transfer.

---

## 5. Rincian 13 Fitur Utama (Dengan Bahasa Sederhana)

### F-01: Landing Page Bilingual, Demo Instan 1-Klik & Pendaftaran Workspace

- Halaman depan tersedia dalam Bahasa Indonesia & English, menampilkan perbandingan "Chat WA Berantakan vs Alur Pengadaan Rapi", daftar harga IDR/USD, tombol **Uji Coba 14 Hari**, dan tombol **Coba Demo Instan 1-Klik**.
- Saat pengguna baru mendaftar dan membuat workspace, sistem otomatis menyiapkan 2 departemen awal, paket uji coba 14 hari (fitur penuh Growth), dan mencatatnya di Log Audit.

### F-02: Isolasi Data Perusahaan (_Multi-Tenancy_) & Pindah Workspace

- Data perusahaan A dan perusahaan B dipisahkan secara ketat di sistem (disebut _multi-tenancy_: satu aplikasi melayani banyak perusahaan tanpa data pernah tercampur).
- Satu akun yang bekerja di 2 perusahaan dapat berpindah workspace lewat menu samping; mencoba pindah ke perusahaan lain yang bukan haknya otomatis ditolak (`403 Forbidden`).

### F-03: Undang Anggota Tim (_Team Invites_)

- Owner/Admin dapat mengundang rekan kerja cukup dengan memasukkan **Email, Peran, dan Departemen**.
- Sistem mengirim tautan undangan (berlaku 7 hari); jika email sudah terdaftar di Pengadaan, anggota bisa langsung bergabung saat menerima undangan.

### F-04: Pengaturan Perusahaan & Identitas PO

- Owner/Admin bisa mengatur **Logo Perusahaan** (tampil di PDF PO), **Mata Uang Default**, **Bahasa Default**, **Label & Tarif Pajak (`PPN 11%` / `VAT`)**, **Format Nomor Dokumen (`PR-`, `PO-`, `GRN-`)**, **Mode Anggaran (`Peringatan` vs `Blokir`)**, **Toleransi Selisih Harga Invoice (default `1%`)**, dan **Integrasi WhatsApp/Slack**.

### F-05: Master Data (Departemen Multi-Cabang, Vendor & Katalog Item Opsional)

- **Departemen/Cabang:** Mendukung 1 manajer membawahi beberapa cabang sekaligus.
- **Daftar Vendor:** Simpan PIC, Email, No. WhatsApp, NPWP/Tax ID, rekening bank, dan termin pembayaran (misal NET 14 / NET 30).
- **Katalog Item Opsional:** Menyimpan daftar barang & jasa yang sering dibeli beserta harga terakhir & vendor langganan — bersifat membantu (_autocomplete_), jadi staf **tetap boleh mengetik barang bebas** untuk pembelian mendadak.

### F-06: Anggaran Departemen & Penjaga Batas Belanja (_Budget Guardrail_)

- Setiap departemen punya anggaran bulanan, kuartalan, atau tahunan.
- Cara kerja angka anggaran secara real-time:
    - **Alokasi (_Allocated_):** Total anggaran yang ditetapkan.
    - **Terikat (_Committed_):** Uang yang langsung "dipesan" begitu PR diajukan (_Pending Approval_ / _Approved_ / _PO Terbuka_). Jika PR ditolak atau dibatalkan, dana ini **otomatis kembali utuh**.
    - **Terpakai (_Spent_):** Total Invoice Vendor yang sudah dinyatakan cocok (_Matched_ / _Override_).
    - **Tersedia (_Available_):** `Alokasi - Terikat - Terpakai`.
- Dilengkapi penguncian baris database (_row locking_) sehingga bila 2 staf mengajukan PR bersamaan di detik yang sama, anggaran tetap tidak bisa dijebol.

### F-07: Aturan Persetujuan Berjenjang (_Approval Rules Builder_)

- Admin/Owner bisa menyusun aturan siapa yang harus menyetujui berdasarkan **Departemen** dan **Rentang Nominal** (contoh: `< Rp 5 juta` cukup Manajer Cabang; `>= Rp 5 juta` harus Manajer Cabang → lalu Finance → lalu Owner).
- Jika pemohon kebetulan juga merupakan penyetuju di salah satu tahap, sistem otomatis melewati tahap persetujuan dirinya sendiri agar tidak terjadi _self-approval_ (kecuali bila hanya ada 1 pemilik di perusahaan).

### F-08: Pengajuan Permintaan Beli (PR) & Revisi PR Ditolak

- Pemohon memilih tipe pembelian (**Barang Fisik** atau **Jasa/Langganan**), departemen, tanggal dibutuhkan, vendor (opsional), dan rincian barang (bisa pilih dari Katalog atau ketik bebas).
- Muncul **Bilah Dampak Anggaran** secara langsung sebelum tombol ajukan ditekan.
- Jika PR ditolak, pemohon cukup klik **"Revisi / Duplikat ke PR Baru"** untuk menyalin seluruh isi PR, memperbaiki nominal/vendor, lalu mengajukan ulang tanpa mengetik dari nol.

### F-09: Persetujuan 1-Klik Lewat Email, WhatsApp & Slack (_Magic Link_)

- Saat PR diajukan, sistem hanya mengirim notifikasi ke **penyetuju tahap aktif saat ini** melalui In-App, Email, WhatsApp (adapter fleksibel: Log/Fonnte/Meta Cloud), dan Slack Webhook.
- Tautan persetujuan aman (`/approve/{token}`) memakai kode acak terenkripsi (_hash_), hanya berlaku 1 kali pakai (kadaluarsa 72 jam), dan menampilkan layar ringkas ramah HP untuk menekan tombol **Setujui** atau **Tolak (wajib alasan)** tanpa perlu login.

### F-10: Pesanan Pembelian (PO) & PDF Resmi Berlogo

- Setelah tahap persetujuan terakhir disetujui:
    - Jika vendor sudah dipilih → sistem otomatis membuat PO dengan nomor urut rapi (`PO-2026-0001`).
    - Jika vendor belum dipilih → PR masuk ke antrean Finance/Admin untuk memilih vendor & memastikan harga final sebelum PO diterbitkan.
- Sistem menghasilkan **PDF PO Bilingual** lengkap dengan logo perusahaan, rincian pajak, termin pembayaran, alamat kirim, dan QR verifikasi.

### F-11: Tautan Vendor Tanpa Login (`/v/po/{token}`)

- Vendor menerima PDF PO + tautan aman lewat Email/WhatsApp.
- Tanpa membuat akun, vendor dapat: (1) Mengunduh PDF PO, (2) Menekan **Konfirmasi Pesanan** beserta estimasi tanggal kirim (ETA), dan (3) **Mengunggah Tagihan/Invoice (PDF/Foto)** beserta nomor invoice langsung ke antrean pencocokan Finance.

### F-12: Penerimaan Barang (GRN), Konfirmasi Jasa & Pencocokan Otomatis (3-Way / 2-Way Match)

- **Untuk Barang Fisik (_3-Way Match_):** Staf cabang mencatat barang yang datang (mendukung pengiriman bertahap/parsial, nomor Surat Jalan, dan foto bukti). Sistem otomatis membandingkan **PO vs Total GRN vs Invoice Vendor**.
- **Untuk Jasa/Langganan (_2-Way Match_):** Pemohon/Manajer cukup klik **Konfirmasi Jasa Selesai**. Sistem otomatis membandingkan **PO vs Invoice Vendor**.
- Jika ada selisih jumlah atau harga di atas batas toleransi (misal > 1%), status otomatis ditandai **Ada Selisih (_Variance Detected_)**. Finance dapat meminta revisi vendor atau melakukan **Override dengan alasan wajib** (tercatat permanen di Log Audit), lalu memperbarui status pembayaran (_Belum Bayar → Dijadwalkan → Lunas + bukti transfer_).

### F-13: Dasbor Eksekutif, Log Audit Permanen & Export Akuntansi

- Dasbor menampilkan ringkasan sesuai hak akses (Anggaran Aktif, Antrean Persetujuan Anda, PO Aktif, Selisih Invoice, serta aktivitas terbaru).
- **Log Audit Permanen:** Mencatat setiap aksi penting (siapa, kapan, IP, perubahan nilai lama → baru) dan tidak dapat dihapus.
- **Export CSV/Excel:** Siap import ke **Accurate, Mekari Jurnal, Xero, dan QuickBooks**.

---

## 6. Paket Harga SaaS & Aturan Masa Uji Coba

| Paket       | Indonesia (IDR / bln) | Global (USD / bln) | Maks. User | Maks. Departemen | Maks. PO / Bulan | Fitur Utama                                                                |
| ----------- | --------------------: | -----------------: | ---------: | ---------------: | ---------------: | -------------------------------------------------------------------------- |
| **Starter** |            Rp 399.000 |               \$29 |         10 |                5 |              100 | Alur inti PR → PO → 3-Way/2-Way Match, Email Magic Link, Vendor Magic Link |
| **Growth**  |            Rp 999.000 |               \$79 |         35 |               15 |              500 | + Approval WhatsApp & Slack, Export Akuntansi, Katalog Item                |
| **Scale**   |          Rp 2.490.000 |              \$199 |        150 |      Tanpa Batas |            5.000 | + Kustomisasi Branding PO, Analitik Multi-Cabang, Prioritas Support        |

- **Uji Coba 14 Hari Gratis:** Tanpa kartu kredit, langsung menikmati fitur paket **Growth**.
- **Saat Uji Coba Habis (Mode Baca Saja / _Read-Only_):** Data perusahaan tetap aman, bisa dilihat dan di-export kapan saja — hanya tombol buat PR/PO baru dan undang anggota yang dikunci sampai pengguna upgrade.
- **Dual Payment Gateway:** **Midtrans/Xendit** (QRIS & Virtual Account untuk IDR) + **Lemon Squeezy/Paddle** (Kartu Kredit/PayPal & pajak global otomatis untuk USD).

---

## 7. Standar Teknis, Kualitas Kode & Peta Database (≤ 12 Karakter)

Bagian ini menjelaskan aturan teknis dengan bahasa sederhana agar proyek selalu cepat, aman, rapi, dan mudah dirawat:

### 7.1 Aturan Anti-Konflik Migration & Nama Tabel/Kolom ≤ 12 Karakter

- **5 Tabel Bawaan Laravel 13 & Fortify tetap utuh** (`users`, `cache`, `jobs`, `passkeys`, `two_factor`) agar keamanan Login, 2FA, dan Passkey tidak pernah rusak.
- **Seluruh 23 tabel buatan kita dan seluruh kolom buatan kita wajib ≤ 12 karakter** (termasuk kolom tambahan di `users`: `curr_org_id` & `locale`), dijaga otomatis oleh **Automated Test (`SchemaNamingConventionTest`)** setiap kali test dijalankan!
- **Anti Konflik Migration:** Tidak pernah membuat file migration duplikat untuk tabel yang sudah ada; untuk perubahan ke depan selalu mengecek keberadaan tabel/kolom lebih dulu dan memakai migration perubahan (`alter`) yang aman.

|  No | Nama Tabel (≤ 12)  | Fungsi Sederhana               | Contoh Kolom Kunci (Semua ≤ 12 Karakter)                                                                                      |
| --: | ------------------ | ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
|   1 | `orgs` (4)         | Data perusahaan / workspace    | `id`, `ulid`, `name`, `slug`, `logo_path`, `currency`, `tax_lbl`, `tax_pct`, `budget_mode`, `tol_pct`, `trial_end`            |
|   2 | `org_users` (9)    | Anggota & peran di perusahaan  | `id`, `org_id`, `user_id`, `dept_id`, `role`, `wa_phone`, `is_active`                                                         |
|   3 | `org_invites` (11) | Undangan anggota via email     | `id`, `org_id`, `dept_id`, `invited_by`, `email`, `role`, `token_hash`, `expires_at`, `accepted_at`                           |
|   4 | `depts` (5)        | Departemen / cabang            | `id`, `org_id`, `code`, `name`, `mgr_id`, `is_active`                                                                         |
|   5 | `dept_mgrs` (9)    | Manajer multi-cabang           | `id`, `org_id`, `dept_id`, `user_id`                                                                                          |
|   6 | `budgets` (7)      | Alokasi anggaran departemen    | `id`, `org_id`, `dept_id`, `period_type`, `start_dt`, `end_dt`, `currency`, `alloc_amt`, `notes`                              |
|   7 | `vendors` (7)      | Daftar vendor / supplier       | `id`, `org_id`, `code`, `name`, `pic_name`, `email`, `wa_phone`, `tax_id`, `bank_name`, `bank_acct`, `pay_days`               |
|   8 | `items` (5)        | Katalog barang & jasa opsional | `id`, `org_id`, `sku`, `name`, `unit`, `buy_type`, `vendor_id`, `currency`, `last_price`, `is_active`                         |
|   9 | `aprv_rules` (10)  | Aturan persetujuan berjenjang  | `id`, `org_id`, `dept_id`, `name`, `min_amt`, `max_amt`, `priority`, `is_active`                                              |
|  10 | `aprv_steps` (10)  | Tahapan di dalam aturan        | `id`, `rule_id`, `step_no`, `aprv_type`, `aprv_uid`                                                                           |
|  11 | `prs` (3)          | Permintaan Beli (PR)           | `id`, `ulid`, `org_id`, `pr_no`, `req_uid`, `dept_id`, `vendor_id`, `buy_type`, `title`, `total_amt`, `status`, `over_bgt`    |
|  12 | `pr_items` (8)     | Rincian item PR                | `id`, `pr_id`, `item_id`, `item_name`, `unit`, `qty`, `unit_price`, `line_total`                                              |
|  13 | `pr_aprvs` (8)     | Progres persetujuan PR         | `id`, `org_id`, `pr_id`, `step_no`, `aprv_uid`, `status`, `note`, `decided_at`, `via`, `ip_addr`                              |
|  14 | `magic_links` (11) | Token link aman tanpa login    | `id`, `org_id`, `token_hash`, `act_type`, `tgt_type`, `tgt_id`, `actor_id`, `expires_at`, `used_at`                           |
|  15 | `pos` (3)          | Pesanan Pembelian (PO)         | `id`, `ulid`, `org_id`, `po_no`, `pr_id`, `vendor_id`, `dept_id`, `buy_type`, `total_amt`, `status`, `v_conf_at`, `svc_ok_at` |
|  16 | `po_items` (8)     | Rincian item PO                | `id`, `po_id`, `item_id`, `item_name`, `unit`, `qty_ord`, `qty_rcv`, `unit_price`, `line_total`                               |
|  17 | `grns` (4)         | Penerimaan barang (GRN)        | `id`, `ulid`, `org_id`, `grn_no`, `po_id`, `rcv_uid`, `rcv_at`, `sj_no`, `file_path`                                          |
|  18 | `grn_items` (9)    | Rincian barang diterima        | `id`, `grn_id`, `po_item_id`, `qty_rcv`, `cond_note`                                                                          |
|  19 | `invoices` (8)     | Invoice vendor & status match  | `id`, `ulid`, `org_id`, `po_id`, `vendor_id`, `inv_no`, `total_amt`, `match_stat`, `match_json`, `pay_stat`, `paid_at`        |
|  20 | `inv_items` (9)    | Rincian baris invoice          | `id`, `inv_id`, `po_item_id`, `item_name`, `qty_bill`, `unit_price`, `line_total`                                             |
|  21 | `audit_logs` (10)  | Jejak audit permanen           | `id`, `org_id`, `actor_uid`, `actor_lbl`, `event`, `aud_type`, `aud_id`, `old_json`, `new_json`, `ip_addr`                    |
|  22 | `plans` (5)        | Paket langganan SaaS           | `id`, `code`, `name`, `max_users`, `max_depts`, `max_pos`, `price_idr`, `price_usd`                                           |
|  23 | `subs` (4)         | Langganan aktif perusahaan     | `id`, `org_id`, `plan_id`, `gateway`, `gw_sub_id`, `currency`, `status`, `trial_end`, `start_at`, `end_at`                    |

### 7.2 Aturan Anti N+1 Query (Kecepatan Aplikasi)

_Apa itu N+1 Query?_ Bayangkan menampilkan 50 baris PR, lalu aplikasi melakukan 50 kali panggilan database terpisah untuk mencari nama departemennya — halaman jadi lambat.

- **Solusi Otomatis Kita:** Mengaktifkan `Model::shouldBeStrict(! app()->isProduction())` (termasuk `preventLazyLoading`) di Laravel 13. Setiap relasi wajib di-load sekaligus di awal (_eager loading_ dengan `with(...)`), dan jika lupa, test otomatis langsung mendeteksi sebelum kode selesai.

### 7.3 Arsitektur Komponen Reusable (Anti Kode Dobel)

- **Frontend (React):** Semua elemen UI yang dipakai di banyak halaman dijadikan 1 komponen bersama di `resources/js/components/pengadaan/`:
    - `PageHeader` (judul halaman, deskripsi, tombol aksi kanan)
    - `FormDialog` (popup form standar dengan tombol Batal/Simpan & loading state)
    - `FormField` (label, input, pesan error aksesibel otomatis `aria-invalid` + `aria-describedby`)
    - `RadioCardGroup` (pilihan radio kartu untuk 2–5 opsi)
    - `DataTable` & `EmptyState` (tabel responsif & tampilan kosong seragam)
    - `StatusBadge` (warna & label status PR/PO/Invoice terpusat)
    - `BudgetProgressBar` (bilah progres pemakaian anggaran)
    - `LocaleToggle` (tombol ganti bahasa ID/EN terpusat)
    - `OptimizedImage` (gambar wajib `width`/`height` anti-CLS, `loading="lazy"` default, dan `priority` khusus LCP)
- **Backend (Laravel 13):** Validasi dipisah ke `FormRequest`, otorisasi di `Policies`, penomoran dokumen di `SequenceService`, pencatatan audit di `AuditLogger`, dan perhitungan uang selalu memakai `DECIMAL(18,2)` (bukan `float` agar tidak pernah meleset 1 rupiah pun).

### 7.4 Standar Penulisan Commit Message & Aturan Otomatis untuk AI

Agar riwayat perubahan kode (_Git History_) selalu rapi, mudah dibaca tim maupun manusia di masa depan, dan bisa di-generate otomatis secara konsisten oleh AI, seluruh commit **wajib** mengikuti format berikut:

```text
<Tipe> (<Modul>): <Ringkasan singkat dalam Bahasa Indonesia, maks. 72 karakter>
```

**Daftar 10 Tipe Commit Resmi:**

| Tipe       | Kapan Digunakan                                   | Contoh Penulisan yang Benar                                      |
| ---------- | ------------------------------------------------- | ---------------------------------------------------------------- |
| `Feat`     | Menambah fitur atau opsi baru                     | `Feat (PR): Tambah opsi tipe pembelian barang dan jasa`          |
| `Fix`      | Memperbaiki bug atau perilaku salah               | `Fix (Anggaran): Perbaiki pengembalian dana saat PR ditolak`     |
| `Refactor` | Merapikan struktur kode tanpa ubah fitur          | `Refactor (UI): Ekstrak komponen FormDialog reusable`            |
| `Style`    | Ubah tampilan, warna, tema, atau format           | `Style (Tema): Terapkan gaya Swiss Editorial Ledger`             |
| `DB`       | Tambah/ubah migration (≤ 12 karakter) atau seeder | `DB (Tim): Tambah tabel org_invites untuk undangan email`        |
| `Perf`     | Optimasi kecepatan atau perbaikan N+1 query       | `Perf (Dasbor): Tambah eager loading relasi departemen`          |
| `Test`     | Tambah atau perbaiki automated test Pest          | `Test (Skema): Tambah penjaga otomatis panjang nama 12 karakter` |
| `Docs`     | Ubah PRD, README, atau panduan proyek             | `Docs (PRD): Tambah standar tema visual dan aturan commit`       |
| `Chore`    | Konfigurasi rutin, aturan AI, atau update paket   | `Chore (Rules): Tambah AGENTS.md dan git hook commit-msg`        |
| `Build`    | Perubahan konfigurasi Vite, Composer, atau CI     | `Build (Vite): Rapikan konfigurasi bundle produksi`              |

**Daftar Nama `<Modul>` Baku:** `Auth`, `Onboarding`, `Tenant`, `Departemen`, `Anggaran`, `Vendor`, `Katalog`, `Aturan`, `PR`, `Approval`, `PO`, `GRN`, `Invoice`, `Match`, `Tim`, `Pengaturan`, `Billing`, `Dasbor`, `UI`, `Tema`, `DB`, `Skema`, `PRD`, `Rules`, `CI`.

**Penegakan Otomatis (3 Lapisan):**

1. **`AGENTS.md`** di root proyek & **`.agents/rules/`** → dibaca otomatis oleh setiap AI agent yang membuka folder proyek ini.
2. **`.githooks/commit-msg`** → skrip penjaga otomatis yang menolak commit dengan format asal-asalan (misal `"update"`, `"fix"`, `"wip"`) sekaligus menampilkan contoh format yang benar.
3. **Diabaikan otomatis untuk commit sistem:** Commit otomatis bawaan Git seperti `Merge ...` atau `Revert ...` tetap diizinkan agar tidak menghambat kerja cabang (_branching_).

### 7.5 Tata Kelola Skill AI (`Skill Routing Matrix`)

Setiap AI agent yang mengembangkan, merancang, mengaudit, atau memperbaiki aplikasi **Pengadaan** **WAJIB** menggunakan skill yang tersedia sesuai domain tugasnya — bukan hanya mengandalkan asumsi mentah — dengan pemetaan baku berikut:

| Domain Tugas                                | Skill Wajib Diaktifkan                                                                                                                           | Tujuan Utama                                                                                                                                                 |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **UI, Halaman Web, Copywriting & Komentar** | `antislop` (**Mode `during`**) + `antislop-ui`, `antislop-copywriting`, `antislop-human`, `antislop-layoutmobile`, `antislop-code` + `DESIGN.md` | Mencegah AI slop sejak awal, menjaga kontras WCAG AA, mobile `375px`, copy bersih tanpa em dash & buzzword                                                   |
| **HTML, CSS, DOM, Form, Media & CWV**       | `modern-web-guidance` (**WAJIB dijalankan pertama**)                                                                                             | Menggunakan Web Platform API modern (`Baseline Widely available`, fitur `Newly available` hanya dengan progressive enhancement / fallback ringan ≤ 20 baris) |
| **Rekayasa UI & Mobile Experience**         | `frontend-ui-engineering`, `mobile-native`, `emil-design-eng`                                                                                    | Kontrol sentuh ≥ `44px`, anti auto-zoom iOS, focus state jelas, bebas sticky hover                                                                           |
| **Animasi & Gestur**                        | `animate`, `animation-performance`, `choreograph`, `gestures`, `remove-animations`                                                               | Gerakan composite-only 60fps sesuai dial `MOTION: 1` di `DESIGN.md`                                                                                          |
| **Layout Shift & Optimasi Performa**        | `performance-optimization`, `fix-layout-shift`, `debug-optimize-lcp`                                                                             | CLS `0`, LCP `< 1.8s`, INP `< 100ms`, optimasi bundle, asset, dan query                                                                                      |
| **Keamanan, Upload, Auth & OWASP**          | `security-and-hardening`, `api-security-testing`, `find-security-vulnerabilities-in-code`, `owasp-top-10-testing`                                | Isolasi multi-tenant, keamanan upload anti-XSS/Pixel-Flood, magic link, sanitasi input                                                                       |
| **Backend, API, Skema & Pengujian**         | `api-and-interface-design`, `test-driven-development`, `debugging-and-error-recovery`, `incremental-implementation`, `code-simplification`       | Kontrak stabil, anti N+1, skema ≤ 12 karakter, Pest 5 + Larastan Level 7                                                                                     |
| **Review, Kualitas & Audit Browser**        | `code-review-and-quality`, `doubt-driven-development`, `a11y-debugging`, `browser-testing-with-devtools`, `break-ui`                             | Verifikasi visual/console nyata, stress-test data ekstrem, audit sebelum rilis                                                                               |

### 7.6 Standar Upload, Kompresi, Resize & Keamanan Media

Seluruh fitur yang menerima unggahan gambar atau dokumen (Logo Perusahaan F-04, Invoice Vendor F-11, Surat Jalan GRN & Bukti Transfer F-12, serta aset masa depan) **WAJIB** melewati pipeline terpusat (**Hybrid Client Pre-Compression + Server Canonical Processing** berbasis **PHP 8.4 GD Native**, tanpa menambah library berat):

1. **Batas Ukuran & Anti-Kehabisan Memori (OOM/DoS Guard):**
    - **Batas total lampiran per transaksi:** maksimal **25 MB** (maksimal **5 file**).
    - **Pre-kompresi di Browser (`resources/js/lib/image-compressor.ts`):** Foto besar dari kamera HP (misal 10–20 MB) langsung di-resize dan dikompresi ke **WebP** lewat Browser Canvas API sebelum dikirim ke server agar hemat kuota, cepat di sinyal 4G, dan tidak membebani RAM server.
    - **Batas Server Wajib:** maksimal **5 MB per file gambar** (setelah pre-kompresi client), maksimal **10 MB per file PDF**, dan batas resolusi sumber maksimal **6000×6000 px** (diperiksa via `getimagesize()` _sebelum_ decode GD untuk mencegah serangan _Pixel Flood / Decompression Bomb_).
2. **Keamanan & Privasi File:**
    - Validasi MIME nyata berbasis _magic bytes_ (`finfo` / `mimetypes`: hanya `image/jpeg`, `image/png`, `image/webp` untuk gambar, serta `application/pdf` khusus dokumen invoice).
    - **Tolak SVG** untuk seluruh unggahan pengguna (mencegah _Stored XSS_).
    - Nama file selalu diganti dengan **ULID acak** (`orgs/{org_id}/{preset}/{ulid}.webp`); nama file asli dari client tidak pernah dipakai di path storage.
    - **Auto-orientasi EXIF lalu Re-encode Penuh:** Setiap gambar JPEG dirotasi sesuai orientasi kamera, lalu di-encode ulang oleh GD ke WebP sehingga seluruh metadata **EXIF/GPS** serta payload berbahaya yang disisipkan otomatis terhapus.
    - **Penyimpanan Private Disk (`storage/app/private`):** Seluruh file bisnis (Logo, GRN, Invoice, Bukti Transfer) disimpan di private disk dan hanya dapat diakses melalui endpoint berotorisasi `TenantContext` (`MediaController`) dengan header `X-Content-Type-Options: nosniff` dan `Cache-Control: private, max-age=86400`.
3. **Matriks Preset Ukuran Tampil (`App\Enums\MediaPreset`):**

| Preset  | Kegunaan di Aplikasi                          | Ukuran Maksimal (`scaleDown`)                   | Format Output & Kualitas            | Catatan                                                            |
| ------- | --------------------------------------------- | ----------------------------------------------- | ----------------------------------- | ------------------------------------------------------------------ |
| `logo`  | Logo Perusahaan (Header & PDF PO)             | `512 × 256` px                                  | **WebP** (q=88) + **PNG** fallback  | Menjaga transparansi alpha; PNG untuk kompatibilitas render PDF PO |
| `doc`   | Surat Jalan GRN, Foto Invoice, Bukti Transfer | Display `1600 × 1600` px + Thumb `400 × 400` px | **WebP** (Display q=82, Thumb q=75) | Teks nominal & nomor faktur tetap tajam saat di-zoom Finance       |
| `thumb` | Avatar User / Foto Item Katalog (opsional)    | `512 × 512` px                                  | **WebP** (q=80)                     | Ringan untuk pratinjau kartu & daftar                              |

### 7.7 Standar Performa, Lazy Loading 4-Lapis, Import Selektif & Quality Gate (95–99+)

1. **Lazy Loading 4 Lapis (Frontend):**
    - **Lapis 1 — Page & Layout Splitting (SSR-Safe):** Pertahankan Inertia v3 page-level code splitting (dilarang `{ eager: true }`) dan gunakan **Async Layout Preloading di dalam `resolve()`** pada `resources/js/app.tsx` (dilarang membungkus root layout dengan `React.lazy()` + `<Suspense>` saat Inertia SSR aktif, karena `renderToString` sinkron akan memicu hydration mismatch). Halaman publik (`welcome`, `onboarding/*`, `public/*`) tetap 0 KB kode sidebar/dashboard.
    - **Lapis 2 — Component Splitting:** Komponen berat/kondisional (pratinjau dokumen/PDF, grafik analitik, dialog kompleks) wajib memakai `React.lazy()` + `<Suspense>`.
    - **Lapis 3 — Data Splitting:** Data non-kritis di dasbor dan tabel berat memakai `Inertia::defer()` serta _partial reloads_. _(Catatan: di backend Eloquent tetap berlaku **anti lazy-loading** melalui `Model::shouldBeStrict()` untuk mencegah N+1 Query.)_
    - **Lapis 4 — Media & Rendering:**
        - Seluruh elemen gambar memakai komponen `OptimizedImage` yang mewajibkan `width`, `height`, dan `alt` (CLS = `0`).
        - Gambar di bawah lipatan (_below-the-fold_) wajib `loading="lazy"` + `decoding="async"` (tanpa `fetchpriority="low"`).
        - **Pengecualian Wajib LCP:** Gambar utama di atas lipatan (_above-the-fold_ / hero) **DILARANG** `loading="lazy"` dan wajib memakai `priority` (`loading="eager"` + `fetchpriority="high"`).
        - Daftar atau tabel panjang di bawah lipatan memakai `content-visibility: auto` yang wajib dipasangkan dengan `contain-intrinsic-size`.
2. **Import Selektif & Dependency Budget:**
    - **Dilarang namespace/barrel import berat** (`import * as ...` untuk ikon atau utilitas) dan dilarang library monolitik seperti `moment` atau `lodash` (dijaga otomatis oleh linter di `vite.config.ts`). Selalu gunakan _named import_ spesifik (`import { Upload } from 'lucide-react'`).
    - **Utamakan Web Platform API Native** (`Intl.NumberFormat`, `Intl.DateTimeFormat`, `<dialog>`, `popover`, Canvas API) sebelum menambah dependency npm/composer baru.
    - **Target Budget Bundle:** Bundle awal halaman publik `< 150 KB` gzipped (dipantau pada setiap `npm.cmd run build`).
3. **Target Quality Gate Terukur (Patuh `antislop` R-40 — Wajib Diukur, Dilarang Diklaim Tanpa Bukti):**
    - **Halaman Publik / Landing Page:** Target Lighthouse Performance `≥ 95–99`, Accessibility `100`, Best Practices `100`, SEO `≥ 95`.
    - **Halaman Workspace Operasional:** Target LCP `< 1.8s`, INP `< 100ms`, CLS `0`, Accessibility `100`, Best Practices `100`, dan `0` console errors.

### 7.8 Standar Pencatatan Perubahan, Log Error, Peta Codebase & ADR (Anti-Duplikasi & Anti-Repeat Error)

Agar setiap developer maupun AI agent tidak pernah membangun fitur/helper duplikat dan tidak mengulangi error yang sama lintas sesi, proyek **Pengadaan** menerapkan **Sistem Memori Rekayasa 4 File** di folder `docs/`:

| File                       | Peran & Sifat                                                                                                                                               | Kapan Wajib Dibaca / Diperbarui                                                                                                                                  |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`docs/CODEBASE_MAP.md`** | Peta inventaris aktif modul, model, enum, service, route, dan komponen UI reusable (_update in-place_, ringkas `< 200` baris)                               | **Pre-Flight:** wajib dibaca sebelum membuat file/helper/komponen baru. **Post-Flight:** wajib di-update jika menambah/menghapus struktur kode                   |
| **`docs/CHANGELOG.md`**    | Riwayat kronologis ringkas setiap perubahan fitur, modul, refactor, DB, performa, dan perbaikan                                                             | **Post-Flight:** wajib ditambah 1–3 bullet ringkas di bagian atas setiap ada perubahan kode (arsipkan ke `docs/archive/CHANGELOG-YYYY.md` bila > 400 baris)      |
| **`docs/ERROR_LOG.md`**    | Buku besar insiden error/kerusakan dengan kartu terstruktur (`ERR-XXX`: pesan error persis, akar masalah, pola terlarang, solusi baku, dan regression test) | **Pre-Flight:** cek tag modul terkait sebelum memperbaiki bug. **Post-Flight:** wajib tambah kartu `ERR-XXX` untuk setiap error/kerusakan baru yang diselesaikan |
| **`docs/DECISIONS.md`**    | Catatan Keputusan Arsitektur / ADR ringkas (`ADR-XXX`) yang merekam _mengapa_ keputusan teknis besar diambil dan alternatif yang ditolak                    | **Pre-Flight:** dibaca sebelum mengusulkan perubahan arsitektur. **Post-Flight:** tambah `ADR-XXX` baru saat mengambil keputusan arsitektur besar                |

- **Penegakan Otomatis (Non-Blocking):** `.githooks/pre-commit` (`scripts/check-docs-sync.php` + `App\Support\DocsSyncAdvisor`) memeriksa perubahan yang di-stage dan menampilkan peringatan ramah bila file kode (`app/`, `database/`, `routes/`, `resources/js/`) berubah tanpa pembaruan `docs/CHANGELOG.md` atau penambahan komponen baru tanpa pembaruan `docs/CODEBASE_MAP.md`, tanpa memblokir commit darurat (`exit 0`).

### 7.9 Standar Wajib Cek Ulang & Verifikasi Menyeluruh Pasca-Perubahan (6-Pilar Quality Gate)

**Aturan Mutlak:** Ketika sudah selesai melakukan perubahan kode, fitur, refactor, konfigurasi, atau perbaikan bug apa pun, setiap AI agent maupun developer **WAJIB selalu melakukan cek ulang dan verifikasi ulang secara keseluruhan** sebelum melaporkan tugas selesai atau melanjutkan ke tahap berikutnya. Tidak cukup hanya lulus unit test atau build client; seluruh **6 Pilar Verifikasi Wajib** berikut harus dipastikan bersih 100%:

1. **Pilar 1 — Format Kode Backend:** `composer lint` (Laravel Pint lulus 100%).
2. **Pilar 2 — Analisis Statis & Pengujian Backend:** `composer test` (Pint check + **Larastan Level 7 `0` error** + **Pest 5 100% lulus** termasuk penjaga skema ≤ 12 karakter, isolasi multi-tenant, dan regression test).
3. **Pilar 3 — Format, Lint & Tipe Frontend:** `npm.cmd run check` (`vp check` `0` warning & `0` lint error) serta `npm.cmd run types:check` (`tsc --noEmit` `0` error).
4. **Pilar 4 — Build Produksi Client DAN SSR:** `npm.cmd run build:ssr` (memastikan kompilasi bundle Client maupun SSR bersih, serta memverifikasi chunk halaman publik tidak membengkak oleh layout dashboard atau library grafik berat).
5. **Pilar 5 — Verifikasi Runtime Browser Nyata (Zero Console / Hydration Error):** Membuka halaman utama dan seluruh halaman yang terdampak di browser nyata, memastikan tampilan muncul utuh (**`0` blank screen**, **`0` console errors**, **`0` React hydration mismatch**, **`0` warning dimensi grafik**, serta bebas horizontal overflow pada desktop dan mobile `375px`).
6. **Pilar 6 — Post-Flight Memori Rekayasa:** Memastikan `docs/CHANGELOG.md`, `docs/CODEBASE_MAP.md`, `docs/ERROR_LOG.md` (bila ada bug/error baru), dan `docs/DECISIONS.md` (bila ada keputusan arsitektur baru) sudah diperbarui.

---

## 8. Diagram Alur Bisnis Utama

```mermaid
flowchart TD
    A["Pemohon buat PR (Katalog / Ketik Bebas)"] --> B["Cek Anggaran & Kunci Baris DB (Committed)"]
    B -- "Melebihi Batas (Mode Blokir)" --> B1["Diblokir: Tampilkan Sisa Anggaran"]
    B -- "Aman / Peringatan" --> C["Mesin Persetujuan Berjenjang"]
    C --> D["Link 1-Klik via Email / WA / Slack / In-App"]
    D -- "Ditolak" --> E["Anggaran Dikembalikan -> Bisa Duplikat/Revisi"]
    D -- "Disetujui Penuh" --> F{"Vendor Sudah Dipilih?"}
    F -- "Belum" --> G["Antrean Finance Pilih Vendor"]
    G --> H["Terbitkan PO + PDF Berlogo + Link Vendor"]
    F -- "Sudah" --> H
    H --> I["Vendor Tanpa Login: Konfirmasi ETA & Upload Invoice"]
    H --> J{"Tipe Pembelian?"}
    J -- "Barang Fisik" --> K["Catat Penerimaan Barang (GRN + Surat Jalan)"]
    J -- "Jasa / Langganan" --> L["Klik Konfirmasi Jasa Selesai"]
    K --> M["3-Way Match Otomatis (PO vs GRN vs Invoice)"]
    L --> N["2-Way Match Otomatis (PO vs Invoice)"]
    I --> M
    I --> N
    M --> O["Cocok / Override Finance -> Anggaran Jadi Spent -> Lunas"]
    N --> O
```

---

## 9. Roadmap Pengerjaan Bertahap

| Tahap                                          | Fokus Utama                                                                                                                                                                                                                                                                                          | Hasil Nyata yang Bisa Diuji                                                                                              |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| **Tahap 1 (Refactor Standar PRD v2.2)**        | Standarisasi skema ≤ 12 karakter, `DESIGN.md` & Tema **Trust Ledger (60/30/10)**, Tata Kelola Skill AI, `Model::shouldBeStrict()` anti N+1, Pipeline Media Aman (`ImageOptimizationService` + Upload Logo), Lazy Layout & `OptimizedImage`, Komponen Reusable UI, Undang Tim & Pengaturan Perusahaan | Seluruh test Pest + Larastan Level 7 + `SchemaNamingConventionTest` + Media/Logo tests + Lint/Typecheck/Build lulus 100% |
| **Tahap 2 (PR & Persetujuan 1-Klik)**          | Form PR Hybrid (`Barang`/`Jasa`, Katalog + Ketik Bebas, Bilah Dampak Anggaran), Duplikat PR Ditolak, Mesin Approval Berjenjang, Antrean Persetujuan, Link 1-Klik Email/WA/Slack                                                                                                                      | PR lengkap bisa diajukan & disetujui 1 klik dari HP tanpa login                                                          |
| **Tahap 3 (PO, PDF & Tautan Vendor)**          | Konversi PR → PO (otomatis & antrean pilih vendor Finance), PDF PO Bilingual berlogo + QR, Tautan Vendor Tanpa Login (Konfirmasi ETA + Upload Invoice)                                                                                                                                               | Vendor bisa konfirmasi PO & kirim invoice tanpa bikin akun                                                               |
| **Tahap 4 (GRN, Jasa & 3-Way/2-Way Match)**    | Pencatatan GRN parsial/penuh + Surat Jalan, Konfirmasi Jasa Selesai, Mesin 3-Way & 2-Way Match, Override Finance, Status Pembayaran                                                                                                                                                                  | Selisih harga/jumlah terdeteksi otomatis sebelum dibayar                                                                 |
| **Tahap 5 (Dasbor, Audit & Export Akuntansi)** | Dasbor analitik lengkap per role, Pencarian Log Audit permanen, Export CSV/Excel format Accurate/Jurnal/Xero/QuickBooks                                                                                                                                                                              | Tim Finance siap tutup buku bulanan dalam 1 klik                                                                         |
| **Tahap 6 (Self-Serve Launch & Billing)**      | Landing Page Bilingual, Demo Instan 1-Klik, Pembatasan Kuota & Mode Read-Only pasca Trial 14 Hari, Dual Payment Gateway (Midtrans IDR + Lemon Squeezy USD)                                                                                                                                           | Produk siap diluncurkan untuk menggaet pelanggan berbayar pertama                                                        |
