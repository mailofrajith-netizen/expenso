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
     * GET /budgets?month=Y-m-d — a month's budgets with family-wide spending.
     * `month` is a month's start date (see GET /month-cycles); default: current.
     */
    public function index(Request $request): JsonResponse
    {
        $request->validate(['month' => ['nullable', 'date_format:Y-m-d']]);

        $statuses = $this->budgetService->getAllBudgetStatuses($request->user()->family_id, $request->input('month'));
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
