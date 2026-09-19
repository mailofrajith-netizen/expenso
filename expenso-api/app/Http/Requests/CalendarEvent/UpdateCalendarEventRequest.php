<?php

namespace App\Http\Requests\CalendarEvent;

use Illuminate\Foundation\Http\FormRequest;

class UpdateCalendarEventRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'event_date'  => ['sometimes', 'required', 'date'],
            'description' => ['sometimes', 'required', 'string', 'max:500'],
        ];
    }
}
