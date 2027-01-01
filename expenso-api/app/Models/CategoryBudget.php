<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** A category's budget from the month starting on effective_from onwards. */
class CategoryBudget extends Model
{
    protected $fillable = [
        'family_id',
        'category_id',
        'effective_from',
        'budget_limit',
        'budget_warning',
        'budget_period',
    ];

    protected function casts(): array
    {
        return [
            'effective_from' => 'date:Y-m-d',
            'budget_limit'   => 'decimal:2',
            'budget_warning' => 'decimal:2',
        ];
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }
}
