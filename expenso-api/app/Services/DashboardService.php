<?php

namespace App\Services;

use App\Models\Expense;
use App\Models\Income;
use App\Models\Saving;
use App\Models\SavingCategory;
use App\Models\User;
use Carbon\Carbon;

class DashboardService
{
    public function __construct(
        private BudgetService $budgetService,
        private MonthCycleService $cycles,
    ) {}

    /**
     * The saving category a bare `type` belongs to.
     *
     * The two entry paths populate different columns:
     *   - regular savings  → saving_category_id set, type left at 'other'
     *     (SavingController::store does `type => $request->type ?? 'other'` and
     *      the web form only ever sends a category)
     *   - lumpsum savings  → type set, saving_category_id forced to null
     *
     * Without this map a lumpsum FD and an FD filed under the Fixed Deposit
     * category would appear as two separate slides for the same thing. Names
     * match the defaults in SavingCategorySeeder.
     */
    private const TYPE_TO_CATEGORY = [
        'fd'              => 'Fixed Deposit',
        'rd'              => 'Recurring Deposit',
        'savings_account' => 'Savings Account',
        'ppf'             => 'PPF',
        'mutual_fund'     => 'Mutual Fund',
        'gold_etf'        => 'Gold',
        'stocks'          => 'Stocks',
        'sip'             => 'SIP',
        'insurance'       => 'Insurance',
        'other'           => 'Other',
    ];

    /** Saving categories keyed by lowercased name, loaded once per request. */
    private ?\Illuminate\Support\Collection $savingCategoryLookup = null;

    /**
     * Per-category savings totals for the sliding Savings card.
     *
     * One entry per saving category that actually holds savings — nothing is
     * returned for a category nobody has used, and no category is hard-coded,
     * so a family's own categories appear here the moment they record against
     * one.
     *
     * For each: what has gone in this month, the all-time total invested, and
     * how many entries make it up.
     *
     * Lumpsum entries are left out, matching the headline savings figures,
     * which have always excluded them. A category whose entries are ALL lumpsum
     * therefore drops off the card entirely — it has nothing to report here.
     *
     * Recurring entries are worth amount × months active, matching how all-time
     * savings is calculated elsewhere in this service.
     *
     * Biggest holding first: on a card you swipe through, the largest is the
     * one worth seeing without swiping at all.
     */
    private function savingsBreakdown(\Illuminate\Support\Collection $savings, Carbon $now): array
    {
        $monthStart   = $now->copy()->startOfMonth();
        $monthEnd     = $now->copy()->endOfMonth();
        $currentMonth = $now->copy()->startOfMonth();

        $groups = [];

        foreach ($savings as $s) {
            // Lumpsums are not part of this card. Skipped before the group is
            // created, so a category made up entirely of lumpsums does not
            // appear as an empty slide.
            if ((bool) ($s->is_lumpsum ?? false)) {
                continue;
            }

            // The category when the entry has one; otherwise the category its
            // type belongs to, so a typed entry lands beside its own kind.
            $label = $s->savingCategory?->name
                ?? (self::TYPE_TO_CATEGORY[$this->savingTypeValue($s)] ?? 'Other');
            $label = trim((string) $label);
            if ($label === '') {
                $label = 'Other';
            }
            // Keyed by name rather than id so the two entry paths meet in one
            // slide, and so a family category never collides with another's.
            $key = mb_strtolower($label);

            if (! isset($groups[$key])) {
                $groups[$key] = [
                    'key'     => $key,
                    'label'   => $label,
                    'icon'    => $this->savingCategoryIcon($key),
                    'monthly' => 0.0,
                    'total'   => 0.0,
                    'count'   => 0,
                ];
            }

            $amount         = (float) $s->amount;
            $isRecurring    = (bool) ($s->is_recurring ?? false);
            $datedThisMonth = $s->date->betweenIncluded($monthStart, $monthEnd);
            $dayReached     = (int) $s->date->format('d') <= $now->day;

            if ($isRecurring) {
                // Contributes every month from its start date onwards.
                $groups[$key]['monthly'] += $amount * $this->cycles->recurringOccurrences($s->date, $monthStart, $countUntil);
                $monthsElapsed = (int) $s->date->copy()->startOfMonth()->diffInMonths($currentMonth);
                $monthsCount   = $dayReached ? $monthsElapsed + 1 : $monthsElapsed;
                $groups[$key]['total'] += $amount * max(0, $monthsCount);
            } else {
                // A one-off: counts once, in its own month.
                if ($datedThisMonth) {
                    $groups[$key]['monthly'] += $amount;
                }
                $groups[$key]['total'] += $amount;
            }

            $groups[$key]['count']++;
        }

        $groups = array_values($groups);

        usort($groups, function (array $a, array $b) {
            return $b['total'] <=> $a['total'] ?: strcmp($a['label'], $b['label']);
        });

        return array_map(fn (array $g) => [
            'key'     => $g['key'],
            'label'   => $g['label'],
            'icon'    => $g['icon'],
            'monthly' => number_format($g['monthly'], 2, '.', ''),
            'total'   => number_format($g['total'], 2, '.', ''),
            'count'   => $g['count'],
        ], $groups);
    }

