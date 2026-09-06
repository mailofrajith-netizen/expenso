<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SavingResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'                 => $this->id,
            'user_id'            => $this->user_id,
            'saving_category_id' => $this->saving_category_id,
            'type'               => $this->type instanceof \App\Enums\SavingType ? $this->type->value : $this->type,
            'description'        => $this->description,
            'amount'             => number_format((float) $this->amount, 2, '.', ''),
            'date'               => $this->date->format('Y-m-d'),
            'notes'              => $this->notes,
            'is_recurring'       => $this->is_recurring ?? false,
            'is_lumpsum'         => $this->is_lumpsum ?? false,
            'created_at'         => $this->created_at?->toISOString(),
        ];
    }
}
