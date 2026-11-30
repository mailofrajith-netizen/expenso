<?php

namespace App\Services;

use App\Models\Category;
use App\Models\Expense;
use App\Models\User;
use Carbon\Carbon;

class BudgetService
{
    public function __construct(private MonthCycleService $cycles) {}

    /**
     * Date range for a budget period. 'monthly' follows the family's month
     * cycle when one has been started (see MonthCycleService).
     */
    public function getPeriodRange(string $period, ?int $familyId = null): array
    {
        $now = $this->cycles->now();

        return match ($period) {
            'weekly' => [
                $now->copy()->startOfWeek(Carbon::MONDAY)->toDateString(),
                $now->copy()->endOfWeek(Carbon::SUNDAY)->toDateString(),
            ],
            'yearly' => [
                $now->copy()->startOfYear()->toDateString(),
                $now->copy()->endOfYear()->toDateString(),
            ],
            default => (function () use ($familyId) {
                $c = $this->cycles->current($familyId);
                return [$c['start']->toDateString(), $c['end']->toDateString()];
            })(),
        };
    }

    /**
     * Sum all expenses for a category across the entire family in the current period.
     */
    public function getSpendingForFamily(int $familyId, int $categoryId, string $period): float
    {
        [$from, $to] = $this->getPeriodRange($period, $familyId);

        $familyUserIds = User::forFamily($familyId)->pluck('id');

        return (float) Expense::whereIn('user_id', $familyUserIds)
            ->where('category_id', $categoryId)
            ->whereBetween('expense_date', [$from, $to])
            ->sum('amount');
    }

    /**
     * Check budget alert after an expense — uses family-wide spending.
     * Returns null if no admin budget set, or an alert array if threshold crossed.
     */
    public function checkBudgetAlert(int $familyId, int $categoryId): ?array
    {
        $category = Category::find($categoryId);

        if (!$category || $category->budget_limit === null) {
            return null;
        }

        $period    = $category->budget_period ?? 'monthly';
        $spent     = $this->getSpendingForFamily($familyId, $categoryId, $period);
        $limit     = (float) $category->budget_limit;
        $warning   = (float) ($category->budget_warning ?? 0);
        $remaining = max(0, $limit - $spent);

        if ($spent >= $limit) {
            return [
                'status'        => 'exceeded',
                'category_name' => $category->name,
                'spent'         => number_format($spent, 2, '.', ''),
                'limit'         => number_format($limit, 2, '.', ''),
                'remaining'     => number_format($remaining, 2, '.', ''),
                'period'        => $period,
            ];
        }

        if ($warning > 0 && $spent >= $warning) {
            return [
                'status'        => 'warning',
                'category_name' => $category->name,
                'spent'         => number_format($spent, 2, '.', ''),
                'limit'         => number_format($limit, 2, '.', ''),
                'remaining'     => number_format($remaining, 2, '.', ''),
                'period'        => $period,
            ];
        }

        return null;
    }

    /**
     * Get all budget statuses for the whole family — admin-set limits only.
     * Used by dashboard widget and budgets page for all roles.
     */
    public function getAllBudgetStatuses(int $familyId): array
    {
        // Categories with an admin-set budget limit, scoped to this family or global
        $categories = Category::where(function ($q) use ($familyId) {
            $q->where('family_id', $familyId)->orWhereNull('family_id');
        })
            ->whereNotNull('budget_limit')
            ->where('is_active', true)
            ->orderBy('name')
            ->get();

        $statuses = [];

        foreach ($categories as $category) {
            $period    = $category->budget_period ?? 'monthly';
            $spent     = $this->getSpendingForFamily($familyId, $category->id, $period);
            $limit     = (float) $category->budget_limit;
            $warning   = (float) ($category->budget_warning ?? 0);
            $remaining = max(0, $limit - $spent);
            $percentage = $limit > 0 ? round(($spent / $limit) * 100, 2) : 0;

            if ($spent >= $limit) {
                $status = 'exceeded';
            } elseif ($warning > 0 && $spent >= $warning) {
                $status = 'warning';
            } else {
                $status = 'ok';
            }

            $statuses[] = [
                'category_id'    => $category->id,
                'category_name'  => $category->name,
                'category_icon'  => $category->icon,
                'category_color' => $category->color,
                'period'         => $period,
                'limit'          => $limit,
                'warning'        => $warning,
                'spent'          => $spent,
                'remaining'      => $remaining,
                'percentage'     => $percentage,
                'status'         => $status,
            ];
        }

        // Sort: exceeded first, then warning, then ok. Within each group by percentage desc.
        usort($statuses, function ($a, $b) {
            $order = ['exceeded' => 0, 'warning' => 1, 'ok' => 2];
            $cmp   = $order[$a['status']] <=> $order[$b['status']];
            return $cmp !== 0 ? $cmp : $b['percentage'] <=> $a['percentage'];
        });

        return $statuses;
    }
}
