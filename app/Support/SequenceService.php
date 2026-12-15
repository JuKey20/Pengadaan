<?php

namespace App\Support;

use App\Models\Organization;
use Illuminate\Support\Facades\DB;

class SequenceService
{
    public function nextPrNumber(Organization $organization): string
    {
        return $this->nextDocumentNumber($organization, 'pr_pfx', 'pr_seq');
    }

    public function nextPoNumber(Organization $organization): string
    {
        return $this->nextDocumentNumber($organization, 'po_pfx', 'po_seq');
    }

    public function nextGrnNumber(Organization $organization): string
    {
        return $this->nextDocumentNumber($organization, 'grn_pfx', 'grn_seq');
    }

    private function nextDocumentNumber(
        Organization $organization,
        string $prefixColumn,
        string $sequenceColumn,
    ): string {
        return DB::transaction(static function () use ($organization, $prefixColumn, $sequenceColumn): string {
            /** @var Organization $locked */
            $locked = Organization::query()
                ->whereKey($organization->id)
                ->lockForUpdate()
                ->firstOrFail();

            $prefixRaw = $locked->getAttribute($prefixColumn);
            $prefix = is_string($prefixRaw) && trim($prefixRaw) !== ''
                ? strtoupper(trim($prefixRaw))
                : 'DOC';

            $currentRaw = $locked->getAttribute($sequenceColumn);
            $currentSeq = is_numeric($currentRaw) ? max(1, (int) $currentRaw) : 1;

            $locked->forceFill([
                $sequenceColumn => $currentSeq + 1,
            ])->save();

            return sprintf('%s-%s-%04d', $prefix, now()->format('Y'), $currentSeq);
        });
    }
}
