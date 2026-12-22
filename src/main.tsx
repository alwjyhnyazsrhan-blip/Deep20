import React, { StrictMode, Component, ReactNode, ErrorInfo, Suspense, lazy, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { isInstalledAppContext } from './hooks/usePWAInstall.ts';
import './index.css';

const MODULE_RETRY_KEY = 'kod_module_reload_attempted';

function isModuleImportError(error: unknown): boolean {
  const msg = String((error as any)?.message || error || '').toLowerCase();
  return (
    msg.includes('importing a module script failed') ||
    msg.includes('failed to fetch dynamically imported module') ||
    msg.includes('error loading dynamically imported module') ||
    msg.includes('loading chunk') ||
    msg.includes('loading css chunk') ||
    msg.includes('unable to preload css') ||
    msg.includes('dynamically imported module')
  );
}

function attemptSilentCacheReload(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const lastAttempt = Number(sessionStorage.getItem(MODULE_RETRY_KEY) || '0');
    const now = Date.now();
    // Guard against reload loops (allow at most 1 automatic reload per 20 seconds)
    if (lastAttempt && now - lastAttempt < 20000) {
      return false;
    }
    sessionStorage.setItem(MODULE_RETRY_KEY, String(now));
  } catch {
    return false;
  }

  const performReload = () => {
    try {
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.set('_r', String(Date.now()));
      window.location.replace(nextUrl.toString());
    } catch {
      window.location.reload();
    }
  };

  try {
    const tasks: Promise<unknown>[] = [];
    if ('serviceWorker' in navigator) {
      tasks.push(
        navigator.serviceWorker
          .getRegistrations()
          .then((regs) => Promise.all(regs.map((r) => r.unregister())))
          .catch(() => {})
      );
    }
    if ('caches' in window) {
      tasks.push(
        caches
          .keys()
          .then((names) => Promise.all(names.map((name) => caches.delete(name))))
          .catch(() => {})
      );
    }
    Promise.race([
      Promise.all(tasks),
      new Promise((resolve) => window.setTimeout(resolve, 600)),
    ]).finally(performReload);
  } catch {
    performReload();
  }
  return true;
}

function importWithRecovery<T>(importer: () => Promise<T>): Promise<T> {
  return importer().catch((err) => {
    if (!isModuleImportError(err)) {
      throw err;
    }
    return new Promise<T>((resolve, reject) => {
      window.setTimeout(() => {
        importer()
          .then((mod) => {
            try {
              sessionStorage.removeItem(MODULE_RETRY_KEY);
            } catch {}
            resolve(mod);
          })
          .catch((retryErr) => {
            if (isModuleImportError(retryErr) && attemptSilentCacheReload()) {
              // Keep pending briefly while the page cleanly reloads fresh assets
              return;
            }
            reject(retryErr);
          });
      }, 350);
    });
  });
}

if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    attemptSilentCacheReload();
  });
}

const loadAppModule = () => importWithRecovery(() => import('./App.tsx'));
const loadDownloadPageModule = () => importWithRecovery(() => import('./components/DownloadPage.tsx'));

if (typeof window !== 'undefined') {
  if (isInstalledAppContext()) {
    void loadAppModule();
  }
}

const App = lazy(loadAppModule);
const DownloadPage = lazy(loadDownloadPageModule);

