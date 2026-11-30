<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\CategoryResource;
use App\Models\Category;
use App\Models\Expense;
use App\Models\User;
use App\Services\BudgetService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class AdminBudgetController extends Controller
{
    use ApiResponse;

    public function __construct(private BudgetService $budgetService) {}

    /**
     * GET /admin/budgets — family categories with budget config + current family spending
     */
    public function index(Request $request): JsonResponse
    {
        $familyId = $request->user()->family_id;

        $categories = Category::where(function ($q) use ($familyId) {
            $q->where('family_id', $familyId)->orWhereNull('family_id');
        })->orderBy('name')->get();

        // Attach current family spending to each category that has a budget set
        $data = $categories->map(function ($cat) use ($familyId) {
            $spending = null;
            if ($cat->budget_limit !== null) {
                $period  = $cat->budget_period ?? 'monthly';
                $spent   = $this->budgetService->getSpendingForFamily($familyId, $cat->id, $period);
                $limit   = (float) $cat->budget_limit;
                $spending = [
                    'spent'      => $spent,
                    'limit'      => $limit,
                    'remaining'  => max(0, $limit - $spent),
                    'percentage' => $limit > 0 ? round(($spent / $limit) * 100, 2) : 0,
                ];
            }

            return [
                'id'             => $cat->id,
                'name'           => $cat->name,
                'icon'           => $cat->icon,
                'color'          => $cat->color,
                'is_active'      => $cat->is_active,
                'budget_limit'   => $cat->budget_limit,
                'budget_warning' => $cat->budget_warning,
                'budget_period'  => $cat->budget_period,
                'spending'       => $spending,
            ];
        });

        return $this->success($data, 'Category budgets retrieved successfully.');
    }

    /**
     * POST /admin/budgets — set/update budget limit for a family category
     */
    public function store(Request $request): JsonResponse
    {
        $familyId = $request->user()->family_id;

        $validated = $request->validate([
            'category_id'    => ['required', 'integer', Rule::exists('categories', 'id')],
            'budget_limit'   => ['required', 'numeric', 'min:0.01'],
            'budget_warning' => ['required', 'numeric', 'min:0', 'lt:budget_limit'],
            'budget_period'  => ['required', Rule::in(['weekly', 'monthly', 'yearly'])],
        ]);

        $category = Category::where(function ($q) use ($familyId) {
            $q->where('family_id', $familyId)->orWhereNull('family_id');
        })->findOrFail($validated['category_id']);

        $category->budget_limit   = $validated['budget_limit'];
        $category->budget_warning = $validated['budget_warning'];
        $category->budget_period  = $validated['budget_period'];
        $category->save();

        return $this->success(new CategoryResource($category), 'Budget limit saved successfully.');
    }

    /**
     * GET /admin/budgets/breakdown — per-category spending with per-user distribution
     */
    public function userBreakdown(Request $request): JsonResponse
    {
        $familyId    = $request->user()->family_id;
        $familyUsers = User::forFamily($familyId)->select('id', 'name')->get();

        $categories = Category::where(function ($q) use ($familyId) {
            $q->where('family_id', $familyId)->orWhereNull('family_id');
        })
        ->whereNotNull('budget_limit')
        ->where('is_active', true)
        ->orderBy('name')
        ->get();

        $breakdown = $categories->map(function ($cat) use ($familyId, $familyUsers) {
            $period       = $cat->budget_period ?? 'monthly';
            [$from, $to]  = $this->budgetService->getPeriodRange($period, $familyId);
            $limit        = (float) $cat->budget_limit;

            $userSpending = Expense::select('user_id', DB::raw('SUM(amount) as total'))
                ->whereIn('user_id', $familyUsers->pluck('id'))
                ->where('category_id', $cat->id)
                ->whereBetween('expense_date', [$from, $to])
                ->groupBy('user_id')
                ->pluck('total', 'user_id');

            $totalSpent = (float) $userSpending->sum();
            $remaining  = max(0, $limit - $totalSpent);
            $percentage = $limit > 0 ? round(($totalSpent / $limit) * 100, 2) : 0;

            if ($totalSpent >= $limit) {
                $status = 'exceeded';
            } elseif ($cat->budget_warning && $totalSpent >= (float) $cat->budget_warning) {
                $status = 'warning';
            } else {
                $status = 'ok';
            }

            $users = $familyUsers->map(fn($u) => [
                'user_id' => $u->id,
                'name'    => $u->name,
                'spent'   => (float) ($userSpending[$u->id] ?? 0),
            ])->filter(fn($u) => $u['spent'] > 0)->values();

            return [
                'category_id'    => $cat->id,
                'category_name'  => $cat->name,
                'category_icon'  => $cat->icon,
                'category_color' => $cat->color,
                'period'         => $period,
                'limit'          => $limit,
                'warning'        => (float) ($cat->budget_warning ?? 0),
                'total_spent'    => $totalSpent,
                'remaining'      => $remaining,
                'percentage'     => $percentage,
                'status'         => $status,
                'users'          => $users,
            ];
        });

        return $this->success($breakdown, 'Budget breakdown retrieved successfully.');
    }

    /**
     * DELETE /admin/budgets/{category_id} — remove budget from a category
     */
    public function destroy(int $category_id, Request $request): JsonResponse
    {
        $familyId = $request->user()->family_id;

        $category = Category::where(function ($q) use ($familyId) {
            $q->where('family_id', $familyId)->orWhereNull('family_id');
        })->findOrFail($category_id);

        $category->budget_limit   = null;
        $category->budget_warning = null;
        $category->budget_period  = null;
        $category->save();

        return $this->success(new CategoryResource($category), 'Budget limit removed successfully.');
    }
}
