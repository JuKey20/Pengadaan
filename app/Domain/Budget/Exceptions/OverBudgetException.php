<?php

namespace App\Domain\Budget\Exceptions;

use App\Domain\Budget\DTOs\BudgetCheckResult;
use RuntimeException;

class OverBudgetException extends RuntimeException
{
    public function __construct(
        public readonly BudgetCheckResult $result,
        string $message = 'Purchase request exceeds department budget.',
    ) {
        parent::__construct($message);
    }
}
