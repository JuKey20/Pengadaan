<?php

use Illuminate\Support\Facades\Schema;

test('all custom tables and columns strictly obey the 12-character naming limit', function () {
    $frameworkTables = [
        'migrations',
        'users',
        'password_reset_tokens',
        'sessions',
        'cache',
        'cache_locks',
        'jobs',
        'job_batches',
        'failed_jobs',
        'passkeys',
        'sqlite_sequence',
    ];

    $allTables = Schema::getTableListing(schemaQualified: false);
    $customTables = array_values(array_filter(
        $allTables,
        static fn (string $table): bool => ! in_array($table, $frameworkTables, true)
    ));

    expect(count($customTables))->toBeGreaterThanOrEqual(23);

    $violations = [];

    foreach ($customTables as $table) {
        if (strlen($table) > 12) {
            $violations[] = "Table [{$table}] exceeds 12 chars (".strlen($table).')';
        }

        foreach (Schema::getColumnListing($table) as $column) {
            if (strlen($column) > 12) {
                $violations[] = "Column [{$table}.{$column}] exceeds 12 chars (".strlen($column).')';
            }
        }
    }

    // Verify our custom columns added to users table are also <= 12 chars
    foreach (['curr_org_id', 'locale'] as $customUserColumn) {
        expect(Schema::hasColumn('users', $customUserColumn))->toBeTrue();
        expect(strlen($customUserColumn))->toBeLessThanOrEqual(12);
    }

    expect($violations)->toBe([]);
});
