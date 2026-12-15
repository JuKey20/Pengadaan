<?php

namespace App\Http\Controllers;

use App\Models\Plan;
use Inertia\Inertia;
use Inertia\Response;

class LandingController extends Controller
{
    public function __invoke(): Response
    {
        $plans = Plan::query()
            ->where('is_active', true)
            ->orderBy('price_idr')
            ->get()
            ->map(static fn (Plan $plan): array => [
                'code' => $plan->code,
                'name' => $plan->name,
                'max_users' => $plan->max_users,
                'max_depts' => $plan->max_depts,
                'max_pos' => $plan->max_pos,
                'price_idr' => (float) $plan->price_idr,
                'price_usd' => (float) $plan->price_usd,
            ])
            ->all();

        if ($plans === []) {
            $plans = [
                ['code' => 'starter', 'name' => 'Starter', 'max_users' => 10, 'max_depts' => 5, 'max_pos' => 100, 'price_idr' => 399000.0, 'price_usd' => 29.0],
                ['code' => 'growth', 'name' => 'Growth', 'max_users' => 35, 'max_depts' => 15, 'max_pos' => 500, 'price_idr' => 999000.0, 'price_usd' => 79.0],
                ['code' => 'scale', 'name' => 'Scale', 'max_users' => 150, 'max_depts' => 9999, 'max_pos' => 5000, 'price_idr' => 2490000.0, 'price_usd' => 199.0],
            ];
        }

        return Inertia::render('welcome', [
            'plans' => array_values($plans),
        ]);
    }
}
