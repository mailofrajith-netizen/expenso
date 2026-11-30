<?php

namespace App\Services;

use App\Enums\FamilyStatus;
use App\Enums\UserRole;
use App\Models\PushSubscription;
use Carbon\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Minishlink\WebPush\Subscription;
use Minishlink\WebPush\WebPush;

/**
 * Sends the daily "enter your pending expenses" reminder as a Web Push
 * notification to every device a family member is logged in on.
 */
class PushReminderService
{
    /** How long a push service may hold a reminder for an offline phone. */
    private const TTL_SECONDS = 3 * 3600;

    /** A slot can still be sent this many hours after its start time. */
    private const SLOT_WINDOW_HOURS = 2;

    public function isConfigured(): bool
    {
        return filled(config('webpush.public_key')) && filled(config('webpush.private_key'));
    }

    public function publicKey(): ?string
    {
        return config('webpush.public_key');
    }

    public function now(): Carbon
    {
        return Carbon::now(config('webpush.timezone'));
    }

    /**
     * Which slot is due at $now (IST), or null outside every window. A late
     * trigger (e.g. a delayed GitHub schedule) still sends; a stray run at an
     * odd hour sends nothing.
     */
    public function dueSlot(?Carbon $now = null): ?string
    {
        $now = ($now ?? $this->now())->copy()->setTimezone(config('webpush.timezone'));

        foreach (config('webpush.slots') as $slot => $def) {
            $start = $now->copy()->setTimeFromTimeString($def['at']);
            if ($now->gte($start) && $now->lt($start->copy()->addHours(self::SLOT_WINDOW_HOURS))) {
                return $slot;
            }
        }

        return null;
    }

    public function payload(string $slot): array
    {
        $def = config("webpush.slots.$slot");

        return [
            'type'    => 'expense-reminder',
            'slot'    => $slot,
            'title'   => $def['title'],
            'body'    => $def['body'],
            'url'     => '/expenses/new',
            'sent_at' => $this->now()->toIso8601String(),
        ];
    }

    /**
     * Send one slot's reminder to every eligible device, at most once per slot
     * per day, so the server cron and the GitHub fallback can both fire safely.
     *
     * @return array{status:string, sent:int, failed:int, removed:int}
     */
    public function sendSlot(string $slot, bool $force = false): array
    {
        $key = 'expense-reminder:' . $this->now()->toDateString() . ':' . $slot;

        if (! $force && ! Cache::add($key, true, now()->addHours(26))) {
            return ['status' => 'already_sent', 'sent' => 0, 'failed' => 0, 'removed' => 0];
        }

        $totals  = ['status' => 'sent', 'sent' => 0, 'failed' => 0, 'removed' => 0];
        $payload = $this->payload($slot);

        $this->eligibleSubscriptions()->chunkById(200, function (Collection $subs) use ($payload, &$totals) {
            $result = $this->send($subs, $payload);
            foreach (['sent', 'failed', 'removed'] as $k) {
                $totals[$k] += $result[$k];
            }
        });

        Log::info("Expense reminder '{$slot}' pushed", $totals);

        return $totals;
    }

    /** Devices of active family members (admin or user) in approved families. */
    public function eligibleSubscriptions()
    {
        return PushSubscription::query()->whereHas('user', function ($q) {
            $q->where('is_active', true)
              ->whereIn('role', [UserRole::Admin->value, UserRole::User->value])
              ->whereHas('family', fn ($f) => $f->where('status', FamilyStatus::Approved->value));
        });
    }

    /**
     * @param  Collection<int, PushSubscription>  $subs
     * @return array{sent:int, failed:int, removed:int}
     */
    public function send(Collection $subs, array $payload): array
    {
        $result = ['sent' => 0, 'failed' => 0, 'removed' => 0];
        if ($subs->isEmpty()) {
            return $result;
        }

        $webPush = new WebPush(
            ['VAPID' => [
                'subject'    => config('webpush.subject'),
                'publicKey'  => config('webpush.public_key'),
                'privateKey' => config('webpush.private_key'),
            ]],
            ['TTL' => self::TTL_SECONDS, 'urgency' => 'high', 'topic' => 'expense-reminder'],
        );
        $webPush->setReuseVAPIDHeaders(true);

        $byEndpoint = [];
        foreach ($subs as $sub) {
            $byEndpoint[$sub->endpoint] = $sub;
            $webPush->queueNotification(Subscription::create([
                'endpoint'        => $sub->endpoint,
                'publicKey'       => $sub->public_key,
                'authToken'       => $sub->auth_token,
                'contentEncoding' => $sub->content_encoding,
            ]), json_encode($payload));
        }

        foreach ($webPush->flush() as $report) {
            $sub = $byEndpoint[$report->getEndpoint()] ?? null;

            if ($report->isSuccess()) {
                $result['sent']++;
                $sub?->forceFill(['last_sent_at' => now()])->save();
            } elseif ($report->isSubscriptionExpired()) {
                // The browser revoked it (app uninstalled, permission removed...).
                $result['removed']++;
                $sub?->delete();
            } else {
                $result['failed']++;
                Log::warning('Expense reminder push failed', [
                    'subscription_id' => $sub?->id,
                    'reason'          => $report->getReason(),
                ]);
            }
        }

        return $result;
    }
}
