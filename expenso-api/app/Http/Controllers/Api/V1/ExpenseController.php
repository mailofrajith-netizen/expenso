<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Expense\ExpenseFilterRequest;
use App\Http\Requests\Expense\StoreExpenseRequest;
use App\Http\Requests\Expense\UpdateExpenseRequest;
use App\Http\Resources\ExpenseResource;
use App\Models\Expense;
use App\Services\BudgetService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ExpenseController extends Controller
{
    use ApiResponse;

    public function __construct(private BudgetService $budgetService) {}

    public function index(ExpenseFilterRequest $request): JsonResponse
    {
        $query = Expense::with('category')
            ->forUser($request->user()->id);

        if ($request->filled('date_from')) {
            $query->where('expense_date', '>=', $request->date_from);
        }
        if ($request->filled('date_to')) {
            $query->where('expense_date', '<=', $request->date_to);
        }
        if ($request->filled('category_id')) {
            $query->where('category_id', $request->category_id);
        }
        if ($request->filled('payment_method')) {
            $query->where('payment_method', $request->payment_method);
        }
        if ($request->filled('search')) {
            $query->where('notes', 'like', '%' . $request->search . '%');
        }

        $sortBy  = $request->get('sort_by', 'expense_date');
        $sortDir = $request->get('sort_dir', 'desc');
        $query->orderBy($sortBy, $sortDir);

        $perPage   = min((int) $request->get('per_page', 15), 100);
        $paginator = $query->paginate($perPage);

        return $this->success(
            ExpenseResource::collection($paginator)->resolve(),
            'Expenses retrieved successfully.',
            200,
            ['pagination' => [
                'current_page' => $paginator->currentPage(),
                'per_page'     => $paginator->perPage(),
                'total'        => $paginator->total(),
                'last_page'    => $paginator->lastPage(),
                'from'         => $paginator->firstItem(),
                'to'           => $paginator->lastItem(),
            ]]
        );
    }

    public function store(StoreExpenseRequest $request): JsonResponse
    {
        $expense = Expense::create([
            'user_id'        => $request->user()->id,
            'family_id'      => $request->user()->family_id,
            'category_id'    => $request->category_id,
            'amount'         => $request->amount,
            'notes'          => $request->notes,
            'payment_method' => $request->payment_method,
            'expense_date'   => $request->expense_date,
        ]);

        $expense->load('category');

        $budgetAlert = $this->budgetService->checkBudgetAlert($request->user()->family_id, $expense->category_id);

        return $this->success([
            'expense'      => new ExpenseResource($expense),
            'budget_alert' => $budgetAlert,
        ], 'Expense created successfully.', 201);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $expense = Expense::with('category')
            ->forUser($request->user()->id)
            ->findOrFail($id);

        return $this->success(new ExpenseResource($expense), 'Expense retrieved successfully.');
    }

    public function update(UpdateExpenseRequest $request, int $id): JsonResponse
    {
        $expense = Expense::with('category')
            ->forUser($request->user()->id)
            ->find($id);

        if (!$expense) {
            return $this->error('Expense not found.', 404);
        }

        $expense->fill($request->only(['category_id', 'amount', 'notes', 'payment_method', 'expense_date']));
        $expense->save();
        $expense->load('category');

        $budgetAlert = $this->budgetService->checkBudgetAlert($request->user()->family_id, $expense->category_id);

        return $this->success([
            'expense'      => new ExpenseResource($expense),
            'budget_alert' => $budgetAlert,
        ], 'Expense updated successfully.');
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $expense = Expense::forUser($request->user()->id)->find($id);

        if (!$expense) {
            return $this->error('Expense not found.', 404);
        }

        $expense->delete();

        return $this->success(null, 'Expense deleted successfully.');
    }
}
