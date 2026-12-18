import React, { lazy, Suspense } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { GuestOnlyRoute, ProtectedRoute } from './components/AuthGuards';
import { AppLayout } from './layouts/AppLayout';
import { AuthLayout } from './layouts/AuthLayout';

const AnnouncementsPage = lazy(() =>
  import('./pages/AnnouncementsPage').then((module) => ({
    default: module.AnnouncementsPage,
  }))
);
const DepartmentsPage = lazy(() =>
  import('./pages/DepartmentsPage').then((module) => ({
    default: module.DepartmentsPage,
  }))
);
const DirectoryPage = lazy(() =>
  import('./pages/DirectoryPage').then((module) => ({
    default: module.DirectoryPage,
  }))
);
const DocumentsPage = lazy(() =>
  import('./pages/DocumentsPage').then((module) => ({
    default: module.DocumentsPage,
  }))
);
const EventsPage = lazy(() =>
  import('./pages/EventsPage').then((module) => ({
    default: module.EventsPage,
  }))
);
const FeedbackPage = lazy(() =>
  import('./pages/FeedbackPage').then((module) => ({
    default: module.FeedbackPage,
  }))
);
const ForgotPasswordPage = lazy(() =>
  import('./pages/ForgotPasswordPage').then((module) => ({
    default: module.ForgotPasswordPage,
  }))
);
const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((module) => ({
    default: module.LoginPage,
  }))
);
const OverviewPage = lazy(() =>
  import('./pages/OverviewPage').then((module) => ({
    default: module.OverviewPage,
  }))
);
const OrgChartPage = lazy(() =>
  import('./pages/OrgChartPage').then((module) => ({
    default: module.OrgChartPage,
  }))
);
const ActivityLogsPage = lazy(() =>
  import('./pages/ActivityLogsPage').then((module) => ({
    default: module.ActivityLogsPage,
  }))
);
const ResetPasswordPage = lazy(() =>
  import('./pages/ResetPasswordPage').then((module) => ({
    default: module.ResetPasswordPage,
  }))
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((module) => ({
    default: module.SettingsPage,
  }))
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Suspense
          fallback={
            <div className="flex min-h-screen items-center justify-center text-sm text-[var(--text-secondary)]">
              Loading workspace...
            </div>
          }
        >
          <Routes>
            {/* Guest-only authentication routes */}
            <Route element={<GuestOnlyRoute />}>
              <Route element={<AuthLayout />}>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
              </Route>
            </Route>

            {/* Protected TeamBoard workspace routes */}
            <Route element={<ProtectedRoute />}>
              <Route element={<AppLayout />}>
                <Route index element={<OverviewPage />} />
                <Route path="/directory" element={<DirectoryPage />} />
                <Route path="/announcements" element={<AnnouncementsPage />} />
                <Route path="/documents" element={<DocumentsPage />} />
                <Route path="/events" element={<EventsPage />} />
                <Route path="/org-chart" element={<OrgChartPage />} />
                <Route path="/activity-logs" element={<ActivityLogsPage />} />
                <Route path="/departments" element={<DepartmentsPage />} />
                <Route path="/feedback" element={<FeedbackPage />} />
                <Route path="/settings" element={<SettingsPage />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
