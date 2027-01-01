<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Expense reminders at 09:00 and 22:00 IST. Runs from the server cron
// (`* * * * * php artisan schedule:run`, installed by the deploy pipeline);
// the "EXPENSE REMINDERS" GitHub workflow is the fallback. Each slot is sent
// at most once a day, so both can fire.
Schedule::command('expenso:send-reminders --slot=morning')->dailyAt('09:00')->timezone('Asia/Kolkata');
Schedule::command('sanctum:prune-expired --hours=24')->daily();
Schedule::command('expenso:send-reminders --slot=night')->dailyAt('22:00')->timezone('Asia/Kolkata');
