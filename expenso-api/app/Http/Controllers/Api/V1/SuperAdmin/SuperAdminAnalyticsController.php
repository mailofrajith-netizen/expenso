<?php

namespace App\Http\Controllers\Api\V1\SuperAdmin;

use App\Http\Controllers\Controller;
use App\Models\Expense;
use App\Models\Family;
use App\Models\User;
use App\Traits\ApiResponse;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;

class SuperAdminAnalyticsController extends Controller
{
    use ApiResponse;

    public function index(): JsonResponse
    {
        $tz         = 'Asia/Kolkata';
        $now        = Carbon::now($tz);
        $monthStart = $now->copy()->startOfMonth()->toDateString();
        $monthEnd   = $now->copy()->endOfMonth()->toDateString();

        $totalFamilies  = Family::count();
        $pendingCount   = Family::where('status', 'pending')->count();
        $approvedCount  = Family::where('status', 'approved')->count();
        $rejectedCount  = Family::where('status', 'rejected')->count();

        $totalUsers     = User::whereNotNull('family_id')->count();
        $totalExpenses  = Expense::sum('amount');
        $monthExpenses  = Expense::whereBetween('expense_date', [$monthStart, $monthEnd])->sum('amount');

        $topFamilies = Family::where('status', 'approved')
            ->withCount('members')
            ->withSum(['members as total_spent' => function ($q) use ($monthStart, $monthEnd) {
                $q->join('expenses', 'users.id', '=', 'expenses.user_id')
                    ->whereBetween('expenses.expense_date', [$monthStart, $monthEnd])
                    ->whereNull('expenses.deleted_at');
            }], 'expenses.amount')
            ->orderByDesc('total_spent')
            ->limit(10)
            ->get()
            ->map(fn ($f) => [
                'id'           => $f->id,
                'name'         => $f->name,
                'member_count' => $f->members_count,
                'total_spent'  => number_format((float) ($f->total_spent ?? 0), 2, '.', ''),
            ]);

        $recentPending = Family::where('status', 'pending')
            ->with('admin:id,name,email,family_id')
            ->orderBy('created_at', 'desc')
            ->limit(5)
            ->get()
            ->map(fn ($f) => [
                'id'         => $f->id,
                'name'       => $f->name,
                'admin'      => $f->admin ? ['name' => $f->admin->name, 'email' => $f->admin->email] : null,
                'created_at' => $f->created_at?->toISOString(),
            ]);

        return $this->success([
            'families' => [
                'total'    => $totalFamilies,
                'pending'  => $pendingCount,
                'approved' => $approvedCount,
                'rejected' => $rejectedCount,
            ],
            'total_users'           => $totalUsers,
            'total_expenses_amount' => number_format((float) $totalExpenses, 2, '.', ''),
            'month_expenses_amount' => number_format((float) $monthExpenses, 2, '.', ''),
            'top_families'          => $topFamilies,
            'recent_pending'        => $recentPending,
            'period'                => ['label' => $now->format('F Y')],
        ], 'Analytics retrieved successfully.');
    }
}
