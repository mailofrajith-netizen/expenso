<?php

namespace App\Http\Requests\Debt;

use Illuminate\Foundation\Http\FormRequest;

class UpdateDebtRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name'        => ['sometimes', 'string', 'max:255'],
            'lender'      => ['nullable', 'string', 'max:255'],
            'monthly_emi' => ['sometimes', 'numeric', 'min:1'],
            'total_emis'  => ['sometimes', 'integer', 'min:1', 'max:600'],
            'paid_emis'   => ['nullable', 'integer', 'min:0'],
            'start_date'  => ['sometimes', 'date'],
            'notes'                => ['nullable', 'string', 'max:500'],
            'is_active'            => ['nullable', 'boolean'],
            'emi_debit_day'        => ['nullable', 'integer', 'min:1', 'max:28'],
            'expense_category_id'  => ['nullable', 'integer', 'exists:categories,id'],
        ];
    }
}
