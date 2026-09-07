<?php

namespace App\Services;

use App\Models\Debt;
use App\Models\Expense;
use App\Models\Income;
use App\Models\Saving;
use App\Models\User;
use Carbon\Carbon;

class DashboardService
{
    public function __construct(private BudgetService $budgetService) {}

    /**
     * Groups behind the dashboard Savings card, in slide order.
     *
     * Matched on EITHER the saving category name OR the type, because the two
     * entry paths populate different columns:
     *   - regular savings  → saving_category_id set, type left at 'other'
     *     (SavingController::store does `type => $request->type ?? 'other'` and
     *      the web form only ever sends a category)
     *   - lumpsum savings  → type set, saving_category_id forced to null
     * Matching one column alone would miss half the data.
     *
     * SIPs fold in mutual funds: a SIP *is* a way of buying them, and every
     * existing row predates the `sip` type, so excluding them would show ₹0 for
     * someone who has been recording SIPs all along.
     */
    private const SAVINGS_GROUPS = [
        'sip'       => [
            'types'      => ['sip', 'mutual_fund'],
            'categories' => ['sip', 'mutual fund'],
        ],
        'rd'        => [
            'types'      => ['rd'],
            'categories' => ['recurring deposit'],
        ],
        'fd'        => [
            'types'      => ['fd'],
            'categories' => ['fixed deposit'],
        ],
        'insurance' => [
            'types'      => ['insurance'],
            'categories' => ['insurance'],
        ],
    ];

    /**
     * Per-group savings totals for the sliding Savings card.
     *
     * For each group: what has gone in this month, the all-time total invested,
     * and how many entries make it up.
     *
     * Unlike the headline savings figures this DOES include lumpsum entries — an
     * FD is normally a single lumpsum, so a card that excluded them would report
     * ₹0 for the one group most likely to hold real money.
     *
     * Recurring entries are worth amount × months active, matching how all-time
     * savings is calculated elsewhere in this service.
     */
    private function savingsBreakdown(\Illuminate\Support\Collection $savings, Carbon $now): array
    {
        $monthStart  = $now->copy()->startOfMonth();
        $monthEnd    = $now->copy()->endOfMonth();
        $currentMonth = $now->copy()->startOfMonth();

        $out = [];

        foreach (self::SAVINGS_GROUPS as $key => $match) {
            $rows = $savings->filter(function ($s) use ($match) {
                if (in_array($this->savingTypeValue($s), $match['types'], true)) {
                    return true;
                }
                $category = $s->savingCategory?->name;

                return $category !== null
                    && in_array(strtolower(trim($category)), $match['categories'], true);
            });
            $monthly = 0.0;
            $total   = 0.0;

            foreach ($rows as $s) {
                $amount     = (float) $s->amount;
                $isLumpsum  = (bool) ($s->is_lumpsum ?? false);
                $isRecurring = (bool) ($s->is_recurring ?? false);
                $datedThisMonth = $s->date->betweenIncluded($monthStart, $monthEnd);
                $dayReached = (int) $s->date->format('d') <= $now->day;

                if ($isRecurring && ! $isLumpsum) {
                    // Contributes every month from its start date onwards.
                    if ($s->date->lte($now) && $dayReached) {
                        $monthly += $amount;
                    }
                    $monthsElapsed = (int) $s->date->copy()->startOfMonth()->diffInMonths($currentMonth);
                    $monthsCount   = $dayReached ? $monthsElapsed + 1 : $monthsElapsed;
                    $total        += $amount * max(0, $monthsCount);
                } else {
                    // One-off (including lumpsum): counts once, in its own month.
                    if ($datedThisMonth) {
                        $monthly += $amount;
                    }
                    $total += $amount;
                }
            }

            $out[$key] = [
                'monthly' => number_format($monthly, 2, '.', ''),
                'total'   => number_format($total, 2, '.', ''),
                'count'   => $rows->count(),
            ];
        }

        return $out;
    }

    /** The enum cast means type may be a SavingType or a raw string. */
    private function savingTypeValue($saving): string
    {
        $t = $saving->type;

        return $t instanceof \App\Enums\SavingType ? $t->value : (string) $t;
    }

