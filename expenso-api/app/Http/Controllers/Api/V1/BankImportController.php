<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\BankImport\CheckReferencesRequest;
use App\Http\Requests\BankImport\IgnoreTransactionRequest;
use App\Http\Requests\BankImport\ImportTransactionRequest;
use App\Http\Resources\ExpenseResource;
use App\Models\BankTransaction;
use App\Models\Expense;
use App\Services\BudgetService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

/**
 * Bank statement import.
 *
 * The PDF itself is read in the browser and never reaches this server — only
 * the transactions the user actually acts on are sent here. What this
 * controller owns is the memory of which statement lines have already been
 * dealt with, so overlapping statements do not offer the same line twice.
 */
class BankImportController extends Controller
{
    use ApiResponse;

    public function __construct(private BudgetService $budgetService) {}

    /**
     * Given the references parsed out of a freshly uploaded statement, say
     * which ones this user has already imported or ignored.
     */
    public function check(CheckReferencesRequest $request): JsonResponse
    {
        $known = BankTransaction::forUser($request->user()->id)
            ->where('bank', $request->input('bank', 'hdfc'))
            ->whereIn('reference', $request->references)
            ->pluck('status', 'reference');

        return $this->success(
            ['known' => $known],
            'Previously handled transactions retrieved successfully.'
        );
    }

    /**
     * Drop a transaction from the list for good. No expense is created and the
     * line will not come back on a later upload.
     */
    public function ignore(IgnoreTransactionRequest $request): JsonResponse
    {
        $user = $request->user();

        $existing = $this->findExisting($request->user()->id, $request->input('bank', 'hdfc'), $request->reference);

        // Already handled — most likely a double click, or the same statement
        // open in two tabs. Say so rather than overwriting: flipping an
        // already-imported row to "ignored" would strand the expense it created.
        if ($existing) {
            return $this->success(
                ['status' => $existing->status],
                $existing->status === 'imported'
                    ? 'This transaction was already added to your expenses.'
                    : 'This transaction was already ignored.'
            );
        }

        BankTransaction::create([
            'user_id'        => $user->id,
            'family_id'      => $user->family_id,
            'bank'           => $request->input('bank', 'hdfc'),
            'reference'      => $request->reference,
            'reference_kind' => $request->input('reference_kind', 'ref'),
            'txn_date'       => $request->txn_date,
            'description'    => $request->description,
            'amount'         => $request->amount,
            'direction'      => $request->direction,
            'status'         => 'ignored',
        ]);

        return $this->success(['status' => 'ignored'], 'Transaction ignored.');
    }

    /**
     * Turn a statement line into an expense under the chosen category, and
     * remember it so the line is never offered again.
     */
    public function import(ImportTransactionRequest $request): JsonResponse
    {
        $user = $request->user();
        $bank = $request->input('bank', 'hdfc');

        $existing = $this->findExisting($user->id, $bank, $request->reference);

        if ($existing) {
            return $this->error(
                $existing->status === 'imported'
                    ? 'This transaction has already been added to your expenses.'
                    : 'This transaction was ignored earlier.',
                409
            );
        }

        // One unit of work: an expense with no matching bank_transactions row
        // would be offered for import all over again on the next upload.
        $expense = DB::transaction(function () use ($request, $user, $bank) {
            $expense = Expense::create([
                'user_id'        => $user->id,
                'family_id'      => $user->family_id,
                'category_id'    => $request->category_id,
                'amount'         => $request->amount,
                'notes'          => $request->description,
                'payment_method' => 'bank_transfer',
                'expense_date'   => $request->txn_date,
            ]);

            BankTransaction::create([
                'user_id'        => $user->id,
                'family_id'      => $user->family_id,
                'bank'           => $bank,
                'reference'      => $request->reference,
                'reference_kind' => $request->input('reference_kind', 'ref'),
                'txn_date'       => $request->txn_date,
                'description'    => $request->description,
                'amount'         => $request->amount,
                'direction'      => 'debit',
                'status'         => 'imported',
                'expense_id'     => $expense->id,
            ]);

            return $expense;
        });

        $expense->load('category');

        $budgetAlert = $this->budgetService->checkBudgetAlert($user->family_id, $expense->category_id);

        return $this->success([
            'expense'      => new ExpenseResource($expense),
            'budget_alert' => $budgetAlert,
        ], 'Transaction added to expenses.', 201);
    }

    private function findExisting(int $userId, string $bank, string $reference): ?BankTransaction
    {
        return BankTransaction::forUser($userId)
            ->where('bank', $bank)
            ->where('reference', $reference)
            ->first();
    }
}
