import React, { lazy, Suspense } from 'react';
import { Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/common/Navbar';
import Sidebar from '../components/common/Sidebar';
import Footer from '../components/common/Footer';
import ErrorBoundary from '../components/common/ErrorBoundary';

// Eager critical entry pages
import HomePage from '../pages/public/HomePage';
import LoginPage from '../pages/auth/LoginPage';

// Lazy-loaded Public Pages
const CoursesPage = lazy(() => import('../pages/public/CoursesPage'));
const InternshipsPage = lazy(() => import('../pages/public/InternshipsPage'));
const ProductsPage = lazy(() => import('../pages/public/ProductsPage'));
const AboutUsPage = lazy(() => import('../pages/public/AboutUsPage'));
const ContactUsPage = lazy(() => import('../pages/public/ContactUsPage'));
const ForgotPasswordPage = lazy(() => import('../pages/public/ForgotPasswordPage'));
const NotFoundPage = lazy(() => import('../pages/public/NotFoundPage'));
const UnauthorizedPage = lazy(() => import('../pages/public/UnauthorizedPage'));
const ServerErrorPage = lazy(() => import('../pages/public/ServerErrorPage'));

// Lazy-loaded Student Pages
const StudentDashboard = lazy(() => import('../pages/student/StudentDashboard'));
const CourseDetailsPage = lazy(() => import('../pages/student/CourseDetailsPage'));
const DailyChallengePage = lazy(() => import('../pages/student/DailyChallengePage'));
const LearningPathPage = lazy(() => import('../pages/student/LearningPathPage'));
const LeaderboardPage = lazy(() => import('../pages/student/LeaderboardPage'));
const AchievementsPage = lazy(() => import('../pages/student/AchievementsPage'));
const ProgressPage = lazy(() => import('../pages/student/ProgressPage'));
const ProjectsPage = lazy(() => import('../pages/student/ProjectsPage'));
const AttendancePage = lazy(() => import('../pages/student/AttendancePage'));
const StudentLeavePage = lazy(() => import('../pages/student/StudentLeavePage'));
const StudentAnnouncementsPage = lazy(() => import('../pages/student/StudentAnnouncementsPage'));
const StudentPaymentsPage = lazy(() => import('../pages/student/StudentPaymentsPage'));
const TemporaryTrainingDashboard = lazy(() => import('../pages/student/TemporaryTrainingDashboard'));
const TrainingPerformanceDashboard = lazy(() => import('../pages/admin/TrainingPerformanceDashboard'));
const AdaptiveQuestionRunnerPage = lazy(() => import('../pages/student/AdaptiveQuestionRunnerPage'));
const StudentInternshipDashboard = lazy(() => import('../pages/student/StudentInternshipDashboard'));
const CreativeWorkspacePage = lazy(() => import('../pages/student/CreativeWorkspacePage'));

// Lazy-loaded Tutor / Trainer Pages
const TrainerDashboard = lazy(() => import('../pages/trainer/TrainerDashboard'));
const AssignedStudentsPage = lazy(() => import('../pages/trainer/AssignedStudentsPage'));
const DailyReportSubmitPage = lazy(() => import('../pages/trainer/DailyReportSubmitPage'));
const TutorAttendancePage = lazy(() => import('../pages/trainer/TutorAttendancePage'));
const TutorAnnouncementsPage = lazy(() => import('../pages/trainer/TutorAnnouncementsPage'));
const TutorLearningProgressPage = lazy(() => import('../pages/trainer/TutorLearningProgressPage'));
const TutorPaymentFollowupPage = lazy(() => import('../pages/trainer/TutorPaymentFollowupPage'));

// Lazy-loaded Admin Pages
const AdminDashboard = lazy(() => import('../pages/admin/AdminDashboard'));
const AdminCommandCenterPage = lazy(() => import('../pages/admin/AdminCommandCenterPage'));
const AdminCourseManagementPage = lazy(() => import('../pages/admin/AdminCourseManagementPage'));
const AdminInternshipManagementPage = lazy(() => import('../pages/admin/AdminInternshipManagementPage'));
const AdminProjectManagementPage = lazy(() => import('../pages/admin/AdminProjectManagementPage'));
const AdminAnalyticsDashboard = lazy(() => import('../pages/admin/analytics/AdminAnalyticsDashboard'));
const StudentFeeManagementAnalyticsPage = lazy(() => import('../pages/admin/analytics/StudentFeeManagementAnalyticsPage'));
const CourseAnalyticsPage = lazy(() => import('../pages/admin/analytics/CourseAnalyticsPage'));
const InternshipAnalyticsPage = lazy(() => import('../pages/admin/analytics/InternshipAnalyticsPage'));
const ProductsAnalyticsPage = lazy(() => import('../pages/admin/analytics/ProductsAnalyticsPage'));
const CollegeTrainingAnalyticsPage = lazy(() => import('../pages/admin/analytics/CollegeTrainingAnalyticsPage'));
const CollegeProjectsAnalyticsPage = lazy(() => import('../pages/admin/analytics/CollegeProjectsAnalyticsPage'));
const AdminInternshipPaymentAnalyticsPage = lazy(() => import('../pages/admin/analytics/AdminInternshipPaymentAnalyticsPage'));
const BatchAndCollegePage = lazy(() => import('../pages/admin/BatchAndCollegePage'));
const BadgeXPConfigPage = lazy(() => import('../pages/admin/BadgeXPConfigPage'));
const UserManagementPage = lazy(() => import('../pages/admin/UserManagementPage'));
const AdminLiveMonitorPage = lazy(() => import('../pages/admin/AdminLiveMonitorPage'));
const AdminQuestionManagerPage = lazy(() => import('../pages/admin/AdminQuestionManagerPage'));
const AdminInquiriesPage = lazy(() => import('../pages/admin/AdminInquiriesPage'));
const AdminLmsManagementPage = lazy(() => import('../pages/admin/AdminLmsManagementPage'));
const AdminDomainManagementPage = lazy(() => import('../pages/admin/AdminDomainManagementPage'));
const AdminInternshipRecordsPage = lazy(() => import('../pages/admin/AdminInternshipRecordsPage'));
const AdminCourseDetailsPage = lazy(() => import('../pages/admin/CourseDetailsPage'));
const TutorManagementPage = lazy(() => import('../pages/admin/TutorManagementPage'));
const AdminAnnouncementPage = lazy(() => import('../pages/admin/AdminAnnouncementPage'));
const AdminOffersPage = lazy(() => import('../pages/admin/AdminOffersPage'));
const AdminErrorMonitoringPage = lazy(() => import('../pages/admin/AdminErrorMonitoringPage'));
const AlertHubPage = lazy(() => import('../pages/admin/AlertHubPage'));

// Lazy-loaded Interview & Game Pages
const ProgrammingGamesPage = lazy(() => import('../pages/interview-game/ProgrammingGamesPage'));
const QuestionWorkspacePage = lazy(() => import('../pages/interview-game/QuestionWorkspacePage'));
const InterviewModePage = lazy(() => import('../pages/interview-game/InterviewModePage'));
const InterviewProgressPage = lazy(() => import('../pages/interview-game/InterviewProgressPage'));

function RouteSkeleton() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-8">
      <div className="w-full max-w-2xl space-y-4 animate-pulse">
        <div className="h-6 bg-slate-200 rounded w-1/3" />
        <div className="h-32 bg-slate-100 rounded-xl w-full" />
        <div className="grid grid-cols-3 gap-4">
          <div className="h-20 bg-slate-100 rounded-xl" />
          <div className="h-20 bg-slate-100 rounded-xl" />
          <div className="h-20 bg-slate-100 rounded-xl" />
        </div>
      </div>
    </div>
  );
}

