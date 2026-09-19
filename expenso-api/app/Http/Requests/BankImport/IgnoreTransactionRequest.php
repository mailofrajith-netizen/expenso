<?php

namespace App\Http\Requests\BankImport;

use Illuminate\Foundation\Http\FormRequest;

class IgnoreTransactionRequest extends FormRequest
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
            'txn_date'       => ['required', 'date'],
            'description'    => ['required', 'string', 'max:500'],
            'amount'         => ['required', 'numeric', 'min:0', 'max:99999999.99'],
            'direction'      => ['required', 'string', 'in:debit,credit'],
        ];
    }
}
