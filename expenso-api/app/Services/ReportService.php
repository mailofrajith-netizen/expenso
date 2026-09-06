<?php

namespace App\Services;

use App\Models\Expense;
use Carbon\Carbon;

class ReportService
{
    public function resolveDateRange(array $filters): array
    {
        $tz  = 'Asia/Kolkata';
        $now = Carbon::now($tz);

        if (!empty($filters['period'])) {
            return match ($filters['period']) {
                'daily'   => [$now->toDateString(), $now->toDateString()],
                'weekly'  => [$now->copy()->startOfWeek()->toDateString(), $now->copy()->endOfWeek()->toDateString()],
                'monthly' => [$now->copy()->startOfMonth()->toDateString(), $now->copy()->endOfMonth()->toDateString()],
            };
        }

        return [$filters['date_from'], $filters['date_to']];
    }

    public function getReport(int $userId, string $dateFrom, string $dateTo, array $filters, int $perPage = 15): array
    {
        $baseQuery = Expense::forUser($userId)
            ->whereBetween('expense_date', [$dateFrom, $dateTo]);

        if (!empty($filters['category_id'])) {
            $baseQuery->where('category_id', $filters['category_id']);
        }
        if (!empty($filters['payment_method'])) {
            $baseQuery->where('payment_method', $filters['payment_method']);
        }

        $totalAmount = (clone $baseQuery)->sum('amount');
        $totalCount  = (clone $baseQuery)->count();

        $days = max(1, Carbon::parse($dateFrom)->diffInDays(Carbon::parse($dateTo)) + 1);
        $averagePerDay = $totalCount > 0 ? $totalAmount / $days : 0;

        $categoryBreakdown = (clone $baseQuery)
            ->join('categories', 'expenses.category_id', '=', 'categories.id')
            ->selectRaw('categories.id as category_id, categories.name as category_name, SUM(expenses.amount) as total, COUNT(*) as count')
            ->groupBy('categories.id', 'categories.name')
            ->orderByDesc('total')
            ->get()
            ->map(fn ($r) => [
                'category_id'   => $r->category_id,
                'category_name' => $r->category_name,
                'total'         => number_format((float) $r->total, 2, '.', ''),
                'count'         => (int) $r->count,
                'percentage'    => $totalAmount > 0 ? round(($r->total / $totalAmount) * 100, 2) : 0,
            ]);

        $paymentBreakdown = (clone $baseQuery)
            ->selectRaw('payment_method, SUM(amount) as total, COUNT(*) as count')
            ->groupBy('payment_method')
            ->get()
            ->keyBy('payment_method')
            ->map(fn ($r) => [
                'total' => number_format((float) $r->total, 2, '.', ''),
                'count' => (int) $r->count,
            ]);

        $paymentBreakdownFull = [];
        foreach (['cash', 'upi', 'card', 'bank_transfer'] as $method) {
            $paymentBreakdownFull[$method] = $paymentBreakdown[$method] ?? ['total' => '0.00', 'count' => 0];
        }

        $paginator = (clone $baseQuery)
            ->with('category')
            ->orderByDesc('expense_date')
            ->orderByDesc('created_at')
            ->paginate($perPage);

        $expenses = $paginator->getCollection()->map(fn ($e) => [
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
            'created_at'     => $e->created_at?->toISOString(),
        ]);

        return [
            'data' => [
                'summary' => [
                    'total_amount'   => number_format((float) $totalAmount, 2, '.', ''),
                    'total_count'    => $totalCount,
                    'date_from'      => $dateFrom,
                    'date_to'        => $dateTo,
                    'average_per_day' => number_format((float) $averagePerDay, 2, '.', ''),
                ],
                'breakdown_by_category'       => $categoryBreakdown,
                'breakdown_by_payment_method' => $paymentBreakdownFull,
                'expenses'                    => $expenses,
            ],
            'pagination' => [
                'current_page' => $paginator->currentPage(),
                'per_page'     => $paginator->perPage(),
                'total'        => $paginator->total(),
                'last_page'    => $paginator->lastPage(),
                'from'         => $paginator->firstItem(),
                'to'           => $paginator->lastItem(),
            ],
        ];
    }
}
