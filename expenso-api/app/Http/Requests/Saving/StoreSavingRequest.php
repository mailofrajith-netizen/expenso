<?php

namespace App\Http\Requests\Saving;

use App\Enums\SavingType;
use App\Rules\VisibleToFamily;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreSavingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'saving_category_id' => ['nullable', 'integer', VisibleToFamily::in('saving_categories')],
            // Derived from the enum so adding a case cannot leave this behind —
            // the hardcoded list previously silently rejected new types.
            'type'               => ['nullable', 'string', Rule::enum(SavingType::class)],
            'amount'             => ['required', 'numeric', 'min:0.01'],
            'date'               => ['nullable', 'date', 'before_or_equal:today'],
            'description'        => ['nullable', 'string', 'max:500'],
            'notes'              => ['nullable', 'string', 'max:500'],
            'is_recurring'       => ['boolean'],
            'is_lumpsum'         => ['boolean'],
        ];
    }
}
