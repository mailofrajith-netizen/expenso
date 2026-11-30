<?php

namespace App\Services;

use App\Models\MonthCycle;
use Carbon\Carbon;
use Illuminate\Validation\ValidationException;

/**
 * The family's financial month.
 *
 * A family admin can start a month manually (e.g. on salary day). From then on
 * every "this month" figure — dashboard, budgets, monthly balance, savings —
 * covers that cycle instead of the calendar month. A cycle runs until the next
 * one is started. Families that never start one keep calendar months.
 */
class MonthCycleService
{
    public const TZ = 'Asia/Kolkata';

    public function now(): Carbon
    {
        return Carbon::now(self::TZ);
    }

    /**
     * The current period: ['start' => Carbon, 'end' => Carbon, 'label' => string,
     * 'is_custom' => bool, 'id' => ?int, 'started_on' => ?string].
     *
     * A custom cycle's end is one month after its start, minus a day — or today,
     * if the admin has not started the next month yet, so nothing recorded since
     * falls outside every period.
     */
    public function current(?int $familyId, ?Carbon $now = null): array
    {
        $now ??= $this->now();
        $today = Carbon::parse($now->toDateString()); // date-only, app timezone — same as model date casts

        $latest = $familyId
            ? MonthCycle::where('family_id', $familyId)
                ->whereDate('start_date', '<=', $today->toDateString())
                ->orderByDesc('start_date')
                ->first()
            : null;

        if (! $latest) {
            $start = $today->copy()->startOfMonth();
            $end   = $today->copy()->endOfMonth()->startOfDay();

            return [
                'id'         => null,
                'start'      => $start,
                'end'        => $end,
                'label'      => $start->format('F Y'),
                'is_custom'  => false,
            ];
        }

        $start = Carbon::parse($latest->start_date->toDateString());
        $end   = $this->nominalEnd($start);
        if ($end->lt($today)) {
            $end = $today->copy();
        }

        return [
            'id'        => $latest->id,
            'start'     => $start,
            'end'       => $end,
            'label'     => $this->label($start, $end),
            'is_custom' => true,
        ];
    }

    /** Every cycle the family has started, newest first, each with its range. */
    public function history(int $familyId): array
    {
        $cycles  = MonthCycle::with('starter:id,name')
            ->where('family_id', $familyId)
            ->orderBy('start_date')
            ->get();
        $current = $this->current($familyId);
        $out     = [];

        foreach ($cycles as $i => $c) {
            $start = Carbon::parse($c->start_date->toDateString());
            $next  = $cycles[$i + 1] ?? null;
            $end   = $next
                ? Carbon::parse($next->start_date->toDateString())->subDay()
                : ($current['id'] === $c->id ? $current['end'] : $this->nominalEnd($start));

            $out[] = [
                'id'         => $c->id,
                'start_date' => $start->toDateString(),
                'end_date'   => $end->toDateString(),
                'label'      => $this->label($start, $end),
                'is_current' => $current['id'] === $c->id,
                'started_by' => $c->starter?->name,
            ];
        }

        return array_reverse($out);
    }

    /** Start a new month on $date (today or earlier, after the current cycle's start). */
    public function start(int $familyId, Carbon $date, int $userId): MonthCycle
    {
        $date  = $date->copy()->startOfDay();
        $today = Carbon::parse($this->now()->toDateString());

        if ($date->gt($today)) {
            throw ValidationException::withMessages(['start_date' => 'A month cannot start in the future.']);
        }

        $latest = MonthCycle::where('family_id', $familyId)->orderByDesc('start_date')->first();
        if ($latest && $date->lte(Carbon::parse($latest->start_date->toDateString()))) {
            throw ValidationException::withMessages([
                'start_date' => 'The new month must start after the current one (started ' . $latest->start_date->format('d M Y') . ').',
            ]);
        }

        return MonthCycle::create([
            'family_id'  => $familyId,
            'start_date' => $date->toDateString(),
            'started_by' => $userId,
        ]);
    }

    /** Remove the most recently started month, reopening the one before it. */
    public function undoLatest(int $familyId): ?MonthCycle
    {
        $latest = MonthCycle::where('family_id', $familyId)->orderByDesc('start_date')->first();
        $latest?->delete();

        return $latest;
    }

    /**
     * How many times a recurring saving (repeating monthly on its start date's
     * day) falls between $from and $to inclusive. A short month uses its last day.
     */
    public function recurringOccurrences(Carbon $savingStart, Carbon $from, Carbon $to): int
    {
        // Compare calendar dates only, whatever timezone each Carbon carries.
        $savingStart = Carbon::parse($savingStart->toDateString());
        $from        = Carbon::parse($from->toDateString());
        $to          = Carbon::parse($to->toDateString());
        if ($to->lt($from) || $savingStart->gt($to)) {
            return 0;
        }

        $day   = (int) $savingStart->day;
        $count = 0;
        $month = $from->copy()->startOfMonth();

        while ($month->lte($to)) {
            $occurrence = $month->copy()->day(min($day, $month->daysInMonth));
            if ($occurrence->gte($from) && $occurrence->lte($to) && $occurrence->gte($savingStart)) {
                $count++;
            }
            $month->addMonthNoOverflow();
        }

        return $count;
    }

    private function nominalEnd(Carbon $start): Carbon
    {
        return $start->copy()->addMonthNoOverflow()->subDay();
    }

    private function label(Carbon $start, Carbon $end): string
    {
        return $start->year === $end->year
            ? $start->format('j M') . ' – ' . $end->format('j M Y')
            : $start->format('j M Y') . ' – ' . $end->format('j M Y');
    }
}
