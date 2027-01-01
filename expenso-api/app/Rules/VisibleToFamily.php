<?php

namespace App\Rules;

use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Exists;

/** The id must belong to the caller's own family, or be a shared (family-less) row. */
class VisibleToFamily
{
    public static function in(string $table): Exists
    {
        $familyId = request()->user()?->family_id;

        return Rule::exists($table, 'id')
            ->where(fn ($q) => $q->where(fn ($q) => $q->where('family_id', $familyId)->orWhereNull('family_id')));
    }
}
