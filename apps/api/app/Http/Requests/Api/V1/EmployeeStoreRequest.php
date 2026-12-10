<?php

namespace App\Http\Requests\Api\V1;

use App\Enums\UserRole;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class EmployeeStoreRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'user_id' => ['required_without:email', 'nullable', 'ulid', 'exists:users,id', 'unique:employee_profiles,user_id'],
            'email' => ['required_without:user_id', 'nullable', 'email', 'unique:users,email'],
            'password' => ['required_with:email', 'nullable', 'string', 'min:8'],
            'username' => ['nullable', 'string', 'min:3', 'max:20', 'unique:users,username'],
            'role' => ['sometimes', Rule::enum(UserRole::class)],
            'first_name' => ['required', 'string', 'max:255'],
            'last_name' => ['required', 'string', 'max:255'],
            'job_title' => ['required', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:50'],
            'avatar_url' => ['nullable', 'url', 'max:1024'],
            'department_id' => ['required', 'ulid', 'exists:departments,id'],
        ];
    }
}
