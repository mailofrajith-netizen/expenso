<?php

namespace App\Services;

use App\Models\Expense;
use App\Models\MonthCycle;
use App\Models\User;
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
     * A custom cycle ends on the date the admin picked (default: one month after
     * its start, minus a day) — or today,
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
        $end   = $this->plannedEnd($latest);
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
                : ($current['id'] === $c->id ? $current['end'] : $this->plannedEnd($c));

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

    /**
     * Every month that can be looked back at, newest first and without gaps:
     * the started cycles, then calendar months back to the family's first
     * expense (at most 24 of them).
     */
    public function months(int $familyId): array
    {
        $current = $this->current($familyId);
        $months  = array_map(fn ($c) => [
            'start'      => Carbon::parse($c['start_date']),
            'end'        => Carbon::parse($c['end_date']),
            'label'      => $c['label'],
            'is_current' => $c['is_current'],
        ], $this->history($familyId));

        if (! $months) {
            $months[] = [
                'start'      => $current['start'],
                'end'        => $current['end'],
                'label'      => $current['label'],
                'is_current' => true,
            ];
        }

        $first = Expense::whereIn('user_id', User::forFamily($familyId)->select('id'))->min('expense_date');
        if (! $first) {
            return $months;
        }

        $first = Carbon::parse($first)->startOfDay();
        $end   = end($months)['start']->copy()->subDay();
        for ($i = 0; $i < 24 && $end->gte($first); $i++) {
            $start    = $end->copy()->startOfMonth();
            $whole    = $end->isSameDay($end->copy()->endOfMonth());
            $months[] = [
                'start'      => $start,
                'end'        => $end,
                'label'      => $whole ? $start->format('F Y') : $this->label($start, $end),
                'is_current' => false,
            ];
            $end = $start->copy()->subDay();
        }

        return $months;
    }

    /**
     * Start a new month on $date (today or earlier, after the current cycle's
     * start), planned to end on $end (default: one month later).
     */
    public function start(int $familyId, Carbon $date, int $userId, ?Carbon $end = null): MonthCycle
    {
        $date  = $date->copy()->startOfDay();
        $today = Carbon::parse($this->now()->toDateString());

        if ($date->gt($today)) {
            throw ValidationException::withMessages(['start_date' => 'A month cannot start in the future.']);
        }

        $end = ($end ?? $this->nominalEnd($date)->max($today))->copy()->startOfDay();
        if ($end->lt($today)) {
            throw ValidationException::withMessages(['end_date' => 'The month must end today or later.']);
        }
        if ($end->gt($date->copy()->addMonthsNoOverflow(3))) {
            throw ValidationException::withMessages(['end_date' => 'A month can be at most 3 months long.']);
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
            'end_date'   => $end->toDateString(),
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

    private function plannedEnd(MonthCycle $cycle): Carbon
    {
        return $cycle->end_date
            ? Carbon::parse($cycle->end_date->toDateString())
            : $this->nominalEnd(Carbon::parse($cycle->start_date->toDateString()));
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
