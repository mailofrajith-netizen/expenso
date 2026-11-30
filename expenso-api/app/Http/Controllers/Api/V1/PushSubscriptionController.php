<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\PushSubscription;
use App\Services\PushReminderService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class PushSubscriptionController extends Controller
{
    use ApiResponse;

    public function __construct(private PushReminderService $push) {}

    /** The VAPID public key the browser needs in order to subscribe. */
    public function config(): JsonResponse
    {
        return $this->success([
            'enabled'    => $this->push->isConfigured(),
            'public_key' => $this->push->publicKey(),
            'schedule'   => collect(config('webpush.slots'))->map(fn ($s) => $s['at'])->all(),
            'timezone'   => config('webpush.timezone'),
        ], 'Push configuration retrieved.');
    }

    /**
     * Register (or re-claim) this device for the logged-in user. The same
     * device logging in as someone else simply moves to the new user.
     */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'endpoint'         => ['required', 'string', 'url', 'max:2000', 'starts_with:https://'],
            'keys.p256dh'      => ['required', 'string', 'max:255'],
            'keys.auth'        => ['required', 'string', 'max:255'],
            'content_encoding' => ['nullable', 'in:aes128gcm,aesgcm'],
        ], [], [
            'keys.p256dh' => 'device key',
            'keys.auth'   => 'device auth secret',
        ]);

        $sub = PushSubscription::updateOrCreate(
            ['endpoint_hash' => PushSubscription::hashEndpoint($data['endpoint'])],
            [
                'user_id'          => $request->user()->id,
                'endpoint'         => $data['endpoint'],
                'public_key'       => $data['keys']['p256dh'],
                'auth_token'       => $data['keys']['auth'],
                'content_encoding' => $data['content_encoding'] ?? 'aes128gcm',
                'user_agent'       => Str::limit((string) $request->userAgent(), 250, ''),
            ],
        );

        return $this->success(['id' => $sub->id], 'Reminders turned on for this device.', 201);
    }

    /** Forget this device (on logout, or when the user turns reminders off). */
    public function destroy(Request $request): JsonResponse
    {
        $data = $request->validate(['endpoint' => ['required', 'string', 'max:2000']]);

        PushSubscription::where('endpoint_hash', PushSubscription::hashEndpoint($data['endpoint']))
            ->where('user_id', $request->user()->id)
            ->delete();

        return $this->success(null, 'Reminders turned off for this device.');
    }

    /** Send the reminder now to the caller's own devices, to check it works. */
    public function test(Request $request): JsonResponse
    {
        if (! $this->push->isConfigured()) {
            return $this->error('Reminders are not set up on the server yet.', 503);
        }

        $subs = $request->user()->pushSubscriptions()->get();
        if ($subs->isEmpty()) {
            return $this->error('Turn on reminders on this device first.', 422);
        }

        $slot   = $this->push->dueSlot() ?? ($this->push->now()->hour < 15 ? 'morning' : 'night');
        $result = $this->push->send($subs, $this->push->payload($slot));

        if ($result['sent'] === 0) {
            return $this->error('The reminder could not be delivered. Turn reminders off and on again, then retry.', 502);
        }

        return $this->success($result, 'Test reminder sent.');
    }
}
