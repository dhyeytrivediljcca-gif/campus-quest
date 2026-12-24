import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'framer-motion';
import { LandingPage } from '@/pages/LandingPage';
import { GamePage } from '@/pages/GamePage';
import { MapPage } from '@/pages/MapPage';
import { LeaderboardPage } from '@/pages/LeaderboardPage';
import { CompletedPage } from '@/pages/CompletedPage';
import { Lab18 } from '@/components/lab/Lab18';
import { Lab19 } from '@/components/lab/Lab19';
import { ClassroomPage } from '@/pages/ClassroomPage';
import { AdminLoginPage } from '@/pages/admin/AdminLoginPage';
import { AdminLayout } from '@/layouts/AdminLayout';
import { AdminOverviewPage } from '@/pages/admin/AdminOverviewPage';
import { AdminStudentsPage } from '@/pages/admin/AdminStudentsPage';
import { AdminQuestionsPage } from '@/pages/admin/AdminQuestionsPage';
import { AdminCheckpointsPage } from '@/pages/admin/AdminCheckpointsPage';
import { AdminLabsPage } from '@/pages/admin/AdminLabsPage';
import { AdminClassroomsPage } from '@/pages/admin/AdminClassroomsPage';
import { AdminStagesPage } from '@/pages/admin/AdminStagesPage';
import { AdminLeaderboardPage } from '@/pages/admin/AdminLeaderboardPage';
import { AdminAnalyticsPage } from '@/pages/admin/AdminAnalyticsPage';
import { AdminSettingsPage } from '@/pages/admin/AdminSettingsPage';
import { AdminActivityLogsPage } from '@/pages/admin/AdminActivityLogsPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 10_000,
      refetchOnWindowFocus: false,
    },
  },
});

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
        <Routes>
          {/* Public & Player Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/game" element={<GamePage />} />
          <Route path="/map" element={<MapPage />} />
          <Route path="/labs/lab-18" element={<Lab18 />} />
          <Route path="/labs/lab-19" element={<Lab19 />} />
          <Route path="/classrooms/class-15" element={<ClassroomPage classroomId="class-15" />} />
          <Route path="/classrooms/class-16" element={<ClassroomPage classroomId="class-16" />} />
          <Route path="/classrooms/class-17" element={<ClassroomPage classroomId="class-17" />} />
          <Route path="/leaderboard" element={<LeaderboardPage />} />
          <Route path="/completed" element={<CompletedPage />} />

          {/* Admin Auth */}
          <Route path="/admin/login" element={<AdminLoginPage />} />

          {/* Protected Admin Routes */}
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminOverviewPage />} />
            <Route path="students" element={<AdminStudentsPage />} />
            <Route path="questions" element={<AdminQuestionsPage />} />
            <Route path="checkpoints" element={<AdminCheckpointsPage />} />
            <Route path="labs" element={<AdminLabsPage />} />
            <Route path="classrooms" element={<AdminClassroomsPage />} />
            <Route path="stages" element={<AdminStagesPage />} />
            <Route path="leaderboard" element={<AdminLeaderboardPage />} />
            <Route path="analytics" element={<AdminAnalyticsPage />} />
            <Route path="settings" element={<AdminSettingsPage />} />
            <Route path="activity-logs" element={<AdminActivityLogsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
    </MotionConfig>
  );
}

export default App;
