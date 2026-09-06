<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Income\IncomeFilterRequest;
use App\Http\Requests\Income\StoreIncomeRequest;
use App\Http\Requests\Income\UpdateIncomeRequest;
use App\Http\Resources\IncomeResource;
use App\Models\Income;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class IncomeController extends Controller
{
    use ApiResponse;

    public function index(IncomeFilterRequest $request): JsonResponse
    {
        $query = Income::forUser($request->user()->id);

        if ($request->filled('date_from')) {
            $query->where('income_date', '>=', $request->date_from);
        }
        if ($request->filled('date_to')) {
            $query->where('income_date', '<=', $request->date_to);
        }
        if ($request->filled('income_type')) {
            $query->where('income_type', $request->income_type);
        }
        if ($request->filled('search')) {
            $query->where('source', 'like', '%' . $request->search . '%');
        }

        $query->orderBy('income_date', 'desc');

        $perPage   = min((int) $request->get('per_page', 15), 100);
        $paginator = $query->paginate($perPage);

        return $this->success(
            IncomeResource::collection($paginator)->resolve(),
            'Incomes retrieved successfully.',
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

    public function store(StoreIncomeRequest $request): JsonResponse
    {
        $income = Income::create([
            'user_id'      => $request->user()->id,
            'family_id'    => $request->user()->family_id,
            'amount'       => $request->amount,
            'source'       => $request->source,
            'income_type'  => $request->income_type,
            'notes'        => $request->notes,
            'income_date'  => $request->income_date,
            'is_recurring' => $request->boolean('is_recurring', false),
        ]);

        return $this->success(new IncomeResource($income), 'Income created successfully.', 201);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $income = Income::forUser($request->user()->id)->find($id);

        if (!$income) {
            return $this->error('Income not found.', 404);
        }

        return $this->success(new IncomeResource($income), 'Income retrieved successfully.');
    }

    public function update(UpdateIncomeRequest $request, int $id): JsonResponse
    {
        $income = Income::forUser($request->user()->id)->find($id);

        if (!$income) {
            return $this->error('Income not found.', 404);
        }

        $income->fill($request->only(['source', 'amount', 'income_type', 'notes', 'income_date', 'is_recurring']));
        $income->save();

        return $this->success(new IncomeResource($income), 'Income updated successfully.');
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $income = Income::forUser($request->user()->id)->find($id);

        if (!$income) {
            return $this->error('Income not found.', 404);
        }

        $income->delete();

        return $this->success(null, 'Income deleted successfully.');
    }
}
