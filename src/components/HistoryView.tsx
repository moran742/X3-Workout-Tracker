import { ChangeEvent, useMemo, useRef, useState } from 'react';
import {
  Download,
  ExternalLink,
  FileSpreadsheet,
  Lock,
  RefreshCw,
  Trash2,
  Unlock,
  Upload,
} from 'lucide-react';
import { BAND_MAP, getExercisesByType } from '../data/x3Protocol';
import { WorkoutSession, WorkoutType } from '../types/x3';
import { formatFullDate } from '../storage/localSessionStore';
import { ConnectedSpreadsheet } from '../storage/googleSheetsService';
import { PWAInstallButton } from './PWAInstallButton';

interface HistoryViewProps {
  sessions: WorkoutSession[];
  sheet: ConnectedSpreadsheet | null;
  isSyncing: boolean;
  onOpenSession: (date: string, workoutType: WorkoutType) => void;
  onDeleteSession: (session: WorkoutSession) => void;
  onImportSessions: (sessions: WorkoutSession[]) => void;
  onClearAll: () => void;
  onRefreshFromSheet: () => void;
  onSwitchSheet: () => void;
}

export function HistoryView({
  sessions,
  sheet,
  isSyncing,
  onOpenSession,
  onDeleteSession,
  onImportSessions,
  onClearAll,
  onRefreshFromSheet,
  onSwitchSheet,
}: HistoryViewProps) {
  const [filter, setFilter] = useState<'all' | WorkoutType>('all');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const sortedFiltered = useMemo(() => {
    return [...sessions]
      .filter((s) => (filter === 'all' ? true : s.workoutType === filter))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [sessions, filter]);

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(sessions, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `x3-workout-history-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage('Exported workout history as JSON backup.');
  };

  const handleImportFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed)) {
          setStatusMessage('Invalid file: expected a JSON array of sessions.');
          return;
        }
        onImportSessions(parsed as WorkoutSession[]);
      } catch {
        setStatusMessage('Could not read JSON file. Please check the format.');
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  return (
    <div className="space-y-6 pb-20 md:pb-8">
      {/* Header & Filter Controls */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Synced with Google Sheets · {sessions.length} total sessions
          </p>
          <h1 className="text-2xl font-bold text-slate-900 mt-0.5">
            Workout History
          </h1>
        </div>

        <div
          className="inline-flex p-1 bg-slate-100 rounded-xl border border-slate-200/80 self-start sm:self-auto"
          role="tablist"
          aria-label="Filter workout history"
        >
          {(['all', 'push', 'pull'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={filter === tab}
              onClick={() => setFilter(tab)}
              className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                filter === tab
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab === 'all' ? 'All Sessions' : tab === 'push' ? 'Push Days' : 'Pull Days'}
            </button>
          ))}
        </div>
      </section>

      {/* Session List */}
      {sortedFiltered.length === 0 ? (
        <section className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
          <p className="text-base font-semibold text-slate-900">
            {sessions.length === 0
              ? 'No workouts saved to your Google Sheet yet'
              : 'No sessions match this filter'}
          </p>
          <p className="text-sm text-slate-500 mt-1">
            Log a Push or Pull workout in the Log Workout tab to sync your first session to Google
            Sheets.
          </p>
        </section>
      ) : (
        <section className="space-y-4">
          {sortedFiltered.map((session) => {
            const exercises = getExercisesByType(session.workoutType);
            return (
              <article
                key={session.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <h2 className="text-base font-bold text-slate-900">
                      {session.workoutType === 'push' ? 'Push Day' : 'Pull Day'}
                    </h2>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono text-sm text-slate-700 tabular-nums">
                      {formatFullDate(session.date)}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-semibold ${
                        session.locked ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {session.locked ? (
                        <>
                          <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Locked</span>
                        </>
                      ) : (
                        <>
                          <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Draft</span>
                        </>
                      )}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenSession(session.date, session.workoutType)}
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-lg transition-colors whitespace-nowrap shrink-0"
                    >
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{session.locked ? 'View / Unlock' : 'Resume Draft'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={isSyncing}
                      onClick={() => onDeleteSession(session)}
                      className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-45 transition-colors"
                      aria-label={`Delete ${session.workoutType} session on ${session.date}`}
                      title="Delete session from Google Sheets"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {exercises.map((ex) => {
                    const entry = session.entries[ex.id];
                    const band = entry ? BAND_MAP[entry.bandId] : null;
                    return (
                      <div
                        key={ex.id}
                        className="p-3 rounded-xl bg-slate-50/80 border border-slate-200/70"
                      >
                        <p className="text-xs font-medium text-slate-500">{ex.name}</p>
                        {entry && entry.reps > 0 && band ? (
                          <div className="mt-1.5 flex items-baseline justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                              <span
                                className="w-2.5 h-2.5 rounded-xs border shrink-0"
                                style={{
                                  backgroundColor: band.swatchHex,
                                  borderColor: band.swatchBorderHex,
                                }}
                                aria-hidden="true"
                              />
                              <span>{band.shortName}</span>
                            </span>
                            <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                              {entry.reps}
                              {entry.partialReps > 0 ? (
                                <span className="text-xs font-medium text-slate-500">
                                  +{entry.partialReps}
                                </span>
                              ) : null}{' '}
                              <span className="text-[11px] font-normal text-slate-500">
                                reps
                              </span>
                            </span>
                          </div>
                        ) : (
                          <p className="mt-1.5 text-xs text-slate-400">Not logged</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Connected Google Sheet & iOS PWA Management */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <FileSpreadsheet className="w-4 h-4 text-orange-600 shrink-0" aria-hidden="true" />
              <span>Google Sheets Backend &amp; iPhone App</span>
            </div>
            {sheet ? (
              <p className="text-xs text-slate-500">
                Connected to <strong className="text-slate-800">{sheet.title}</strong> · Tab:{' '}
                <span className="font-mono text-slate-700">{sheet.sheetTabName}</span>
              </p>
            ) : (
              <p className="text-xs text-slate-500">No spreadsheet currently linked.</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {sheet && (
              <>
                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={onRefreshFromSheet}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 disabled:opacity-45 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} aria-hidden="true" />
                  <span>Sync Now</span>
                </button>
                <a
                  href={sheet.spreadsheetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Open in Sheets</span>
                </a>
                <button
                  type="button"
                  onClick={onSwitchSheet}
                  className="min-h-[40px] px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Change Sheet
                </button>
              </>
            )}

            <PWAInstallButton variant="card" />
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportJson}
              disabled={sessions.length === 0}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 disabled:opacity-45 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export JSON Backup</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleImportFile}
              className="hidden"
            />
            <button
              type="button"
              disabled={isSyncing || !sheet}
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 disabled:opacity-45 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Import JSON to Sheet</span>
            </button>
          </div>

          <button
            type="button"
            disabled={sessions.length === 0 || isSyncing || !sheet}
            onClick={onClearAll}
            className="min-h-[40px] px-3.5 py-2 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 disabled:opacity-45 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            Clear All Sheet Rows
          </button>
        </div>

        {statusMessage && (
          <p className="text-xs font-medium text-slate-700 pt-2 border-t border-slate-100">
            {statusMessage}
          </p>
        )}
      </section>
    </div>
  );
}
