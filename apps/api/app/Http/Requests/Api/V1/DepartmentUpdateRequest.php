<?php

namespace App\Http\Requests\Api\V1;

use App\Enums\UserRole;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class DepartmentUpdateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $department = $this->route('department');

        return [
            'name' => [
                'sometimes',
                'required',
                'string',
                'max:255',
                Rule::unique('departments', 'name')->ignore($department),
            ],
            'description' => ['sometimes', 'nullable', 'string'],
            'head_id' => [
                'sometimes',
                'nullable',
                'ulid',
                Rule::exists('users', 'id')
                    ->where('is_active', true)
                    ->where('role', UserRole::EMPLOYEE->value),
            ],
        ];
    }
}
