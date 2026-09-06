<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Income;
use App\Models\User;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminIncomeController extends Controller
{
    use ApiResponse;

    public function index(Request $request): JsonResponse
    {
        $familyUserIds = User::forFamily($request->user()->family_id)->pluck('id');
        $query = Income::with('user')->whereIn('user_id', $familyUserIds);

        if ($request->filled('user_id')) {
            $query->where('user_id', $request->user_id);
        }
        if ($request->filled('income_type')) {
            $query->where('income_type', $request->income_type);
        }
        if ($request->filled('date_from')) {
            $query->where('income_date', '>=', $request->date_from);
        }
        if ($request->filled('date_to')) {
            $query->where('income_date', '<=', $request->date_to);
        }
        if ($request->filled('search')) {
            $query->where('source', 'like', '%' . $request->search . '%');
        }

        $perPage   = min((int) $request->get('per_page', 15), 100);
        $paginator = $query->orderByDesc('income_date')->paginate($perPage);

        $data = $paginator->getCollection()->map(fn ($i) => [
            'id'           => $i->id,
            'user'         => [
                'id'    => $i->user->id,
                'name'  => $i->user->name,
                'email' => $i->user->email,
            ],
            'source'       => $i->source,
            'income_type'  => $i->income_type->value,
            'amount'       => number_format((float) $i->amount, 2, '.', ''),
            'notes'        => $i->notes,
            'income_date'  => $i->income_date->format('Y-m-d'),
            'is_recurring' => $i->is_recurring,
        ]);

        return $this->success($data, 'All income retrieved successfully.', 200, [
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