// Sandboxes
// (Interview Arena uses QuestionWorkspacePage)

// Auth Layout (Navbar only — NO Footer, locked to viewport height)
function AuthLayout() {
  return (
    <div className="h-[100dvh] flex flex-col bg-white text-[#172033] overflow-hidden">
      <Navbar />
      <main className="flex-1 min-h-0 overflow-hidden">
        <ErrorBoundary>
          <Outlet />
        </ErrorBoundary>
      </main>
    </div>
  );
}

// Public Layout (Navbar + Page + Footer; locks vertical scroll on Home Page '/')
function PublicLayout() {
  const location = useLocation();
  const isHomePage = location.pathname === '/';

  return (
    <div className={`${isHomePage ? 'h-[100dvh] overflow-hidden' : 'min-h-screen'} flex flex-col bg-white text-[#172033] overflow-x-hidden`}>
      <Navbar />
      <main className={`flex-1 ${isHomePage ? 'min-h-0 overflow-hidden' : ''}`}>
        <ErrorBoundary>
          <Outlet />
        </ErrorBoundary>
      </main>
      {!isHomePage && <Footer />}
    </div>
  );
}

// App Layout (Navbar + Fixed Sidebar + Content)
function AppLayout() {
  const { user } = useAuth();
  const location = useLocation();
  const isLmsPage = location.pathname.startsWith('/admin/lms');

  return (
    <div className={`min-h-screen flex flex-col bg-white text-[#172033] ${isLmsPage ? 'h-screen max-h-screen overflow-hidden' : ''}`}>
      <Navbar />
      {/* Sidebar is fixed, only render when authenticated */}
      {user && <Sidebar />}
      {/* Main content: offset by sidebar width on md+ only when sidebar is present */}
      <main className={`flex-1 ${user ? 'md:ml-64' : ''} ${isLmsPage ? 'min-h-0 overflow-y-auto p-3 md:p-5' : 'overflow-y-auto p-4 md:p-6 lg:p-8 min-h-[calc(100vh-4rem)]'} bg-white text-[#172033]`}>
        <ErrorBoundary>
          <Outlet />
        </ErrorBoundary>
      </main>
    </div>
  );
}

