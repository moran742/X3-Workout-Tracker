import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Calendar,
  Check,
  Copy,
  Lock,
  Minus,
  Plus,
  Unlock,
} from 'lucide-react';
import {
  BAND_MAP,
  X3_BANDS,
  getExercisesByType,
} from '../data/x3Protocol';
import {
  BandId,
  ExerciseId,
  ExerciseLogEntry,
  ExerciseSpec,
  WorkoutSession,
  WorkoutType,
} from '../types/x3';
import { formatFullDate, formatShortDate } from '../storage/localSessionStore';
import { ExerciseIllustration } from './ExerciseIllustration';

interface WorkoutLoggerProps {
  sessions: WorkoutSession[];
  activeDate: string;
  activeType: WorkoutType;
  isSyncing: boolean;
  onChangeDate: (date: string) => void;
  onChangeType: (type: WorkoutType) => void;
  onSaveSession: (session: WorkoutSession, action: 'lock' | 'draft' | 'unlock') => void;
  onInspectExercise: (exercise: ExerciseSpec) => void;
}

function createBlankEntries(
  type: WorkoutType,
  previousSession: WorkoutSession | null
): Record<ExerciseId, ExerciseLogEntry> {
  const result = {} as Record<ExerciseId, ExerciseLogEntry>;
  const allTypes: WorkoutType[] = ['push', 'pull'];
  for (const t of allTypes) {
    for (const ex of getExercisesByType(t)) {
      const prevBand =
        t === type && previousSession?.entries?.[ex.id]?.bandId
          ? previousSession.entries[ex.id].bandId
          : 'white';
      result[ex.id] = {
        exerciseId: ex.id,
        bandId: prevBand,
        reps: 0,
        partialReps: 0,
        notes: '',
      };
    }
  }
  return result;
}

