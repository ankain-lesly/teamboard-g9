<?php

namespace App\Http\Requests\Api\V1;

use App\Enums\UserRole;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class DepartmentStoreRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255', 'unique:departments,name'],
            'description' => ['nullable', 'string'],
            'head_id' => [
                'nullable',
                'ulid',
                Rule::exists('users', 'id')
                    ->where('is_active', true)
                    ->where('role', UserRole::EMPLOYEE->value),
            ],
        ];
    }
}