// Challenge Layout (Fullscreen sandbox with light theme container)
function SandboxLayout() {
  return (
    <div className="h-screen max-h-screen flex flex-col bg-white text-[#172033] overflow-hidden">
      <Navbar />
      <div className="flex-1 overflow-hidden">
        <ErrorBoundary>
          <Outlet />
        </ErrorBoundary>
      </div>
    </div>
  );
}

// Public Only Route Guard — Guest Only (Homepage, Login, Register, Forgot Password)
function PublicOnlyRoute() {
  const { user, loading, getRoleDashboard } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white text-slate-500 text-xs font-semibold">
        Authenticating session...
      </div>
    );
  }

  if (user) {
    return <Navigate to={getRoleDashboard(user.role)} replace />;
  }

  return <Outlet />;
}

// Role Protected Route Guard
function RoleProtectedRoute({ allowedRoles }) {
  const { user, loading, getRoleDashboard } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white text-slate-500 text-xs font-semibold">
        Authenticating role permissions...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const effectiveRole = user.role === 'trainer' ? 'tutor' : user.role;
  const isAuthorized = allowedRoles.includes(effectiveRole) || (allowedRoles.includes('tutor') && user.role === 'trainer');

  if (!isAuthorized) {
    return <Navigate to={getRoleDashboard(user.role)} replace />;
  }

  return <Outlet />;
}

// Universal Dashboard Redirect: Resolves authenticated users to role dashboard or visitors to /login
function DashboardRedirect() {
  const { user, loading, getRoleDashboard } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white text-slate-500 text-xs font-semibold">
        Resolving dashboard...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Navigate to={getRoleDashboard(user.role)} replace />;
}

