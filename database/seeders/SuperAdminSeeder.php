<?php

namespace Database\Seeders;

use App\Enums\OrganizationRole;
use App\Models\Department;
use App\Models\Organization;
use App\Models\OrganizationMember;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class SuperAdminSeeder extends Seeder
{
    public function run(): void
    {
        if (Organization::query()->count() === 0) {
            $this->call(DemoOrganizationSeeder::class);
        }

        $organization = Organization::query()->orderBy('id')->firstOrFail();
        $defaultDepartment = Department::forOrganization($organization)
            ->orderBy('id')
            ->first();

        $rawEmail = config('services.superadmin.email');
        $email = is_string($rawEmail) && trim($rawEmail) !== ''
            ? strtolower(trim($rawEmail))
            : 'superadmin@pengadaan.local';

        $rawPassword = config('services.superadmin.password');
        $password = is_string($rawPassword) && $rawPassword !== ''
            ? $rawPassword
            : 'Admin12345!';

        $rawName = config('services.superadmin.name');
        $name = is_string($rawName) && trim($rawName) !== ''
            ? trim($rawName)
            : 'Superadmin Pengadaan';

        $superAdmin = User::query()->updateOrCreate(
            ['email' => $email],
            [
                'name' => $name,
                'password' => Hash::make($password),
                'email_verified_at' => now(),
                'locale' => $organization->locale,
                'curr_org_id' => $organization->id,
            ],
        );

        OrganizationMember::query()->updateOrCreate(
            [
                'org_id' => $organization->id,
                'user_id' => $superAdmin->id,
            ],
            [
                'dept_id' => $defaultDepartment?->id,
                'role' => OrganizationRole::Owner,
                'is_active' => true,
            ],
        );
    }
}
