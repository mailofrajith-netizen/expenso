<?php

namespace App\Http\Requests\Expense;

use App\Rules\VisibleToFamily;
use Illuminate\Foundation\Http\FormRequest;

class ExpenseFilterRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'date_from'      => ['nullable', 'date'],
            'date_to'        => ['nullable', 'date', 'after_or_equal:date_from'],
            'category_id'    => ['nullable', 'integer', VisibleToFamily::in('categories')],
            'payment_method' => ['nullable', 'string', 'in:cash,upi,card,bank_transfer'],
            'search'         => ['nullable', 'string', 'max:255'],
            'page'           => ['nullable', 'integer', 'min:1'],
            'per_page'       => ['nullable', 'integer', 'min:1', 'max:100'],
            'sort_by'        => ['nullable', 'string', 'in:expense_date,amount'],
            'sort_dir'       => ['nullable', 'string', 'in:asc,desc'],
        ];
    }
}
