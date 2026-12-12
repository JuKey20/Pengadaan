<?php

namespace Database\Seeders;

use App\Models\Plan;
use Illuminate\Database\Seeder;

class PlanSeeder extends Seeder
{
    public function run(): void
    {
        $plans = [
            [
                'code' => 'starter',
                'name' => 'Starter',
                'max_users' => 10,
                'max_departments' => 5,
                'max_monthly_pos' => 100,
                'price_idr' => 399000,
                'price_usd' => 29,
                'is_active' => true,
            ],
            [
                'code' => 'growth',
                'name' => 'Growth',
                'max_users' => 35,
                'max_departments' => 15,
                'max_monthly_pos' => 500,
                'price_idr' => 999000,
                'price_usd' => 79,
                'is_active' => true,
            ],
            [
                'code' => 'scale',
                'name' => 'Scale',
                'max_users' => 150,
                'max_departments' => 9999,
                'max_monthly_pos' => 5000,
                'price_idr' => 2490000,
                'price_usd' => 199,
                'is_active' => true,
            ],
        ];

        foreach ($plans as $plan) {
            Plan::updateOrCreate(['code' => $plan['code']], $plan);
        }
    }
}
