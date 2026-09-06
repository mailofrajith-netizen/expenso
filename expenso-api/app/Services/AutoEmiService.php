<?php

namespace App\Services;

use App\Models\Category;
use App\Models\Debt;
use App\Models\Expense;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class AutoEmiService
{
    /**
     * Auto-record any overdue EMIs for a family.
     * Called on every dashboard load — uses last_emi_recorded_date to prevent double-recording.
     */
    public function processAutoDebits(int $familyId): void
    {
        $tz    = 'Asia/Kolkata';
        $now   = Carbon::now($tz);
        $today = $now->day;

        // Active family debts whose debit day has passed this month and are not fully paid
        $debts = Debt::where('family_id', $familyId)
            ->where('is_active', true)
            ->whereNotNull('emi_debit_day')
            ->where('emi_debit_day', '<=', $today)
            ->where('paid_emis', '<', DB::raw('total_emis'))
            ->get();

        foreach ($debts as $debt) {
            // Skip if already recorded this month
            if ($this->isRecordedThisMonth($debt, $now)) {
                continue;
            }

            $this->recordEmi($debt, $familyId, $now);
        }
    }

    private function isRecordedThisMonth(Debt $debt, Carbon $now): bool
    {
        return $debt->last_emi_recorded_date !== null
            && $debt->last_emi_recorded_date->month === $now->month
            && $debt->last_emi_recorded_date->year  === $now->year;
    }

    private function recordEmi(Debt $debt, int $familyId, Carbon $now): void
    {
        // Resolve expense category outside the transaction to avoid lock contention
        $categoryId = $debt->expense_category_id
            ?? $this->fallbackCategoryId($familyId);

        DB::transaction(function () use ($debt, $categoryId, $familyId, $now) {
            // Re-fetch with lock to prevent race conditions on concurrent requests
            $locked = Debt::where('id', $debt->id)->lockForUpdate()->first();

            if (!$locked) {
                return;
            }

            // Double-check inside transaction
            if ($this->isRecordedThisMonth($locked, $now)) {
                return;
            }

            if ($locked->paid_emis >= $locked->total_emis) {
                return;
            }

            // Always create an expense so the debit shows in monthly balance and net worth.
            // If no category resolved, use fallback again inside the transaction.
            $resolvedCategoryId = $categoryId ?? $this->fallbackCategoryId($familyId);

            if ($resolvedCategoryId) {
                Expense::create([
                    'user_id'        => $locked->user_id,
                    'family_id'      => $familyId,
                    'category_id'    => $resolvedCategoryId,
                    'amount'         => $locked->monthly_emi,
                    'notes'          => $locked->name . ' — Auto EMI debit',
                    'payment_method' => 'bank_transfer',
                    'expense_date'   => $now->toDateString(),
                ]);
            }

            $locked->paid_emis++;
            $locked->last_emi_recorded_date = $now->toDateString();

            // Deactivate when all EMIs are paid
            if ($locked->paid_emis >= $locked->total_emis) {
                $locked->is_active = false;
            }

            $locked->save();
        });
    }

    /**
     * Find a fallback category for the family (Others > any active category).
     * Used when a debt has no expense_category_id set.
     */
    private function fallbackCategoryId(int $familyId): ?int
    {
        // Try to find "Others" category scoped to the family or global
        $category = Category::where(function ($q) use ($familyId) {
            $q->where('family_id', $familyId)->orWhereNull('family_id');
        })
            ->where('is_active', true)
            ->where('name', 'Others')
            ->first();

        // Fall back to any active category
        if (!$category) {
            $category = Category::where(function ($q) use ($familyId) {
                $q->where('family_id', $familyId)->orWhereNull('family_id');
            })
                ->where('is_active', true)
                ->first();
        }

        return $category?->id;
    }
}
