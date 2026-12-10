import React, { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useResetPasswordMutation } from '@/lib/api/auth.api';
import { useUiStore } from '../stores/useUiStore';

interface ResetLocationState {
  email?: string;
  token?: string;
}

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const showToast = useUiStore((s) => s.showToast);
  const [searchParams] = useSearchParams();
  const state = location.state as ResetLocationState | null;

  const [email, setEmail] = useState(
    searchParams.get('email') ?? state?.email ?? ''
  );
  const [token, setToken] = useState(
    searchParams.get('token') ?? state?.token ?? ''
  );
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const resetMutation = useResetPasswordMutation();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);

    resetMutation.mutate(
      {
        email,
        token,
        password,
        passwordConfirmation,
      },
      {
        onSuccess: (res) => {
          showToast('Password updated. You can now sign in.');
          navigate('/login', { replace: true, state: { email: res.email } });
        },
        onError: (err) => {
          setErrorMessage(
            err instanceof Error ? err.message : 'Unable to reset password.'
          );
        },
      }
    );
  }

  return (
    <div className="mx-auto w-full max-w-md">
      <Link
        to="/login"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back to sign in</span>
      </Link>

      <div className="mt-4">
        <h2 className="font-display text-xl font-semibold tracking-tight text-[var(--text-primary)]">
          Set a new password
        </h2>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          Confirm your reset code and choose a new password.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
        {errorMessage && (
          <div
            role="alert"
            className="rounded-2xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-destructive"
          >
            {errorMessage}
          </div>
        )}

        <div className="space-y-1">
          <label
            htmlFor="reset-email"
            className="text-xs font-medium text-[var(--text-secondary)]"
          >
            Work email
          </label>
          <Input
            id="reset-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="example@email.com"
            className="h-9 rounded-xl border-[var(--border-card)] bg-[var(--bg-card)] text-xs"
            required
          />
        </div>

        <div className="space-y-1">
          <label
            htmlFor="reset-token"
            className="text-xs font-medium text-[var(--text-secondary)]"
          >
            Reset code
          </label>
          <Input
            id="reset-token"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="TB-RESET-XXXX"
            className="h-9 rounded-xl border-[var(--border-card)] bg-[var(--bg-card)] font-mono text-xs"
            required
          />
        </div>

        <div className="space-y-1">
          <label
            htmlFor="reset-password"
            className="text-xs font-medium text-[var(--text-secondary)]"
          >
            New password
          </label>
          <div className="relative">
            <Input
              id="reset-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="h-9 rounded-xl border-[var(--border-card)] bg-[var(--bg-card)] pr-9 text-xs"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              {showPassword ? (
                <EyeOff className="h-3.5 w-3.5" />
              ) : (
                <Eye className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        <div className="space-y-1">
          <label
            htmlFor="reset-confirm"
            className="text-xs font-medium text-[var(--text-secondary)]"
          >
            Confirm new password
          </label>
          <Input
            id="reset-confirm"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            value={passwordConfirmation}
            onChange={(e) => setPasswordConfirmation(e.target.value)}
            placeholder="Re-enter new password"
            className="h-9 rounded-xl border-[var(--border-card)] bg-[var(--bg-card)] text-xs"
            required
          />
        </div>

        <Button
          type="submit"
          disabled={resetMutation.isPending}
          className="mt-1 h-10 w-full rounded-full bg-[var(--accent-blue)] text-xs font-semibold text-white hover:bg-[var(--accent-blue-strong)]"
        >
          <span>
            {resetMutation.isPending ? 'Updating password...' : 'Reset password'}
          </span>
          <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
        </Button>
      </form>
    </div>
  );
}
