import React, { StrictMode, Component, ReactNode, ErrorInfo, Suspense, lazy, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { isInstalledAppContext } from './hooks/usePWAInstall.ts';
import './index.css';

const loadAppModule = () => import('./App.tsx');
const loadDownloadPageModule = () => import('./components/DownloadPage.tsx');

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
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = { hasError: false, error: null };

  constructor(props: ErrorBoundaryProps) {
    super(props);
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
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
