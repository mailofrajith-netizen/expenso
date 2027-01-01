<?php

namespace App\Http\Requests\Saving;

use App\Enums\SavingType;
use App\Rules\VisibleToFamily;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateSavingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            // Derived from the enum — see StoreSavingRequest.
            'type'               => ['sometimes', 'string', Rule::enum(SavingType::class)],
            'amount'             => ['sometimes', 'numeric', 'min:0.01'],
            'description'        => ['sometimes', 'nullable', 'string', 'max:500'],
            'date'               => ['sometimes', 'date', 'before_or_equal:today'],
            'notes'              => ['nullable', 'string', 'max:500'],
            'saving_category_id' => ['nullable', 'integer', VisibleToFamily::in('saving_categories')],
            'is_lumpsum'         => ['sometimes', 'boolean'],
        ];
    }
}
