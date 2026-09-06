<?php

namespace App\Http\Requests\Report;

use Illuminate\Foundation\Http\FormRequest;

class ReportFilterRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'period'         => ['nullable', 'string', 'in:daily,weekly,monthly'],
            'date_from'      => ['required_without:period', 'nullable', 'date'],
            'date_to'        => ['required_without:period', 'nullable', 'date', 'after_or_equal:date_from'],
            'category_id'    => ['nullable', 'integer', 'exists:categories,id'],
            'payment_method' => ['nullable', 'string', 'in:cash,upi,card,bank_transfer'],
            'format'         => ['nullable', 'string', 'in:pdf,excel'],
            'page'           => ['nullable', 'integer', 'min:1'],
            'per_page'       => ['nullable', 'integer', 'min:1', 'max:100'],
        ];
    }
}
