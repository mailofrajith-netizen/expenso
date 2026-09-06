<?php

namespace App\Http\Requests\Debt;

use Illuminate\Foundation\Http\FormRequest;

class StoreDebtRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name'        => ['required', 'string', 'max:255'],
            'lender'      => ['nullable', 'string', 'max:255'],
            'monthly_emi' => ['required', 'numeric', 'min:1'],
            'total_emis'  => ['required', 'integer', 'min:1', 'max:600'],
            'paid_emis'   => ['nullable', 'integer', 'min:0'],
            'start_date'  => ['required', 'date'],
            'notes'                => ['nullable', 'string', 'max:500'],
            'is_active'            => ['nullable', 'boolean'],
            'emi_debit_day'        => ['nullable', 'integer', 'min:1', 'max:28'],
            'expense_category_id'  => ['nullable', 'integer', 'exists:categories,id'],
        ];
    }
}
