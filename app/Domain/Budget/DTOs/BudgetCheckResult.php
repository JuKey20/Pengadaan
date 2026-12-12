<?php

namespace App\Domain\Budget\DTOs;

readonly class BudgetCheckResult
{
    public function __construct(
        public bool $hasBudget,
        public ?int $budgetId,
        public string $currency,
        public float $allocated,
        public float $committed,
        public float $spent,
        public float $available,
        public float $requestedAmount,
        public float $remainingAfter,
        public bool $isOverBudget,
        public bool $shouldBlock,
    ) {}

    /**
     * @return array<string, mixed>
     */
    public function toArray(): array
    {
        return [
            'has_budget' => $this->hasBudget,
            'budget_id' => $this->budgetId,
            'currency' => $this->currency,
            'allocated' => $this->allocated,
            'committed' => $this->committed,
            'spent' => $this->spent,
            'available' => $this->available,
            'requested_amount' => $this->requestedAmount,
            'remaining_after' => $this->remainingAfter,
            'is_over_budget' => $this->isOverBudget,
            'should_block' => $this->shouldBlock,
        ];
    }
}
