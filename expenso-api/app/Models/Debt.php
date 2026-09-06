<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class Debt extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'user_id',
        'family_id',
        'name',
        'lender',
        'total_amount',
        'monthly_emi',
        'total_emis',
        'paid_emis',
        'start_date',
        'interest_rate',
        'notes',
        'is_active',
        'emi_debit_day',
        'expense_category_id',
        'last_emi_recorded_date',
    ];

    protected function casts(): array
    {
        return [
            'total_amount'           => 'decimal:2',
            'monthly_emi'            => 'decimal:2',
            'interest_rate'          => 'decimal:2',
            'start_date'             => 'date',
            'is_active'              => 'boolean',
            'emi_debit_day'          => 'integer',
            'last_emi_recorded_date' => 'date',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function scopeForUser(Builder $query, int $userId): Builder
    {
        return $query->where('user_id', $userId);
    }

    public function getRemainingEmis(): int
    {
        return $this->total_emis - $this->paid_emis;
    }

    public function getRemainingAmount(): float
    {
        return $this->getRemainingEmis() * (float) $this->monthly_emi;
    }

    public function getCompletionPercentage(): float
    {
        if ($this->total_emis === 0) {
            return 0.0;
        }

        return ($this->paid_emis / $this->total_emis) * 100;
    }
}
