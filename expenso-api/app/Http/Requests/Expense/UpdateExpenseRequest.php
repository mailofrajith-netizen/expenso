<?php

namespace App\Http\Requests\Expense;

use App\Rules\VisibleToFamily;
use Illuminate\Foundation\Http\FormRequest;

class UpdateExpenseRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'category_id'    => ['sometimes', 'required', 'integer', VisibleToFamily::in('categories')->where('is_active', 1)],
            'amount'         => ['sometimes', 'required', 'numeric', 'min:0.01', 'max:9999999.99'],
            'notes'          => ['sometimes', 'required', 'string', 'max:500'],
            'payment_method' => ['sometimes', 'required', 'string', 'in:cash,upi,card,bank_transfer'],
            'expense_date'   => ['sometimes', 'required', 'date', 'before_or_equal:today'],
        ];
    }

    /** The web panel calls this field Description. */
    public function attributes(): array
    {
        return ['notes' => 'description'];
    }
}
