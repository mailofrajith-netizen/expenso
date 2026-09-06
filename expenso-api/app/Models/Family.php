<?php

namespace App\Models;

use App\Enums\FamilyStatus;
use App\Enums\UserRole;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Family extends Model
{
    use HasFactory;

    protected $fillable = ['name', 'status', 'rejection_reason'];

    protected function casts(): array
    {
        return [
            'status' => FamilyStatus::class,
        ];
    }

    public function members(): HasMany
    {
        return $this->hasMany(User::class);
    }

    public function admin(): HasOne
    {
        return $this->hasOne(User::class)->where('role', UserRole::Admin);
    }

    public function scopePending(Builder $query): Builder
    {
        return $query->where('status', FamilyStatus::Pending);
    }

    public function scopeApproved(Builder $query): Builder
    {
        return $query->where('status', FamilyStatus::Approved);
    }
}
