import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useLoginMutation } from '@/lib/api/auth.api';
import { useUiStore } from '../stores/useUiStore';

interface LoginLocationState {
  email?: string;
  from?: {
    pathname?: string;
    search?: string;
  };
}

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const showToast = useUiStore((s) => s.showToast);
  const loginMutation = useLoginMutation();

  const state = location.state as LoginLocationState | null;
  const redirectTarget = state?.from?.pathname
    ? `${state.from.pathname}${state.from.search ?? ''}`
    : '/';

  const [email, setEmail] = useState(state?.email ?? '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);

    loginMutation.mutate(
      { email, password },
      {
        onSuccess: (res) => {
          const name = res.user.profile
            ? `${res.user.profile.firstName} ${res.user.profile.lastName}`
            : res.user.email;
          showToast(`Welcome back, ${name}`);
          navigate(redirectTarget, { replace: true });
        },
        onError: (err) => {
          setErrorMessage(
            err instanceof Error ? err.message : 'Unable to sign in.'
          );
        },
      }
    );
  }

  return (
    <div className="mx-auto w-full max-w-md">
      <div>
        <h2 className="font-display text-xl font-semibold tracking-tight text-[var(--text-primary)]">
          Sign in to TeamBoard
        </h2>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          Enter your workspace credentials to access internal tools.
        </p>
      </div>

      {state?.from?.pathname && state.from.pathname !== '/' && (
        <div
          role="status"
          className="mt-4 rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)]"
        >
          Sign in to continue to{' '}
          <span className="font-medium text-[var(--text-primary)]">
            {state.from.pathname}
          </span>
          .
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        {errorMessage && (
          <div
            role="alert"
            className="rounded-2xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-destructive"
          >
            {errorMessage}
          </div>
        )}

        <div className="space-y-1.5">
          <label
            htmlFor="login-email"
            className="text-xs font-medium text-[var(--text-secondary)]"
          >
            Work email
          </label>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="emma.pars@gmail.com"
              className="h-10 rounded-xl border-[var(--border-card)] bg-[var(--bg-card)] pl-10 text-xs"
              required
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="login-password"
              className="text-xs font-medium text-[var(--text-secondary)]"
            >
              Password
            </label>
            <Link
              to="/forgot-password"
              state={{ email }}
              className="text-xs font-medium text-[var(--accent-blue)] hover:underline whitespace-nowrap"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <Input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="h-10 rounded-xl border-[var(--border-card)] bg-[var(--bg-card)] pr-10 pl-10 text-xs"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute top-1/2 right-2.5 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              {showPassword ? (
                <EyeOff className="h-3.5 w-3.5" />
              ) : (
                <Eye className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        <Button
          type="submit"
          disabled={loginMutation.isPending}
          className="h-10 w-full rounded-full bg-[var(--accent-blue)] text-xs font-semibold text-white hover:bg-[var(--accent-blue-strong)]"
        >
          <span>{loginMutation.isPending ? 'Signing in...' : 'Sign in'}</span>
          <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
        </Button>
      </form>

      <p className="mt-5 text-center text-[11px] text-[var(--text-muted)]">
        Accounts are provisioned exclusively by your workspace administrator.
      </p>
    </div>
  );
}
