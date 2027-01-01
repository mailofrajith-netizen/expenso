<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CategoryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'             => $this->id,
            'name'           => $this->name,
            'icon'           => $this->icon,
            'color'          => $this->color,
            'is_active'      => $this->is_active,
            'created_by'     => $this->created_by,
            'budget_limit'   => $this->resource->currentBudget?->budget_limit,
            'budget_warning' => $this->resource->currentBudget?->budget_warning,
            'budget_period'  => $this->resource->currentBudget?->budget_period,
            'created_at'     => $this->created_at?->toISOString(),
            'updated_at'     => $this->updated_at?->toISOString(),
        ];
    }
}