    /**
     * EMI that has actually been debited so far this month ("till the moment"),
     * for the given collection of active debts.
     *
     * Mirrors how monthly savings treats recurring entries: an EMI counts once
     * its debit day has passed, not for the whole month.
     *
     * Counted exactly once. DebtController::recordEmiPayment() writes an Expense
     * row when the debt has expense_category_id set, so such an EMI is ALREADY
     * inside the month's expense total — counting it here too would double it. A
     * debt with no category produces no Expense, so it must be counted here.
     *
     * Debts with no emi_debit_day are skipped: without a debit day there is no
     * way to know whether the money has left the account yet.
     */
    private function emiDebitedThisMonth(\Illuminate\Support\Collection $debts, Carbon $now): float
    {
        return $debts->reduce(function (float $carry, $d) use ($now) {
            if ($d->emi_debit_day === null) {
                return $carry;
            }
            if ((int) $d->emi_debit_day > $now->day) {
                return $carry;
            }

            $recordedThisMonth = $d->last_emi_recorded_date !== null
                && $d->last_emi_recorded_date->month === $now->month
                && $d->last_emi_recorded_date->year  === $now->year;

            if ($recordedThisMonth && $d->expense_category_id !== null) {
                return $carry;
            }

            return $carry + (float) $d->monthly_emi;
        }, 0.0);
    }

