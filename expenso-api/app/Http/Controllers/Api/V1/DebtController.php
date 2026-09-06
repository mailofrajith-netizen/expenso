<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Debt\StoreDebtRequest;
use App\Http\Requests\Debt\UpdateDebtRequest;
use App\Http\Resources\DebtResource;
use App\Models\Debt;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DebtController extends Controller
{
    use ApiResponse;

    public function index(Request $request): JsonResponse
    {
        $query = Debt::forUser($request->user()->id);

        if ($request->has('is_active')) {
            $query->where('is_active', filter_var($request->is_active, FILTER_VALIDATE_BOOLEAN));
        }

        $debts = $query->orderBy('created_at', 'desc')->get();

        return $this->success(
            DebtResource::collection($debts)->resolve(),
            'Debts retrieved successfully.'
        );
    }

    public function store(StoreDebtRequest $request): JsonResponse
    {
        $debt = Debt::create([
            'user_id'              => $request->user()->id,
            'family_id'            => $request->user()->family_id,
            'name'                 => $request->name,
            'lender'               => $request->lender,
            'total_amount'         => $request->monthly_emi * $request->total_emis,
            'monthly_emi'          => $request->monthly_emi,
            'total_emis'           => $request->total_emis,
            'paid_emis'            => $request->paid_emis ?? 0,
            'start_date'           => $request->start_date,
            'notes'                => $request->notes,
            'is_active'            => $request->boolean('is_active', true),
            'emi_debit_day'        => $request->emi_debit_day,
            'expense_category_id'  => $request->expense_category_id,
        ]);

        return $this->success(new DebtResource($debt), 'Debt created successfully.', 201);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $debt = Debt::forUser($request->user()->id)->find($id);

        if (! $debt) {
            return $this->error('Debt not found.', 404);
        }

        return $this->success(new DebtResource($debt), 'Debt retrieved successfully.');
    }

    public function update(UpdateDebtRequest $request, int $id): JsonResponse
    {
        $debt = Debt::forUser($request->user()->id)->find($id);

        if (! $debt) {
            return $this->error('Debt not found.', 404);
        }

        $debt->fill($request->only([
            'name', 'lender', 'monthly_emi', 'total_emis',
            'paid_emis', 'start_date', 'notes', 'is_active',
            'emi_debit_day', 'expense_category_id',
        ]));

        // Recalculate total_amount whenever EMI or EMI count changes
        $debt->total_amount = $debt->monthly_emi * $debt->total_emis;
        $debt->save();

        return $this->success(new DebtResource($debt), 'Debt updated successfully.');
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $debt = Debt::forUser($request->user()->id)->find($id);

        if (! $debt) {
            return $this->error('Debt not found.', 404);
        }

        $debt->delete();

        return $this->success(null, 'Debt deleted successfully.');
    }

    public function payEmi(Request $request, int $id): JsonResponse
    {
        $debt = Debt::forUser($request->user()->id)->find($id);

        if (! $debt) {
            return $this->error('Debt not found.', 404);
        }

        if ($debt->paid_emis >= $debt->total_emis) {
            return $this->error('All EMIs are already paid for this debt.', 422);
        }

        $debt->paid_emis += 1;
        $debt->save();

        return $this->success(new DebtResource($debt), 'EMI payment recorded successfully.');
    }

    public function recordEmiPayment(Request $request, int $id): JsonResponse
    {
        $debt = Debt::forUser($request->user()->id)->find($id);

        if (! $debt) {
            return $this->error('Debt not found.', 404);
        }

        if ($debt->paid_emis >= $debt->total_emis) {
            return $this->error('All EMIs already paid.', 422);
        }

        // Create expense entry if category is set
        if ($debt->expense_category_id) {
            \App\Models\Expense::create([
                'user_id'        => $request->user()->id,
                'category_id'    => $debt->expense_category_id,
                'amount'         => $debt->monthly_emi,
                'notes'          => $debt->name . ' — EMI payment',
                'payment_method' => 'bank_transfer',
                'expense_date'   => now()->toDateString(),
            ]);
        }

        $debt->paid_emis++;
        $debt->last_emi_recorded_date = now()->toDateString();
        $debt->total_amount           = $debt->monthly_emi * $debt->total_emis;
        $debt->save();

        return $this->success(new DebtResource($debt), 'EMI recorded and expense logged successfully.');
    }

    public function emiAlerts(Request $request): JsonResponse
    {
        $debts = Debt::forUser($request->user()->id)
            ->where('is_active', true)
            ->whereNotNull('emi_debit_day')
            ->where('paid_emis', '<', DB::raw('total_emis'))
            ->get()
            ->map(fn ($d) => [
                'id'                     => $d->id,
                'name'                   => $d->name,
                'monthly_emi'            => number_format((float) $d->monthly_emi, 2, '.', ''),
                'emi_debit_day'          => $d->emi_debit_day,
                'remaining_emis'         => $d->total_emis - $d->paid_emis,
                'last_emi_recorded_date' => $d->last_emi_recorded_date?->toDateString(),
            ]);

        return $this->success($debts, 'EMI alerts retrieved.');
    }
}
