<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\AdminRegisterRequest;
use App\Http\Requests\Api\V1\ForgotPasswordRequest;
use App\Http\Requests\Api\V1\LoginRequest;
use App\Http\Requests\Api\V1\RegisterRequest;
use App\Http\Requests\Api\V1\ResetPasswordRequest;
use App\Http\Requests\Api\V1\UpdateProfileRequest;
use App\Http\Resources\Api\V1\UserResource;
use App\Http\Responses\ApiResponse;
use App\Mail\AdminPasswordReset;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Password;

class AuthController extends Controller
{
    public function register(RegisterRequest $request): JsonResponse
    {
        $user = User::create([
            'username' => $request->string('username')->toString(),
            'email' => $request->string('email')->toString(),
            'password' => $request->string('password')->toString(),
            'role' => UserRole::EMPLOYEE,
            'is_active' => true,
        ]);

        $user->load('profile.department');
        $token = $user->createToken('api')->plainTextToken;

        return ApiResponse::success([
            'token' => $token,
            'user' => new UserResource($user),
        ], 'Registered successfully.', 201);
    }

    public function adminRegister(AdminRegisterRequest $request): JsonResponse
    {
        $secret = config('app.admin_registration_secret');

        if (! is_string($secret) || $secret === '') {
            return ApiResponse::error('Admin registration is not configured.', 503);
        }

        if (! hash_equals($secret, $request->string('invite_code')->toString())) {
            return ApiResponse::error('Invalid invite code.', 403);
        }

        $user = User::create([
            'username' => $request->string('username')->toString(),
            'email' => $request->string('email')->toString(),
            'password' => $request->string('password')->toString(),
            'role' => UserRole::ADMIN,
            'is_active' => true,
        ]);

        $user->load('profile.department');
        $token = $user->createToken('api')->plainTextToken;

        return ApiResponse::success([
            'token' => $token,
            'user' => new UserResource($user),
        ], 'Admin account created successfully.', 201);
    }

    public function login(LoginRequest $request): JsonResponse
    {
        $user = $this->resolveUserFromCredentials($request);

        if (! $user || ! Hash::check($request->string('password')->toString(), $user->password)) {
            return ApiResponse::error('Invalid login credentials.', 401);
        }

        if (! $user->is_active) {
            return ApiResponse::error('Account is deactivated.', 403);
        }

        return $this->issueTokenResponse($user);
    }

    public function adminLogin(LoginRequest $request): JsonResponse
    {
        $user = $this->resolveUserFromCredentials($request);

        if (! $user || ! Hash::check($request->string('password')->toString(), $user->password)) {
            return ApiResponse::error('Invalid login credentials.', 401);
        }

        if (! $user->is_active) {
            return ApiResponse::error('Account is deactivated.', 403);
        }

        if (! $user->hasAdminAccess()) {
            return ApiResponse::error('Admin access required.', 403);
        }

        return $this->issueTokenResponse($user);
    }

    public function forgotPassword(ForgotPasswordRequest $request): JsonResponse
    {
        $email = $request->string('email')->toString();
        $user = User::query()->where('email', $email)->first();

        if ($user?->hasAdminAccess() && $user->is_active) {
            $token = Password::createToken($user);
            $resetUrl = rtrim((string) config('app.frontend_url'), '/')
                .'/reset-password?token='.urlencode($token)
                .'&email='.urlencode($user->email);

            Mail::to($user->email)->send(new AdminPasswordReset($resetUrl, $user));
        }

        return ApiResponse::success(
            null,
            'If an admin account exists for that email, a reset link has been sent.',
        );
    }

    public function resetPassword(ResetPasswordRequest $request): JsonResponse
    {
        $status = Password::broker()->reset(
            $request->only('email', 'password', 'password_confirmation', 'token'),
            function (User $user, string $password): void {
                $user->forceFill(['password' => $password])->save();
            }
        );

        if ($status === Password::PASSWORD_RESET) {
            return ApiResponse::success(null, 'Password reset successfully.');
        }

        return ApiResponse::error(__($status), 422);
    }

    public function me(Request $request): JsonResponse
    {
        $user = $request->user()->load('profile.department');

        return ApiResponse::success(new UserResource($user));
    }

    public function updateProfile(UpdateProfileRequest $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $profile = $user->profile;

        if (! $profile) {
            return ApiResponse::error('No employee profile associated with this account.', 404);
        }

        $validated = $request->validated();
        $updates = [
            'first_name' => $validated['first_name'],
            'last_name' => $validated['last_name'],
            'job_title' => $validated['job_title'],
            'phone' => $validated['phone'] ?? null,
        ];

        if (! empty($validated['department_id'])) {
            $updates['department_id'] = $validated['department_id'];
        }

        $profile->update($updates);
        $user->load('profile.department');

        return ApiResponse::success(new UserResource($user), 'Profile updated successfully.');
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return ApiResponse::success(null, 'Logged out successfully.');
    }

    private function resolveUserFromCredentials(LoginRequest $request): ?User
    {
        return User::query()
            ->when($request->filled('email'), fn ($q) => $q->where('email', $request->input('email')))
            ->when($request->filled('username') && ! $request->filled('email'), fn ($q) => $q->where('username', $request->input('username')))
            ->first();
    }

    private function issueTokenResponse(User $user): JsonResponse
    {
        $user->load('profile.department');
        $token = $user->createToken('api')->plainTextToken;

        return ApiResponse::success([
            'token' => $token,
            'user' => new UserResource($user),
        ]);
    }
}
