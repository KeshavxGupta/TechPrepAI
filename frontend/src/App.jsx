import React, { Component, Suspense, lazy } from 'react';
import { ThemeProvider } from './context/ThemeContext';
import { RouterProvider, useRouter } from './context/RouterContext';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';

const ROUTE_LOADERS = {
  '/': () => import('./pages/public/HomePage'),
  '/login': () => import('./pages/public/LoginPage'),
  '/signup': () => import('./pages/public/SignupPage'),
  '/docs': () => import('./pages/public/DocsPage'),
  '/dsa-sheets': () => import('./pages/public/DsaSheetsPage'),
  '/partners': () => import('./pages/public/PartnersPage'),
  '/privacy': () => import('./pages/public/PrivacyPage'),
  '/security': () => import('./pages/public/SecurityPage'),
  '/terms': () => import('./pages/public/TermsPage'),
  '/dashboard': () => import('./pages/user/DashboardPage'),
  '/dsa-ide': () => import('./pages/user/DashboardPage'),
  '/placements': () => import('./pages/user/PlacementsPage'),
  '/planner': () => import('./pages/user/PlannerPage'),
  '/quiz-user': () => import('./pages/user/QuizUserPage'),
  '/interviews': () => import('./pages/user/MockInterviewPage'),
  '/resume-builder': () => import('./pages/user/DashboardPage'),
  '/admin': () => import('./pages/admin/AdminHubPage'),
  '/admin/dsa': () => import('./pages/admin/AdminDsaPage'),
  '/admin/resume-studio': () => import('./pages/admin/AdminResumeStudioPage')
};

const prefetched = new Set();
export function preloadRoute(path) {
  const clean = String(path || '/').split(/[?#]/)[0];
  const loader = ROUTE_LOADERS[clean] || (clean.startsWith('/dsa-ide/') ? ROUTE_LOADERS['/dsa-ide'] : null);
  if (!loader || prefetched.has(clean)) return;
  prefetched.add(clean);
  loader().catch(() => prefetched.delete(clean));
}

const NotFoundPage = lazy(() => import('./pages/public/NotFoundPage'));
const ROUTES = Object.fromEntries(
  Object.entries(ROUTE_LOADERS).map(([path, loader]) => [path, lazy(loader)])
);

class RouteErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-surface-primary text-neutral-900 dark:text-neutral-100 p-6 text-center">
          <div className="max-w-sm space-y-4">
            <h2 className="text-lg font-extrabold">Something went wrong loading this view</h2>
            <p className="text-xs text-neutral-500">Refresh the page to restore your session cleanly.</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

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
    ROUTES[pathname] || (pathname.startsWith('/dsa-ide/') ? ROUTES['/dsa-ide'] : NotFoundPage);
  return (
    <RouteErrorBoundary key={pathname}>
      <Suspense fallback={<PageLoader />}>
        <PageComponent />
      </Suspense>
    </RouteErrorBoundary>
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
