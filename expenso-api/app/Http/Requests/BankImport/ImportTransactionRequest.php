<?php

namespace App\Http\Requests\BankImport;

use App\Rules\VisibleToFamily;
use Illuminate\Foundation\Http\FormRequest;

class ImportTransactionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'bank'           => ['nullable', 'string', 'in:hdfc'],
            'reference'      => ['required', 'string', 'max:120'],
            'reference_kind' => ['nullable', 'string', 'in:ref,fingerprint'],
            'txn_date'       => ['required', 'date', 'before_or_equal:today'],
            'description'    => ['required', 'string', 'max:500'],
            'amount'         => ['required', 'numeric', 'min:0.01', 'max:9999999.99'],
            'category_id'    => ['required', 'integer', VisibleToFamily::in('categories')->where('is_active', 1)],
        ];
    }
}
