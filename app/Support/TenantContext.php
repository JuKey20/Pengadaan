<?php

namespace App\Support;

use App\Enums\OrganizationRole;
use App\Models\Organization;
use App\Models\OrganizationMember;
use Closure;

class TenantContext
{
    private ?Organization $organization = null;

    private ?OrganizationMember $membership = null;

    public function set(?Organization $organization, ?OrganizationMember $membership = null): void
    {
        $this->organization = $organization;
        $this->membership = $membership;
    }

    public function clear(): void
    {
        $this->organization = null;
        $this->membership = null;
    }

    public function organization(): ?Organization
    {
        return $this->organization;
    }

    public function membership(): ?OrganizationMember
    {
        return $this->membership;
    }

    public function role(): ?OrganizationRole
    {
        return $this->membership?->role;
    }

    public function id(): ?int
    {
        return $this->organization?->id;
    }

    public function hasOrganization(): bool
    {
        return $this->organization !== null;
    }

    /**
     * @template TReturn
     *
     * @param  Closure(): TReturn  $callback
     * @return TReturn
     */
    public function runAs(Organization $organization, Closure $callback, ?OrganizationMember $membership = null): mixed
    {
        $previousOrg = $this->organization;
        $previousMembership = $this->membership;

        try {
            $this->set($organization, $membership);

            return $callback();
        } finally {
            $this->set($previousOrg, $previousMembership);
        }
    }
}
