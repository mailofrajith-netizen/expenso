<?php

namespace App\Models;

use App\Enums\SavingType;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class Saving extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'user_id',
        'family_id',
        'saving_category_id',
        'amount',
        'type',
        'description',
        'date',
        'notes',
        'is_recurring',
        'is_lumpsum',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'decimal:2',
            'type'   => SavingType::class,
            'date'   => 'date',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function savingCategory(): BelongsTo
    {
        return $this->belongsTo(SavingCategory::class, 'saving_category_id');
    }

    public function scopeForUser(Builder $query, int $userId): Builder
    {
        return $query->where('user_id', $userId);
    }
}
