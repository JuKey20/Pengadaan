# Log Insiden Error & Pencegahan Pengulangan (`ERROR_LOG.md`)

> **Aturan Anti-Repeat:** Setiap kali menemukan dan menyelesaikan error, bug, atau kerusakan build/test/lingkungan, catat sebagai kartu insiden terstruktur (`ERR-XXX`) di bagian paling atas. Sebelum memperbaiki bug atau menyentuh modul sensitif, periksa tag modul terkait di file ini agar tidak mengulangi pola terlarang.

### Template Kartu Baru

```markdown
## ERR-XXX — [Tag/Modul] Judul Singkat Insiden

- **Tanggal:** YYYY-MM-DD
- **Gejala / Pesan Error:** `potongan pesan error persis`
- **Akar Masalah:** Penjelasan singkat penyebab utamanya.
- **Pola Terlarang (Banned Pattern):** Apa yang tidak boleh diulangi.
- **Solusi / Pola Baku (Preferred Pattern):** Cara benar di proyek ini.
- **Guardrail / Test:** Nama test, linter rule, atau hook penjaga.
```

---

## ERR-006 — [Frontend/SSR/Hydration] Blank Screen akibat `React.lazy()` pada Root Layout SSR + Recharts `width(0) height(0)`

- **Tanggal:** 2026-12-16
- **Gejala / Pesan Error:** `Hydration failed because the server rendered HTML didn't match the client` (`<Suspense>` vs `<div aria-busy="true">`), `Uncaught NotFoundError: Failed to execute 'removeChild' / 'insertBefore' on 'Node'`, `You are calling ReactDOMClient.createRoot() on a container that has already been passed to createRoot() before`, dan `The width(0) and height(0) of chart should be greater than 0`.
- **Akar Masalah:** `config/inertia.php` mengaktifkan SSR (`'ssr.enabled' => true`) dan `@inertiajs/vite` memakai `renderToString()` sinkron. Membungkus root layout (`AppLayout`, `AuthLayout`, `SettingsLayout`) dengan `React.lazy()` + `<Suspense>` di `resources/js/app.tsx` membuat SSR merender fallback `<div aria-busy="true">`, sehingga `hydrateRoot` di client mismatch dan menghancurkan pohon DOM. Selain itu, `ResponsiveContainer` Recharts v3 tanpa `height={288}` + `minWidth={0}` + `initialDimension` memicu warning dimensi `0`.
- **Pola Terlarang (Banned Pattern):** Membungkus root layout Inertia v3 dengan `React.lazy()` + `<Suspense>` saat SSR aktif; memanggil `createRoot`/`hydrateRoot` ulang tanpa root registry saat Vite HMR; memakai `<ResponsiveContainer width="100%" height="100%">` tanpa tinggi eksplisit / `initialDimension`; melewatkan uji browser nyata & `npm.cmd run build:ssr`.
- **Solusi / Pola Baku (Preferred Pattern):** Lakukan **Async Layout Preloading di dalam `resolve(name)`** pada `resources/js/app.tsx` (sebelum `renderToString` & `hydrateRoot`), simpan `Root` pada `WeakMap` global (`Symbol.for('pengadaan.react.roots')`), bungkus pohon aplikasi dengan `AppErrorBoundary`, tunda sinkronisasi tema `Toaster` sampai client mount, gunakan `Date.UTC` untuk default tanggal bulan, dan pasang `height={288}` + `minWidth={0}` + `initialDimension` pada `ResponsiveContainer`.
- **Guardrail / Test:** Verifikasi 6-Pilar Wajib di PRD v2.4 (`npm.cmd run build:ssr` + uji browser nyata `0` console error / `0` hydration mismatch).

## ERR-005 — [Tenant/Routing] `SubstituteBindings` Berjalan Sebelum Middleware `tenant`

- **Tanggal:** 2026-12-16
- **Gejala / Pesan Error:** Route model binding (`{purchaseOrder}`, `{vendorInvoice}`, dll.) mengembalikan `404` saat user berganti tenant antar-request pada proses yang sama (Feature test multi-tenant / Octane) atau mengikat model sebelum `TenantContext` diperbarui.
- **Akar Masalah:** `SubstituteBindings` di grup middleware `web` berjalan lebih dulu daripada alias middleware route `'tenant'` (`EnsureOrganizationSelected`), sehingga global scope `BelongsToOrganization` membaca `TenantContext` lama saat route model binding.
- **Pola Terlarang (Banned Pattern):** Mendaftarkan middleware `tenant` hanya lewat `$middleware->alias(...)` tanpa menaikkan prioritasnya di atas `SubstituteBindings`.
- **Solusi / Pola Baku (Preferred Pattern):** Daftarkan `$middleware->prependToPriorityList(SubstituteBindings::class, EnsureOrganizationSelected::class)` di `bootstrap/app.php` agar `TenantContext` selalu terset sebelum route model binding.
- **Guardrail / Test:** `tests/Feature/Procurement/GoodsReceiptAndMatchingTest.php` (switch `actingAs` lintas tenant lalu POST ke route bermodel binding `{purchaseOrder}`).

