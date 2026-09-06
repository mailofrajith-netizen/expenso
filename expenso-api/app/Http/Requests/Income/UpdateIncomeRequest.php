<?php

namespace App\Http\Requests\Income;

use Illuminate\Foundation\Http\FormRequest;

class UpdateIncomeRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'source'       => ['sometimes', 'nullable', 'string', 'max:255'],
            'amount'       => ['sometimes', 'nullable', 'numeric', 'min:0.01', 'max:9999999.99'],
            'income_type'  => ['sometimes', 'nullable', 'string', 'in:salary,freelance,business,investment,rental,bonus,gift,other'],
            'income_date'  => ['sometimes', 'nullable', 'date', 'before_or_equal:today'],
            'notes'        => ['nullable', 'string', 'max:500'],
            'is_recurring' => ['nullable', 'boolean'],
        ];
    }
}
