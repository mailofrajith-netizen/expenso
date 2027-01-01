<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void {}

    public function boot(): void
    {
        Password::defaults(fn () => Password::min(8)->mixedCase()->numbers());

        RateLimiter::for('api', function (Request $request) {
            // Per address: a whole family can share one home connection.
            return Limit::perMinute(300)->by($request->ip());
        });

        RateLimiter::for('auth', function (Request $request) {
            $email = strtolower((string) $request->string('email'));

            return [
                Limit::perMinute(10)->by('ip|' . $request->ip()),
                Limit::perMinute(5)->by('login|' . $email . '|' . $request->ip()),
                // Guessing one account's password from many addresses
                Limit::perHour(50)->by('account|' . $email),
            ];
        });
    }
}
