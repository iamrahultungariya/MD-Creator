import React, { useState } from 'react';
import { Download } from 'lucide-react';
import { usePwaInstall } from '../../hooks/usePwaInstall';

const PwaInstallModal = React.lazy(() =>
  import('./PwaInstallModal').then((m) => ({ default: m.PwaInstallModal }))
);

interface PwaInstallButtonProps {
  variant?: 'navbar' | 'compact' | 'badge' | 'drawer';
  className?: string;
}

export const PwaInstallButton: React.FC<PwaInstallButtonProps> = ({
  variant = 'navbar',
  className = '',
}) => {
  const { isInstallable, isInstalled, installApp } = usePwaInstall();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleInstallClick = async () => {
    if (isInstallable) {
      setIsInstalling(true);
      try {
        const success = await installApp();
        if (!success) {
          setIsModalOpen(true);
        }
      } catch {
        setIsModalOpen(true);
      } finally {
        setIsInstalling(false);
      }
    } else {
      setIsModalOpen(true);
    }
  };

  return (
    <>
      {variant === 'badge' && (
        <button
          onClick={handleInstallClick}
          disabled={isInstalling}
          title="Install WriterMD as Desktop/Mobile App"
          className={`inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold rounded-lg bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 hover:bg-neutral-800 dark:hover:bg-neutral-100 transition-colors duration-150 shadow-xs cursor-pointer font-sans ${className}`}
        >
          <Download className="w-3.5 h-3.5 text-neutral-300 dark:text-neutral-600" />
          <span>Install App</span>
        </button>
      )}

      {variant === 'compact' && (
        <button
          onClick={handleInstallClick}
          disabled={isInstalling}
          title="Install Desktop/Mobile App"
          aria-label="Install App"
          className={`w-8 h-8 rounded-lg flex items-center justify-center border border-neutral-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-600 hover:text-neutral-950 dark:text-neutral-300 dark:hover:text-white hover:border-neutral-300 dark:hover:border-neutral-700 transition-colors cursor-pointer shadow-2xs font-sans ${className}`}
        >
          <Download className="w-4 h-4" />
        </button>
      )}

      {variant === 'navbar' && (
        <button
          onClick={handleInstallClick}
          disabled={isInstalling}
          className={`inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold rounded-lg border border-neutral-200/80 dark:border-neutral-800 bg-white hover:bg-neutral-50 dark:bg-neutral-900 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white transition-colors duration-150 shadow-2xs cursor-pointer font-sans ${className}`}
        >
          <Download className="w-3.5 h-3.5" />
          <span>Install App</span>
        </button>
      )}

      {variant === 'drawer' && (
        <button
          onClick={handleInstallClick}
          disabled={isInstalling}
          className={`w-full h-9 px-3 rounded-lg text-xs font-semibold bg-neutral-100 dark:bg-neutral-800/80 hover:bg-neutral-200/70 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 border border-neutral-200/80 dark:border-neutral-700/80 flex items-center justify-center gap-2 transition-colors duration-150 cursor-pointer font-sans ${className}`}
        >
          <Download className="w-4 h-4" />
          <span>Install WriterMD App</span>
        </button>
      )}

      {/* Branded PWA Install Modal with 1-click & guided steps — Lazy loaded */}
      {isModalOpen && (
        <React.Suspense fallback={null}>
          <PwaInstallModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
        </React.Suspense>
      )}
    </>
  );
};
