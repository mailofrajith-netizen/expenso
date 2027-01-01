<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\CategoryResource;
use App\Models\Category;
use App\Services\BudgetService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AdminBudgetController extends Controller
{
    use ApiResponse;

    public function __construct(private BudgetService $budgetService) {}

    /** GET /admin/budgets — family categories with their current budget and spending */
    public function index(Request $request): JsonResponse
    {
        $familyId   = $request->user()->family_id;
        $categories = Category::visibleTo($familyId)->orderBy('name')->get();
        $statuses   = collect($this->budgetService->statuses($familyId))->keyBy('category_id');
        $this->budgetService->attachCurrent($familyId, $categories);

        $data = $categories->map(fn ($cat) => [
            'id'             => $cat->id,
            'name'           => $cat->name,
            'icon'           => $cat->icon,
            'color'          => $cat->color,
            'is_active'      => $cat->is_active,
            'budget_limit'   => $cat->currentBudget?->budget_limit,
            'budget_warning' => $cat->currentBudget?->budget_warning,
            'budget_period'  => $cat->currentBudget?->budget_period,
            'spending'       => $statuses->has($cat->id)
                ? collect($statuses[$cat->id])->only(['spent', 'limit', 'remaining', 'percentage'])
                : null,
        ]);

        return $this->success($data, 'Category budgets retrieved successfully.');
    }

    /** POST /admin/budgets — set a budget from the current month onwards */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'category_id'    => ['required', 'integer'],
            'budget_limit'   => ['required', 'numeric', 'min:0.01', 'max:99999999.99'],
            'budget_warning' => ['required', 'numeric', 'min:0', 'lt:budget_limit'],
            'budget_period'  => ['required', Rule::in(['weekly', 'monthly', 'yearly'])],
        ]);

        $familyId = $request->user()->family_id;
        $category = Category::visibleTo($familyId)->findOrFail($validated['category_id']);

        $category->currentBudget = $this->budgetService->setBudget(
            $familyId,
            $category->id,
            (float) $validated['budget_limit'],
            (float) $validated['budget_warning'],
            $validated['budget_period'],
        );

        return $this->success(new CategoryResource($category), 'Budget limit saved successfully.');
    }

    /** GET /admin/budgets/breakdown?month=Y-m-d — a month's budgets with per-user spending */
    public function userBreakdown(Request $request): JsonResponse
    {
        $request->validate(['month' => ['nullable', 'date_format:Y-m-d']]);

        $breakdown = array_map(function ($s) {
            $s['total_spent'] = $s['spent'];
            unset($s['spent']);
            return $s;
        }, $this->budgetService->statuses($request->user()->family_id, $request->input('month')));

        return $this->success($breakdown, 'Budget breakdown retrieved successfully.');
    }

    /** DELETE /admin/budgets/{category_id} — stop budgeting from the current month onwards */
    public function destroy(int $category_id, Request $request): JsonResponse
    {
        $familyId = $request->user()->family_id;
        $category = Category::visibleTo($familyId)->findOrFail($category_id);

        $this->budgetService->setBudget($familyId, $category->id, null);

        return $this->success(new CategoryResource($category), 'Budget limit removed successfully.');
    }
}
