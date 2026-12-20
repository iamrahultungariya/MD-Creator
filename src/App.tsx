import React, { useEffect, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { useAuthStore } from './stores/useAuthStore';
import { useConfirmStore } from './stores/useConfirmStore';
import { useToolbarSettingsStore } from './stores/useToolbarSettingsStore';
import { PageLoader } from './components/common/PageLoader';
import { useCommandPalette } from './hooks/useCommandPalette';
import { PageTransition } from './components/common/PageTransition';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { SeoManager } from './components/common/SeoManager';
import { usePreferencesStore } from './stores/usePreferencesStore';
import { useUpdateModalStore } from './stores/useUpdateModalStore';
import { useCrossDeviceSync } from './hooks/useCrossDeviceSync';

// Lazy-loaded route chunks
const HomePage = React.lazy(() => import('./pages/HomePage').then((m) => ({ default: m.HomePage })));
const EditorPage = React.lazy(() => import('./pages/EditorPage').then((m) => ({ default: m.EditorPage })));
const DocumentsPage = React.lazy(() => import('./pages/DocumentsPage').then((m) => ({ default: m.DocumentsPage })));
const AuthPage = React.lazy(() => import('./pages/AuthPage').then((m) => ({ default: m.AuthPage })));
const FeedbackPage = React.lazy(() => import('./pages/FeedbackPage').then((m) => ({ default: m.FeedbackPage })));
const PublicDocumentPage = React.lazy(() => import('./pages/PublicDocumentPage').then((m) => ({ default: m.PublicDocumentPage })));
const AdminPage = React.lazy(() => import('./pages/AdminPage').then((m) => ({ default: m.AdminPage })));
const ChangelogPage = React.lazy(() => import('./pages/ChangelogPage').then((m) => ({ default: m.ChangelogPage })));
const LegalPage = React.lazy(() => import('./pages/LegalPage').then((m) => ({ default: m.LegalPage })));
const PricingPage = React.lazy(() => import('./pages/PricingPage').then((m) => ({ default: m.PricingPage })));
const PaymentStatusPage = React.lazy(() => import('./pages/PaymentStatusPage').then((m) => ({ default: m.PaymentStatusPage })));
const BlogPage = React.lazy(() => import('./pages/BlogPage').then((m) => ({ default: m.BlogPage })));
const BlogPostPage = React.lazy(() => import('./pages/BlogPostPage').then((m) => ({ default: m.BlogPostPage })));
const FeaturePage = React.lazy(() => import('./pages/FeaturePage').then((m) => ({ default: m.FeaturePage })));
const McpPage = React.lazy(() => import('./pages/McpPage').then((m) => ({ default: m.McpPage })));
const McpApprovalModal = React.lazy(() =>
  import('./components/mcp/McpApprovalModal').then((m) => ({ default: m.McpApprovalModal }))
);
const McpRequestToast = React.lazy(() =>
  import('./components/mcp/McpRequestToast').then((m) => ({ default: m.McpRequestToast }))
);

// Lazy-loaded global utility modals
const GlobalFileImportHandler = React.lazy(() =>
  import('./components/common/GlobalFileImportHandler').then((m) => ({ default: m.GlobalFileImportHandler }))
);
const CheckoutModal = React.lazy(() =>
  import('./components/checkout/CheckoutModal').then((m) => ({ default: m.CheckoutModal }))
);
const GlobalConfirmDialog = React.lazy(() =>
  import('./components/common/GlobalConfirmDialog').then((m) => ({ default: m.GlobalConfirmDialog }))
);
const CommandPaletteModal = React.lazy(() =>
  import('./components/common/CommandPaletteModal').then((m) => ({ default: m.CommandPaletteModal }))
);
const ToolbarSettingsModal = React.lazy(() =>
  import('./components/editor/ToolbarSettingsModal').then((m) => ({ default: m.ToolbarSettingsModal }))
);
const PreferencesModal = React.lazy(() =>
  import('./components/common/PreferencesModal').then((m) => ({ default: m.PreferencesModal }))
);
const UpdateAvailableModal = React.lazy(() =>
  import('./components/common/UpdateAvailableModal').then((m) => ({ default: m.UpdateAvailableModal }))
);
const MimoIntroModal = React.lazy(() =>
  import('./components/common/MimoIntroModal').then((m) => ({ default: m.MimoIntroModal }))
);
const AppUpdateBanner = React.lazy(() =>
  import('./components/common/AppUpdateBanner').then((m) => ({ default: m.AppUpdateBanner }))
);
const BillingNotificationBanner = React.lazy(() =>
  import('./components/billing/BillingNotificationBanner').then((m) => ({
    default: m.BillingNotificationBanner,
  }))
);

const AppRoutes: React.FC = () => {
  const location = useLocation();

  // Scroll to top on page navigation except when staying within the editor
  useEffect(() => {
    if (!location.pathname.startsWith('/editor')) {
      window.scrollTo(0, 0);
    }
  }, [location.pathname]);

  return (
    <ErrorBoundary>
      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          <Route path="/" element={<PageTransition><Suspense fallback={<PageLoader variant="home" />}><HomePage /></Suspense></PageTransition>} />
          <Route path="/editor" element={<PageTransition><Suspense fallback={<PageLoader variant="editor" />}><EditorPage /></Suspense></PageTransition>} />
          <Route path="/editor/:id" element={<PageTransition><Suspense fallback={<PageLoader variant="editor" />}><EditorPage /></Suspense></PageTransition>} />
          <Route path="/documents" element={<PageTransition><Suspense fallback={<PageLoader variant="documents" />}><DocumentsPage /></Suspense></PageTransition>} />
          <Route path="/feedback" element={<PageTransition><Suspense fallback={<PageLoader variant="feedback" />}><FeedbackPage /></Suspense></PageTransition>} />
          <Route path="/auth" element={<PageTransition><Suspense fallback={<PageLoader variant="auth" />}><AuthPage /></Suspense></PageTransition>} />
          <Route path="/admin" element={<PageTransition><Suspense fallback={<PageLoader variant="admin" />}><AdminPage /></Suspense></PageTransition>} />
          <Route path="/p/:slug" element={<PageTransition><Suspense fallback={<PageLoader variant="editor" />}><PublicDocumentPage /></Suspense></PageTransition>} />
          <Route path="/p/bundle/:slug" element={<PageTransition><Suspense fallback={<PageLoader variant="editor" />}><PublicDocumentPage /></Suspense></PageTransition>} />
          <Route path="/share/:slug" element={<PageTransition><Suspense fallback={<PageLoader variant="editor" />}><PublicDocumentPage /></Suspense></PageTransition>} />
          <Route path="/share/bundle/:slug" element={<PageTransition><Suspense fallback={<PageLoader variant="editor" />}><PublicDocumentPage /></Suspense></PageTransition>} />
          {/* Graceful redirects for pruned pages */}
          <Route path="/showcase" element={<Navigate to="/" replace />} />
          <Route path="/record" element={<Navigate to="/" replace />} />
          <Route path="/studio" element={<Navigate to="/" replace />} />
          <Route path="/changelog" element={<PageTransition><Suspense fallback={<PageLoader variant="documents" />}><ChangelogPage /></Suspense></PageTransition>} />
          <Route path="/updates" element={<Navigate to="/changelog" replace />} />
          <Route path="/privacy" element={<PageTransition><Suspense fallback={<PageLoader variant="documents" />}><LegalPage defaultTab="privacy" /></Suspense></PageTransition>} />
          <Route path="/terms" element={<PageTransition><Suspense fallback={<PageLoader variant="documents" />}><LegalPage defaultTab="terms" /></Suspense></PageTransition>} />
          <Route path="/pricing" element={<PageTransition><Suspense fallback={<PageLoader variant="home" />}><PricingPage /></Suspense></PageTransition>} />
          <Route path="/payment/status" element={<PageTransition><Suspense fallback={<PageLoader variant="home" />}><PaymentStatusPage /></Suspense></PageTransition>} />
          <Route path="/payment/success" element={<PageTransition><Suspense fallback={<PageLoader variant="home" />}><PaymentStatusPage /></Suspense></PageTransition>} />
          <Route path="/blog" element={<PageTransition><Suspense fallback={<PageLoader variant="documents" />}><BlogPage /></Suspense></PageTransition>} />
          <Route path="/blog/:slug" element={<PageTransition><Suspense fallback={<PageLoader variant="editor" />}><BlogPostPage /></Suspense></PageTransition>} />
          <Route path="/mcp" element={<PageTransition><Suspense fallback={<PageLoader variant="documents" />}><McpPage /></Suspense></PageTransition>} />
          <Route path="/about" element={<Navigate to="/" replace />} />
          <Route path="/features" element={<PageTransition><Suspense fallback={<PageLoader variant="documents" />}><FeaturePage /></Suspense></PageTransition>} />
          <Route path="/features/:slug" element={<PageTransition><Suspense fallback={<PageLoader variant="documents" />}><FeaturePage /></Suspense></PageTransition>} />
          <Route path="/settings" element={<Navigate to="/editor" replace />} />
          <Route path="*" element={<main className="p-8"><h1>Page not found</h1><a href="/">Return to WriterMD</a></main>} />
        </Routes>
      </AnimatePresence>
    </ErrorBoundary>
  );
};

export const App: React.FC = () => {
  // Global persistent cross-device realtime synchronization (<500ms)
  useCrossDeviceSync();

  const checkAuth = useAuthStore((s) => s.checkAuth);
  const isConfirmOpen = useConfirmStore((s) => s.isOpen);
  const isToolbarSettingsOpen = useToolbarSettingsStore((s) => s.isOpen);
  const cmd = useCommandPalette();
  const isPreferencesOpen = usePreferencesStore((s) => s.isOpen);
  const openPreferences = usePreferencesStore((s) => s.openPreferences);
  const togglePreferences = usePreferencesStore((s) => s.togglePreferences);

  const isUpdateOpen = useUpdateModalStore((s) => s.isUpdateOpen);
  const isMimoIntroOpen = useUpdateModalStore((s) => s.isMimoIntroOpen);
  const openUpdate = useUpdateModalStore((s) => s.openUpdate);
  const openMimoIntro = useUpdateModalStore((s) => s.openMimoIntro);
  const checkAndAutoOpen = useUpdateModalStore((s) => s.checkAndAutoOpen);

  // Global listeners for Preferences (Ctrl+, / Cmd+, and custom event)
  useEffect(() => {
    const handleOpenPref = () => openPreferences();
    window.addEventListener('open-preferences-modal', handleOpenPref);

    const handlePrefKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === ',') {
        e.preventDefault();
        togglePreferences();
      }
    };
    window.addEventListener('keydown', handlePrefKeyDown);

    return () => {
      window.removeEventListener('open-preferences-modal', handleOpenPref);
      window.removeEventListener('keydown', handlePrefKeyDown);
    };
  }, [openPreferences, togglePreferences]);

  // Global listeners for Update & Mimo Intro modals + auto-open check
  useEffect(() => {
    const handleOpenUpdate = () => openUpdate();
    const handleOpenMimoIntro = () => openMimoIntro();
    window.addEventListener('open-update-modal', handleOpenUpdate);
    window.addEventListener('open-mimo-intro-modal', handleOpenMimoIntro);

    const timer = setTimeout(() => {
      checkAndAutoOpen();
    }, 700);

    return () => {
      window.removeEventListener('open-update-modal', handleOpenUpdate);
      window.removeEventListener('open-mimo-intro-modal', handleOpenMimoIntro);
      clearTimeout(timer);
    };
  }, [openUpdate, openMimoIntro, checkAndAutoOpen]);

  // Defer non-critical storage initialization, session checks & eager prefetch until idle
  useEffect(() => {
    const initAppServices = () => {
      const path = typeof window !== 'undefined' ? window.location.pathname : '';
      const isPublicShare = path.startsWith('/p/') || path.startsWith('/share/');

      // Only preload full EditorPage and seed sample documents if not an external public share reader
      if (!isPublicShare) {
        import('./pages/EditorPage').catch(() => {});
        import('./db/seed')
          .then((m) => m.seedInitialDocuments())
          .catch(console.error);
      }
      checkAuth().catch(console.error);
    };

    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      const idleId = window.requestIdleCallback(initAppServices, { timeout: 1500 });
      return () => window.cancelIdleCallback(idleId);
    } else {
      const timer = setTimeout(initAppServices, 50);
      return () => clearTimeout(timer);
    }
  }, [checkAuth]);

  return (
    <BrowserRouter>
      <SeoManager />
      <ErrorBoundary>
        {/* Global Confirm Dialog */}
        {isConfirmOpen && (
          <Suspense fallback={null}>
            <GlobalConfirmDialog />
          </Suspense>
        )}

        {/* Command Palette Modal with Adaptive Origin & Keyboard Transitions */}
        <Suspense fallback={null}>
          <CommandPaletteModal
            isOpen={cmd.isOpen}
            onClose={cmd.closePalette}
            triggerType={cmd.triggerType}
            originRect={cmd.originRect}
          />
        </Suspense>

        {/* Floating Toolbar Settings Modal */}
        {isToolbarSettingsOpen && (
          <Suspense fallback={null}>
            <ToolbarSettingsModal />
          </Suspense>
        )}

        {/* Global Preferences Modal (Ctrl+,) */}
        {isPreferencesOpen && (
          <Suspense fallback={null}>
            <PreferencesModal />
          </Suspense>
        )}

        {/* Global Update Available Modal (v2.0.0) */}
        {isUpdateOpen && (
          <Suspense fallback={null}>
            <UpdateAvailableModal />
          </Suspense>
        )}

        {/* Global Mimo Introduction Modal */}
        {isMimoIntroOpen && (
          <Suspense fallback={null}>
            <MimoIntroModal />
          </Suspense>
        )}

        {/* Instant App Update Banner with tactile progress animation */}
        <Suspense fallback={null}>
          <AppUpdateBanner />
        </Suspense>

        {/* Global App-Wide Drag-and-Drop & Import Choice Modal */}
        <Suspense fallback={null}>
          <GlobalFileImportHandler />
        </Suspense>

        {/* Global Checkout / Early-Bird Upgrade Modal */}
        <Suspense fallback={null}>
          <CheckoutModal />
        </Suspense>

        {/* Global In-App Billing Stage Notifications */}
        <Suspense fallback={null}>
          <BillingNotificationBanner />
        </Suspense>

        {/* Global MCP Approval Modal & Floating Toast (Live Bridge) */}
        <Suspense fallback={null}>
          <McpApprovalModal />
          <McpRequestToast />
        </Suspense>

        <AppRoutes />
      </ErrorBoundary>
    </BrowserRouter>
  );
};