const RouteLoadFallback: React.FC = () => (
  <div className="initial-loader" style={{ minHeight: '100dvh' }}>
    <div style={{ fontSize: '40px' }}>⚓</div>
    <div className="initial-spinner" />
  </div>
);

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  isRecovering: boolean;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = { hasError: false, error: null, isRecovering: false };

  constructor(props: ErrorBoundaryProps) {
    super(props);
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error, isRecovering: isModuleImportError(error) };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    if (isModuleImportError(error) && attemptSilentCacheReload()) {
      return;
    }
    if (this.state.isRecovering) {
      this.setState({ isRecovering: false });
    }
    console.error('[CRITICAL RUNTIME ERROR in React Tree]:', error, errorInfo);
  }

  handleReload = () => {
    if (typeof (window as any).clearCacheAndReload === 'function') {
      (window as any).clearCacheAndReload();
    } else {
      window.location.reload();
    }
  };

  render() {
    if (this.state.hasError) {
      if (this.state.isRecovering) {
        return <RouteLoadFallback />;
      }
      return (
        <div style={{
          minHeight: '100vh',
          backgroundColor: '#0b1329',
          color: '#ffffff',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          direction: 'rtl',
          textAlign: 'center'
        }}>
          <div style={{
            background: 'rgba(15, 23, 42, 0.92)',
            border: '2px solid #ef4444',
            borderRadius: '16px',
            padding: '28px 24px',
            maxWidth: '480px',
            width: '100%',
            boxShadow: '0 20px 40px rgba(0,0,0,0.8)'
          }}>
            <div style={{ fontSize: '40px', marginBottom: '12px' }}>⚓</div>
            <h2 style={{ fontSize: '20px', fontWeight: 'bold', color: '#f87171', margin: '0 0 10px' }}>
              تعذر استئناف رحلة اللعبة
            </h2>
            <p style={{ fontSize: '13px', color: '#94a3b8', lineHeight: '1.6', marginBottom: '16px' }}>
              حدث تعذر غير متوقع أثناء تشغيل واجهة اللعبة. اضغط على زر التحديث لإعادة التحميل من السيرفر مباشرة.
            </p>
            <div style={{
              background: 'rgba(0,0,0,0.4)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              borderRadius: '8px',
              padding: '10px',
              fontSize: '11px',
              color: '#fca5a5',
              fontFamily: 'monospace',
              marginBottom: '20px',
              wordBreak: 'break-all'
            }}>
              {this.state.error?.message || 'Unexpected application error'}
            </div>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                onClick={this.handleReload}
                style={{
                  background: 'linear-gradient(135deg, #eab308, #ca8a04)',
                  color: '#0f172a',
                  border: 'none',
                  padding: '10px 20px',
                  borderRadius: '10px',
                  fontWeight: 'bold',
                  fontSize: '14px',
                  cursor: 'pointer'
                }}
              >
                تحديث اللعبة 🔄
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

function normalizePath(pathname: string): string {
  const cleaned = String(pathname || '/').replace(/\/+$/, '');
  return cleaned || '/';
}

const RootGate: React.FC = () => {
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? normalizePath(window.location.pathname) : '/'
  );
  const [isInstalled, setIsInstalled] = useState<boolean>(() => isInstalledAppContext());

  useEffect(() => {
    const syncPath = () => setPathname(normalizePath(window.location.pathname));
    const syncDisplayMode = () => setIsInstalled(isInstalledAppContext());

    const mqlStandalone = window.matchMedia('(display-mode: standalone)');
    const mqlFullscreen = window.matchMedia('(display-mode: fullscreen)');
    const mqlMinimal = window.matchMedia('(display-mode: minimal-ui)');

    window.addEventListener('popstate', syncPath);
    window.addEventListener('kod-navigate', syncPath);
    window.addEventListener('appinstalled', syncDisplayMode);
    [mqlStandalone, mqlFullscreen, mqlMinimal].forEach((mql) => {
      if (mql.addEventListener) mql.addEventListener('change', syncDisplayMode);
    });

    return () => {
      window.removeEventListener('popstate', syncPath);
      window.removeEventListener('kod-navigate', syncPath);
      window.removeEventListener('appinstalled', syncDisplayMode);
      [mqlStandalone, mqlFullscreen, mqlMinimal].forEach((mql) => {
        if (mql.removeEventListener) mql.removeEventListener('change', syncDisplayMode);
      });
    };
  }, []);

  // Only allow the game to open inside an installed app context (Android APK/TWA, Windows PC, iOS Home Screen).
  // Any visit from a regular web browser strictly shows the 3-package download page.
  return (
    <Suspense fallback={<RouteLoadFallback />}>
      {!isInstalled || pathname === '/download' ? <DownloadPage /> : <App />}
    </Suspense>
  );
};

if (typeof window !== 'undefined') {
  window.addEventListener('unhandledrejection', (event) => {
    const msg = event.reason?.message || String(event.reason || '');
    if (msg.includes('WebSocket') || msg.includes('closed without opened') || msg.includes('ws://') || msg.includes('wss://')) {
      event.preventDefault();
      return;
    }
    console.warn('[Global Unhandled Rejection Prevented]:', event.reason);
    event.preventDefault();
  });
}

const rootElement = document.getElementById('root');
if (rootElement) {
  createRoot(rootElement).render(
    <StrictMode>
      <ErrorBoundary>
        <RootGate />
      </ErrorBoundary>
    </StrictMode>
  );
  (window as any).__appLoaded = true;
}

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
      // Service worker registration optional if blocked by private browsing / browser policy
    });
  });
}
