import { FormEvent, useCallback, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  BookOpen,
  ClipboardCheck,
  ExternalLink,
  FileSpreadsheet,
  History,
  LogOut,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import { AppView, ExerciseSpec, WorkoutSession, WorkoutType } from './types/x3';
import {
  clearCachedToken,
  googleSignIn,
  initAuth,
  logout,
} from './auth/googleAuth';
import {
  ConnectedSpreadsheet,
  DEFAULT_SPREADSHEET_TITLE,
  SheetsAuthError,
  createWorkoutSpreadsheet,
  findAppSpreadsheet,
  getSpreadsheetMetadata,
  loadOfflineCachedSessions,
  loadSavedSheetPreference,
  loadSessionsFromSheet,
  parseSpreadsheetId,
  saveOfflineCachedSessions,
  saveSheetPreference,
  writeAllSessionsToSheet,
} from './storage/googleSheetsService';
import { formatFullDate, getTodayIsoDate } from './storage/localSessionStore';
import { getExercisesByType } from './data/x3Protocol';
import { WorkoutLogger } from './components/WorkoutLogger';
import { ProgressView } from './components/ProgressView';
import { HistoryView } from './components/HistoryView';
import { FormGuideView } from './components/FormGuideView';
import { FormGuideModal } from './components/FormGuideModal';
import { SignedOutConnectScreen } from './components/SignedOutConnectScreen';
import { ConfirmDialogState, ConfirmModal } from './components/ConfirmModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

export default function App() {
  // Auth state (gated by default per workspace-integration contract)
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  // Google Sheet & Sessions state (never seeded with fake data)
  const [sheet, setSheet] = useState<ConnectedSpreadsheet | null>(null);
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [isLoadingSheet, setIsLoadingSheet] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [showSheetPicker, setShowSheetPicker] = useState(false);
  const [sheetUrlInput, setSheetUrlInput] = useState('');

  // App navigation & logger state
  const [activeView, setActiveView] = useState<AppView>('log');
  const [activeDate, setActiveDate] = useState<string>(() => getTodayIsoDate());
  const [activeType, setActiveType] = useState<WorkoutType>('push');
  const [inspectedExercise, setInspectedExercise] = useState<ExerciseSpec | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);

  const handleAuthExpired = useCallback(() => {
    clearCachedToken();
    setToken(null);
    setNeedsAuth(true);
    setConfirmDialog(null);
    setAuthNotice('Your Google Sheets session expired. Please sign in again to continue syncing.');
  }, []);

  const syncFromConnectedSheet = useCallback(
    async (accessToken: string, currentUser: User, targetSheet: ConnectedSpreadsheet) => {
      setIsLoadingSheet(true);
      setSyncError(null);
      try {
        const liveSessions = await loadSessionsFromSheet(accessToken, targetSheet);
        setSheet(targetSheet);
        setSessions(liveSessions);
        saveSheetPreference(currentUser.uid, targetSheet);
        saveOfflineCachedSessions(currentUser.uid, liveSessions);
        if (liveSessions.length > 0) {
          const latest = [...liveSessions].sort((a, b) => b.date.localeCompare(a.date))[0];
          setActiveType(latest.workoutType === 'push' ? 'pull' : 'push');
        }
      } catch (err) {
        if (err instanceof SheetsAuthError) {
          handleAuthExpired();
          return;
        }
        const cached = loadOfflineCachedSessions(currentUser.uid);
        if (cached.length > 0) {
          setSessions(cached);
        }
        setSyncError(
          err instanceof Error
            ? err.message
            : 'Unable to load workouts from Google Sheets. Please try again.'
        );
      } finally {
        setIsLoadingSheet(false);
      }
    },
    [handleAuthExpired]
  );

  const discoverAndLoadSheet = useCallback(
    async (accessToken: string, currentUser: User) => {
      setIsLoadingSheet(true);
      setSyncError(null);
      try {
        // 1. Check user's previously linked sheet ID first
        const savedPref = loadSavedSheetPreference(currentUser.uid);
        if (savedPref) {
          try {
            const verified = await getSpreadsheetMetadata(accessToken, savedPref.spreadsheetId);
            await syncFromConnectedSheet(accessToken, currentUser, verified);
            return;
          } catch (err) {
            if (err instanceof SheetsAuthError) {
              handleAuthExpired();
              return;
            }
            // Fall through to Drive auto-discovery if previously linked sheet was removed
          }
        }

        // 2. Auto-discover existing "X3 Bar Workout Tracker" spreadsheet via drive.file scope
        const discovered = await findAppSpreadsheet(accessToken);
        if (discovered) {
          await syncFromConnectedSheet(accessToken, currentUser, discovered);
          return;
        }

        // 3. No spreadsheet exists yet — show Sheet Setup screen (never silently create without user action)
        setSheet(null);
        setSessions([]);
        setShowSheetPicker(true);
      } catch (err) {
        if (err instanceof SheetsAuthError) {
          handleAuthExpired();
          return;
        }
        setSyncError(
          err instanceof Error
            ? err.message
            : 'Could not check Google Drive for your workout spreadsheet.'
        );
      } finally {
        setIsLoadingSheet(false);
      }
    },
    [handleAuthExpired, syncFromConnectedSheet]
  );

  useEffect(() => {
    const unsubscribe = initAuth(
      (signedInUser, accessToken) => {
        setUser(signedInUser);
        setToken(accessToken);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
        void discoverAndLoadSheet(accessToken, signedInUser);
      },
      () => {
        setUser(null);
        setToken(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, [discoverAndLoadSheet]);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setAuthNotice(null);
    try {
      const result = await googleSignIn();
      setUser(result.user);
      setToken(result.accessToken);
      setNeedsAuth(false);
      setIsCheckingAuth(false);
      await discoverAndLoadSheet(result.accessToken, result.user);
    } catch (err) {
      console.error('Google sign-in failed:', err);
      setAuthNotice(
        'Sign-in was cancelled or blocked. If you are on iPhone or in a browser, please allow pop-ups and try again.'
      );
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    setUser(null);
    setToken(null);
    setSheet(null);
    setSessions([]);
    setShowSheetPicker(false);
    setNeedsAuth(true);
  };

  const commitSessionsToSheet = async (
    nextSessions: WorkoutSession[],
    successMessage: string
  ) => {
    if (!token || !user || !sheet) {
      handleAuthExpired();
      return;
    }
    setIsSyncing(true);
    setSyncError(null);
    setSyncNotice(null);
    try {
      await writeAllSessionsToSheet(token, sheet, nextSessions);
      setSessions(nextSessions);
      saveOfflineCachedSessions(user.uid, nextSessions);
      setSyncNotice(successMessage);
      setConfirmDialog(null);
    } catch (err) {
      if (err instanceof SheetsAuthError) {
        handleAuthExpired();
        return;
      }
      setSyncError(
        err instanceof Error
          ? err.message
          : 'Failed to sync changes to Google Sheets. Check your connection and retry.'
      );
      setConfirmDialog(null);
    } finally {
      setIsSyncing(false);
    }
  };

  // Explicit confirmation before creating a new Google Sheet
  const requestCreateNewSheet = () => {
    if (!token || !user) {
      handleAuthExpired();
      return;
    }
    setConfirmDialog({
      title: `Create "${DEFAULT_SPREADSHEET_TITLE}" in Google Sheets?`,
      description:
        'This will create a new Google Spreadsheet in your Drive with a formatted Workouts tab for your Push and Pull sessions.',
      details: [
        `Spreadsheet: ${DEFAULT_SPREADSHEET_TITLE}`,
        'Tab: Workouts (Columns A–K)',
      ],
      confirmLabel: 'Create Google Sheet',
      onConfirm: async () => {
        setIsSyncing(true);
        setSyncError(null);
        try {
          const created = await createWorkoutSpreadsheet(token);
          setSheet(created);
          setSessions([]);
          saveSheetPreference(user.uid, created);
          saveOfflineCachedSessions(user.uid, []);
          setShowSheetPicker(false);
          setSyncNotice(`Created "${created.title}" in Google Sheets.`);
          setConfirmDialog(null);
        } catch (err) {
          if (err instanceof SheetsAuthError) {
            handleAuthExpired();
            return;
          }
          setSyncError(
            err instanceof Error ? err.message : 'Could not create spreadsheet.'
          );
          setConfirmDialog(null);
        } finally {
          setIsSyncing(false);
        }
      },
    });
  };

  const handleConnectExistingSheet = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !user) {
      handleAuthExpired();
      return;
    }
    const parsedId = parseSpreadsheetId(sheetUrlInput);
    if (!parsedId) {
      setSyncError('Please paste a valid Google Sheets URL or Spreadsheet ID.');
      return;
    }
    setIsSyncing(true);
    setSyncError(null);
    try {
      const metadata = await getSpreadsheetMetadata(token, parsedId);
      setShowSheetPicker(false);
      setSheetUrlInput('');
      await syncFromConnectedSheet(token, user, metadata);
      setSyncNotice(`Connected to "${metadata.title}" (${metadata.sheetTabName}).`);
    } catch (err) {
      if (err instanceof SheetsAuthError) {
        handleAuthExpired();
        return;
      }
      setSyncError(
        err instanceof Error
          ? err.message
          : 'Could not open that Google Sheet. Make sure your Google account has edit access.'
      );
    } finally {
      setIsSyncing(false);
    }
  };

  // Explicit confirmation before saving, locking, or unlocking a session in Google Sheets
  const handleRequestSaveSession = (
    updated: WorkoutSession,
    action: 'lock' | 'draft' | 'unlock'
  ) => {
    if (!sheet) {
      setShowSheetPicker(true);
      return;
    }

    const exists = sessions.some(
      (s) =>
        s.id === updated.id ||
        (s.date === updated.date && s.workoutType === updated.workoutType)
    );
    const nextSessions = exists
      ? sessions.map((s) =>
          s.id === updated.id ||
          (s.date === updated.date && s.workoutType === updated.workoutType)
            ? updated
            : s
        )
      : [...sessions, updated];

    const dayLabel = updated.workoutType === 'push' ? 'Push Day' : 'Pull Day';
    const loggedExercises = getExercisesByType(updated.workoutType).filter(
      (ex) => (updated.entries[ex.id]?.reps ?? 0) > 0
    );

    const title =
      action === 'lock'
        ? `Save & Lock ${dayLabel} to Google Sheets?`
        : action === 'unlock'
          ? `Unlock ${dayLabel} in Google Sheets?`
          : `Save ${dayLabel} Draft to Google Sheets?`;

    const description =
      action === 'unlock'
        ? `This will update the status of ${dayLabel} (${formatFullDate(updated.date)}) from Locked to Draft in "${sheet.title}".`
        : `This will write ${loggedExercises.length} exercise row(s) for ${dayLabel} (${formatFullDate(updated.date)}) into "${sheet.title}".`;

    const confirmLabel =
      action === 'lock'
        ? 'Confirm & Lock in Sheet'
        : action === 'unlock'
          ? 'Confirm Unlock'
          : 'Save Draft to Sheet';

    const successMsg =
      action === 'lock'
        ? `${dayLabel} (${formatFullDate(updated.date)}) locked and synced to Google Sheets.`
        : action === 'unlock'
          ? `${dayLabel} (${formatFullDate(updated.date)}) unlocked in Google Sheets.`
          : `${dayLabel} draft synced to Google Sheets.`;

    setConfirmDialog({
      title,
      description,
      details: [
        `Spreadsheet: ${sheet.title} (${sheet.sheetTabName})`,
        `Session: ${dayLabel} · ${formatFullDate(updated.date)}`,
        `Exercises affected: ${loggedExercises.length} of 4`,
      ],
      confirmLabel,
      onConfirm: () => commitSessionsToSheet(nextSessions, successMsg),
    });
  };

  // Explicit confirmation before deleting a session from Google Sheets
  const handleRequestDeleteSession = (session: WorkoutSession) => {
    if (!sheet) return;
    const dayLabel = session.workoutType === 'push' ? 'Push Day' : 'Pull Day';
    const nextSessions = sessions.filter((s) => s.id !== session.id);

    setConfirmDialog({
      title: `Delete ${dayLabel} from Google Sheets?`,
      description: `This will permanently remove all rows for ${dayLabel} on ${formatFullDate(session.date)} from "${sheet.title}".`,
      details: [
        `Spreadsheet: ${sheet.title} (${sheet.sheetTabName})`,
        `Date: ${formatFullDate(session.date)}`,
      ],
      confirmLabel: 'Delete from Sheet',
      tone: 'danger',
      onConfirm: () =>
        commitSessionsToSheet(
          nextSessions,
          `Removed ${dayLabel} (${formatFullDate(session.date)}) from Google Sheets.`
        ),
    });
  };

  // Explicit confirmation before importing JSON into Google Sheets
  const handleRequestImportSessions = (imported: WorkoutSession[]) => {
    if (!sheet) return;
    setConfirmDialog({
      title: `Import ${imported.length} workout session(s) into Google Sheets?`,
      description: `This will replace the workout rows in "${sheet.title}" (${sheet.sheetTabName}) with the ${imported.length} session(s) from your JSON file.`,
      details: [
        `Spreadsheet: ${sheet.title} (${sheet.sheetTabName})`,
        `Sessions to write: ${imported.length}`,
      ],
      confirmLabel: 'Import & Sync to Sheet',
      onConfirm: () =>
        commitSessionsToSheet(
          imported,
          `Imported ${imported.length} session(s) into Google Sheets.`
        ),
    });
  };

  // Explicit confirmation before clearing all rows in Google Sheets
  const handleRequestClearAll = () => {
    if (!sheet) return;
    setConfirmDialog({
      title: 'Clear all workout rows from Google Sheets?',
      description: `This will delete all ${sessions.length} logged workout session(s) from "${sheet.title}" (${sheet.sheetTabName}), leaving only the header row. This cannot be undone.`,
      details: [
        `Spreadsheet: ${sheet.title} (${sheet.sheetTabName})`,
        `Sessions to delete: ${sessions.length}`,
      ],
      confirmLabel: 'Clear All Rows',
      tone: 'danger',
      onConfirm: () =>
        commitSessionsToSheet([], 'Cleared all workout rows in Google Sheets.'),
    });
  };

  const handleOpenSession = (date: string, workoutType: WorkoutType) => {
    setActiveDate(date);
    setActiveType(workoutType);
    setActiveView('log');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogToday = () => {
    const today = getTodayIsoDate();
    setActiveDate(today);
    if (sessions.length > 0) {
      const latest = [...sessions].sort((a, b) => b.date.localeCompare(a.date))[0];
      if (latest.date !== today) {
        setActiveType(latest.workoutType === 'push' ? 'pull' : 'push');
      }
    }
    setActiveView('log');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Initial auth check loading state
  if (isCheckingAuth) {
    return (
      <div className="min-h-screen bg-[#F6F7F9] flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl border border-slate-200 px-6 py-5 flex items-center gap-3">
          <RefreshCw className="w-4 h-4 text-orange-600 animate-spin" aria-hidden="true" />
          <span className="text-sm font-medium text-slate-700">Checking Google account…</span>
        </div>
      </div>
    );
  }

  // Signed-out default screen (no fake data)
  if (needsAuth) {
    return (
      <>
        <SignedOutConnectScreen
          onSignIn={handleLogin}
          isSigningIn={isLoggingIn}
          notice={authNotice}
        />
        <OfflineIndicator />
      </>
    );
  }

  const navItems: { id: AppView; label: string }[] = [
    { id: 'log', label: 'Log Workout' },
    { id: 'progress', label: 'Progress' },
    { id: 'history', label: 'History' },
    { id: 'guide', label: 'Form Guide' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F9] text-[#111318]">
      {/* Top Bar — Strict 3-Zone Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveView('log')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600 rounded"
          >
            X3 Protocol
          </button>

          {/* Zone 2: Clean Single-Line Text Nav Links */}
          <nav
            className="hidden md:flex items-center gap-7 text-sm font-medium"
            aria-label="Primary navigation"
          >
            {navItems.map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveView(item.id)}
                  className={`py-1.5 transition-colors whitespace-nowrap shrink-0 border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600 rounded-t ${
                    active
                      ? 'text-slate-900 font-semibold border-orange-600'
                      : 'text-slate-600 hover:text-slate-900 border-transparent hover:border-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleLogToday}
              className="min-h-[38px] px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600 focus-visible:ring-offset-2"
            >
              Log Today
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-7 space-y-5">
        {/* Workspace Google Sheets Connection & iOS PWA Bar */}
        <div className="bg-white rounded-xl border border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-slate-600 min-w-0">
            <FileSpreadsheet className="w-4 h-4 text-orange-600 shrink-0" aria-hidden="true" />
            {sheet ? (
              <>
                <span className="font-semibold text-slate-900 truncate max-w-[220px]">
                  {sheet.title}
                </span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <a
                  href={sheet.spreadsheetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-slate-600 hover:text-orange-700 font-medium underline-offset-2 hover:underline whitespace-nowrap"
                >
                  <span>Open Sheet</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              </>
            ) : (
              <span className="font-medium text-slate-700">No Google Sheet linked yet</span>
            )}
            {user?.email && (
              <>
                <span aria-hidden="true" className="text-slate-300 hidden sm:inline">
                  ·
                </span>
                <span className="hidden sm:inline text-slate-500 truncate max-w-[220px]">
                  {user.email}
                </span>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {sheet && token && user && (
              <button
                type="button"
                disabled={isLoadingSheet || isSyncing}
                onClick={() => void syncFromConnectedSheet(token, user, sheet)}
                className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200/80 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isLoadingSheet || isSyncing ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>Refresh</span>
              </button>
            )}
            <PWAInstallButton variant="compact" />
            <button
              type="button"
              onClick={handleSignOut}
              className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Inline Sync Notices / Errors */}
        {syncError && (
          <div
            role="alert"
            className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-red-800"
          >
            <span>{syncError}</span>
            {sheet && token && user && (
              <button
                type="button"
                onClick={() => void syncFromConnectedSheet(token, user, sheet)}
                className="font-semibold underline hover:no-underline whitespace-nowrap"
              >
                Retry Sync
              </button>
            )}
          </div>
        )}

        {syncNotice && !syncError && (
          <div
            role="status"
            className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-emerald-900 font-medium"
          >
            <span>{syncNotice}</span>
            <button
              type="button"
              onClick={() => setSyncNotice(null)}
              className="text-emerald-700 hover:text-emerald-950 font-semibold"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Loading Skeleton while fetching live Google Sheets data */}
        {isLoadingSheet ? (
          <div className="space-y-4" aria-busy="true" aria-label="Loading workouts from Google Sheets">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3 animate-pulse">
              <div className="h-3.5 w-48 bg-slate-200 rounded" />
              <div className="h-7 w-64 bg-slate-200 rounded" />
              <div className="h-4 w-full max-w-lg bg-slate-100 rounded" />
            </div>
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="bg-white rounded-2xl border border-slate-200 p-5 h-56 animate-pulse flex gap-4"
                >
                  <div className="w-44 h-32 bg-slate-200 rounded-lg shrink-0" />
                  <div className="flex-1 space-y-3">
                    <div className="h-5 w-40 bg-slate-200 rounded" />
                    <div className="h-3.5 w-52 bg-slate-100 rounded" />
                    <div className="h-10 w-full bg-slate-100 rounded-lg mt-4" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : showSheetPicker || !sheet ? (
          /* First-Time Sheet Setup or Switch Sheet Panel */
          <section className="max-w-2xl mx-auto bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-6">
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-slate-500">Google Sheets Setup</p>
              <h1 className="text-2xl font-bold text-slate-900">
                Choose where to save your X3 workouts
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                Create a dedicated <strong>{DEFAULT_SPREADSHEET_TITLE}</strong> spreadsheet in your
                Google Drive (recommended so your iPhone automatically finds it when you sign in),
                or connect an existing Google Sheet by URL.
              </p>
            </div>

            <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <h2 className="text-sm font-bold text-slate-900">
                Option 1: Create a new X3 Workout Sheet
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Automatically sets up a clean <strong>Workouts</strong> tab with columns for Date,
                Push/Pull Day, Lock Status, Exercise, Band Color, Full Reps, and Partial Reps.
              </p>
              <button
                type="button"
                disabled={isSyncing}
                onClick={requestCreateNewSheet}
                className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-orange-600 hover:bg-orange-700 disabled:opacity-50 rounded-xl transition-colors"
              >
                <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
                <span>Create &ldquo;{DEFAULT_SPREADSHEET_TITLE}&rdquo; Sheet</span>
              </button>
            </div>

            <form
              onSubmit={handleConnectExistingSheet}
              className="p-5 rounded-xl bg-white border border-slate-200 space-y-3"
            >
              <h2 className="text-sm font-bold text-slate-900">
                Option 2: Connect an existing Google Sheet
              </h2>
              <label htmlFor="existing-sheet-url" className="block text-xs text-slate-600">
                Paste your Google Sheets URL or Spreadsheet ID
              </label>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  id="existing-sheet-url"
                  type="text"
                  value={sheetUrlInput}
                  onChange={(e) => setSheetUrlInput(e.target.value)}
                  placeholder="https://docs.google.com/spreadsheets/d/..."
                  className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-600 focus:border-orange-600"
                />
                <button
                  type="submit"
                  disabled={isSyncing || !sheetUrlInput.trim()}
                  className="min-h-[44px] px-4 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-45 rounded-xl transition-colors whitespace-nowrap shrink-0"
                >
                  Connect Sheet
                </button>
              </div>
            </form>

            {sheet && (
              <button
                type="button"
                onClick={() => setShowSheetPicker(false)}
                className="text-xs font-semibold text-slate-600 hover:text-slate-900"
              >
                Cancel and keep using &ldquo;{sheet.title}&rdquo;
              </button>
            )}
          </section>
        ) : (
          /* Authenticated Live Workspace Views */
          <>
            {activeView === 'log' && (
              <WorkoutLogger
                sessions={sessions}
                activeDate={activeDate}
                activeType={activeType}
                isSyncing={isSyncing}
                onChangeDate={setActiveDate}
                onChangeType={setActiveType}
                onSaveSession={handleRequestSaveSession}
                onInspectExercise={setInspectedExercise}
              />
            )}

            {activeView === 'progress' && (
              <ProgressView
                sessions={sessions}
                onStartLogging={() => setActiveView('log')}
              />
            )}

            {activeView === 'history' && (
              <HistoryView
                sessions={sessions}
                sheet={sheet}
                isSyncing={isSyncing}
                onOpenSession={handleOpenSession}
                onDeleteSession={handleRequestDeleteSession}
                onImportSessions={handleRequestImportSessions}
                onClearAll={handleRequestClearAll}
                onRefreshFromSheet={() => {
                  if (token && user && sheet) {
                    void syncFromConnectedSheet(token, user, sheet);
                  }
                }}
                onSwitchSheet={() => setShowSheetPicker(true)}
              />
            )}

            {activeView === 'guide' && (
              <FormGuideView onInspectExercise={setInspectedExercise} />
            )}
          </>
        )}
      </main>

      {/* Mobile Bottom Navigation Bar (with iOS home-indicator safe area) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-[env(safe-area-inset-bottom)]"
        aria-label="Mobile navigation"
      >
        <div className="grid grid-cols-4 h-14">
          <button
            type="button"
            onClick={() => setActiveView('log')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
              activeView === 'log' ? 'text-orange-600 font-semibold' : 'text-slate-500'
            }`}
          >
            <ClipboardCheck className="w-5 h-5" aria-hidden="true" />
            <span>Log</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveView('progress')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
              activeView === 'progress' ? 'text-orange-600 font-semibold' : 'text-slate-500'
            }`}
          >
            <TrendingUp className="w-5 h-5" aria-hidden="true" />
            <span>Progress</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveView('history')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
              activeView === 'history' ? 'text-orange-600 font-semibold' : 'text-slate-500'
            }`}
          >
            <History className="w-5 h-5" aria-hidden="true" />
            <span>History</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveView('guide')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
              activeView === 'guide' ? 'text-orange-600 font-semibold' : 'text-slate-500'
            }`}
          >
            <BookOpen className="w-5 h-5" aria-hidden="true" />
            <span>Guide</span>
          </button>
        </div>
      </nav>

      {/* Modals & Offline Banner */}
      <FormGuideModal
        exercise={inspectedExercise}
        onClose={() => setInspectedExercise(null)}
      />
      <ConfirmModal
        dialog={confirmDialog}
        isBusy={isSyncing}
        onClose={() => setConfirmDialog(null)}
      />
      <OfflineIndicator />
    </div>
  );
}
