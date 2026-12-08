import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

const RouterContext = createContext(null);

const LEGACY_MAP = {
  '/index.html': '/',
  '/pages/public/login.html': '/login',
  '/pages/public/signup.html': '/signup',
  '/pages/public/docs.html': '/docs',
  '/pages/public/dsa-sheets.html': '/dsa-sheets',
  '/pages/public/partners.html': '/partners',
  '/pages/public/privacy.html': '/privacy',
  '/pages/public/security.html': '/security',
  '/pages/public/terms.html': '/terms',
  '/pages/user/dashboard.html': '/dashboard',
  '/pages/user/dsa-ide.html': '/dsa-ide',
  '/pages/user/placements.html': '/placements',
  '/pages/user/planner.html': '/planner',
  '/pages/user/quiz-user.html': '/quiz-user',
  '/pages/user/interviews.html': '/interviews',
  '/pages/user/resume-builder.html': '/resume-builder',
  '/pages/admin/admin-hub.html': '/admin',
  '/pages/admin/admin-dsa.html': '/admin/dsa',
  '/pages/admin/admin-resume-studio.html': '/admin/resume-studio'
};

export function normalizePath(pathname) {
  if (!pathname) return '/';
  const [clean] = pathname.split('?');
  if (LEGACY_MAP[clean]) return LEGACY_MAP[clean];
  return clean.length > 1 && clean.endsWith('/') ? clean.slice(0, -1) : clean;
}

export function RouterProvider({ children }) {
  const [location, setLocation] = useState(() => ({
    pathname: normalizePath(window.location.pathname),
    search: window.location.search,
    hash: window.location.hash
  }));

  useEffect(() => {
    const onPop = () => {
      setLocation({
        pathname: normalizePath(window.location.pathname),
        search: window.location.search,
        hash: window.location.hash
      });
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((to, options = {}) => {
    if (typeof to === 'number') {
      window.history.go(to);
      return;
    }
    const [rawPath, hashPart] = String(to).split('#');
    const [pathOnly, searchPart] = rawPath.split('?');
    const targetPath = normalizePath(pathOnly || '/');
    const fullUrl = targetPath + (searchPart ? `?${searchPart}` : '') + (hashPart ? `#${hashPart}` : '');
    if (options.replace) {
      window.history.replaceState({}, '', fullUrl);
    } else {
      window.history.pushState({}, '', fullUrl);
    }
    setLocation({
      pathname: targetPath,
      search: searchPart ? `?${searchPart}` : '',
      hash: hashPart ? `#${hashPart}` : ''
    });
    if (hashPart) {
      setTimeout(() => {
        const el = document.getElementById(hashPart);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 50);
    } else {
      window.scrollTo(0, 0);
    }
  }, []);

  return (
    <RouterContext.Provider value={{ ...location, navigate }}>
      {children}
    </RouterContext.Provider>
  );
}

export function useRouter() {
  const ctx = useContext(RouterContext);
  if (!ctx) throw new Error('useRouter must be used within RouterProvider');
  return ctx;
}

export function Link({ to, className = '', children, onClick, ...rest }) {
  const { navigate } = useRouter();
  const handleClick = (e) => {
    if (onClick) onClick(e);
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (typeof to === 'string' && (to.startsWith('http://') || to.startsWith('https://') || to.startsWith('mailto:'))) {
      return;
    }
    e.preventDefault();
    navigate(to);
  };
  return (
    <a href={to} onClick={handleClick} className={className} {...rest}>
      {children}
    </a>
  );
}
