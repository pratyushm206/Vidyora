import React, { Component, lazy, Suspense, useState, useEffect } from 'react';
import { Routes, Route, useLocation, Navigate } from 'react-router-dom';
import Header from './components/Header';
import Study from './pages/Study';
import LandingPage from './pages/LandingPage';
import SiteFooter from './components/SiteFooter';
import { LoginPage, SignupPage } from './pages/AuthPages';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const Ingest = lazy(() => import('./pages/Ingest'));
const Quiz = lazy(() => import('./pages/Quiz'));
const Planner = lazy(() => import('./pages/Planner'));
const Progress = lazy(() => import('./pages/Progress'));
const Summaries = lazy(() => import('./pages/Summaries'));
const LibraryPage = lazy(() => import('./pages/Library'));
const PdfViewer = lazy(() => import('./pages/PdfViewer'));
const Settings = lazy(() => import('./pages/Settings'));

class PageErrorBoundary extends Component {
    state = { failed: false };

    static getDerivedStateFromError() {
        return { failed: true };
    }

    componentDidCatch(error) {
        console.error('Page failed to render:', error);
    }

    render() {
        if (this.state.failed) {
            return <section role="alert" className="mx-auto max-w-2xl rounded-xl border border-red-300 bg-red-50 p-6 text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-100">
                <h1 className="text-xl font-bold">This page could not be displayed</h1>
                <p className="mt-2">Reload the page. If this keeps happening, check the browser console for the error.</p>
                <button className="mt-4 rounded-lg bg-red-700 px-4 py-2 font-semibold text-white" onClick={() => window.location.reload()}>Reload page</button>
            </section>;
        }
        return this.props.children;
    }
}

function RequireAuth({ children }) {
    let session = null;
    try { session = JSON.parse(localStorage.getItem('vidyora.auth.session') || 'null'); } catch { /* invalid session is treated as signed out */ }
    return session?.access_token ? children : <Navigate to="/login" replace />;
}

function App() {
    const location = useLocation();
    const isAuthPage = ['/login', '/signup'].includes(location.pathname);
    const isPdfViewer = /^\/library\/[^/]+\/view$/.test(location.pathname);
    const isStudy = location.pathname === '/study';
    const [darkMode, setDarkMode] = useState(() => {
        return localStorage.getItem('theme') === 'dark';
    });

    useEffect(() => {
        if (darkMode) {
            document.documentElement.classList.add('dark');
            localStorage.setItem('theme', 'dark');
        } else {
            document.documentElement.classList.remove('dark');
            localStorage.setItem('theme', 'light');
        }
    }, [darkMode]);

    const toggleTheme = () => setDarkMode(!darkMode);

    return (
        <div className={`${isPdfViewer ? 'h-[100dvh] overflow-hidden' : isStudy ? 'flex h-[100dvh] flex-col overflow-hidden' : 'flex min-h-[100dvh] flex-col'} bg-gray-50 text-gray-900 transition-colors duration-200 dark:bg-gray-900 dark:text-gray-100`}>
            {location.pathname !== '/' && !isPdfViewer && <Header toggleTheme={toggleTheme} darkMode={darkMode} />}
            <main className={`${isPdfViewer ? 'h-[100dvh]' : isStudy ? 'min-h-0 flex-1 overflow-hidden' : 'flex-1'} ${location.pathname === '/' || isAuthPage || isPdfViewer ? '' : isStudy ? 'w-full' : 'container mx-auto w-full px-4 py-8'}`}>
              <PageErrorBoundary>
                <Suspense fallback={<div className="py-16 text-center" role="status">Loading page…</div>}>
                    <Routes>
                        <Route path="/" element={<LandingPage />} />
                        <Route path="/login" element={<LoginPage />} />
                        <Route path="/signup" element={<SignupPage />} />
                        <Route path="/app" element={<RequireAuth><Dashboard /></RequireAuth>} />
                        <Route path="/ingest" element={<RequireAuth><Ingest /></RequireAuth>} />
                        <Route path="/library" element={<RequireAuth><LibraryPage /></RequireAuth>} />
                        <Route path="/library/:documentId/view" element={<RequireAuth><PdfViewer /></RequireAuth>} />
                        <Route path="/study" element={<RequireAuth><Study /></RequireAuth>} />
                        <Route path="/summaries" element={<RequireAuth><Summaries /></RequireAuth>} />
                        <Route path="/quiz" element={<RequireAuth><Quiz /></RequireAuth>} />
                        <Route path="/planner" element={<RequireAuth><Planner /></RequireAuth>} />
                        <Route path="/settings" element={<RequireAuth><Settings darkMode={darkMode} toggleTheme={toggleTheme} /></RequireAuth>} />
                        <Route path="/progress" element={<RequireAuth><Progress /></RequireAuth>} />
                    </Routes>
                </Suspense>
              </PageErrorBoundary>
            </main>
            {!isPdfViewer && !isStudy && <SiteFooter full={location.pathname === '/'} />}
        </div>
    );
}

export default App;
