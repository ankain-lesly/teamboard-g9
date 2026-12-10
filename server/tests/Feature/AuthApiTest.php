<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Tests\TestCase;

class AuthApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'app.admin_registration_secret' => 'test-invite-secret',
            'app.frontend_url' => 'http://localhost:5173',
        ]);
    }

    public function test_user_can_register(): void
    {
        $response = $this->postJson('/api/v1/auth/register', [
            'username' => 'testuser',
            'email' => 'test@example.com',
            'password' => 'secret123',
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.user.username', 'testuser')
            ->assertJsonPath('data.user.email', 'test@example.com')
            ->assertJsonPath('data.user.is_active', true)
            ->assertJsonStructure(['data' => ['token', 'user' => ['id', 'username', 'email', 'role', 'is_active']]]);

        $this->assertTrue(Str::isUlid($response->json('data.user.id')));
    }

    public function test_admin_can_register_with_valid_invite_code(): void
    {
        $response = $this->postJson('/api/v1/auth/admin/register', [
            'username' => 'newadmin',
            'email' => 'newadmin@app.test',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'invite_code' => 'test-invite-secret',
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.user.role', 'admin')
            ->assertJsonPath('data.user.email', 'newadmin@app.test')
            ->assertJsonStructure(['data' => ['token']]);

        $this->assertDatabaseHas('users', [
            'email' => 'newadmin@app.test',
            'role' => UserRole::ADMIN->value,
        ]);
    }

    public function test_admin_register_rejects_invalid_invite_code(): void
    {
        $this->postJson('/api/v1/auth/admin/register', [
            'username' => 'badadmin',
            'email' => 'bad@app.test',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'invite_code' => 'wrong-code',
        ])->assertForbidden();
    }

    public function test_user_can_login_with_email(): void
    {
        $user = User::factory()->create(['password' => 'secret']);

        $response = $this->postJson('/api/v1/auth/login', [
            'email' => $user->email,
            'password' => 'secret',
        ]);

        $response->assertOk()
            ->assertJsonPath('data.user.email', $user->email)
            ->assertJsonStructure(['data' => ['token']]);
    }

    public function test_user_can_login_with_username(): void
    {
        $user = User::factory()->create(['password' => 'secret']);

        $response = $this->postJson('/api/v1/auth/login', [
            'username' => $user->username,
            'password' => 'secret',
        ]);

        $response->assertOk()
            ->assertJsonPath('data.user.username', $user->username);
    }

    public function test_inactive_user_cannot_login(): void
    {
        $user = User::factory()->inactive()->create(['password' => 'secret']);

        $this->postJson('/api/v1/auth/login', [
            'email' => $user->email,
            'password' => 'secret',
        ])
            ->assertForbidden()
            ->assertJsonPath('message', 'Account is deactivated.');
    }

    public function test_inactive_admin_cannot_login(): void
    {
        $admin = User::factory()->admin()->inactive()->create(['password' => 'secret']);

        $this->postJson('/api/v1/auth/admin/login', [
            'email' => $admin->email,
            'password' => 'secret',
        ])
            ->assertForbidden()
            ->assertJsonPath('message', 'Account is deactivated.');
    }

    public function test_admin_login_rejects_non_admin_user(): void
    {
        $user = User::factory()->create(['password' => 'secret']);

        $this->postJson('/api/v1/auth/admin/login', [
            'email' => $user->email,
            'password' => 'secret',
        ])->assertForbidden();
    }

    public function test_admin_can_login_via_admin_login_endpoint(): void
    {
        $user = User::factory()->admin()->create(['password' => 'secret']);

        $this->postJson('/api/v1/auth/admin/login', [
            'email' => $user->email,
            'password' => 'secret',
        ])
            ->assertOk()
            ->assertJsonPath('data.user.role', 'admin');
    }

    public function test_forgot_password_sends_mail_for_admin_only(): void
    {
        Mail::fake();

        User::factory()->admin()->create(['email' => 'admin@app.test']);
        User::factory()->create(['email' => 'customer@app.test']);

        $this->postJson('/api/v1/auth/forgot-password', [
            'email' => 'admin@app.test',
        ])->assertOk();

        $this->postJson('/api/v1/auth/forgot-password', [
            'email' => 'customer@app.test',
        ])->assertOk();

        Mail::assertSentCount(1);
    }

    public function test_forgot_password_returns_success_for_unknown_email(): void
    {
        Mail::fake();

        $this->postJson('/api/v1/auth/forgot-password', [
            'email' => 'nobody@app.test',
        ])
            ->assertOk()
            ->assertJsonPath('message', 'If an admin account exists for that email, a reset link has been sent.');

        Mail::assertNothingSent();
    }

    public function test_user_can_reset_password_with_valid_token(): void
    {
        $user = User::factory()->admin()->create();
        $token = Password::broker()->createToken($user);

        $this->postJson('/api/v1/auth/reset-password', [
            'email' => $user->email,
            'token' => $token,
            'password' => 'newpassword123',
            'password_confirmation' => 'newpassword123',
        ])
            ->assertOk()
            ->assertJsonPath('message', 'Password reset successfully.');

        $user->refresh();
        $this->assertTrue(Hash::check('newpassword123', $user->password));

        $this->postJson('/api/v1/auth/admin/login', [
            'email' => $user->email,
            'password' => 'newpassword123',
        ])->assertOk();
    }

    public function test_authenticated_user_can_fetch_profile(): void
    {
        $user = User::factory()->create();

        $response = $this->getJson('/api/v1/auth/me', $this->authHeaders($user));

        $response->assertOk()
            ->assertJsonPath('data.email', $user->email);
    }

    public function test_user_can_logout(): void
    {
        $user = User::factory()->create();

        $response = $this->postJson('/api/v1/auth/logout', [], $this->authHeaders($user));

        $response->assertOk()
            ->assertJsonPath('message', 'Logged out successfully.');
    }
}
