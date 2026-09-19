<?php

namespace App\Http\Requests\CalendarEvent;

use Illuminate\Foundation\Http\FormRequest;

class StoreCalendarEventRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            // No before/after limit: a reminder may be for next year, and there
            // is a fair reason to record something that already happened.
            'event_date'  => ['required', 'date'],
            'description' => ['required', 'string', 'max:500'],
        ];
    }
}
