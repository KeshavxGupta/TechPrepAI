import React, { Suspense, lazy } from 'react';
import { ThemeProvider } from './context/ThemeContext';
import { RouterProvider, useRouter } from './context/RouterContext';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';

const HomePage = lazy(() => import('./pages/public/HomePage'));
const LoginPage = lazy(() => import('./pages/public/LoginPage'));
const SignupPage = lazy(() => import('./pages/public/SignupPage'));
const DocsPage = lazy(() => import('./pages/public/DocsPage'));
const DsaSheetsPage = lazy(() => import('./pages/public/DsaSheetsPage'));
const PartnersPage = lazy(() => import('./pages/public/PartnersPage'));
const PrivacyPage = lazy(() => import('./pages/public/PrivacyPage'));
const SecurityPage = lazy(() => import('./pages/public/SecurityPage'));
const TermsPage = lazy(() => import('./pages/public/TermsPage'));
const NotFoundPage = lazy(() => import('./pages/public/NotFoundPage'));

const DashboardPage = lazy(() => import('./pages/user/DashboardPage'));
const PlacementsPage = lazy(() => import('./pages/user/PlacementsPage'));
const PlannerPage = lazy(() => import('./pages/user/PlannerPage'));
const QuizUserPage = lazy(() => import('./pages/user/QuizUserPage'));
const MockInterviewPage = lazy(() => import('./pages/user/MockInterviewPage'));

const AdminHubPage = lazy(() => import('./pages/admin/AdminHubPage'));
const AdminDsaPage = lazy(() => import('./pages/admin/AdminDsaPage'));
const AdminResumeStudioPage = lazy(() => import('./pages/admin/AdminResumeStudioPage'));

const ROUTES = {
  '/': HomePage,
  '/login': LoginPage,
  '/signup': SignupPage,
  '/docs': DocsPage,
  '/dsa-sheets': DsaSheetsPage,
  '/partners': PartnersPage,
  '/privacy': PrivacyPage,
  '/security': SecurityPage,
  '/terms': TermsPage,
  '/dashboard': DashboardPage,
  '/dsa-ide': DashboardPage,
  '/placements': PlacementsPage,
  '/planner': PlannerPage,
  '/quiz-user': QuizUserPage,
  '/interviews': MockInterviewPage,
  '/resume-builder': DashboardPage,
  '/admin': AdminHubPage,
  '/admin/dsa': AdminDsaPage,
  '/admin/resume-studio': AdminResumeStudioPage
};

function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-surface-primary text-neutral-500 text-xs font-mono">
      <div className="flex items-center gap-2.5">
        <span className="w-2 h-2 rounded-full bg-blue-500 animate-ping" />
        <span>Loading workspace...</span>
      </div>
    </div>
  );
}

function AppRoutes() {
  const { pathname } = useRouter();
  const PageComponent =
    ROUTES[pathname] || (pathname.startsWith('/dsa-ide/') ? DashboardPage : NotFoundPage);
  return (
    <Suspense fallback={<PageLoader />}>
      <PageComponent />
    </Suspense>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <RouterProvider>
            <AppRoutes />
          </RouterProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
