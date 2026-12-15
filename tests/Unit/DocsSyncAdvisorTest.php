<?php

use App\Support\DocsSyncAdvisor;

test('warns when code changes are staged without updating changelog', function () {
    $warnings = DocsSyncAdvisor::analyze([
        'app/Http/Controllers/BudgetController.php',
        'resources/js/pages/budgets/index.tsx',
    ]);

    expect($warnings)->toHaveCount(1);
    expect($warnings[0])->toContain('docs/CHANGELOG.md');
});

test('returns no warnings when changelog and codebase map are updated alongside new module', function () {
    $warnings = DocsSyncAdvisor::analyze(
        stagedPaths: [
            'app/Support/Media/ImageOptimizationService.php',
            'docs/CHANGELOG.md',
            'docs/CODEBASE_MAP.md',
        ],
        addedPaths: [
            'app/Support/Media/ImageOptimizationService.php',
        ],
    );

    expect($warnings)->toBeEmpty();
});

test('warns about codebase map when new reusable component or controller is added', function () {
    $warnings = DocsSyncAdvisor::analyze(
        stagedPaths: [
            'resources/js/components/pengadaan/optimized-image.tsx',
            'docs/CHANGELOG.md',
        ],
        addedPaths: [
            'resources/js/components/pengadaan/optimized-image.tsx',
        ],
    );

    expect($warnings)->toHaveCount(1);
    expect($warnings[0])->toContain('docs/CODEBASE_MAP.md');
});

test('does not warn when only docs or config files are staged', function () {
    $warnings = DocsSyncAdvisor::analyze([
        'docs/PRD.md',
        '.cursorrules',
        'AGENTS.md',
    ]);

    expect($warnings)->toBeEmpty();
    expect(DocsSyncAdvisor::formatWarning($warnings))->toBe('');
});
