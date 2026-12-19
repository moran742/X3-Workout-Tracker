import { CalendarCheck2, FileSpreadsheet, Smartphone } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface SignedOutConnectScreenProps {
  onSignIn: () => void;
  isSigningIn: boolean;
  notice: string | null;
}

export function SignedOutConnectScreen({
  onSignIn,
  isSigningIn,
  notice,
}: SignedOutConnectScreenProps) {
  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#111318] flex flex-col">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            X3 Protocol
          </span>
          <PWAInstallButton variant="compact" />
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <section className="w-full max-w-xl bg-white rounded-2xl border border-slate-200 p-6 sm:p-10 space-y-7">
          <div className="space-y-2.5">
            <p className="text-xs font-medium text-slate-500">
              Google Sheets Sync · iPhone Home Screen Ready
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
              Connect your Google Sheet to track X3 workouts
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Sign in with Google to save your Push and Pull workouts, band colors, and rep history
              directly to a Google Sheet in your Drive so your logs stay synced between your iPhone
              and computer.
            </p>
          </div>

          <div className="grid sm:grid-cols-3 gap-4 pt-1 border-t border-slate-100">
            <div className="pt-4 space-y-1.5">
              <FileSpreadsheet className="w-4 h-4 text-orange-600" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-slate-900">Your Own Sheet</h2>
              <p className="text-xs text-slate-500 leading-relaxed">
                Creates or links an X3 Bar Workout Tracker spreadsheet in Google Sheets.
              </p>
            </div>
            <div className="pt-4 space-y-1.5">
              <CalendarCheck2 className="w-4 h-4 text-orange-600" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-slate-900">Push &amp; Pull Locking</h2>
              <p className="text-xs text-slate-500 leading-relaxed">
                Lock Push and Pull sessions by date with previous sets visible inline.
              </p>
            </div>
            <div className="pt-4 space-y-1.5">
              <Smartphone className="w-4 h-4 text-orange-600" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-slate-900">iOS PWA App</h2>
              <p className="text-xs text-slate-500 leading-relaxed">
                Add to your iPhone Home Screen for full-screen standalone logging.
              </p>
            </div>
          </div>

          {notice && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed"
            >
              {notice}
            </div>
          )}

          <div className="space-y-3 pt-1">
            {/* Official-style Sign in with Google button */}
            <button
              type="button"
              onClick={onSignIn}
              disabled={isSigningIn}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-3 px-5 py-3 rounded-xl bg-white hover:bg-slate-50 active:bg-slate-100 text-[#1f1f1f] border border-[#747775] font-medium text-sm shadow-xs transition-colors disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600 focus-visible:ring-offset-2"
            >
              <svg
                version="1.1"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 48 48"
                className="w-5 h-5 shrink-0 block"
                aria-hidden="true"
              >
                <path
                  fill="#EA4335"
                  d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                />
                <path
                  fill="#4285F4"
                  d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                />
                <path
                  fill="#FBBC05"
                  d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                />
                <path
                  fill="#34A853"
                  d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                />
                <path fill="none" d="M0 0h48v48H0z" />
              </svg>
              <span>{isSigningIn ? 'Signing in…' : 'Sign in with Google'}</span>
            </button>

            <p className="text-xs text-slate-500 text-center">
              Accesses only your Google Sheets workout file with your permission. Every change to
              your spreadsheet asks for confirmation before syncing.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
