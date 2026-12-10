import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useForgotPasswordMutation } from '@/lib/api/auth.api';

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const initialEmail =
    (location.state as { email?: string } | null)?.email ?? '';

  const [email, setEmail] = useState(initialEmail);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [sentInfo, setSentInfo] = useState<{
    email: string;
    resetToken: string;
  } | null>(null);

  const forgotMutation = useForgotPasswordMutation();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);

    forgotMutation.mutate(
      { email },
      {
        onSuccess: (result) => {
          setSentInfo(result);
        },
        onError: (err) => {
          setErrorMessage(
            err instanceof Error ? err.message : 'Unable to send reset code.'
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
          Reset your password
        </h2>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          Enter your registered TeamBoard email to generate a reset code.
        </p>
      </div>

      {sentInfo ? (
        <div className="mt-5 space-y-4 rounded-2xl border border-[var(--border-card)] bg-[var(--bg-card)] p-5">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#22C55E]" />
            <div className="space-y-1 text-xs">
              <p className="font-semibold text-[var(--text-primary)]">
                Reset code ready for {sentInfo.email}
              </p>
              <p className="text-[var(--text-secondary)]">
                In this simulated workspace, use the verification code below on
                the next screen:
              </p>
              <p className="pt-1 font-mono text-sm font-semibold text-[var(--accent-blue)] tabular-nums">
                {sentInfo.resetToken}
              </p>
            </div>
          </div>

          <Button
            type="button"
            onClick={() =>
              navigate('/reset-password', {
                state: {
                  email: sentInfo.email,
                  token: sentInfo.resetToken,
                },
              })
            }
            className="h-10 w-full rounded-full bg-[var(--accent-blue)] text-xs font-semibold text-white hover:bg-[var(--accent-blue-strong)]"
          >
            <span>Continue to reset password</span>
            <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
          </Button>
        </div>
      ) : (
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
              htmlFor="forgot-email"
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
                id="forgot-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="emma.pars@gmail.com"
                className="h-10 rounded-xl border-[var(--border-card)] bg-[var(--bg-card)] pl-10 text-xs"
                required
              />
            </div>
          </div>

          <Button
            type="submit"
            disabled={forgotMutation.isPending}
            className="h-10 w-full rounded-full bg-[var(--accent-blue)] text-xs font-semibold text-white hover:bg-[var(--accent-blue-strong)]"
          >
            <span>
              {forgotMutation.isPending
                ? 'Generating reset code...'
                : 'Send reset code'}
            </span>
            <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
          </Button>
        </form>
      )}
    </div>
  );
}
