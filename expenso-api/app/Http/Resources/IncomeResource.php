<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class IncomeResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'           => $this->id,
            'user_id'      => $this->user_id,
            'source'       => $this->source,
            'income_type'  => $this->income_type->value,
            'amount'       => number_format((float) $this->amount, 2, '.', ''),
            'notes'        => $this->notes,
            'income_date'  => $this->income_date->format('Y-m-d'),
            'is_recurring' => $this->is_recurring,
            'created_at'   => $this->created_at?->toISOString(),
            'updated_at'   => $this->updated_at?->toISOString(),
        ];
    }
}
