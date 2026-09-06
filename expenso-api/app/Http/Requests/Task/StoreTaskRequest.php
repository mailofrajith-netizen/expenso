<?php

namespace App\Http\Requests\Task;

use Illuminate\Foundation\Http\FormRequest;

class StoreTaskRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'title'    => ['required', 'string', 'max:255'],
            'priority' => ['sometimes', 'in:low,medium,high'],
            'status'   => ['sometimes', 'in:pending,in_progress,completed'],
            'due_date' => ['nullable', 'date'],
            'notes'    => ['nullable', 'string', 'max:1000'],
        ];
    }
}
