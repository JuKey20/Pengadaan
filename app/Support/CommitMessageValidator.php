<?php

namespace App\Support;

class CommitMessageValidator
{
    /**
     * Official Pengadaan commit format:
     * <Tipe> (<Modul>): <Ringkasan singkat, 3-72 chars>
     */
    public const string PATTERN = '/^(Feat|Fix|Refactor|Style|DB|Perf|Test|Docs|Chore|Build) \([A-Za-z0-9 &\/_-]+\): .{3,72}$/u';

    /**
     * System-generated Git commit prefixes that should always be allowed.
     *
     * @var list<string>
     */
    private const array BYPASS_PREFIXES = [
        'Merge ',
        'Revert ',
        'fixup! ',
        'squash! ',
        'amend! ',
    ];

    public static function firstLine(string $rawMessage): string
    {
        $lines = preg_split('/\R/u', trim($rawMessage)) ?: [];

        foreach ($lines as $line) {
            $trimmed = trim($line);
            if ($trimmed !== '' && ! str_starts_with($trimmed, '#')) {
                return $trimmed;
            }
        }

        return '';
    }

    public static function isValid(string $rawMessage): bool
    {
        $subject = self::firstLine($rawMessage);

        if ($subject === '') {
            return false;
        }

        foreach (self::BYPASS_PREFIXES as $prefix) {
            if (str_starts_with($subject, $prefix)) {
                return true;
            }
        }

        return preg_match(self::PATTERN, $subject) === 1;
    }

    public static function helpMessage(string $rejectedSubject): string
    {
        return implode("\n", [
            '',
            '❌ Format commit message tidak sesuai standar proyek Pengadaan:',
            "   Diterima : \"{$rejectedSubject}\"",
            '',
            '✅ Format Wajib:',
            '   <Tipe> (<Modul>): <Ringkasan singkat 3–72 karakter>',
            '',
            '📋 10 Tipe Resmi:',
            '   Feat | Fix | Refactor | Style | DB | Perf | Test | Docs | Chore | Build',
            '',
            '💡 Contoh yang Benar:',
            '   Feat (PR): Tambah opsi tipe pembelian barang dan jasa',
            '   Refactor (UI): Ekstrak komponen FormDialog reusable',
            '   Style (Tema): Terapkan gaya Swiss Editorial Ledger',
            '   DB (Tim): Tambah tabel org_invites untuk undangan email',
            '',
        ]);
    }
}
