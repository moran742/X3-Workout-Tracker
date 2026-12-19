import { useMemo, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import {
  BAND_MAP,
  EXERCISE_MAP,
  X3_BANDS,
  X3_EXERCISES,
  getEstimatedPeakLoad,
  getExercisesByType,
} from '../data/x3Protocol';
import { BandId, ExerciseId, WorkoutSession } from '../types/x3';
import { formatFullDate, formatShortDate } from '../storage/localSessionStore';

interface ProgressViewProps {
  sessions: WorkoutSession[];
  onStartLogging: () => void;
}

interface DataPoint {
  sessionId: string;
  date: string;
  bandId: BandId;
  bandRank: number;
  reps: number;
  partialReps: number;
  peakLbs: number;
  locked: boolean;
}

export function ProgressView({ sessions, onStartLogging }: ProgressViewProps) {
  const [selectedExerciseId, setSelectedExerciseId] =
    useState<ExerciseId>('chest-press');
  const [chartMetric, setChartMetric] = useState<'reps' | 'peak'>('reps');
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const selectedExercise = EXERCISE_MAP[selectedExerciseId];
  const pushExercises = useMemo(() => getExercisesByType('push'), []);
  const pullExercises = useMemo(() => getExercisesByType('pull'), []);

  // Chronological data points for the selected exercise
  const points = useMemo<DataPoint[]>(() => {
    return sessions
      .filter((s) => s.workoutType === selectedExercise.workoutType)
      .map((s) => {
        const entry = s.entries[selectedExerciseId];
        if (!entry || entry.reps <= 0) return null;
        return {
          sessionId: s.id,
          date: s.date,
          bandId: entry.bandId,
          bandRank: BAND_MAP[entry.bandId].rank,
          reps: entry.reps,
          partialReps: entry.partialReps,
          peakLbs: getEstimatedPeakLoad(entry.bandId, selectedExerciseId),
          locked: s.locked,
        };
      })
      .filter((p): p is DataPoint => p !== null)
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [sessions, selectedExercise.workoutType, selectedExerciseId]);

  const activePoint =
    hoveredIndex !== null && points[hoveredIndex]
      ? points[hoveredIndex]
      : points[points.length - 1] ?? null;

  // Compute summary stats across all 8 exercises
  const exerciseSummaries = useMemo(() => {
    return X3_EXERCISES.map((ex) => {
      const exPoints = sessions
        .filter((s) => s.workoutType === ex.workoutType)
        .map((s) => {
          const entry = s.entries[ex.id];
          if (!entry || entry.reps <= 0) return null;
          return {
            date: s.date,
            bandId: entry.bandId,
            rank: BAND_MAP[entry.bandId].rank,
            reps: entry.reps,
            partialReps: entry.partialReps,
          };
        })
        .filter(
          (
            item
          ): item is {
            date: string;
            bandId: BandId;
            rank: number;
            reps: number;
            partialReps: number;
          } => item !== null
        )
        .sort((a, b) => a.date.localeCompare(b.date));

      if (exPoints.length === 0) {
        return {
          exercise: ex,
          count: 0,
          bestBandId: null as BandId | null,
          bestRepsOnBestBand: 0,
          latest: null as (typeof exPoints)[number] | null,
        };
      }

      // Highest band rank achieved, then highest reps on that band
      let best = exPoints[0];
      for (const p of exPoints) {
        if (
          p.rank > best.rank ||
          (p.rank === best.rank && p.reps > best.reps)
        ) {
          best = p;
        }
      }

      return {
        exercise: ex,
        count: exPoints.length,
        bestBandId: best.bandId,
        bestRepsOnBestBand: best.reps,
        latest: exPoints[exPoints.length - 1],
      };
    });
  }, [sessions]);

  // Overall KPI metrics
  const totalSessions = sessions.length;
  const lockedSessions = sessions.filter((s) => s.locked).length;
  const pushCount = sessions.filter((s) => s.workoutType === 'push').length;
  const pullCount = sessions.filter((s) => s.workoutType === 'pull').length;

  // Chart SVG dimensions
  const width = 760;
  const height = 280;
  const pad = { top: 26, right: 28, bottom: 42, left: 48 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  const values = points.map((p) => (chartMetric === 'reps' ? p.reps : p.peakLbs));
  const rawMax = values.length > 0 ? Math.max(...values) : 40;
  const rawMin = values.length > 0 ? Math.min(...values) : 0;
  const yMax =
    chartMetric === 'reps'
      ? Math.max(30, Math.ceil((rawMax + 5) / 5) * 5)
      : Math.max(100, Math.ceil((rawMax + 40) / 50) * 50);
  const yMin =
    chartMetric === 'reps' ? 0 : Math.max(0, Math.floor((rawMin - 30) / 50) * 50);

  const getX = (idx: number) => {
    if (points.length <= 1) return pad.left + innerW / 2;
    return pad.left + (idx / (points.length - 1)) * innerW;
  };
  const getY = (val: number) => {
    const ratio = yMax === yMin ? 0.5 : (val - yMin) / (yMax - yMin);
    return pad.top + innerH - ratio * innerH;
  };

  const linePath = points
    .map((p, i) => {
      const x = getX(i);
      const y = getY(chartMetric === 'reps' ? p.reps : p.peakLbs);
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

  const areaPath =
    points.length > 1
      ? `${linePath} L ${getX(points.length - 1).toFixed(1)} ${(pad.top + innerH).toFixed(1)} L ${getX(0).toFixed(1)} ${(pad.top + innerH).toFixed(1)} Z`
      : '';

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) =>
    Math.round(yMin + t * (yMax - yMin))
  );

  if (sessions.length === 0) {
    return (
      <section className="bg-white rounded-2xl border border-slate-200 p-10 text-center max-w-2xl mx-auto my-8">
        <h1 className="text-2xl font-bold text-slate-900">No Workout Progress Yet</h1>
        <p className="text-sm text-slate-600 mt-2 max-w-md mx-auto leading-relaxed">
          Log your first Push or Pull session to track band progressions, full reps, and peak load
          over time across all eight X3 movements.
        </p>
        <button
          type="button"
          onClick={onStartLogging}
          className="mt-6 min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-xl transition-colors"
        >
          <span>Log First Workout</span>
          <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </section>
    );
  }

  return (
    <div className="space-y-6 pb-20 md:pb-8">
      {/* Summary Metrics Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-medium text-slate-500">Total Sessions Logged</p>
          <p className="text-2xl font-mono font-bold text-slate-900 mt-1 tabular-nums">
            {totalSessions}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {lockedSessions} locked · {totalSessions - lockedSessions} draft
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-medium text-slate-500">Push / Pull Balance</p>
          <p className="text-2xl font-mono font-bold text-slate-900 mt-1 tabular-nums">
            {pushCount} / {pullCount}
          </p>
          <p className="text-xs text-slate-500 mt-1">Push days vs Pull days</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-medium text-slate-500">Selected Exercise Peak</p>
          <p className="text-2xl font-mono font-bold text-slate-900 mt-1 tabular-nums">
            {points.length > 0
              ? `${Math.max(...points.map((p) => p.peakLbs))} lbs`
              : '—'}
          </p>
          <p className="text-xs text-slate-500 mt-1 truncate">
            {selectedExercise.name} estimated peak force
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-medium text-slate-500">Selected Exercise Latest</p>
          <p className="text-2xl font-mono font-bold text-slate-900 mt-1 tabular-nums">
            {points.length > 0
              ? `${points[points.length - 1].reps} reps`
              : '—'}
          </p>
          <p className="text-xs text-slate-500 mt-1 truncate">
            {points.length > 0
              ? `${BAND_MAP[points[points.length - 1].bandId].name} · ${formatShortDate(points[points.length - 1].date)}`
              : 'Not yet logged'}
          </p>
        </div>
      </section>

      {/* Main Chart Card */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500">
              {selectedExercise.workoutType === 'push' ? 'Push Day' : 'Pull Day'} ·{' '}
              {selectedExercise.primaryMuscles}
            </p>
            <h1 className="text-2xl font-bold text-slate-900 mt-0.5">
              {selectedExercise.name} Progression
            </h1>
          </div>

          <div className="inline-flex p-1 bg-slate-100 rounded-xl border border-slate-200/80 self-start">
            <button
              type="button"
              onClick={() => setChartMetric('reps')}
              className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                chartMetric === 'reps'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Reps by Band
            </button>
            <button
              type="button"
              onClick={() => setChartMetric('peak')}
              className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                chartMetric === 'peak'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Est. Peak Force (lbs)
            </button>
          </div>
        </div>

        {/* Exercise Selector Bar (Push + Pull groups) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-slate-500">Push Exercises</p>
            <div className="flex flex-wrap gap-1.5">
              {pushExercises.map((ex) => {
                const active = ex.id === selectedExerciseId;
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => {
                      setSelectedExerciseId(ex.id);
                      setHoveredIndex(null);
                    }}
                    className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:text-slate-900'
                    }`}
                  >
                    {ex.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-slate-500">Pull Exercises</p>
            <div className="flex flex-wrap gap-1.5">
              {pullExercises.map((ex) => {
                const active = ex.id === selectedExerciseId;
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => {
                      setSelectedExerciseId(ex.id);
                      setHoveredIndex(null);
                    }}
                    className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:text-slate-900'
                    }`}
                  >
                    {ex.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Interactive Point Readout */}
        {activePoint ? (
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-slate-50 border border-slate-200/80 text-sm">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {formatFullDate(activePoint.date)}
              </span>
              <span className="text-slate-300" aria-hidden="true">
                /
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                <span
                  className="w-3 h-3 rounded-xs border inline-block"
                  style={{
                    backgroundColor: BAND_MAP[activePoint.bandId].swatchHex,
                    borderColor: BAND_MAP[activePoint.bandId].swatchBorderHex,
                  }}
                  aria-hidden="true"
                />
                <span>{BAND_MAP[activePoint.bandId].name} Band</span>
              </span>
              <span className="text-slate-300" aria-hidden="true">
                /
              </span>
              <span className="font-mono font-bold text-slate-900 tabular-nums">
                {activePoint.reps} reps
                {activePoint.partialReps > 0
                  ? ` (+${activePoint.partialReps} partial)`
                  : ''}
              </span>
            </div>
            <span className="font-mono text-xs font-medium text-slate-600 tabular-nums">
              Est. Peak Force: ~{activePoint.peakLbs} lbs
            </span>
          </div>
        ) : (
          <div className="p-8 text-center rounded-xl bg-slate-50 border border-slate-200/80">
            <p className="text-sm text-slate-600">
              No sets logged yet for {selectedExercise.name}.
            </p>
          </div>
        )}

        {/* Responsive SVG Line Chart */}
        {points.length > 0 && (
          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="w-full min-w-[520px] h-auto"
              role="img"
              aria-label={`${selectedExercise.name} ${chartMetric === 'reps' ? 'reps' : 'peak resistance'} progression chart over time`}
            >
              <defs>
                <linearGradient id="x3ChartArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#EA580C" stopOpacity="0.14" />
                  <stop offset="100%" stopColor="#EA580C" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Horizontal Grid Lines + Y Labels */}
              {yTicks.map((tick) => {
                const y = getY(tick);
                return (
                  <g key={tick}>
                    <line
                      x1={pad.left}
                      y1={y}
                      x2={width - pad.right}
                      y2={y}
                      stroke="#E2E8F0"
                      strokeDasharray={tick === yMin ? undefined : '3 3'}
                    />
                    <text
                      x={pad.left - 10}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-slate-500 text-[11px] font-mono"
                    >
                      {tick}
                    </text>
                  </g>
                );
              })}

              {/* Area Fill */}
              {areaPath && <path d={areaPath} fill="url(#x3ChartArea)" />}

              {/* Connecting Line */}
              {points.length > 1 && (
                <path
                  d={linePath}
                  fill="none"
                  stroke="#334155"
                  strokeWidth="2.25"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              )}

              {/* Data Nodes colored by X3 Band */}
              {points.map((p, idx) => {
                const cx = getX(idx);
                const cy = getY(chartMetric === 'reps' ? p.reps : p.peakLbs);
                const band = BAND_MAP[p.bandId];
                const isSelected =
                  hoveredIndex === idx ||
                  (hoveredIndex === null && idx === points.length - 1);

                return (
                  <g
                    key={p.sessionId}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIndex(idx)}
                    onClick={() => setHoveredIndex(idx)}
                  >
                    {/* Vertical highlight line */}
                    {isSelected && (
                      <line
                        x1={cx}
                        y1={pad.top}
                        x2={cx}
                        y2={pad.top + innerH}
                        stroke="#EA580C"
                        strokeWidth="1"
                        strokeDasharray="3 3"
                        opacity="0.65"
                      />
                    )}

                    {/* Larger invisible hit target */}
                    <circle cx={cx} cy={cy} r={18} fill="transparent" />

                    {/* Focus halo */}
                    {isSelected && (
                      <circle
                        cx={cx}
                        cy={cy}
                        r={10}
                        fill="#EA580C"
                        opacity="0.16"
                      />
                    )}

                    {/* Band-colored node */}
                    <circle
                      cx={cx}
                      cy={cy}
                      r={isSelected ? 7 : 5.5}
                      fill={band.swatchHex}
                      stroke={isSelected ? '#EA580C' : band.swatchBorderHex}
                      strokeWidth={isSelected ? 2.5 : 2}
                    />

                    {/* Value label above point */}
                    <text
                      x={cx}
                      y={cy - 12}
                      textAnchor="middle"
                      className={`text-[11px] font-mono ${
                        isSelected
                          ? 'fill-slate-900 font-bold'
                          : 'fill-slate-600 font-medium'
                      }`}
                    >
                      {chartMetric === 'reps' ? p.reps : `${p.peakLbs}`}
                    </text>

                    {/* X-axis Date label */}
                    <text
                      x={cx}
                      y={height - 14}
                      textAnchor="middle"
                      className={`text-[11px] font-mono ${
                        isSelected ? 'fill-slate-900 font-semibold' : 'fill-slate-500'
                      }`}
                    >
                      {formatShortDate(p.date)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}

        {/* Band Color Legend */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-2 border-t border-slate-100 text-xs text-slate-600">
          <span className="font-medium text-slate-500">Node Color = X3 Band:</span>
          {X3_BANDS.map((band) => (
            <span key={band.id} className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-full border"
                style={{
                  backgroundColor: band.swatchHex,
                  borderColor: band.swatchBorderHex,
                }}
                aria-hidden="true"
              />
              <span>{band.name}</span>
            </span>
          ))}
        </div>
      </section>

      {/* Personal Bests Matrix Table */}
      <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              All Exercises Overview
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Click any exercise row to inspect its progression chart above.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                <th className="py-3 px-6">Exercise</th>
                <th className="py-3 px-4">Day</th>
                <th className="py-3 px-4">Highest Band</th>
                <th className="py-3 px-4 text-right">Best Reps</th>
                <th className="py-3 px-4 text-right">Latest Set</th>
                <th className="py-3 px-6 text-right">Sessions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {exerciseSummaries.map((row) => {
                const isSelected = row.exercise.id === selectedExerciseId;
                const bestBand = row.bestBandId ? BAND_MAP[row.bestBandId] : null;
                const latestBand = row.latest ? BAND_MAP[row.latest.bandId] : null;
                return (
                  <tr
                    key={row.exercise.id}
                    onClick={() => {
                      setSelectedExerciseId(row.exercise.id);
                      setHoveredIndex(null);
                    }}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-orange-50/50'
                        : 'hover:bg-slate-50/80'
                    }`}
                  >
                    <td className="py-3.5 px-6 font-semibold text-slate-900">
                      {row.exercise.name}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      {row.exercise.workoutType === 'push' ? 'Push' : 'Pull'}
                    </td>
                    <td className="py-3.5 px-4">
                      {bestBand ? (
                        <span className="inline-flex items-center gap-2 text-slate-800 font-medium">
                          <span
                            className="w-3 h-3 rounded-xs border shrink-0"
                            style={{
                              backgroundColor: bestBand.swatchHex,
                              borderColor: bestBand.swatchBorderHex,
                            }}
                            aria-hidden="true"
                          />
                          <span>{bestBand.name}</span>
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                      {row.bestRepsOnBestBand > 0 ? row.bestRepsOnBestBand : '—'}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {row.latest && latestBand ? (
                        <span>
                          {latestBand.shortName} · {row.latest.reps}
                          {row.latest.partialReps > 0 ? `+${row.latest.partialReps}` : ''}{' '}
                          <span className="text-slate-400">
                            ({formatShortDate(row.latest.date)})
                          </span>
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="py-3.5 px-6 text-right font-mono text-slate-600 tabular-nums">
                      {row.count}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
