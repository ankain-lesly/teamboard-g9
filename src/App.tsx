import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './layouts/AppLayout';
import { AnnouncementsPage } from './pages/AnnouncementsPage';
import { DepartmentsPage } from './pages/DepartmentsPage';
import { DirectoryPage } from './pages/DirectoryPage';
import { DocumentsPage } from './pages/DocumentsPage';
import { FeedbackPage } from './pages/FeedbackPage';
import { OverviewPage } from './pages/OverviewPage';
import { SettingsPage } from './pages/SettingsPage';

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
        <Routes>
          <Route element={<AppLayout />}>
            <Route index element={<OverviewPage />} />
            <Route path="/directory" element={<DirectoryPage />} />
            <Route path="/announcements" element={<AnnouncementsPage />} />
            <Route path="/documents" element={<DocumentsPage />} />
            <Route path="/departments" element={<DepartmentsPage />} />
            <Route path="/feedback" element={<FeedbackPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
