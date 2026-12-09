import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useLocation } from 'react-router-dom';
import { Sun, Moon, Search, Home, FileText, LayoutGrid, X, Compass, Cpu, DollarSign, HelpCircle, BookOpen, LayoutTemplate, History, MessageSquare, ShieldCheck, Sparkles } from 'lucide-react';
import { useThemeStore } from '../../stores/useThemeStore';
import { useAuthStore } from '../../stores/useAuthStore';
import { ProfileDropdown } from '../auth/ProfileDropdown';
import { PwaInstallButton } from '../common/PwaInstallButton';
import { isCurrentUserAdmin } from '../../utils/adminAuth';
import { APP_VERSION_LABEL } from '../../config/version';

interface NavbarProps {
  onOpenTemplates?: () => void;
  onOpenFeatures?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenTemplates, onOpenFeatures: _onOpenFeatures }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const isDark = useThemeStore((s) => s.isDark);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);
  const user = useAuthStore((s) => s.user);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('');
  const isEditorRoute = location.pathname.startsWith('/editor');

  useEffect(() => {
    if (location.pathname.startsWith('/blog')) {
      setActiveSection('blog');
      return;
    }
    if (location.pathname.startsWith('/documents')) {
      setActiveSection('documents');
      return;
    }
    if (location.pathname === '/pricing') {
      setActiveSection('pricing');
      return;
    }
    if (location.pathname !== '/') {
      setActiveSection('');
      return;
    }

    const sectionIds = ['features', 'mimo', 'architecture', 'faq'];
    const handleScroll = () => {
      const scrollPos = window.scrollY + 140;
      let current = '';
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (el) {
          const top = el.offsetTop;
          const height = el.offsetHeight;
          if (scrollPos >= top && scrollPos < top + height) {
            current = id;
            break;
          }
        }
      }
      setActiveSection(current);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [location.pathname]);

  useEffect(() => {
    if (user?.id) {
      isCurrentUserAdmin(user.id).then(setIsAdmin);
    } else {
      setIsAdmin(false);
    }
  }, [user?.id]);

  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  const handleBrandClick = () => {
    if (location.pathname === '/') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      navigate('/');
    }
  };

  const handleNavClick = (sectionId: string) => {
    setIsMobileMenuOpen(false);
    if (location.pathname !== '/') {
      navigate('/');
      setTimeout(() => {
        const el = document.getElementById(sectionId);
        el?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } else {
      const el = document.getElementById(sectionId);
      el?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const getNavClass = (id: string) => {
    const isActive = activeSection === id;
    return `relative px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer select-none ${
      isActive
        ? 'text-neutral-950 dark:text-white font-semibold after:content-[""] after:absolute after:bottom-0 after:left-2.5 after:right-2.5 after:h-[2px] after:rounded-full after:bg-brand-600 dark:after:bg-brand-400'
        : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-100/70 dark:hover:bg-neutral-900/60'
    }`;
  };

  const getMobileNavClass = (id: string) => {
    const isActive = activeSection === id;
    return `text-left py-1.5 px-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer border ${
      isActive
        ? 'bg-brand-500/10 dark:bg-brand-400/15 text-brand-700 dark:text-brand-300 font-semibold border-brand-500/20'
        : 'border-transparent text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-900'
    }`;
  };

  const triggerCommandPalette = (e?: React.MouseEvent) => {
    let originRect: { x: number; y: number; width: number; height: number } | undefined;
    if (e && e.currentTarget instanceof HTMLElement) {
      const rect = e.currentTarget.getBoundingClientRect();
      originRect = {
        x: rect.left,
        y: rect.top,
        width: rect.width,
        height: rect.height,
      };
    }
    window.dispatchEvent(
      new CustomEvent('open-command-palette', {
        detail: {
          trigger: 'click',
          originRect,
        },
      })
    );
  };

  return (
    <>
    <header className="sticky top-0 z-50 w-full h-16 bg-white dark:bg-neutral-950 border-b border-neutral-200 dark:border-neutral-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center justify-between gap-4">
        {/* Left: Brand + Monospace Version */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={handleBrandClick}
            className="flex items-center gap-2 text-left cursor-pointer group select-none"
            aria-label="WriterMD Home"
          >
            <img
              src="/logo.png"
              alt="WriterMD"
              className="w-6 h-6 rounded-md object-contain"
            />
            <span className="font-semibold text-sm tracking-tight text-neutral-950 dark:text-white">
              WriterMD
            </span>
          </button>
          <button
            onClick={() => navigate('/changelog')}
            className="font-mono text-[11px] px-2 py-0.5 rounded-full border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-900 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200 hover:border-neutral-300 dark:hover:border-neutral-700 transition-colors cursor-pointer"
            title={`Release ${APP_VERSION_LABEL} Changelog`}
          >
            {APP_VERSION_LABEL}
          </button>
        </div>

        {/* Center: Plain text navigation with active highlight */}
        <nav className="hidden md:flex items-center gap-2 text-xs font-medium text-neutral-600 dark:text-neutral-400">
          <button
            onClick={() => handleNavClick('features')}
            className={getNavClass('features')}
          >
            Features
          </button>
          <button
            onClick={() => handleNavClick('mimo')}
            className={getNavClass('mimo')}
          >
            Mimo
          </button>
          <button
            onClick={() => handleNavClick('architecture')}
            className={getNavClass('architecture')}
          >
            Architecture
          </button>
          <button
            onClick={() => navigate('/pricing')}
            className={getNavClass('pricing')}
          >
            Pricing
          </button>
          <button
            onClick={() => handleNavClick('faq')}
            className={getNavClass('faq')}
          >
            FAQ
          </button>
          <button
            onClick={() => navigate('/blog')}
            className={getNavClass('blog')}
          >
            Blog
          </button>
          <button
            onClick={() => navigate('/documents')}
            className={getNavClass('documents')}
          >
            Documents
          </button>
        </nav>

        {/* Right: Search indicator, Theme toggle, Account */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Quick search indicator (always accessible on mobile & desktop) */}
          <button
            onClick={(e) => triggerCommandPalette(e)}
            aria-label="Open command palette"
            className="inline-flex items-center justify-center sm:justify-start gap-2 w-8 sm:w-auto h-8 sm:px-3 text-xs font-mono text-neutral-500 dark:text-neutral-400 bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg hover:text-neutral-900 dark:hover:text-white hover:border-neutral-300 dark:hover:border-neutral-700 transition-colors cursor-pointer"
          >
            <Search className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
            <span className="hidden sm:inline font-sans text-xs">Search</span>
            <span className="hidden sm:inline text-[10px] px-1.5 py-0.2 bg-neutral-200 dark:bg-neutral-800 rounded-md text-neutral-600 dark:text-neutral-400">
              ⌘K
            </span>
          </button>

          <div className="hidden lg:block">
            <PwaInstallButton variant="compact" />
          </div>

          {/* Theme Toggle */}
          <button
            onClick={(e) => toggleTheme(e)}
            aria-label="Toggle theme"
            className="w-8 h-8 rounded-lg border border-neutral-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900 flex items-center justify-center text-neutral-600 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white hover:border-neutral-300 dark:hover:border-neutral-700 transition-colors cursor-pointer select-none shadow-2xs active:scale-95"
          >
            {isDark ? (
              <Sun className="w-4 h-4 rotate-0 transition-transform duration-200" />
            ) : (
              <Moon className="w-4 h-4 rotate-0 transition-transform duration-200" />
            )}
          </button>

          {isAdmin && (
            <button
              onClick={() => navigate('/admin')}
              className="hidden sm:inline-flex items-center h-8 px-3 text-xs font-medium bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 border border-neutral-200/80 dark:border-neutral-800 rounded-lg hover:border-neutral-300 dark:hover:border-neutral-700 transition-colors cursor-pointer shadow-2xs"
            >
              Admin
            </button>
          )}

          {user ? (
            <ProfileDropdown />
          ) : (
            <button
              onClick={() => navigate('/auth')}
              className="inline-flex items-center h-8 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:text-neutral-950 dark:hover:text-white bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 px-3 rounded-lg transition-colors cursor-pointer"
            >
              Sign In
            </button>
          )}

        </div>
      </div>
    </header>

    {!isEditorRoute && typeof document !== 'undefined' && createPortal(
      <>
        {/* Mobile Fixed Bottom Navigation (3 Primary + 4th More Drawer) */}
        <nav
          aria-label="Mobile bottom navigation"
          className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white dark:bg-neutral-950 border-t border-neutral-200 dark:border-neutral-800 pb-[env(safe-area-inset-bottom)]"
        >
        <div className="grid grid-cols-4 h-14 px-2">
          <button
            type="button"
            onClick={() => {
              setIsMobileMenuOpen(false);
              navigate('/');
            }}
            className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors cursor-pointer ${
              location.pathname === '/' && !isMobileMenuOpen
                ? 'text-brand-600 dark:text-brand-400 font-semibold'
                : 'text-neutral-500 dark:text-neutral-400'
            }`}
          >
            <Home className="w-4 h-4" />
            <span>Home</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsMobileMenuOpen(false);
              navigate('/documents');
            }}
            className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors cursor-pointer ${
              location.pathname.startsWith('/documents') && !isMobileMenuOpen
                ? 'text-brand-600 dark:text-brand-400 font-semibold'
                : 'text-neutral-500 dark:text-neutral-400'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Documents</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsMobileMenuOpen(false);
              navigate('/pricing');
            }}
            className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors cursor-pointer ${
              location.pathname === '/pricing' && !isMobileMenuOpen
                ? 'text-brand-600 dark:text-brand-400 font-semibold'
                : 'text-neutral-500 dark:text-neutral-400'
            }`}
          >
            <DollarSign className="w-4 h-4" />
            <span>Pricing</span>
          </button>

          <button
            type="button"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            aria-expanded={isMobileMenuOpen}
            aria-label="More navigation links"
            className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors cursor-pointer ${
              isMobileMenuOpen
                ? 'text-brand-600 dark:text-brand-400 font-semibold'
                : 'text-neutral-500 dark:text-neutral-400'
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
            <span>More</span>
          </button>
        </div>
      </nav>

      {/* Mobile "More" Bottom Drawer */}
      {isMobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex flex-col justify-end">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          <div className="relative z-10 bg-white dark:bg-neutral-950 border-t border-neutral-200 dark:border-neutral-800 rounded-t-2xl px-4 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <div className="w-9 h-1 rounded-full bg-neutral-200 dark:bg-neutral-800 mx-auto" />
            </div>
            <div className="flex items-center justify-between pb-1 border-b border-neutral-100 dark:border-neutral-900">
              <span className="text-xs font-semibold text-neutral-950 dark:text-white">
                Navigation &amp; Tools
              </span>
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(false)}
                aria-label="Close navigation drawer"
                className="w-7 h-7 rounded-lg flex items-center justify-center text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs font-medium">
              <button
                type="button"
                onClick={() => handleNavClick('features')}
                className={`${getMobileNavClass('features')} flex items-center gap-2`}
              >
                <Compass className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                <span>Features</span>
              </button>
              <button
                type="button"
                onClick={() => handleNavClick('mimo')}
                className={`${getMobileNavClass('mimo')} flex items-center gap-2`}
              >
                <Sparkles className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                <span>Mimo</span>
              </button>
              <button
                type="button"
                onClick={() => handleNavClick('architecture')}
                className={`${getMobileNavClass('architecture')} flex items-center gap-2`}
              >
                <Cpu className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                <span>Architecture</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  navigate('/pricing');
                }}
                className={`${getMobileNavClass('pricing')} flex items-center gap-2`}
              >
                <DollarSign className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                <span>Pricing</span>
              </button>
              <button
                type="button"
                onClick={() => handleNavClick('faq')}
                className={`${getMobileNavClass('faq')} flex items-center gap-2`}
              >
                <HelpCircle className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                <span>FAQ</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  navigate('/blog');
                }}
                className={`${getMobileNavClass('blog')} flex items-center gap-2`}
              >
                <BookOpen className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                <span>Blog</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  navigate('/changelog');
                }}
                className={`${getMobileNavClass('changelog')} flex items-center gap-2`}
              >
                <History className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                <span>Changelog</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  navigate('/feedback');
                }}
                className={`${getMobileNavClass('feedback')} flex items-center gap-2`}
              >
                <MessageSquare className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                <span>Feedback</span>
              </button>
              {onOpenTemplates && (
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    onOpenTemplates();
                  }}
                  className={`${getMobileNavClass('templates')} flex items-center gap-2`}
                >
                  <LayoutTemplate className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                  <span>Templates</span>
                </button>
              )}
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    navigate('/admin');
                  }}
                  className={`${getMobileNavClass('admin')} flex items-center gap-2`}
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-brand-500 shrink-0" />
                  <span>Admin</span>
                </button>
              )}
            </div>

            <div className="pt-2 border-t border-neutral-100 dark:border-neutral-900 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={(e) => {
                  setIsMobileMenuOpen(false);
                  triggerCommandPalette(e);
                }}
                className="flex-1 h-9 px-3 rounded-lg bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-xs font-mono text-neutral-600 dark:text-neutral-300 flex items-center gap-2 cursor-pointer"
              >
                <Search className="w-3.5 h-3.5 text-neutral-400" />
                <span className="font-sans">Search notes &amp; commands...</span>
              </button>
              {!user && (
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    navigate('/auth');
                  }}
                  className="h-9 px-3 rounded-lg border border-neutral-200 dark:border-neutral-800 text-xs font-medium text-neutral-700 dark:text-neutral-200 cursor-pointer shrink-0"
                >
                  Sign In
                </button>
              )}
            </div>
          </div>
        </div>
      )}
      </>,
      document.body
    )}
    </>
  );
};
