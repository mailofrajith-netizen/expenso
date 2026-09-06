<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserCategoryBudget extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'family_id',
        'category_id',
        'budget_limit',
        'budget_warning',
        'budget_period',
    ];

    protected function casts(): array
    {
        return [
            'budget_limit'   => 'decimal:2',
            'budget_warning' => 'decimal:2',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }
}
