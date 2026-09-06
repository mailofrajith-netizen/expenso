<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class DebtResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $remainingEmis   = $this->total_emis - $this->paid_emis;
        $remainingAmount = $remainingEmis * (float) $this->monthly_emi;
        $completionPct   = $this->total_emis > 0
            ? round(($this->paid_emis / $this->total_emis) * 100, 2)
            : 0;

        return [
            'id'                    => $this->id,
            'user_id'               => $this->user_id,
            'name'                  => $this->name,
            'lender'                => $this->lender,
            'monthly_emi'           => number_format((float) $this->monthly_emi, 2, '.', ''),
            'total_emis'            => $this->total_emis,
            'paid_emis'             => $this->paid_emis,
            'remaining_emis'        => $remainingEmis,
            'remaining_amount'      => number_format($remainingAmount, 2, '.', ''),
            'completion_percentage' => $completionPct,
            'start_date'            => $this->start_date->format('Y-m-d'),
            'notes'                  => $this->notes,
            'is_active'              => $this->is_active,
            'emi_debit_day'          => $this->emi_debit_day,
            'expense_category_id'    => $this->expense_category_id,
            'last_emi_recorded_date' => $this->last_emi_recorded_date?->toDateString(),
            'created_at'             => $this->created_at?->toISOString(),
        ];
    }
}
