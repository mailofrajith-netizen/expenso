<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Category extends Model
{
    use HasFactory;

    /** This family's budget for the current month; filled by BudgetService::attachCurrent(). */
    public ?CategoryBudget $currentBudget = null;

    protected $fillable = [
        'name',
        'icon',
        'color',
        'is_active',
        'created_by',
        'family_id',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
        ];
    }

    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function expenses(): HasMany
    {
        return $this->hasMany(Expense::class);
    }

    /** The family's own categories plus the shared ones. */
    public function scopeVisibleTo(Builder $query, ?int $familyId): Builder
    {
        return $query->where(fn ($q) => $q->where('family_id', $familyId)->orWhereNull('family_id'));
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }
}
