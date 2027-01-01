<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Expense;
use App\Models\Income;
use App\Models\User;
use App\Services\MonthCycleService;
use App\Traits\ApiResponse;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminUserController extends Controller
{
    use ApiResponse;

    public function destroy(int $id, \Illuminate\Http\Request $request): JsonResponse
    {
        $admin  = $request->user();
        $user   = User::forFamily($admin->family_id)->findOrFail($id);

        if ($user->id === $admin->id) {
            return $this->error('You cannot delete your own account.', 403);
        }

        $user->tokens()->delete();
        $user->expenses()->withTrashed()->forceDelete();
        $user->delete();

        return $this->success(null, 'User and all associated data have been permanently deleted.');
    }

    public function toggle(int $id, \Illuminate\Http\Request $request): JsonResponse
    {
        $user = User::forFamily($request->user()->family_id)->findOrFail($id);
        $user->is_active = !$user->is_active;
        $user->save();

        if (!$user->is_active) {
            $user->tokens()->delete();
        }

        return $this->success([
            'id'        => $user->id,
            'name'      => $user->name,
            'email'     => $user->email,
            'role'      => $user->role->value,
            'is_active' => $user->is_active,
        ], $user->is_active ? 'User activated.' : 'User deactivated.');
    }

    public function monthlySummary(Request $request, MonthCycleService $cycles): JsonResponse
    {
        $familyId   = $request->user()->family_id;
        $tz         = 'Asia/Kolkata';
        $now        = Carbon::now($tz);
        $cycle      = $cycles->current($familyId, $now);
        $monthStart = $cycle['start']->toDateString();
        $monthEnd   = $cycle['end']->toDateString();

        $users   = User::forFamily($familyId)->get();
        $summary = $users->map(function ($user) use ($monthStart, $monthEnd) {
            $monthExpenses = (float) Expense::where('user_id', $user->id)
                ->whereBetween('expense_date', [$monthStart, $monthEnd])
                ->sum('amount');

            $monthIncome = (float) Income::where('user_id', $user->id)
                ->whereBetween('income_date', [$monthStart, $monthEnd])
                ->sum('amount');

            $topCategories = Expense::where('user_id', $user->id)
                ->whereBetween('expense_date', [$monthStart, $monthEnd])
                ->join('categories', 'expenses.category_id', '=', 'categories.id')
                ->selectRaw('categories.name as category_name, categories.color, SUM(expenses.amount) as total')
                ->groupBy('categories.name', 'categories.color')
                ->orderByDesc('total')
                ->limit(3)
                ->get()
                ->map(fn ($c) => [
                    'name'  => $c->category_name,
                    'color' => $c->color ?? '#1a73e8',
                    'total' => number_format((float) $c->total, 2, '.', ''),
                ]);

            return [
                'id'             => $user->id,
                'name'           => $user->name,
                'email'          => $user->email,
                'role'           => $user->role->value,
                'is_active'      => $user->is_active,
                'month_expenses' => number_format($monthExpenses, 2, '.', ''),
                'month_income'   => number_format($monthIncome, 2, '.', ''),
                'month_balance'  => number_format($monthIncome - $monthExpenses, 2, '.', ''),
                'top_categories' => $topCategories->values()->all(),
            ];
        });

        return $this->success($summary, 'User monthly summary retrieved successfully.');
    }

    public function index(Request $request): JsonResponse
    {
        $familyId = $request->user()->family_id;

        $query = User::forFamily($familyId)
            ->withCount('expenses as expense_count')
            ->withSum('expenses as total_spent', 'amount');

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(fn ($q) => $q->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%"));
        }
        if ($request->filled('role')) {
            $query->where('role', $request->role);
        }
        if ($request->has('is_active')) {
            $query->where('is_active', filter_var($request->is_active, FILTER_VALIDATE_BOOLEAN));
        }

        $users = $query->orderBy('created_at', 'desc')->get();

        $data = $users->map(fn ($u) => [
            'id'            => $u->id,
            'name'          => $u->name,
            'email'         => $u->email,
            'role'          => $u->role->value,
            'is_active'     => $u->is_active,
            'expense_count' => (int) $u->expense_count,
            'total_spent'   => number_format((float) ($u->total_spent ?? 0), 2, '.', ''),
            'created_at'    => $u->created_at?->toISOString(),
        ]);

        return $this->success($data, 'Users retrieved successfully.');
    }
}
