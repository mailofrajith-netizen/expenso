<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Expense;
use App\Models\User;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminExpenseController extends Controller
{
    use ApiResponse;

    public function index(Request $request): JsonResponse
    {
        $familyUserIds = User::forFamily($request->user()->family_id)->pluck('id');
        $query = Expense::with(['category', 'user'])->whereIn('user_id', $familyUserIds);

        if ($request->filled('user_id')) {
            $query->where('user_id', $request->user_id);
        }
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

        $perPage = min((int) $request->get('per_page', 15), 100);
        $paginator = $query->orderByDesc('expense_date')->paginate($perPage);

        $data = $paginator->getCollection()->map(fn ($e) => [
            'id'             => $e->id,
            'user'           => [
                'id'    => $e->user->id,
                'name'  => $e->user->name,
                'email' => $e->user->email,
            ],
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

        return $this->success($data, 'All expenses retrieved successfully.', 200, [
            'pagination' => [
                'current_page' => $paginator->currentPage(),
                'per_page'     => $paginator->perPage(),
                'total'        => $paginator->total(),
                'last_page'    => $paginator->lastPage(),
                'from'         => $paginator->firstItem(),
                'to'           => $paginator->lastItem(),
            ],
        ]);
    }
}
