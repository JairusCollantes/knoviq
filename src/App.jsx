import { BrowserRouter, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import ErrorBoundary from './components/ErrorBoundary';
import { DotBackgroundDemo } from './components/dot-background-demo';
import { AuthProvider } from './context/AuthContext';
import RequireAuth from './components/RequireAuth';
import Landing, { LandingNav } from './pages/Landing';
import Learn from './pages/Learn';
import Library from './pages/Library';
import Results from './pages/Results';
import Profile from './pages/Profile';
import Login from './pages/Login';
import AuthCallback from './pages/AuthCallback';
import Privacy from './pages/Privacy';
import Terms from './pages/Terms';
import NotFound from './pages/NotFound';
import { Analytics } from '@vercel/analytics/react';

function AppRoutes() {
  const { pathname } = useLocation();
  const isLanding = pathname === '/';

  return (
    <>
      {isLanding && <LandingNav />}
      {!isLanding && <Navbar />}
      <main id="main-content">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/dashboard" element={<Navigate to="/library" replace />} />
          <Route path="/library" element={<RequireAuth><Library /></RequireAuth>} />
          <Route path="/learn/:lessonId" element={<RequireAuth><Learn /></RequireAuth>} />
          <Route path="/results" element={<Navigate to="/library" replace />} />
          <Route path="/results/:attemptId" element={<RequireAuth><Results /></RequireAuth>} />
          <Route path="/profile" element={<RequireAuth><Profile /></RequireAuth>} />
          <Route path="/login" element={<Login />} />
          <Route path="/auth/callback" element={<AuthCallback />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      {!isLanding && (
        <footer className="site-footer">
          <span>Knoviq — study at your own pace.</span>
          <nav className="site-footer__links" aria-label="Legal">
            <Link to="/privacy">Privacy</Link>
            <Link to="/terms">Terms</Link>
            <a href="mailto:jairuscollantes0@gmail.com">Contact</a>
          </nav>
        </footer>
      )}
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Analytics />
      <ErrorBoundary>
        <AuthProvider>
          <DotBackgroundDemo>
            <a className="skip-link" href="#main-content">
              Skip to content
            </a>
            <AppRoutes />
          </DotBackgroundDemo>
        </AuthProvider>
      </ErrorBoundary>
    </BrowserRouter>
  );
}
