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
            'budget_limit'   => $this->budget_limit ? number_format((float) $this->budget_limit, 2, '.', '') : null,
            'budget_warning' => $this->budget_warning ? number_format((float) $this->budget_warning, 2, '.', '') : null,
            'budget_period'  => $this->budget_period,
            'created_at'     => $this->created_at?->toISOString(),
            'updated_at'     => $this->updated_at?->toISOString(),
        ];
    }
}