    public function getDashboardData(int $userId, ?int $familyId = null): array
    {
        $tz         = 'Asia/Kolkata';
        $now        = Carbon::now($tz);
        $today      = $now->toDateString();
        $weekStart  = $now->copy()->startOfWeek()->toDateString();
        $weekEnd    = $now->copy()->endOfWeek()->toDateString();
        $monthStart = $now->copy()->startOfMonth()->toDateString();
        $monthEnd   = $now->copy()->endOfMonth()->toDateString();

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

        // Monthly savings to deduct from balance:
        //   - non-recurring: dated this month
        //   - recurring: started on or before today AND day-of-month has already passed this month
        $monthSavings = (float) Saving::forUser($userId)
            ->where('is_lumpsum', false)
            ->where(function ($q) use ($monthStart, $monthEnd, $today, $now) {
                $q->where(function ($q2) use ($monthStart, $monthEnd) {
                    $q2->where('is_recurring', false)->whereBetween('date', [$monthStart, $monthEnd]);
                })->orWhere(function ($q2) use ($today, $now) {
                    $q2->where('is_recurring', true)
                       ->where('date', '<=', $today)
                       ->whereRaw('DAY(`date`) <= ?', [$now->day]);
                });
            })
            ->sum('amount');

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
        $savingsBreakdown       = $this->savingsBreakdown(Saving::with('savingCategory')->forUser($userId)->get(), $now);
        $familySavingsBreakdown = $familyId
            ? $this->savingsBreakdown(Saving::with('savingCategory')->whereIn('user_id', $familyUserIds)->get(), $now)
            : $savingsBreakdown;

        // Debts
        $activeDebtRecords = Debt::forUser($userId)->where('is_active', true)->get();

        // Monthly EMI total = only debts whose EMI has NOT yet been recorded this month
        $monthlyEmiTotal = $activeDebtRecords->reduce(function (float $carry, $d) use ($now) {
            $alreadyPaidThisMonth = $d->last_emi_recorded_date !== null
                && $d->last_emi_recorded_date->month === $now->month
                && $d->last_emi_recorded_date->year  === $now->year;

            return $alreadyPaidThisMonth ? $carry : $carry + (float) $d->monthly_emi;
        }, 0.0);

        $monthEmiDebited = $this->emiDebitedThisMonth($activeDebtRecords, $now);

        $activeDebts = $activeDebtRecords->map(fn ($d) => [
            'id'                    => $d->id,
            'name'                  => $d->name,
            'lender'                => $d->lender,
            'monthly_emi'           => number_format((float) $d->monthly_emi, 2, '.', ''),
            'total_emis'            => $d->total_emis,
            'paid_emis'             => $d->paid_emis,
            'remaining_emis'        => $d->total_emis - $d->paid_emis,
            'remaining_amount'      => number_format((float) (($d->total_emis - $d->paid_emis) * $d->monthly_emi), 2, '.', ''),
            'completion_percentage' => $d->total_emis > 0 ? round(($d->paid_emis / $d->total_emis) * 100, 2) : 0,
            'start_date'            => $d->start_date->format('Y-m-d'),
            'notes'                 => $d->notes,
            'is_active'             => $d->is_active,
        ]);
        $totalDebt = $activeDebts->sum(fn ($d) => (float) $d['remaining_amount']);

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

        // Family pending EMI this month (all members' debts not yet recorded)
        $familyMonthlyEmi = $familyId
            ? Debt::where('family_id', $familyId)->where('is_active', true)->get()
                ->reduce(function (float $carry, $d) use ($now) {
                    $paid = $d->last_emi_recorded_date !== null
                        && $d->last_emi_recorded_date->month === $now->month
                        && $d->last_emi_recorded_date->year  === $now->year;
                    return $paid ? $carry : $carry + (float) $d->monthly_emi;
                }, 0.0)
            : $monthlyEmiTotal;

        $familyNetWorth   = $familyAllTimeIncome - $familyAllTimeExpenses;
        $familyNetBalance = $familyMonthIncome - (float) $familyMonthTotal - $familyMonthSavings;

        // Family equivalent of monthly_balance, so the admin dashboard's Monthly
        // Balance card reports the same shape of figure as the user dashboard's.
        $familyMonthEmiDebited = $familyId
            ? $this->emiDebitedThisMonth(
                Debt::where('family_id', $familyId)->where('is_active', true)->get(),
                $now
            )
            : $monthEmiDebited;

        $familyMonthlyBalance = $familyMonthIncome
            - (float) $familyMonthTotal
            - $familyMonthEmiDebited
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

        // Upcoming EMI within next 7 days not yet paid this month (requires emi_debit_day set)
        $upcomingEmiForAlert = $familyId
            ? (float) Debt::where('family_id', $familyId)->where('is_active', true)->get()
                ->filter(function ($d) use ($now) {
                    $paid = $d->last_emi_recorded_date !== null
                        && $d->last_emi_recorded_date->month === $now->month
                        && $d->last_emi_recorded_date->year  === $now->year;
                    if ($paid || $d->emi_debit_day === null) return false;
                    $dayDiff = $d->emi_debit_day - $now->day;
                    return $dayDiff >= 0 && $dayDiff <= 7;
                })
                ->sum('monthly_emi')
            : 0.0;

        $remainingBalance = $familyMonthIncome - (float) $familyMonthTotal;
        $safetyThreshold  = $remainingBudgetRequirements + $upcomingEmiForAlert;

        $financialHealth = [
            'income_used_pct'        => $incomeUsedPct,
            'income_alert'           => $incomeUsedPct >= 95,
            'networth_alert'         => $safetyThreshold > 0 && $remainingBalance < $safetyThreshold,
            'remaining_balance'      => number_format($remainingBalance, 2, '.', ''),
            'remaining_budget'       => number_format($remainingBudgetRequirements, 2, '.', ''),
            'upcoming_emi_total'     => number_format($upcomingEmiForAlert, 2, '.', ''),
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
            // the account so far this month — expenses, debited EMIs, savings.
            'monthly_balance'       => number_format((float) ($monthIncome - $monthTotal - $monthEmiDebited - $monthSavings), 2, '.', ''),
            'month_emi_debited'     => number_format($monthEmiDebited, 2, '.', ''),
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
                'month' => (int) $now->month,
                'year'  => (int) $now->year,
                'label' => $now->format('F Y'),
            ],
            'this_month_savings'    => number_format((float) $monthSavings, 2, '.', ''),
            'all_time_savings'      => number_format((float) $allTimeSavings, 2, '.', ''),
            'savings_breakdown'        => $savingsBreakdown,
            'family_savings_breakdown' => $familySavingsBreakdown,
            'active_debts'          => $activeDebts->values()->all(),
            'total_debt'            => number_format($totalDebt, 2, '.', ''),
            'monthly_emi_total'     => number_format($monthlyEmiTotal, 2, '.', ''),
            'category_trend'        => $categoryTrend,
            // Family-wide totals for admin stat cards
            'family_month_income'      => number_format($familyMonthIncome, 2, '.', ''),
            'family_net_balance'       => number_format($familyNetBalance, 2, '.', ''),
            'family_monthly_balance'   => number_format($familyMonthlyBalance, 2, '.', ''),
            'family_month_emi_debited' => number_format($familyMonthEmiDebited, 2, '.', ''),
            'family_net_worth'         => number_format($familyNetWorth, 2, '.', ''),
            'family_month_savings'     => number_format($familyMonthSavings, 2, '.', ''),
            'family_all_time_savings'  => number_format($familyAllTimeSavings, 2, '.', ''),
            'family_monthly_emi'       => number_format($familyMonthlyEmi, 2, '.', ''),
            'financial_health'      => $financialHealth,
        ];
    }
}