export function WorkoutLogger({
  sessions,
  activeDate,
  activeType,
  isSyncing,
  onChangeDate,
  onChangeType,
  onSaveSession,
  onInspectExercise,
}: WorkoutLoggerProps) {
  const exercises = useMemo(() => getExercisesByType(activeType), [activeType]);

  // Existing session for exact (date + workoutType)
  const existingSession = useMemo(
    () =>
      sessions.find(
        (s) => s.date === activeDate && s.workoutType === activeType
      ) ?? null,
    [sessions, activeDate, activeType]
  );

  // Check if the OTHER workout type is locked on this same date (informational hint)
  const otherType: WorkoutType = activeType === 'push' ? 'pull' : 'push';
  const otherSessionSameDate = useMemo(
    () =>
      sessions.find(
        (s) => s.date === activeDate && s.workoutType === otherType
      ) ?? null,
    [sessions, activeDate, otherType]
  );

  // Most recent previous session of the SAME workoutType strictly before activeDate
  // (or most recent overall if viewing an empty date with future sessions)
  const previousSession = useMemo(() => {
    const sameType = sessions
      .filter((s) => s.workoutType === activeType && s.date < activeDate)
      .sort((a, b) => b.date.localeCompare(a.date));
    if (sameType.length > 0) return sameType[0];

    // Fallback: latest session of same type excluding current session id
    const fallback = sessions
      .filter((s) => s.workoutType === activeType && s.id !== existingSession?.id)
      .sort((a, b) => b.date.localeCompare(a.date));
    return fallback[0] ?? null;
  }, [sessions, activeType, activeDate, existingSession?.id]);

  // Draft state keyed by `${activeDate}__${activeType}`
  const contextKey = `${activeDate}__${activeType}`;
  const [draftState, setDraftState] = useState<{
    key: string;
    entries: Record<ExerciseId, ExerciseLogEntry>;
  }>(() => ({
    key: contextKey,
    entries: existingSession
      ? { ...existingSession.entries }
      : createBlankEntries(activeType, previousSession),
  }));

  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  // Derive active entries cleanly when date or push/pull switches
  const entries = useMemo(() => {
    if (draftState.key === contextKey) {
      return draftState.entries;
    }
    if (existingSession) {
      return existingSession.entries;
    }
    return createBlankEntries(activeType, previousSession);
  }, [draftState, contextKey, existingSession, activeType, previousSession]);

  const isLocked = existingSession?.locked ?? false;

  const updateEntry = (
    exerciseId: ExerciseId,
    updater: (prev: ExerciseLogEntry) => ExerciseLogEntry
  ) => {
    if (isLocked || isSyncing) return;
    setFeedbackBanner(null);
    setDraftState((current) => {
      const base =
        current.key === contextKey
          ? current.entries
          : existingSession
            ? { ...existingSession.entries }
            : createBlankEntries(activeType, previousSession);
      return {
        key: contextKey,
        entries: {
          ...base,
          [exerciseId]: updater(base[exerciseId]),
        },
      };
    });
  };

  const handleCarryOverPreviousBands = () => {
    if (!previousSession || isLocked || isSyncing) return;
    setDraftState((current) => {
      const base =
        current.key === contextKey
          ? current.entries
          : existingSession
            ? { ...existingSession.entries }
            : createBlankEntries(activeType, previousSession);
      const next = { ...base };
      for (const ex of exercises) {
        const prevEntry = previousSession.entries[ex.id];
        if (prevEntry) {
          next[ex.id] = {
            ...next[ex.id],
            bandId: prevEntry.bandId,
          };
        }
      }
      return { key: contextKey, entries: next };
    });
    setFeedbackBanner('Loaded band colors from your previous session.');
  };

  const loggedCount = exercises.filter((ex) => (entries[ex.id]?.reps ?? 0) > 0).length;

  const persistWorkout = (lockDay: boolean) => {
    const nowIso = new Date().toISOString();
    const session: WorkoutSession = {
      id: existingSession?.id ?? `x3-${activeType}-${activeDate}-${Date.now()}`,
      date: activeDate,
      workoutType: activeType,
      locked: lockDay,
      lockedAt: lockDay ? nowIso : undefined,
      updatedAt: nowIso,
      entries: { ...entries },
    };
    setDraftState({ key: contextKey, entries: { ...entries } });
    onSaveSession(session, lockDay ? 'lock' : 'draft');
  };

  const handleUnlockDay = () => {
    if (!existingSession) return;
    const unlocked: WorkoutSession = {
      ...existingSession,
      locked: false,
      lockedAt: undefined,
      updatedAt: new Date().toISOString(),
    };
    setDraftState({ key: contextKey, entries: { ...unlocked.entries } });
    onSaveSession(unlocked, 'unlock');
  };

  // Suggest next workout day based on most recent logged session overall
  const lastLoggedOverall = useMemo(() => {
    if (sessions.length === 0) return null;
    return [...sessions].sort((a, b) => b.date.localeCompare(a.date))[0];
  }, [sessions]);

  const recommendedType: WorkoutType =
    lastLoggedOverall?.workoutType === 'push' ? 'pull' : 'push';

  return (
    <div className="space-y-6 pb-24 md:pb-8">
      {/* Top Session Control Panel */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
              <span>X3 Variable Resistance Split</span>
              <span aria-hidden="true">·</span>
              <span>
                {lastLoggedOverall
                  ? `Last completed: ${lastLoggedOverall.workoutType === 'push' ? 'Push' : 'Pull'} (${formatShortDate(lastLoggedOverall.date)})`
                  : 'No workouts logged yet'}
              </span>
              {lastLoggedOverall && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-700 font-medium">
                    Up next: {recommendedType === 'push' ? 'Push Day' : 'Pull Day'}
                  </span>
                </>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1">
              {activeType === 'push' ? 'Push Day Workout' : 'Pull Day Workout'}
            </h1>
          </div>

          {/* Interactive Push/Pull Selector + Date Picker */}
          <div className="flex flex-wrap items-center gap-3">
            <div
              className="inline-flex p-1 bg-slate-100 rounded-xl border border-slate-200/80"
              role="tablist"
              aria-label="Select Push or Pull day"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeType === 'push'}
                onClick={() => {
                  setFeedbackBanner(null);
                  onChangeType('push');
                }}
                className={`min-h-[40px] px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600 ${
                  activeType === 'push'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Push Day
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeType === 'pull'}
                onClick={() => {
                  setFeedbackBanner(null);
                  onChangeType('pull');
                }}
                className={`min-h-[40px] px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600 ${
                  activeType === 'pull'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Pull Day
              </button>
            </div>

            <label className="relative flex items-center gap-2 min-h-[48px] px-3.5 rounded-xl border border-slate-200 bg-slate-50 hover:border-slate-300 transition-colors focus-within:ring-2 focus-within:ring-orange-600 focus-within:border-orange-600">
              <Calendar className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
              <span className="sr-only">Workout date</span>
              <input
                type="date"
                value={activeDate}
                onChange={(e) => {
                  if (e.target.value) {
                    setFeedbackBanner(null);
                    onChangeDate(e.target.value);
                  }
                }}
                className="bg-transparent text-sm font-mono font-medium text-slate-900 focus:outline-none tabular-nums"
              />
            </label>
          </div>
        </div>

        {/* Previous Session Reference Strip + Lock Status */}
        <div className="mt-5 pt-5 border-t border-slate-200/80 flex flex-col md:flex-row md:items-center justify-between gap-4">
          {previousSession ? (
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-slate-500">
                <span>
                  Previous {activeType === 'push' ? 'Push' : 'Pull'} Session
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-slate-700 tabular-nums">
                  {formatFullDate(previousSession.date)}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-slate-800">
                {exercises.map((ex) => {
                  const prev = previousSession.entries[ex.id];
                  if (!prev || prev.reps === 0) return null;
                  const band = BAND_MAP[prev.bandId];
                  return (
                    <div key={ex.id} className="inline-flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-xs border shrink-0"
                        style={{
                          backgroundColor: band.swatchHex,
                          borderColor: band.swatchBorderHex,
                        }}
                        aria-hidden="true"
                      />
                      <span className="text-slate-600">{ex.name}:</span>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                        {band.shortName} {prev.reps}
                        {prev.partialReps > 0 ? `+${prev.partialReps}` : ''}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-500">
              No earlier {activeType === 'push' ? 'Push' : 'Pull'} session recorded before{' '}
              {formatShortDate(activeDate)}. Your logged sets here will become your baseline.
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {previousSession && !isLocked && (
              <button
                type="button"
                onClick={handleCarryOverPreviousBands}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600"
              >
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy Last Bands</span>
              </button>
            )}

            {isLocked ? (
              <button
                type="button"
                onClick={handleUnlockDay}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600"
              >
                <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Unlock Day to Edit</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => persistWorkout(true)}
                disabled={loggedCount === 0}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 disabled:bg-slate-300 disabled:text-slate-500 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600 focus-visible:ring-offset-2"
              >
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Lock {activeType === 'push' ? 'Push' : 'Pull'} Day</span>
              </button>
            )}
          </div>
        </div>

        {/* Contextual Status Row (Locked notice, same-day conflict info, or save confirmation) */}
        {(isLocked || otherSessionSameDate || feedbackBanner) && (
          <div className="mt-4 pt-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              {isLocked && (
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {activeType === 'push' ? 'Push' : 'Pull'} Day locked for{' '}
                    {formatFullDate(activeDate)}
                  </span>
                </span>
              )}
              {feedbackBanner && (
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                  <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                  <span>{feedbackBanner}</span>
                </span>
              )}
            </div>

            {otherSessionSameDate && (
              <span className="text-slate-500">
                Note: {otherType === 'push' ? 'Push' : 'Pull'} Day is{' '}
                {otherSessionSameDate.locked ? 'locked' : 'saved'} on this same date — pick another
                date if logging on alternating days.
              </span>
            )}
          </div>
        )}
      </section>

      {/* Exercise Logging Cards Grid */}
      <section aria-label="Exercises to log" className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {exercises.map((exercise) => {
          const entry = entries[exercise.id] ?? {
            exerciseId: exercise.id,
            bandId: 'white' as BandId,
            reps: 0,
            partialReps: 0,
            notes: '',
          };
          const prevEntry = previousSession?.entries?.[exercise.id] ?? null;
          const prevBand = prevEntry && prevEntry.reps > 0 ? BAND_MAP[prevEntry.bandId] : null;
          const currentBand = BAND_MAP[entry.bandId];

          // Progression comparison vs previous set
          let deltaLabel: string | null = null;
          let deltaTone: 'up' | 'same' | 'down' = 'same';
          if (prevEntry && prevEntry.reps > 0 && entry.reps > 0) {
            const bandDiff = currentBand.rank - BAND_MAP[prevEntry.bandId].rank;
            const repDiff = entry.reps - prevEntry.reps;
            if (bandDiff > 0) {
              deltaLabel = `Band Up (+${bandDiff} tier)`;
              deltaTone = 'up';
            } else if (bandDiff < 0) {
              deltaLabel = `Lighter Band (${repDiff >= 0 ? `+${repDiff}` : repDiff} reps)`;
              deltaTone = 'down';
            } else if (repDiff > 0) {
              deltaLabel = `+${repDiff} reps vs last`;
              deltaTone = 'up';
            } else if (repDiff === 0) {
              deltaLabel = 'Matched last set';
              deltaTone = 'same';
            } else {
              deltaLabel = `${repDiff} reps vs last`;
              deltaTone = 'down';
            }
          }

          return (
            <article
              key={exercise.id}
              className={`bg-white rounded-2xl border transition-colors p-5 flex flex-col gap-4 ${
                isLocked
                  ? 'border-slate-200 bg-slate-50/60'
                  : entry.reps > 0
                    ? 'border-slate-300'
                    : 'border-slate-200'
              }`}
            >
              {/* Top Row: Form Reminder Image + Exercise Header + Previous Set */}
              <div className="flex flex-col sm:flex-row gap-4">
                <ExerciseIllustration
                  exercise={exercise}
                  onInspect={onInspectExercise}
                  size="card"
                />

                <div className="flex-1 min-w-0 flex flex-col justify-between gap-2.5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-lg font-bold text-slate-900 truncate">
                        0{exercise.order}. {exercise.name}
                      </h2>
                      {entry.reps > 0 && (
                        <span className="text-xs font-mono font-semibold text-emerald-700 whitespace-nowrap shrink-0">
                          Logged
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {exercise.primaryMuscles}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">{exercise.setupLabel}</p>
                  </div>

                  {/* Previous Set Comparison Block */}
                  <div className="pt-2.5 border-t border-slate-100">
                    {prevEntry && prevEntry.reps > 0 && prevBand ? (
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs text-slate-600">
                          <span className="text-slate-500">
                            Previous ({formatShortDate(previousSession!.date)}):{' '}
                          </span>
                          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                            <span
                              className="w-2.5 h-2.5 rounded-xs border inline-block"
                              style={{
                                backgroundColor: prevBand.swatchHex,
                                borderColor: prevBand.swatchBorderHex,
                              }}
                              aria-hidden="true"
                            />
                            <span>{prevBand.name}</span>
                          </span>
                          <span className="mx-1 text-slate-400" aria-hidden="true">
                            ·
                          </span>
                          <span className="font-mono font-semibold text-slate-900 tabular-nums">
                            {prevEntry.reps} reps
                            {prevEntry.partialReps > 0 ? ` (+${prevEntry.partialReps} partial)` : ''}
                          </span>
                        </div>

                        {deltaLabel && (
                          <span
                            className={`inline-flex items-center gap-1 text-xs font-mono font-semibold tabular-nums ${
                              deltaTone === 'up'
                                ? 'text-emerald-700'
                                : deltaTone === 'down'
                                  ? 'text-amber-700'
                                  : 'text-slate-600'
                            }`}
                          >
                            {deltaTone === 'up' && (
                              <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                            {deltaTone === 'down' && (
                              <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                            <span>{deltaLabel}</span>
                          </span>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500">
                        Previous set: None recorded yet
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Band Color Selector */}
              <div className="space-y-2 pt-1 border-t border-slate-100">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">Band Color</span>
                  <span className="font-mono text-slate-500 tabular-nums">
                    {currentBand.name} · {currentBand.singleRangeLbs} (up to {currentBand.doubledPeakLbs} lbs doubled)
                  </span>
                </div>

                <div
                  className="grid grid-cols-3 sm:grid-cols-6 gap-1.5"
                  role="radiogroup"
                  aria-label={`Band color for ${exercise.name}`}
                >
                  {X3_BANDS.map((band) => {
                    const selected = entry.bandId === band.id;
                    return (
                      <button
                        key={band.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        disabled={isLocked}
                        onClick={() =>
                          updateEntry(exercise.id, (prev) => ({
                            ...prev,
                            bandId: band.id,
                          }))
                        }
                        className={`min-h-[40px] px-2 py-1.5 rounded-lg border text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600 ${
                          selected
                            ? 'border-orange-600 bg-orange-50/70 text-slate-900 font-semibold ring-1 ring-orange-600'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900'
                        } disabled:opacity-65`}
                      >
                        <span
                          className="w-3 h-3 rounded-xs border shrink-0"
                          style={{
                            backgroundColor: band.swatchHex,
                            borderColor: band.swatchBorderHex,
                          }}
                          aria-hidden="true"
                        />
                        <span className="truncate">{band.shortName}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Reps & Partial Reps Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                {/* Full Reps */}
                <div className="sm:col-span-7">
                  <label
                    htmlFor={`reps-${exercise.id}`}
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Full Reps
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isLocked || entry.reps <= 0}
                      onClick={() =>
                        updateEntry(exercise.id, (prev) => ({
                          ...prev,
                          reps: Math.max(0, prev.reps - 1),
                        }))
                      }
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 disabled:opacity-45 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600"
                      aria-label={`Decrease full reps for ${exercise.name}`}
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <input
                      id={`reps-${exercise.id}`}
                      type="number"
                      min={0}
                      max={200}
                      inputMode="numeric"
                      disabled={isLocked}
                      value={entry.reps === 0 ? '' : entry.reps}
                      placeholder="0"
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10);
                        updateEntry(exercise.id, (prev) => ({
                          ...prev,
                          reps: Number.isNaN(val) ? 0 : Math.max(0, Math.min(200, val)),
                        }));
                      }}
                      className="w-full min-h-[44px] text-center font-mono text-lg font-bold text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-600 focus:border-orange-600 disabled:bg-slate-100 disabled:text-slate-600 tabular-nums"
                    />
                    <button
                      type="button"
                      disabled={isLocked}
                      onClick={() =>
                        updateEntry(exercise.id, (prev) => ({
                          ...prev,
                          reps: Math.min(200, prev.reps + 1),
                        }))
                      }
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 disabled:opacity-45 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600"
                      aria-label={`Increase full reps for ${exercise.name}`}
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Partial Reps (X3 diminishing-range finish) */}
                <div className="sm:col-span-5">
                  <label
                    htmlFor={`partials-${exercise.id}`}
                    className="block text-xs font-semibold text-slate-600 mb-1.5"
                  >
                    Partial Reps <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isLocked || entry.partialReps <= 0}
                      onClick={() =>
                        updateEntry(exercise.id, (prev) => ({
                          ...prev,
                          partialReps: Math.max(0, prev.partialReps - 1),
                        }))
                      }
                      className="min-h-[44px] min-w-[40px] flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 disabled:opacity-45 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600"
                      aria-label={`Decrease partial reps for ${exercise.name}`}
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <input
                      id={`partials-${exercise.id}`}
                      type="number"
                      min={0}
                      max={100}
                      inputMode="numeric"
                      disabled={isLocked}
                      value={entry.partialReps === 0 ? '' : entry.partialReps}
                      placeholder="0"
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10);
                        updateEntry(exercise.id, (prev) => ({
                          ...prev,
                          partialReps: Number.isNaN(val) ? 0 : Math.max(0, Math.min(100, val)),
                        }));
                      }}
                      className="w-full min-h-[44px] text-center font-mono text-base font-semibold text-slate-800 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-600 focus:border-orange-600 disabled:bg-slate-100 disabled:text-slate-500 tabular-nums"
                    />
                    <button
                      type="button"
                      disabled={isLocked}
                      onClick={() =>
                        updateEntry(exercise.id, (prev) => ({
                          ...prev,
                          partialReps: Math.min(100, prev.partialReps + 1),
                        }))
                      }
                      className="min-h-[44px] min-w-[40px] flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 disabled:opacity-45 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600"
                      aria-label={`Increase partial reps for ${exercise.name}`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </section>

      {/* Bottom Action Bar for Saving & Locking the Push or Pull Day */}
      <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-0.5">
          <p className="text-sm font-semibold text-slate-900">
            {loggedCount} of {exercises.length} {activeType === 'push' ? 'Push' : 'Pull'} exercises
            entered
          </p>
          <p className="text-xs text-slate-500">
            {isLocked
              ? `Locked on ${formatFullDate(activeDate)}. Unlock if you need to revise reps or band colors.`
              : `Locking saves all ${activeType === 'push' ? 'Push' : 'Pull'} sets for ${formatFullDate(activeDate)} and protects them from accidental edits.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {isLocked ? (
            <button
              type="button"
              onClick={handleUnlockDay}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-xl transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600"
            >
              <Unlock className="w-4 h-4" aria-hidden="true" />
              <span>Unlock {activeType === 'push' ? 'Push' : 'Pull'} Day</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => persistWorkout(false)}
                disabled={loggedCount === 0}
                className="min-h-[44px] inline-flex items-center justify-center px-4 py-2.5 text-sm font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 disabled:opacity-45 rounded-xl transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600"
              >
                Save Draft
              </button>
              <button
                type="button"
                onClick={() => persistWorkout(true)}
                disabled={loggedCount === 0}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-orange-600 hover:bg-orange-700 disabled:bg-slate-300 disabled:text-slate-500 rounded-xl transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600 focus-visible:ring-offset-2"
              >
                <Lock className="w-4 h-4" aria-hidden="true" />
                <span>Save &amp; Lock {activeType === 'push' ? 'Push' : 'Pull'} Day</span>
              </button>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
