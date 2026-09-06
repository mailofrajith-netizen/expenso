<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\BudgetService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BudgetController extends Controller
{
    use ApiResponse;

    public function __construct(private BudgetService $budgetService) {}

    /**
     * GET /budgets — family-wide budget statuses (admin-set limits, family spending)
     */
    public function index(Request $request): JsonResponse
    {
        $statuses = $this->budgetService->getAllBudgetStatuses($request->user()->family_id);
        return $this->success($statuses, 'Budgets retrieved successfully.');
    }

    /**
     * GET /budgets/summary — same data for dashboard widget
     */
    public function summary(Request $request): JsonResponse
    {
        $statuses = $this->budgetService->getAllBudgetStatuses($request->user()->family_id);
        return $this->success($statuses, 'Budget summary retrieved successfully.');
    }
}
