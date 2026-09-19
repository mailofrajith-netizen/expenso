<?php

namespace App\Http\Requests\BankImport;

use Illuminate\Foundation\Http\FormRequest;

class CheckReferencesRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'bank'         => ['nullable', 'string', 'in:hdfc'],
            // A statement covering a long custom period can hold a lot of rows;
            // 2000 is well past a year of ordinary account activity.
            'references'   => ['required', 'array', 'max:2000'],
            'references.*' => ['required', 'string', 'max:120'],
        ];
    }
}
