<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\CalendarEvent\StoreCalendarEventRequest;
use App\Http\Requests\CalendarEvent\UpdateCalendarEventRequest;
use App\Http\Resources\CalendarEventResource;
use App\Models\CalendarEvent;
use App\Traits\ApiResponse;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * The calendar: events a user records against a date, and the alerts they
 * become when that date arrives.
 *
 * Events are the creator's own. They are not shared with the rest of the
 * family — an entry here is a personal reminder, and quietly publishing one to
 * everyone else's calendar would be a surprise.
 */
class CalendarEventController extends Controller
{
    use ApiResponse;

    /** Everything is judged against the clock the family actually lives in. */
    private const TZ = 'Asia/Kolkata';

    /**
     * Events, optionally limited to one month. The calendar grid asks for a
     * month at a time rather than pulling a whole history it will not draw.
     */
    public function index(Request $request): JsonResponse
    {
        $query = CalendarEvent::forUser($request->user()->id);

        if ($request->filled('month') && $request->filled('year')) {
            $month = max(1, min(12, (int) $request->month));
            $year  = (int) $request->year;

            $start = Carbon::create($year, $month, 1, 0, 0, 0, self::TZ)->startOfMonth();

            $query->whereBetween('event_date', [
                $start->toDateString(),
                $start->copy()->endOfMonth()->toDateString(),
            ]);
        }

        if ($request->filled('from')) {
            $query->where('event_date', '>=', $request->from);
        }
        if ($request->filled('to')) {
            $query->where('event_date', '<=', $request->to);
        }

        $events = $query->orderBy('event_date')->orderBy('id')->get();

        return $this->success(
            CalendarEventResource::collection($events)->resolve(),
            'Events retrieved successfully.'
        );
    }

    /**
     * What the app should be telling the user about right now: anything dated
     * today, and anything dated tomorrow so a reminder can still be acted on.
     *
     * Each carries its own `status` so the client does not re-derive "today"
     * from a different clock than the one that selected these rows.
     */
    public function alerts(Request $request): JsonResponse
    {
        $now      = Carbon::now(self::TZ);
        $today    = $now->toDateString();
        $tomorrow = $now->copy()->addDay()->toDateString();

        $events = CalendarEvent::forUser($request->user()->id)
            ->whereBetween('event_date', [$today, $tomorrow])
            ->orderBy('event_date')
            ->orderBy('id')
            ->get();

        $alerts = $events->map(fn (CalendarEvent $e) => [
            'id'          => $e->id,
            'event_date'  => $e->event_date->format('Y-m-d'),
            'description' => $e->description,
            'status'      => $e->event_date->format('Y-m-d') === $today ? 'today' : 'tomorrow',
        ]);

        return $this->success($alerts->values()->all(), 'Event alerts retrieved successfully.');
    }

    public function store(StoreCalendarEventRequest $request): JsonResponse
    {
        $event = CalendarEvent::create([
            'user_id'     => $request->user()->id,
            'family_id'   => $request->user()->family_id,
            'event_date'  => $request->event_date,
            'description' => $request->description,
        ]);

        return $this->success(new CalendarEventResource($event), 'Event created successfully.', 201);
    }

    public function update(UpdateCalendarEventRequest $request, int $id): JsonResponse
    {
        $event = CalendarEvent::forUser($request->user()->id)->find($id);

        if (! $event) {
            return $this->error('Event not found.', 404);
        }

        $event->fill($request->only(['event_date', 'description']));
        $event->save();

        return $this->success(new CalendarEventResource($event), 'Event updated successfully.');
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $event = CalendarEvent::forUser($request->user()->id)->find($id);

        if (! $event) {
            return $this->error('Event not found.', 404);
        }

        $event->delete();

        return $this->success(null, 'Event deleted successfully.');
    }
}
