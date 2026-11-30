<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Expense;
use App\Models\User;
use App\Services\MonthCycleService;
use App\Traits\ApiResponse;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminAnalyticsController extends Controller
{
    use ApiResponse;

    public function index(Request $request, MonthCycleService $cycles): JsonResponse
    {
        $tz       = 'Asia/Kolkata';
        $now      = Carbon::now($tz);
        $month    = (int) $request->get('month', $now->month);
        $year     = (int) $request->get('year', $now->year);
        $familyId = $request->user()->family_id;

        // No month asked for → the family's current month (its started cycle,
        // or the calendar month if none has been started).
        $useCycle = ! $request->filled('month') && ! $request->filled('year');
        $cycle    = $useCycle ? $cycles->current($familyId) : null;

        $periodStart = $cycle ? $cycle['start']->toDateString() : Carbon::create($year, $month, 1)->startOfMonth()->toDateString();
        $periodEnd   = $cycle ? $cycle['end']->toDateString()   : Carbon::create($year, $month, 1)->endOfMonth()->toDateString();

        $familyUserIds = User::forFamily($familyId)->pluck('id');

        $totals = Expense::whereIn('user_id', $familyUserIds)
            ->whereBetween('expense_date', [$periodStart, $periodEnd])
            ->selectRaw('SUM(amount) as total_amount, COUNT(*) as total_count')
            ->first();

        $totalUsers = User::forFamily($familyId)->count();

        $activeUsers = User::forFamily($familyId)
            ->whereHas('expenses', fn ($q) => $q->whereBetween('expense_date', [$periodStart, $periodEnd]))
            ->count();

        $topCategories = Expense::whereIn('user_id', $familyUserIds)
            ->whereBetween('expense_date', [$periodStart, $periodEnd])
            ->join('categories', 'expenses.category_id', '=', 'categories.id')
            ->selectRaw('categories.id as category_id, categories.name as category_name, SUM(expenses.amount) as total, COUNT(*) as count')
            ->groupBy('categories.id', 'categories.name')
            ->orderByDesc('total')
            ->limit(5)
            ->get()
            ->map(fn ($r) => [
                'category_id'   => $r->category_id,
                'category_name' => $r->category_name,
                'total'         => number_format((float) $r->total, 2, '.', ''),
                'count'         => (int) $r->count,
                'percentage'    => ($totals->total_amount ?? 0) > 0 ? round(($r->total / $totals->total_amount) * 100, 2) : 0,
            ]);

        $familyTotal = (float) ($totals->total_amount ?? 0);

        $topSpenders = Expense::whereIn('user_id', $familyUserIds)
            ->whereBetween('expense_date', [$periodStart, $periodEnd])
            ->join('users', 'expenses.user_id', '=', 'users.id')
            ->selectRaw('users.id as user_id, users.name, SUM(expenses.amount) as total, COUNT(*) as count')
            ->groupBy('users.id', 'users.name')
            ->orderByDesc('total')
            ->limit(5)
            ->get()
            ->map(function ($r) use ($periodStart, $periodEnd, $familyTotal) {
                // Top 3 categories for this user
                $topCats = Expense::where('user_id', $r->user_id)
                    ->whereBetween('expense_date', [$periodStart, $periodEnd])
                    ->join('categories', 'expenses.category_id', '=', 'categories.id')
                    ->selectRaw('categories.name as cat_name, categories.icon as cat_icon, categories.color as cat_color, SUM(expenses.amount) as cat_total')
                    ->groupBy('categories.id', 'categories.name', 'categories.icon', 'categories.color')
                    ->orderByDesc('cat_total')
                    ->limit(3)
                    ->get()
                    ->map(fn ($c) => [
                        'name'   => $c->cat_name,
                        'icon'   => $c->cat_icon,
                        'color'  => $c->cat_color,
                        'amount' => number_format((float) $c->cat_total, 2, '.', ''),
                    ])
                    ->values()
                    ->all();

                return [
                    'user_id'        => $r->user_id,
                    'name'           => $r->name,
                    'total'          => number_format((float) $r->total, 2, '.', ''),
                    'count'          => (int) $r->count,
                    'share_pct'      => $familyTotal > 0 ? round(($r->total / $familyTotal) * 100, 1) : 0,
                    'top_categories' => $topCats,
                ];
            });

        $dailyTrend = Expense::whereIn('user_id', $familyUserIds)
            ->whereBetween('expense_date', [$periodStart, $periodEnd])
            ->selectRaw('expense_date, SUM(amount) as total, COUNT(*) as count')
            ->groupBy('expense_date')
            ->orderBy('expense_date')
            ->get()
            ->keyBy(fn ($r) => $r->expense_date->format('Y-m-d'))
            ->map(fn ($r) => [
                'date'  => $r->expense_date->format('Y-m-d'),
                'total' => number_format((float) $r->total, 2, '.', ''),
                'count' => (int) $r->count,
            ]);

        $allDays = [];
        $cursor  = Carbon::parse($periodStart);
        $end     = Carbon::parse($periodEnd);
        while ($cursor->lte($end)) {
            $dateStr      = $cursor->toDateString();
            $allDays[]    = $dailyTrend[$dateStr] ?? ['date' => $dateStr, 'total' => '0.00', 'count' => 0];
            $cursor->addDay();
        }

        $paymentBreakdown = Expense::whereIn('user_id', $familyUserIds)->whereBetween('expense_date', [$periodStart, $periodEnd])
            ->selectRaw('payment_method, SUM(amount) as total, COUNT(*) as count')
            ->groupBy('payment_method')
            ->get()
            ->keyBy('payment_method');

        $paymentMethodBreakdown = [];
        foreach (['cash', 'upi', 'card', 'bank_transfer'] as $method) {
            $row = $paymentBreakdown[$method] ?? null;
            $paymentMethodBreakdown[$method] = [
                'total' => number_format((float) ($row?->total ?? 0), 2, '.', ''),
                'count' => (int) ($row?->count ?? 0),
            ];
        }

        $label = $cycle ? $cycle['label'] : Carbon::create($year, $month, 1)->format('F Y');

        return $this->success([
            'period' => ['month' => $month, 'year' => $year, 'label' => $label],
            'totals' => [
                'total_expenses_amount'  => number_format((float) ($totals->total_amount ?? 0), 2, '.', ''),
                'total_expenses_count'   => (int) ($totals->total_count ?? 0),
                'total_users'            => $totalUsers,
                'active_users_this_month' => $activeUsers,
            ],
            'top_categories'              => $topCategories,
            'top_spenders'                => $topSpenders,
            'daily_trend'                 => $allDays,
            'payment_method_breakdown'    => $paymentMethodBreakdown,
        ], 'Analytics retrieved successfully.');
    }
}
