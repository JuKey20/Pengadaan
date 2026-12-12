<?php

use App\Support\CommitMessageValidator;

test('valid commit messages matching Pengadaan convention pass', function (string $message) {
    expect(CommitMessageValidator::isValid($message))->toBeTrue();
})->with([
    'Feat (Modul A): Ada tambah opsi A',
    'Refactor (Modul A): Warna ganti',
    'Style (Tema): Terapkan gaya Swiss Editorial Ledger',
    'DB (Tim): Tambah tabel org_invites untuk undangan email',
    'Fix (Anggaran): Perbaiki rollback dana saat PR ditolak',
    'Perf (Dasbor): Tambah eager loading relasi departemen',
    'Test (Skema): Tambah penjaga otomatis panjang nama 12 karakter',
    'Docs (PRD): Perbarui PRD v2.1 Bahasa Indonesia',
    'Chore (Rules): Tambah AGENTS.md dan git hook commit-msg',
    'Build (Vite): Optimasi konfigurasi bundle produksi',
    "Merge branch 'main' into feat/pr",
    'Revert "Feat (PR): Tambah opsi"',
]);

test('invalid or sloppy commit messages are rejected', function (string $message) {
    expect(CommitMessageValidator::isValid($message))->toBeFalse();
})->with([
    '',
    'update',
    'fix bug',
    'wip',
    'feat (PR): Huruf kecil di tipe tidak valid',
    'Feat(PR): Tanpa spasi sebelum tanda kurung',
    'Feat (PR) : Spasi sebelum titik dua tidak baku',
    'Feat (): Modul kosong',
    'Feat (PR): ok',
    'Feat (PR): '.str_repeat('a', 73),
    'Unknown (PR): Tipe tidak terdaftar di daftar resmi',
]);
