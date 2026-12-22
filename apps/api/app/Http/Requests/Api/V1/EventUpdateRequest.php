<?php

namespace App\Http\Requests\Api\V1;

use Illuminate\Foundation\Http\FormRequest;

class EventUpdateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        /** @var \App\Models\Event|null $event */
        $event = $this->route('event');

        $effectiveStartsAt = $this->input(
            'starts_at',
            $event?->starts_at?->toISOString(),
        );

        return [
            'title' => ['sometimes', 'required', 'string', 'max:160'],
            'description' => ['sometimes', 'nullable', 'string'],
            'location' => ['sometimes', 'nullable', 'string', 'max:255'],
            'starts_at' => ['sometimes', 'required', 'date'],
            'ends_at' => [
                'sometimes',
                'nullable',
                'date',
                'after_or_equal:'.$effectiveStartsAt,
            ],
            'department_id' => ['sometimes', 'nullable', 'ulid', 'exists:departments,id'],
        ];
    }
}
