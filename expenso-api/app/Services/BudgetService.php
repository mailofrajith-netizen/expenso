<?php

namespace App\Services;

use App\Models\Category;
use App\Models\CategoryBudget;
use App\Models\Expense;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Family budgets, month by month.
 *
 * Budgets are stored as dated changes (category_budgets): each month uses the
 * latest change made on or before it, so editing a budget applies to the
 * current month and later ones and leaves earlier months as they were.
 */
class BudgetService
{
    public function __construct(private MonthCycleService $cycles) {}

    /**
     * The month whose start date is $start, or the current one when null.
     *
     * @return array{start:Carbon, end:Carbon, label:string, is_current:bool}
     */
    public function month(int $familyId, ?string $start = null): array
    {
        $months = $this->cycles->months($familyId);

        foreach ($months as $m) {
            if ($start === null ? $m['is_current'] : $m['start']->toDateString() === $start) {
                return $m;
            }
        }

        throw ValidationException::withMessages(['month' => 'That month is not available.']);
    }

    /** Budgets in force during a month, keyed by category id. */
    public function budgetsFor(int $familyId, array $month): Collection
    {
        return CategoryBudget::where('family_id', $familyId)
            ->where('effective_from', '<=', $month['end']->toDateString())
            ->orderBy('effective_from')
            ->get()
            ->keyBy('category_id')                          // the latest change wins
            ->filter(fn ($b) => $b->budget_limit !== null); // removed
    }

    /** Set (or, with a null limit, remove) a budget from the current month on. */
    public function setBudget(int $familyId, int $categoryId, ?float $limit, ?float $warning = null, string $period = 'monthly'): CategoryBudget
    {
        $from = $this->month($familyId)['start']->toDateString();

        return DB::transaction(function () use ($familyId, $categoryId, $limit, $warning, $period, $from) {
            // Undoing a month start can leave a change dated later in this month.
            CategoryBudget::where('family_id', $familyId)
                ->where('category_id', $categoryId)
                ->where('effective_from', '>', $from)
                ->delete();

            return CategoryBudget::updateOrCreate(
                ['family_id' => $familyId, 'category_id' => $categoryId, 'effective_from' => $from],
                ['budget_limit' => $limit, 'budget_warning' => $warning, 'budget_period' => $period],
            );
        });
    }

    /** Put the current budget on each category, for CategoryResource. */
    public function attachCurrent(int $familyId, iterable $categories): void
    {
        $budgets = $this->budgetsFor($familyId, $this->month($familyId));
        foreach ($categories as $category) {
            $category->currentBudget = $budgets->get($category->id);
        }
    }

    /**
     * Every budget of a month with the family's spending against it.
     *
     * Weekly and yearly budgets in a past month are shown as they stood on its
     * last day: that week, or the year up to then.
     */
    public function statuses(int $familyId, ?string $monthStart = null): array
    {
        $month   = $this->month($familyId, $monthStart);
        $budgets = $this->budgetsFor($familyId, $month);

        $categories = Category::whereIn('id', $budgets->keys())
            // A category disabled since then still belongs to that month's record.
            ->when($month['is_current'], fn ($q) => $q->where('is_active', true))
            ->orderBy('name')
            ->get();

        $members  = User::forFamily($familyId)->orderBy('id')->pluck('name', 'id');
        $spending = [];
        $out      = [];

        foreach ($categories as $category) {
            $budget      = $budgets[$category->id];
            $period      = $budget->budget_period ?: 'monthly';
            [$from, $to] = $this->range($period, $month);

            $spending["$from|$to"] ??= $this->spending($members->keys()->all(), $from, $to);
            $byUser = $spending["$from|$to"][$category->id] ?? [];

            $out[] = [
                'category_id'    => $category->id,
                'category_name'  => $category->name,
                'category_icon'  => $category->icon,
                'category_color' => $category->color,
                'period'         => $period,
                'from'           => $from,
                'to'             => $to,
                ...$this->status((float) $budget->budget_limit, (float) $budget->budget_warning, (float) array_sum($byUser)),
                'users'          => $members->map(fn ($name, $id) => [
                    'user_id' => $id,
                    'name'    => $name,
                    'spent'   => (float) ($byUser[$id] ?? 0),
                ])->filter(fn ($u) => $u['spent'] > 0)->values()->all(),
            ];
        }

        return $out;
    }

    /** Current month's budgets, most urgent first. */
    public function getAllBudgetStatuses(int $familyId, ?string $monthStart = null): array
    {
        $statuses = array_map(function ($s) {
            unset($s['users']);
            return $s;
        }, $this->statuses($familyId, $monthStart));

        $order = ['exceeded' => 0, 'warning' => 1, 'ok' => 2];
        usort($statuses, fn ($a, $b) => [$order[$a['status']], $b['percentage']] <=> [$order[$b['status']], $a['percentage']]);

        return $statuses;
    }

    /**
     * Check budget alert after an expense — uses family-wide spending.
     * Returns null if no budget is set, or an alert array if threshold crossed.
     */
    public function checkBudgetAlert(int $familyId, int $categoryId): ?array
    {
        foreach ($this->getAllBudgetStatuses($familyId) as $s) {
            if ($s['category_id'] !== $categoryId || $s['status'] === 'ok') {
                continue;
            }

            return [
                'status'        => $s['status'],
                'category_name' => $s['category_name'],
                'spent'         => number_format($s['spent'], 2, '.', ''),
                'limit'         => number_format($s['limit'], 2, '.', ''),
                'remaining'     => number_format($s['remaining'], 2, '.', ''),
                'period'        => $s['period'],
            ];
        }

        return null;
    }

    private function status(float $limit, float $warning, float $spent): array
    {
        return [
            'limit'      => $limit,
            'warning'    => $warning,
            'spent'      => $spent,
            'remaining'  => max(0, $limit - $spent),
            'percentage' => $limit > 0 ? round(($spent / $limit) * 100, 2) : 0,
            'status'     => match (true) {
                $spent >= $limit                    => 'exceeded',
                $warning > 0 && $spent >= $warning  => 'warning',
                default                             => 'ok',
            },
        ];
    }

    /** @return array{0:string, 1:string} */
    private function range(string $period, array $month): array
    {
        if ($period === 'monthly') {
            return [$month['start']->toDateString(), $month['end']->toDateString()];
        }

        $day   = $month['is_current'] ? $this->cycles->now() : $month['end'];
        $start = $period === 'weekly' ? $day->copy()->startOfWeek(Carbon::MONDAY) : $day->copy()->startOfYear();
        $end   = match (true) {
            ! $month['is_current'] => $day,
            $period === 'weekly'   => $day->copy()->endOfWeek(Carbon::SUNDAY),
            default                => $day->copy()->endOfYear(),
        };

        return [$start->toDateString(), $end->toDateString()];
    }

    /** Totals as [category_id => [user_id => amount]]. */
    private function spending(array $userIds, string $from, string $to): array
    {
        $out = [];
        Expense::select('category_id', 'user_id', DB::raw('SUM(amount) as total'))
            ->whereIn('user_id', $userIds)
            ->whereBetween('expense_date', [$from, $to])
            ->groupBy('category_id', 'user_id')
            ->get()
            ->each(function ($r) use (&$out) {
                $out[$r->category_id][$r->user_id] = (float) $r->total;
            });

        return $out;
    }
}