export default function AppRoutes() {
  return (
    <Suspense fallback={<RouteSkeleton />}>
      <Routes>
      {/* Universal Dashboard Route */}
      <Route path="/dashboard" element={<DashboardRedirect />} />
      <Route path="/home" element={<Navigate to="/" replace />} />
      {/* Guest-Only Homepage & Auth Pages */}
      <Route element={<PublicOnlyRoute />}>
        {/* Main Website Homepage for Logged-Out Visitors */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
        </Route>

        {/* Login & Forgot Password Pages */}
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        </Route>
      </Route>

      {/* Public Pages with Footer */}
      <Route element={<PublicLayout />}>
        <Route path="/courses" element={<CoursesPage />} />
        <Route path="/internships" element={<InternshipsPage />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/about" element={<AboutUsPage />} />
        <Route path="/contact" element={<ContactUsPage />} />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />
        <Route path="/server-error" element={<ServerErrorPage />} />
        <Route path="/404" element={<NotFoundPage />} />
      </Route>

      {/* Fullscreen Sandbox Mock Interview & Question Workspace */}
      <Route element={<SandboxLayout />}>
        <Route path="/challenges/:id" element={<Navigate to="/interview-game" replace />} />
        <Route path="/interview-game/question/:id" element={<QuestionWorkspacePage />} />
        <Route path="/interview-game/interview-mode" element={<InterviewModePage />} />
      </Route>

      {/* Full-Screen Student Creative Studio Workspace (No Navbar / No Sidebar) */}
      <Route element={<RoleProtectedRoute allowedRoles={['student']} />}>
        <Route path="/student/workspace/:questionId" element={<CreativeWorkspacePage />} />
      </Route>

      {/* Authenticated / App Layout Pages */}
      <Route element={<AppLayout />}>
        {/* Practice Arena (Accessible to visitors & authenticated users) */}
        <Route path="/games" element={<Navigate to="/interview-game" replace />} />
        <Route path="/games/*" element={<Navigate to="/interview-game" replace />} />
        <Route path="/interview-game" element={<ProgrammingGamesPage />} />
        <Route path="/interview-game/progress" element={<InterviewProgressPage />} />

        {/* Shared Authenticated Routes */}
        <Route element={<RoleProtectedRoute allowedRoles={['student', 'tutor', 'trainer', 'admin']} />}>
          <Route path="/leaderboard" element={<LeaderboardPage />} />
          <Route path="/projects" element={<ProjectsPage />} />
        </Route>

        {/* Student-Only Protected Routes */}
        <Route element={<RoleProtectedRoute allowedRoles={['student']} />}>
          <Route path="/student" element={<StudentDashboard />} />
          <Route path="/student/dashboard" element={<StudentDashboard />} />
          <Route path="/student/course" element={<CourseDetailsPage />} />
          <Route path="/student/domain" element={<Navigate to="/student/course" replace />} />
          <Route path="/daily-challenge" element={<DailyChallengePage />} />
          <Route path="/learning-path" element={<LearningPathPage />} />
          <Route path="/achievements" element={<AchievementsPage />} />
          <Route path="/progress" element={<ProgressPage />} />
          <Route path="/student/attendance" element={<AttendancePage />} />
          <Route path="/student/training" element={<TemporaryTrainingDashboard />} />
          <Route path="/student/leave" element={<StudentLeavePage />} />
          <Route path="/student/announcements" element={<StudentAnnouncementsPage />} />
          <Route path="/student/payments" element={<StudentPaymentsPage />} />
          <Route path="/student/internship" element={<StudentInternshipDashboard />} />
          <Route path="/student/adaptive-questions/:courseId" element={<AdaptiveQuestionRunnerPage />} />
          <Route path="/adaptive-questions/:courseId" element={<AdaptiveQuestionRunnerPage />} />
        </Route>

        {/* Tutor / Trainer Protected Routes */}
        <Route element={<RoleProtectedRoute allowedRoles={['tutor', 'trainer']} />}>
          <Route path="/tutor" element={<TrainerDashboard />} />
          <Route path="/tutor/dashboard" element={<TrainerDashboard />} />
          <Route path="/trainer" element={<TrainerDashboard />} />
          <Route path="/trainer/training-performance" element={<TrainingPerformanceDashboard />} />
          <Route path="/trainer/students" element={<AssignedStudentsPage />} />
          <Route path="/trainer/daily-report" element={<DailyReportSubmitPage />} />
          <Route path="/trainer/learning-progress" element={<TutorLearningProgressPage />} />
          <Route path="/trainer/attendance" element={<TutorAttendancePage />} />
          <Route path="/attendance" element={<TutorAttendancePage />} />
          <Route path="/trainer/announcements" element={<TutorAnnouncementsPage />} />
          <Route path="/trainer/payments" element={<TutorPaymentFollowupPage />} />
        </Route>

        {/* Admin Protected Routes */}
        <Route element={<RoleProtectedRoute allowedRoles={['admin']} />}>
          <Route path="/admin" element={<AdminCommandCenterPage />} />
          <Route path="/admin/dashboard" element={<AdminCommandCenterPage />} />
          <Route path="/admin/command-center" element={<AdminCommandCenterPage />} />
          <Route path="/admin/analytics" element={<AdminAnalyticsDashboard />} />
          <Route path="/admin/training-performance" element={<TrainingPerformanceDashboard />} />
          <Route path="/admin/analytics/fees" element={<StudentFeeManagementAnalyticsPage />} />
          <Route path="/admin/analytics/payments" element={<StudentFeeManagementAnalyticsPage />} />
          <Route path="/admin/fee-management" element={<Navigate to="/admin/analytics/fees" replace />} />
          <Route path="/admin/analytics/courses" element={<CourseAnalyticsPage />} />
          <Route path="/admin/analytics/internships" element={<InternshipAnalyticsPage />} />
          <Route path="/admin/internship-payments" element={<Navigate to="/admin/analytics/fees?tab=internship" replace />} />
          <Route path="/admin/analytics/products" element={<ProductsAnalyticsPage />} />
          <Route path="/admin/analytics/college-training" element={<CollegeTrainingAnalyticsPage />} />
          <Route path="/admin/analytics/college-projects" element={<CollegeProjectsAnalyticsPage />} />
          <Route path="/admin/courses" element={<AdminCourseManagementPage />} />
          <Route path="/admin/internships" element={<AdminInternshipManagementPage />} />
          <Route path="/admin/projects" element={<AdminProjectManagementPage />} />
          <Route path="/admin/alert-hub" element={<AlertHubPage />} />
          <Route path="/admin/announcements" element={<Navigate to="/admin/alert-hub?tab=announcements" replace />} />
          <Route path="/admin/live-monitor" element={<AdminLiveMonitorPage />} />
          <Route path="/admin/interview-questions" element={<AdminQuestionManagerPage />} />
          <Route path="/admin/challenges" element={<Navigate to="/admin/interview-questions" replace />} />
          <Route path="/admin/batches" element={<BatchAndCollegePage />} />
          <Route path="/admin/offers" element={<Navigate to="/admin/alert-hub?tab=offers" replace />} />
          <Route path="/admin/tutors" element={<TutorManagementPage />} />
          <Route path="/admin/badges" element={<BadgeXPConfigPage />} />
          <Route path="/admin/users" element={<UserManagementPage />} />
          <Route path="/admin/inquiries" element={<AdminInquiriesPage />} />
          <Route path="/admin/lms" element={<AdminLmsManagementPage />} />
          <Route path="/admin/syllabus" element={<Navigate to="/admin/courses" replace />} />
          <Route path="/admin/domain-management" element={<AdminDomainManagementPage />} />
          <Route path="/admin/internship-records" element={<AdminInternshipRecordsPage />} />
          <Route path="/admin/domain-management/courses/:courseId" element={<AdminCourseDetailsPage />} />
          <Route path="/admin/error-monitoring" element={<Navigate to="/admin/alert-hub?tab=error-monitoring" replace />} />
        </Route>
      </Route>

      {/* Root Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </Suspense>
  );
}
