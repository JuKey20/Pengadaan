<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class SetLocaleMiddleware
{
    private const array SUPPORTED_LOCALES = ['id', 'en'];

    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        $candidate = ($user !== null ? $user->locale : null)
            ?? $request->session()->get('locale')
            ?? config('app.locale', 'id');

        $locale = is_string($candidate) && in_array($candidate, self::SUPPORTED_LOCALES, true)
            ? $candidate
            : 'id';

        app()->setLocale($locale);

        return $next($request);
    }
}
