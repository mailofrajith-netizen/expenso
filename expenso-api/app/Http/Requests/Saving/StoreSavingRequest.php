<?php

namespace App\Http\Requests\Saving;

use Illuminate\Foundation\Http\FormRequest;

class StoreSavingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'saving_category_id' => ['nullable', 'integer', 'exists:saving_categories,id'],
            'type'               => ['nullable', 'string', 'in:fd,rd,savings_account,ppf,mutual_fund,gold_etf,stocks,other'],
            'amount'             => ['required', 'numeric', 'min:0.01'],
            'date'               => ['nullable', 'date', 'before_or_equal:today'],
            'description'        => ['nullable', 'string', 'max:500'],
            'notes'              => ['nullable', 'string', 'max:500'],
            'is_recurring'       => ['boolean'],
            'is_lumpsum'         => ['boolean'],
        ];
    }
}