    /**
     * The emoji a saving category carries, so each slide is recognisable at a
     * glance. Falls back to a generic one for a type with no matching category.
     */
    private function savingCategoryIcon(string $lowercasedName): string
    {
        if ($this->savingCategoryLookup === null) {
            $this->savingCategoryLookup = SavingCategory::all()
                ->keyBy(fn ($c) => mb_strtolower(trim($c->name)));
        }

        return $this->savingCategoryLookup->get($lowercasedName)?->icon ?: '💰';
    }

    /** The enum cast means type may be a SavingType or a raw string. */
    private function savingTypeValue($saving): string
    {
        $t = $saving->type;

        return $t instanceof \App\Enums\SavingType ? $t->value : (string) $t;
    }

    public function getDashboardData(int $userId, ?int $familyId = null): array
    {
        $now        = $this->cycles->now();
        // The family's current month — a manually started cycle, or the calendar month.
        $cycle      = $this->cycles->current($familyId, $now);
        $today      = $now->toDateString();
        $weekStart  = $now->copy()->startOfWeek()->toDateString();
        $weekEnd    = $now->copy()->endOfWeek()->toDateString();
        $monthStart = $cycle['start']->toDateString();
        $monthEnd   = $cycle['end']->toDateString();

        $todayTotal = Expense::forUser($userId)
            ->whereDate('expense_date', $today)
            ->sum('amount');

        $weekTotal = Expense::forUser($userId)
            ->whereBetween('expense_date', [$weekStart, $weekEnd])
            ->sum('amount');

        $monthTotal = Expense::forUser($userId)
            ->whereBetween('expense_date', [$monthStart, $monthEnd])
            ->sum('amount');

        $monthIncome = Income::forUser($userId)
            ->whereBetween('income_date', [$monthStart, $monthEnd])
            ->sum('amount');

        // Category totals — family-wide (all members combined)
        $familyUserIds  = $familyId ? User::forFamily($familyId)->pluck('id') : collect([$userId]);
        $familyMonthTotal = Expense::whereIn('user_id', $familyUserIds)
            ->whereBetween('expense_date', [$monthStart, $monthEnd])
            ->sum('amount');

        $categoryTotals = Expense::whereIn('user_id', $familyUserIds)
            ->whereBetween('expense_date', [$monthStart, $monthEnd])
            ->join('categories', 'expenses.category_id', '=', 'categories.id')
            ->selectRaw('categories.id as category_id, categories.name as category_name, categories.color as category_color, categories.icon as category_icon, SUM(expenses.amount) as total')
            ->groupBy('categories.id', 'categories.name', 'categories.color', 'categories.icon')
            ->orderByDesc('total')
            ->get()
            ->map(function ($row) use ($familyMonthTotal) {
                return [
                    'category_id'    => $row->category_id,
                    'category_name'  => $row->category_name,
                    'category_color' => $row->category_color ?: '#1a73e8',
                    'category_icon'  => $row->category_icon,
                    'total'          => number_format((float) $row->total, 2, '.', ''),
                    'percentage'     => $familyMonthTotal > 0 ? round(($row->total / $familyMonthTotal) * 100, 2) : 0,
                ];
            });

        $paymentTotals = Expense::forUser($userId)
            ->whereBetween('expense_date', [$monthStart, $monthEnd])
            ->selectRaw('payment_method, SUM(amount) as total')
            ->groupBy('payment_method')
            ->pluck('total', 'payment_method');

        $paymentMethodTotals = [
            'cash'          => number_format((float) ($paymentTotals['cash'] ?? 0), 2, '.', ''),
            'upi'           => number_format((float) ($paymentTotals['upi'] ?? 0), 2, '.', ''),
            'card'          => number_format((float) ($paymentTotals['card'] ?? 0), 2, '.', ''),
            'bank_transfer' => number_format((float) ($paymentTotals['bank_transfer'] ?? 0), 2, '.', ''),
        ];

        $recentExpenses = Expense::with('category')
            ->forUser($userId)
            ->orderByDesc('expense_date')
            ->orderByDesc('created_at')
            ->limit(5)
            ->get()
            ->map(fn ($e) => [
                'id'             => $e->id,
                'category'       => [
                    'id'    => $e->category->id,
                    'name'  => $e->category->name,
                    'icon'  => $e->category->icon,
                    'color' => $e->category->color,
                ],
                'amount'         => number_format((float) $e->amount, 2, '.', ''),
                'notes'          => $e->notes,
                'payment_method' => $e->payment_method->value,
                'expense_date'   => $e->expense_date->format('Y-m-d'),
            ]);

        $incomeByType = Income::forUser($userId)
            ->whereBetween('income_date', [$monthStart, $monthEnd])
            ->selectRaw('income_type, SUM(amount) as total, COUNT(*) as count')
            ->groupBy('income_type')
            ->get()
            ->map(fn ($r) => [
                'income_type' => $r->income_type,
                'total'       => number_format((float) $r->total, 2, '.', ''),
                'count'       => (int) $r->count,
            ]);

        // Last 6 months income, expense and savings trend (startOfMonth prevents Carbon month-end overflow)
        $monthlyTrend = [];
        for ($i = 5; $i >= 0; $i--) {
            $m       = $now->copy()->startOfMonth()->subMonths($i);
            $expense = Expense::forUser($userId)->whereYear('expense_date', $m->year)->whereMonth('expense_date', $m->month)->sum('amount');
            $income  = Income::forUser($userId)->whereYear('income_date', $m->year)->whereMonth('income_date', $m->month)->sum('amount');
            $savings = Saving::forUser($userId)->where('is_lumpsum', false)->whereYear('date', $m->year)->whereMonth('date', $m->month)->sum('amount');
            $monthlyTrend[] = [
                'month'   => $m->format('M Y'),
                'expense' => (float) number_format((float) $expense, 2, '.', ''),
                'income'  => (float) number_format((float) $income, 2, '.', ''),
                'savings' => (float) number_format((float) $savings, 2, '.', ''),
            ];
        }

        // All-time totals — per-user (individual net worth / savings)
        $allTimeIncome   = Income::forUser($userId)->sum('amount');
        $allTimeExpenses = Expense::forUser($userId)->sum('amount');

        // Budget statuses — family-wide, top 10 for dashboard widget (sorted: exceeded→warning→ok)
        $allBudgetStatuses = $familyId ? $this->budgetService->getAllBudgetStatuses($familyId) : [];
        $budgetStatuses    = array_slice($allBudgetStatuses, 0, 10);
        $budgetAlerts      = array_filter($allBudgetStatuses, fn ($b) => $b['status'] !== 'ok');

        // Savings to deduct from this month's balance:
        //   - non-recurring: dated within the current month (cycle)
        //   - recurring: each monthly occurrence that falls in the cycle up to today
        $countUntil   = $cycle['end']->copy()->min($now->copy()->startOfDay());
        $monthSavings = (float) Saving::forUser($userId)
            ->where('is_lumpsum', false)
            ->where('is_recurring', false)
            ->whereBetween('date', [$monthStart, $monthEnd])
            ->sum('amount');
        $monthSavings += (float) Saving::forUser($userId)
            ->where('is_lumpsum', false)
            ->where('is_recurring', true)
            ->where('date', '<=', $today)
            ->get()
            ->sum(fn ($s) => (float) $s->amount * $this->cycles->recurringOccurrences($s->date, $cycle['start'], $countUntil));

        // All-time savings: non-recurring entries summed + recurring entries × months active (lumpsum excluded)
        $nonRecurringSavingsAllTime = (float) Saving::forUser($userId)->where('is_lumpsum', false)->where('is_recurring', false)->sum('amount');
        $recurringSavingsList       = Saving::forUser($userId)->where('is_lumpsum', false)->where('is_recurring', true)->where('date', '<=', $today)->get();
        $recurringAllTimeTotal      = $recurringSavingsList->reduce(function (float $carry, $s) use ($now) {
            $startMonth   = $s->date->copy()->startOfMonth();
            $currentMonth = $now->copy()->startOfMonth();
            $monthsElapsed = (int) $startMonth->diffInMonths($currentMonth);
            $dayOfSaving   = (int) $s->date->format('d');
            $monthsCount   = $dayOfSaving <= $now->day ? $monthsElapsed + 1 : $monthsElapsed;
            return $carry + ((float) $s->amount * max(0, $monthsCount));
        }, 0.0);
        $allTimeSavings = $nonRecurringSavingsAllTime + $recurringAllTimeTotal;

        // Per-type breakdown for the sliding Savings card. Fetched once and
        // grouped in PHP rather than a query per type per scope.
        $savingsBreakdown       = $this->savingsBreakdown(Saving::with('savingCategory')->forUser($userId)->get(), $now, $cycle['start'], $cycle['end']);
        $familySavingsBreakdown = $familyId
            ? $this->savingsBreakdown(Saving::with('savingCategory')->whereIn('user_id', $familyUserIds)->get(), $now, $cycle['start'], $cycle['end'])
            : $savingsBreakdown;

        // Category spending trend — last 6 months (startOfMonth prevents Carbon month-end overflow)
        $months = [];
        for ($i = 5; $i >= 0; $i--) {
            $months[] = $now->copy()->startOfMonth()->subMonths($i);
        }

        $sixMonthsAgo    = $now->copy()->subMonths(5)->startOfMonth()->toDateString();
        $categorySpending = Expense::whereIn('user_id', $familyUserIds)
            ->where('expense_date', '>=', $sixMonthsAgo)
            ->join('categories', 'expenses.category_id', '=', 'categories.id')
            ->selectRaw('categories.id as cat_id, categories.name as cat_name, categories.color as cat_color, YEAR(expense_date) as yr, MONTH(expense_date) as mo, SUM(expenses.amount) as total')
            ->groupBy('categories.id', 'categories.name', 'categories.color', 'yr', 'mo')
            ->get();

        $categoryMap = [];
        foreach ($categorySpending as $row) {
            $key = $row->cat_id;
            if (! isset($categoryMap[$key])) {
                $categoryMap[$key] = [
                    'category_id'   => $row->cat_id,
                    'category_name' => $row->cat_name,
                    'color'         => $row->cat_color,
                    'data'          => [],
                ];
            }
            $categoryMap[$key]['data'][$row->yr . '-' . str_pad($row->mo, 2, '0', STR_PAD_LEFT)] = (float) $row->total;
        }

        $categoryTrend = [];
        foreach ($categoryMap as $cat) {
            $series = [];
            foreach ($months as $m) {
                $k        = $m->year . '-' . str_pad($m->month, 2, '0', STR_PAD_LEFT);
                $series[] = ['month' => $m->format('M Y'), 'total' => $cat['data'][$k] ?? 0.0];
            }
            $categoryTrend[] = [
                'category_id'   => $cat['category_id'],
                'category_name' => $cat['category_name'],
                'color'         => $cat['color'] ?: '#1a73e8',
                'data'          => $series,
            ];
        }

        // ── Family-wide aggregates (used by admin stat cards) ─────────────────
        $familyMonthIncome = $familyId
            ? (float) Income::whereIn('user_id', $familyUserIds)
                ->whereBetween('income_date', [$monthStart, $monthEnd])
                ->sum('amount')
            : (float) $monthIncome;

        $familyAllTimeIncome   = $familyId ? (float) Income::whereIn('user_id', $familyUserIds)->sum('amount') : (float) $allTimeIncome;
        $familyAllTimeExpenses = $familyId ? (float) Expense::whereIn('user_id', $familyUserIds)->sum('amount') : (float) $allTimeExpenses;
        $familyMonthSavings    = $familyId ? (float) Saving::whereIn('user_id', $familyUserIds)->where('is_lumpsum', false)->whereBetween('date', [$monthStart, $monthEnd])->sum('amount') : (float) $monthSavings;
        $familyAllTimeSavings  = $familyId ? (float) Saving::whereIn('user_id', $familyUserIds)->where('is_lumpsum', false)->sum('amount') : (float) $allTimeSavings;

        $familyNetWorth   = $familyAllTimeIncome - $familyAllTimeExpenses;
        $familyNetBalance = $familyMonthIncome - (float) $familyMonthTotal - $familyMonthSavings;

        // Family equivalent of monthly_balance, so the admin dashboard's Monthly
        // Balance card reports the same shape of figure as the user dashboard's.
        $familyMonthlyBalance = $familyMonthIncome
            - (float) $familyMonthTotal
            - $familyMonthSavings;
        // ──────────────────────────────────────────────────────────────────────

        // ── Financial Health Alerts ────────────────────────────────────────────
        $incomeUsedPct = $familyMonthIncome > 0
            ? round((float) $familyMonthTotal / $familyMonthIncome * 100, 2)
            : 0;

        // Remaining budget requirements = sum of max(0, limit - spent) across all budgeted categories
        $remainingBudgetRequirements = (float) array_sum(array_column(
            array_map(fn ($b) => ['remaining' => $b['remaining']], $allBudgetStatuses),
            'remaining'
        ));

        $remainingBalance = $familyMonthIncome - (float) $familyMonthTotal;
        // Was "remaining budget + EMIs due within 7 days" until debts were
        // removed from the product; the budget requirement is what is left.
        $safetyThreshold  = $remainingBudgetRequirements;

        $financialHealth = [
            'income_used_pct'        => $incomeUsedPct,
            'income_alert'           => $incomeUsedPct >= 95,
            'networth_alert'         => $safetyThreshold > 0 && $remainingBalance < $safetyThreshold,
            'remaining_balance'      => number_format($remainingBalance, 2, '.', ''),
            'remaining_budget'       => number_format($remainingBudgetRequirements, 2, '.', ''),
            'safety_threshold'       => number_format($safetyThreshold, 2, '.', ''),
            'family_net_worth'       => number_format($familyNetWorth, 2, '.', ''),
            'total_budget_sum'       => number_format((float) array_sum(array_column($allBudgetStatuses, 'limit')), 2, '.', ''),
        ];
        // ───────────────────────────────────────────────────────────────────────

        return [
            'today_total'           => number_format((float) $todayTotal, 2, '.', ''),
            'this_week_total'       => number_format((float) $weekTotal, 2, '.', ''),
            'this_month_total'      => number_format((float) $monthTotal, 2, '.', ''),
            'family_month_total'    => number_format((float) $familyMonthTotal, 2, '.', ''),
            'this_month_income'     => number_format((float) $monthIncome, 2, '.', ''),
            'net_balance'           => number_format((float) ($monthIncome - $monthTotal - $monthSavings), 2, '.', ''),
            // Monthly Balance card: income minus everything that has actually left
            // the account so far this month — expenses and savings. It also
            // subtracted debited EMIs until debts were removed from the product.
            'monthly_balance'       => number_format((float) ($monthIncome - $monthTotal - $monthSavings), 2, '.', ''),
            'all_time_income'       => number_format((float) $allTimeIncome, 2, '.', ''),
            'all_time_expenses'     => number_format((float) $allTimeExpenses, 2, '.', ''),
            'all_time_balance'      => number_format((float) ($allTimeIncome - $allTimeExpenses), 2, '.', ''),
            'budget_statuses'       => $budgetStatuses,
            'budget_alerts_count'   => count($budgetAlerts),
            'category_totals'       => $categoryTotals,
            'payment_method_totals' => $paymentMethodTotals,
            'recent_expenses'       => $recentExpenses,
            'income_by_type'        => $incomeByType,
            'monthly_trend'         => $monthlyTrend,
            'period'                => [
                'month'      => (int) $now->month,
                'year'       => (int) $now->year,
                'label'      => $cycle['label'],
                'start_date' => $monthStart,
                'end_date'   => $monthEnd,
                'is_custom'  => $cycle['is_custom'],
            ],
            'this_month_savings'    => number_format((float) $monthSavings, 2, '.', ''),
            'all_time_savings'      => number_format((float) $allTimeSavings, 2, '.', ''),
            'savings_breakdown'        => $savingsBreakdown,
            'family_savings_breakdown' => $familySavingsBreakdown,
            'category_trend'        => $categoryTrend,
            // Family-wide totals for admin stat cards
            'family_month_income'      => number_format($familyMonthIncome, 2, '.', ''),
            'family_net_balance'       => number_format($familyNetBalance, 2, '.', ''),
            'family_monthly_balance'   => number_format($familyMonthlyBalance, 2, '.', ''),
            'family_net_worth'         => number_format($familyNetWorth, 2, '.', ''),
            'family_month_savings'     => number_format($familyMonthSavings, 2, '.', ''),
            'family_all_time_savings'  => number_format($familyAllTimeSavings, 2, '.', ''),
            'financial_health'      => $financialHealth,
        ];
    }
}
