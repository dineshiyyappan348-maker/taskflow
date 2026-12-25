import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { ThemeProvider } from '@/context/ThemeContext';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { DataProvider } from '@/context/DataContext';
import { AppShell } from '@/components/layout/AppShell';
import { PageTransition } from '@/components/motion/MotionPrimitives';
import { Skeleton } from '@/components/ui/inputs';

// Route-level code splitting for fast initial loads
const LandingPage = lazy(() => import('@/pages/LandingPage').then((m) => ({ default: m.LandingPage })));
const AuthPage = lazy(() => import('@/pages/AuthPage').then((m) => ({ default: m.AuthPage })));
const DashboardPage = lazy(() => import('@/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const AssistantPage = lazy(() => import('@/pages/AssistantPage').then((m) => ({ default: m.AssistantPage })));
const TasksPage = lazy(() => import('@/pages/TasksPage').then((m) => ({ default: m.TasksPage })));
const CalendarPage = lazy(() => import('@/pages/CalendarPage').then((m) => ({ default: m.CalendarPage })));
const DailyPlannerPage = lazy(() => import('@/pages/DailyPlannerPage').then((m) => ({ default: m.DailyPlannerPage })));
const GymFitnessPage = lazy(() => import('@/pages/GymFitnessPage').then((m) => ({ default: m.GymFitnessPage })));
const HabitTrackerPage = lazy(() => import('@/pages/HabitTrackerPage').then((m) => ({ default: m.HabitTrackerPage })));
const WorkoutPlannerPage = lazy(() => import('@/pages/WorkoutPlannerPage').then((m) => ({ default: m.WorkoutPlannerPage })));
const WorkoutHistoryPage = lazy(() => import('@/pages/WorkoutHistoryPage').then((m) => ({ default: m.WorkoutHistoryPage })));
const MonthlyReportsPage = lazy(() => import('@/pages/MonthlyReportsPage').then((m) => ({ default: m.MonthlyReportsPage })));
const InsightsPage = lazy(() => import('@/pages/InsightsPage').then((m) => ({ default: m.InsightsPage })));
const NotesPage = lazy(() => import('@/pages/NotesPage').then((m) => ({ default: m.NotesPage })));
const RemindersPage = lazy(() => import('@/pages/RemindersPage').then((m) => ({ default: m.RemindersPage })));
const ApprovalCenterPage = lazy(() => import('@/pages/ApprovalCenterPage').then((m) => ({ default: m.ApprovalCenterPage })));
const SettingsPage = lazy(() => import('@/pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 60_000, retry: 1 },
  },
});

function RouteFallback() {
  return (
    <div className="space-y-4 py-6">
      <Skeleton className="h-9 w-64" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
      </div>
      <Skeleton className="h-72 w-full" />
    </div>
  );
}

function AppRoutes() {
  const { loading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background text-sm text-muted-foreground">
        <div className="h-8 w-8 rounded-full border-2 border-primary/30 border-t-primary animate-spin" />
        <span>Loading Task Flow...</span>
      </div>
    );
  }

  // Standalone full-screen marketing / landing experience
  if (location.pathname === '/landing' || location.pathname === '/welcome') {
    return (
      <Suspense fallback={<RouteFallback />}>
        <LandingPage />
      </Suspense>
    );
  }

  // Always show Login Page first until the user signs in or enters Demo Mode
  if (location.pathname === '/auth' || !isAuthenticated) {
    return (
      <Suspense fallback={<RouteFallback />}>
        <AuthPage />
      </Suspense>
    );
  }

  return (
    <DataProvider>
      <AppShell>
        <Suspense fallback={<RouteFallback />}>
          <AnimatePresence mode="wait">
            <PageTransition key={location.pathname}>
              <Routes location={location}>
                <Route path="/" element={<DashboardPage />} />
                <Route path="/assistant" element={<AssistantPage />} />
                <Route path="/tasks" element={<TasksPage />} />
                <Route path="/calendar" element={<CalendarPage />} />
                <Route path="/planner" element={<DailyPlannerPage />} />
                <Route path="/fitness" element={<GymFitnessPage />} />
                <Route path="/habits" element={<HabitTrackerPage />} />
                <Route path="/workout-planner" element={<WorkoutPlannerPage />} />
                <Route path="/workout-history" element={<WorkoutHistoryPage />} />
                <Route path="/reports" element={<MonthlyReportsPage />} />
                <Route path="/insights" element={<InsightsPage />} />
                <Route path="/notes" element={<NotesPage />} />
                <Route path="/reminders" element={<RemindersPage />} />
                <Route path="/approvals" element={<ApprovalCenterPage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </PageTransition>
          </AnimatePresence>
        </Suspense>
      </AppShell>
    </DataProvider>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <AuthProvider>
            <BrowserRouter>
              <AppRoutes />
            </BrowserRouter>
            <Toaster position="bottom-right" richColors theme="system" />
          </AuthProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </MotionConfig>
  );
}
