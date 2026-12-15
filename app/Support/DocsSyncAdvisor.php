<?php

namespace App\Support;

class DocsSyncAdvisor
{
    private const string CHANGELOG_PATH = 'docs/CHANGELOG.md';

    private const string CODEBASE_MAP_PATH = 'docs/CODEBASE_MAP.md';

    /**
     * @var list<string>
     */
    private const array CODE_PREFIXES = [
        'app/',
        'database/',
        'routes/',
        'resources/js/',
    ];

    /**
     * @var list<string>
     */
    private const array MAP_PREFIXES = [
        'app/Models/',
        'app/Http/Controllers/',
        'app/Support/',
        'app/Domain/',
        'app/Enums/',
        'resources/js/components/pengadaan/',
    ];

    /**
     * @param  list<string>  $stagedPaths
     * @param  list<string>  $addedPaths
     * @return list<string>
     */
    public static function analyze(array $stagedPaths, array $addedPaths = []): array
    {
        $normalizedStaged = array_map(self::normalizePath(...), $stagedPaths);
        $normalizedAdded = array_map(self::normalizePath(...), $addedPaths);

        $warnings = [];

        $hasCodeChange = self::matchesAnyPrefix($normalizedStaged, self::CODE_PREFIXES);
        if ($hasCodeChange && ! in_array(self::CHANGELOG_PATH, $normalizedStaged, true)) {
            $warnings[] = 'Ada perubahan kode tanpa pembaruan docs/CHANGELOG.md. Catat ringkasan 1-3 baris agar riwayat tetap sinkron.';
        }

        $hasNewMappedModule = self::matchesAnyPrefix($normalizedAdded, self::MAP_PREFIXES);
        if ($hasNewMappedModule && ! in_array(self::CODEBASE_MAP_PATH, $normalizedStaged, true)) {
            $warnings[] = 'Ada modul/service/komponen baru tanpa pembaruan docs/CODEBASE_MAP.md. Daftarkan secara in-place untuk mencegah duplikasi.';
        }

        return $warnings;
    }

    /**
     * @param  list<string>  $warnings
     */
    public static function formatWarning(array $warnings): string
    {
        if ($warnings === []) {
            return '';
        }

        $lines = [
            '',
            '⚠️  Pengingat Memori Rekayasa Pengadaan (non-blocking, commit tetap dilanjutkan):',
        ];

        foreach ($warnings as $warning) {
            $lines[] = "   - {$warning}";
        }

        $lines[] = '   💡 Jika commit ini memperbaiki error/bug, catat juga kartu ERR-XXX di docs/ERROR_LOG.md.';
        $lines[] = '';

        return implode("\n", $lines);
    }

    private static function normalizePath(string $path): string
    {
        return ltrim(str_replace('\\', '/', trim($path)), './');
    }

    /**
     * @param  list<string>  $paths
     * @param  list<string>  $prefixes
     */
    private static function matchesAnyPrefix(array $paths, array $prefixes): bool
    {
        foreach ($paths as $path) {
            foreach ($prefixes as $prefix) {
                if (str_starts_with($path, $prefix)) {
                    return true;
                }
            }
        }

        return false;
    }
}
