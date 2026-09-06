<?php

namespace App\Http\Requests\Saving;

use Illuminate\Foundation\Http\FormRequest;

class UpdateSavingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'type'               => ['sometimes', 'string', 'in:fd,rd,savings_account,ppf,mutual_fund,gold_etf,stocks,other'],
            'amount'             => ['sometimes', 'numeric', 'min:0.01'],
            'description'        => ['sometimes', 'nullable', 'string', 'max:500'],
            'date'               => ['sometimes', 'date', 'before_or_equal:today'],
            'notes'              => ['nullable', 'string', 'max:500'],
            'saving_category_id' => ['nullable', 'integer', 'exists:saving_categories,id'],
            'is_lumpsum'         => ['sometimes', 'boolean'],
        ];
    }
}
