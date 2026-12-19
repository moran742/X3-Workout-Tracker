import { useState } from 'react';
import { Download, PlusSquare, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'card';
}

export function PWAInstallButton({ variant = 'compact' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  // Automatically suppress once launched from Home Screen in standalone mode
  if (isInstalled) {
    return null;
  }

  // Native Chromium / Android / Desktop install flow
  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={
          variant === 'card'
            ? 'min-h-[40px] inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0'
            : 'min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200/80 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0'
        }
      >
        <Download className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Install App</span>
      </button>
    );
  }

  // iOS Safari & iPhone Home Screen guided install flow
  return (
    <>
      <button
        type="button"
        onClick={() => setShowIOSGuide(true)}
        className={
          variant === 'card'
            ? 'min-h-[40px] inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-800 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0'
            : 'min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200/80 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0'
        }
      >
        <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
        <span>{isIOS ? 'Install on iPhone' : 'iPhone PWA Setup'}</span>
      </button>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 backdrop-blur-[2px] p-4"
          onClick={() => setShowIOSGuide(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-modal-title"
        >
          <div
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 px-6 pt-5 pb-3 border-b border-slate-100">
              <div>
                <p className="text-xs font-medium text-slate-500">iOS Progressive Web App</p>
                <h2
                  id="ios-install-modal-title"
                  className="text-lg font-bold text-slate-900 mt-0.5"
                >
                  Install X3 Tracker on iPhone
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                aria-label="Close iPhone install instructions"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-sm text-slate-600">
              <p className="leading-relaxed">
                Open this app URL in <strong>Safari</strong> on your iPhone, then follow these three
                steps to add it to your Home Screen as a full-screen app:
              </p>

              <ol className="space-y-3">
                <li className="flex items-start gap-3">
                  <span className="font-mono text-xs font-semibold text-orange-700 mt-0.5 shrink-0">
                    01.
                  </span>
                  <span className="leading-relaxed">
                    Tap the{' '}
                    <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
                      <Share className="w-3.5 h-3.5 text-slate-700" aria-hidden="true" />
                      Share
                    </span>{' '}
                    button in Safari&apos;s bottom toolbar.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="font-mono text-xs font-semibold text-orange-700 mt-0.5 shrink-0">
                    02.
                  </span>
                  <span className="leading-relaxed">
                    Scroll down the share sheet and tap{' '}
                    <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
                      <PlusSquare className="w-3.5 h-3.5 text-slate-700" aria-hidden="true" />
                      Add to Home Screen
                    </span>
                    .
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="font-mono text-xs font-semibold text-orange-700 mt-0.5 shrink-0">
                    03.
                  </span>
                  <span className="leading-relaxed">
                    Tap <strong>Add</strong> in the upper-right corner. Launch{' '}
                    <strong>X3 Tracker</strong> from your Home Screen and sign in with the same
                    Google account to sync your Sheet.
                  </span>
                </li>
              </ol>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="w-full min-h-[44px] rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
