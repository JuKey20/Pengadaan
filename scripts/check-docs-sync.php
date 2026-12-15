#!/usr/bin/env php
<?php

declare(strict_types=1);

require __DIR__.'/../vendor/autoload.php';

use App\Support\DocsSyncAdvisor;

$output = [];
$exitCode = 0;

@exec('git diff --cached --name-status', $output, $exitCode);

if ($exitCode !== 0 || $output === []) {
    exit(0);
}

/** @var list<string> $stagedPaths */
$stagedPaths = [];
/** @var list<string> $addedPaths */
$addedPaths = [];

foreach ($output as $line) {
    $parts = preg_split('/\t+/', trim($line));
    if (! is_array($parts) || count($parts) < 2) {
        continue;
    }

    $status = $parts[0];
    $path = $parts[count($parts) - 1];

    $stagedPaths[] = $path;

    if (str_starts_with($status, 'A')) {
        $addedPaths[] = $path;
    }
}

$warnings = DocsSyncAdvisor::analyze($stagedPaths, $addedPaths);

if ($warnings !== []) {
    fwrite(STDERR, DocsSyncAdvisor::formatWarning($warnings));
}

// Non-blocking reminder: always allow commit to proceed.
exit(0);