## ERR-004 — [Tooling/Windows-Sandbox] `pint --parallel` gagal `sys_get_temp_dir is not writable`

- **Tanggal:** 2026-12-15
- **Gejala / Pesan Error:** `Failed creating temp file as sys_get_temp_dir="C:\Users\acer\AppData\Local\Temp" is not writable.`
- **Akar Masalah:** Di lingkungan sandbox Windows yang membatasi akses tulis ke `%TEMP%` sistem, `pint --parallel` dan `phpstan` tidak dapat membuat berkas sementara di luar direktori kerja.
- **Pola Terlarang (Banned Pattern):** Menganggap kode rusak atau melewati pemeriksaan `composer lint` / `composer test` saat terjadi error `sys_get_temp_dir` di sandbox.
- **Solusi / Pola Baku (Preferred Pattern):** Jalankan `composer lint` dan `composer test` di terminal Windows/unsandboxed yang memiliki akses tulis normal ke `%TEMP%`.
- **Guardrail / Test:** Selalu pastikan `composer lint` dan `composer test` mengembalikan exit code `0` sebelum mengklaim tugas selesai.

## ERR-003 — [Larastan/PHPStan] Pelanggaran `nullsafe.neverNull` & `greater.alwaysFalse` di Level 7

- **Tanggal:** 2026-12-15
- **Gejala / Pesan Error:** `Using nullsafe property access "?->timestamp" on left side of ?? is unnecessary` dan `Comparison operation ">" between int<1, 36000000> and 36000000 is always false.`
- **Akar Masalah:** Menggunakan operator `?->` di sisi kiri `??` pada properti nullable Eloquent dan menulis pengecekan matematis redundant setelah batas `<= 6000` untuk lebar dan tinggi sudah tervalidasi.
- **Pola Terlarang (Banned Pattern):** Membungkam PHPStan memakai `@phpstan-ignore`, `@var` inline, atau type cast paksa; menulis pengecekan batas yang secara matematis mustahil tercapai.
- **Solusi / Pola Baku (Preferred Pattern):** Tulis kondisi eksplisit (`$model->updated_at !== null ? $model->updated_at->timestamp : 1`) dan hapus kondisi redundant; perbaiki akar masalah tipe sebenarnya.
- **Guardrail / Test:** `composer test` (menjalankan `phpstan analyse` Level 7 dengan target `0` error).

## ERR-002 — [Git/Cursor] Auto-Generate Commit Message Ditolak Hook `commit-msg`

- **Tanggal:** 2026-12-13
- **Gejala / Pesan Error:** `Git: ❌ Format commit message tidak sesuai standar proyek Pengadaan` saat memakai tombol sparkle _Generate Commit Message_ (menghasilkan `refactor: ...`).
- **Akar Masalah:** Tombol _Generate Commit Message_ di Source Control Cursor/Grok Build tidak membaca `AGENTS.md` maupun `.agents/rules/`, melainkan mengecek `.cursorrules` di root repo dan meniru riwayat `git log`.
- **Pola Terlarang (Banned Pattern):** Hanya menaruh aturan commit di `AGENTS.md` tanpa `.cursorrules`, atau melakukan commit dengan format huruf kecil Conventional Commits (`feat: ...`, `refactor(db): ...`).
- **Solusi / Pola Baku (Preferred Pattern):** Pertahankan `.cursorrules` di root repo beserta `.cursor/rules/commit-convention.mdc` dan `.cursor/commands/commit.md` (`/commit`), serta selalu ikuti format `<Tipe> (<Modul>): <Ringkasan 3–72 karakter>`.
- **Guardrail / Test:** `.githooks/commit-msg` (`scripts/validate-commit-msg.php`) & `tests/Unit/CommitMessageValidatorTest.php`.

## ERR-001 — [Env/WSL/Windows] `composer run dev` & `php artisan migrate` Gagal di Terminal WSL

- **Tanggal:** 2026-12-13
- **Gejala / Pesan Error:** `Cannot find module './vite-plus.linux-x64-gnu.node'` saat `vp dev` dan `SQLSTATE[HY000] [2002] Connection refused (Host: 127.0.0.1, Port: 3306)` saat `php artisan migrate`.
- **Akar Masalah:** Perintah dijalankan dari terminal WSL (`/mnt/d/...`), padahal seluruh environment proyek (Laragon PHP 8.4, MySQL 8.4, Node.js Windows, dan binary native `node_modules`) terpasang di Windows.
- **Pola Terlarang (Banned Pattern):** Menjalankan `composer run dev` atau `npm install` bergantian antara WSL dan PowerShell Windows pada folder `/mnt/d/...` yang sama.
- **Solusi / Pola Baku (Preferred Pattern):** Selalu gunakan terminal **PowerShell / CMD Windows** (`D:\Yah gtu deh\web\Bussines\Pengadaan>`) dengan **Laragon Start All** menyala.
- **Guardrail / Test:** Pastikan prompt terminal menunjukkan drive Windows (`D:\...`) sebelum menjalankan `php artisan migrate` atau `composer run dev`.
