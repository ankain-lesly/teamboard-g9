import React from 'react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Role } from '@/lib/types';
import { useSessionStore } from '../stores/useSessionStore';

interface LocationState {
  from?: {
    pathname?: string;
    search?: string;
  };
}

export function ProtectedRoute() {
  const location = useLocation();
  const isAuthenticated = useSessionStore((s) => s.isAuthenticated);
  const isActive = useSessionStore((s) => s.currentUser.isActive);

  if (!isAuthenticated || !isActive) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}

export function GuestOnlyRoute() {
  const location = useLocation();
  const isAuthenticated = useSessionStore((s) => s.isAuthenticated);
  const isActive = useSessionStore((s) => s.currentUser.isActive);

  if (isAuthenticated && isActive) {
    const state = location.state as LocationState | null;
    const redirectTo = state?.from?.pathname
      ? `${state.from.pathname}${state.from.search ?? ''}`
      : '/';
    return <Navigate to={redirectTo} replace />;
  }

  return <Outlet />;
}

interface RoleGuardProps {
  allowedRoles: Role[];
  children?: React.ReactNode;
  fallback?: React.ReactNode;
}

export function RoleGuard({
  allowedRoles,
  children,
  fallback,
}: RoleGuardProps) {
  const navigate = useNavigate();
  const role = useSessionStore((s) => s.currentUser.role);

  if (!allowedRoles.includes(role)) {
    if (fallback) return <>{fallback}</>;

    return (
      <div className="flex flex-1 items-center justify-center p-6">
        <section
          aria-labelledby="role-guard-heading"
          className="w-full max-w-md rounded-[24px] border border-[var(--border-card)] bg-[var(--bg-card)] p-6 text-center"
        >
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--bg-elevated)] text-[var(--accent-blue)]">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <h1
            id="role-guard-heading"
            className="mt-4 font-display text-lg font-semibold text-[var(--text-primary)]"
          >
            Access Restricted
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
            Your current role ({role}) does not include permission for this
            section. Switch roles in Settings or return to Overview.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate('/')}
              className="rounded-full text-xs"
            >
              <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
              Back to Overview
            </Button>
            <Button
              type="button"
              onClick={() => navigate('/settings')}
              className="rounded-full bg-[var(--accent-blue)] text-xs font-semibold text-white hover:bg-[var(--accent-blue-strong)]"
            >
              Account Settings
            </Button>
          </div>
        </section>
      </div>
    );
  }

  return children ? <>{children}</> : <Outlet />;
}
