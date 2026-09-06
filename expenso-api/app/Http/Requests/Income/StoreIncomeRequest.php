<?php

namespace App\Http\Requests\Income;

use Illuminate\Foundation\Http\FormRequest;

class StoreIncomeRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'source'       => ['required', 'string', 'max:255'],
            'amount'       => ['required', 'numeric', 'min:0.01', 'max:9999999.99'],
            'income_type'  => ['required', 'string', 'in:salary,freelance,business,investment,rental,bonus,gift,other'],
            'income_date'  => ['required', 'date', 'before_or_equal:today'],
            'notes'        => ['nullable', 'string', 'max:500'],
            'is_recurring' => ['nullable', 'boolean'],
        ];
    }
}
