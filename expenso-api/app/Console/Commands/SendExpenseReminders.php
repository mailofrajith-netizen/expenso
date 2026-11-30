<?php

namespace App\Console\Commands;

use App\Services\PushReminderService;
use Illuminate\Console\Command;

/**
 * Push the "enter pending expenses" reminder to every logged-in device.
 *
 * Triggered at 09:00 and 22:00 IST by the Laravel scheduler (server cron) and,
 * as a fallback, by the "EXPENSE REMINDERS" GitHub Actions schedule. Each slot
 * goes out at most once a day, so both triggers can run.
 */
class SendExpenseReminders extends Command
{
    protected $signature = 'expenso:send-reminders
        {--slot= : morning or night (default: whichever is due now in IST)}
        {--force : send even if this slot already went out today}';

    protected $description = 'Send the daily expense reminder push notification';

    public function handle(PushReminderService $push): int
    {
        if (! $push->isConfigured()) {
            $this->error('VAPID keys are missing. Run: php artisan expenso:push-keys');
            return self::FAILURE;
        }

        $slot = $this->option('slot') ?: $push->dueSlot();

        if (! $slot) {
            $this->info('No reminder is due at ' . $push->now()->format('H:i') . ' IST. Nothing sent.');
            return self::SUCCESS;
        }

        if (! array_key_exists($slot, config('webpush.slots'))) {
            $this->error("Unknown slot '{$slot}'. Use morning or night.");
            return self::FAILURE;
        }

        $r = $push->sendSlot($slot, (bool) $this->option('force'));

        if ($r['status'] === 'already_sent') {
            $this->info("The {$slot} reminder already went out today. Nothing sent.");
            return self::SUCCESS;
        }

        $this->info("{$slot} reminder: sent {$r['sent']}, failed {$r['failed']}, removed {$r['removed']} expired device(s).");

        return self::SUCCESS;
    }
}
