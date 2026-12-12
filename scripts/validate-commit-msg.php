#!/usr/bin/env php
<?php

declare(strict_types=1);

require __DIR__.'/../vendor/autoload.php';

use App\Support\CommitMessageValidator;

$messageFile = $argv[1] ?? null;

if (! is_string($messageFile) || ! is_file($messageFile)) {
    fwrite(STDERR, "Commit message file not found.\n");
    exit(1);
}

$rawMessage = file_get_contents($messageFile);

if ($rawMessage === false) {
    fwrite(STDERR, "Unable to read commit message file.\n");
    exit(1);
}

if (CommitMessageValidator::isValid($rawMessage)) {
    exit(0);
}

fwrite(STDERR, CommitMessageValidator::helpMessage(CommitMessageValidator::firstLine($rawMessage)));
exit(1);
