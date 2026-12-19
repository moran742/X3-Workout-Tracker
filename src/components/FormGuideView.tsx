import { X3_BANDS, getExercisesByType } from '../data/x3Protocol';
import { ExerciseSpec } from '../types/x3';
import { ExerciseIllustration } from './ExerciseIllustration';

interface FormGuideViewProps {
  onInspectExercise: (exercise: ExerciseSpec) => void;
}

export function FormGuideView({ onInspectExercise }: FormGuideViewProps) {
  const pushExercises = getExercisesByType('push');
  const pullExercises = getExercisesByType('pull');

  return (
    <div className="space-y-8 pb-20 md:pb-8">
      <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
        <p className="text-xs font-medium text-slate-500">
          Official X3 12-Week Protocol · 1 Set to Fatigue per Exercise
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
          Exercise Form &amp; Band Guide
        </h1>
        <p className="text-sm text-slate-600 mt-2 max-w-3xl leading-relaxed">
          Perform one slow, controlled set per movement (approximately 2 seconds up, 2 seconds down)
          for 15 to 40 full repetitions, followed immediately by diminishing-range partial reps to
          complete muscular fatigue. Step up to the next band color once you exceed 40 full reps.
        </p>
      </section>

      {/* Push Exercises */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between border-b border-slate-200 pb-2">
          <h2 className="text-xl font-bold text-slate-900">01. Push Day Exercises</h2>
          <span className="text-xs text-slate-500">4 movements</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {pushExercises.map((ex) => (
            <article
              key={ex.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4"
            >
              <ExerciseIllustration
                exercise={ex}
                onInspect={onInspectExercise}
                size="guide"
              />
              <div>
                <h3 className="text-lg font-bold text-slate-900">{ex.name}</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {ex.primaryMuscles} · {ex.setupLabel}
                </p>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">{ex.setupSummary}</p>
              <ol className="space-y-1.5 pt-2 border-t border-slate-100">
                {ex.formCues.map((cue, idx) => (
                  <li key={cue} className="flex items-start gap-2.5 text-xs text-slate-700 leading-relaxed">
                    <span className="font-mono font-semibold text-orange-700 shrink-0">
                      0{idx + 1}.
                    </span>
                    <span>{cue}</span>
                  </li>
                ))}
              </ol>
            </article>
          ))}
        </div>
      </section>

      {/* Pull Exercises */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between border-b border-slate-200 pb-2">
          <h2 className="text-xl font-bold text-slate-900">02. Pull Day Exercises</h2>
          <span className="text-xs text-slate-500">4 movements</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {pullExercises.map((ex) => (
            <article
              key={ex.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4"
            >
              <ExerciseIllustration
                exercise={ex}
                onInspect={onInspectExercise}
                size="guide"
              />
              <div>
                <h3 className="text-lg font-bold text-slate-900">{ex.name}</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {ex.primaryMuscles} · {ex.setupLabel}
                </p>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">{ex.setupSummary}</p>
              <ol className="space-y-1.5 pt-2 border-t border-slate-100">
                {ex.formCues.map((cue, idx) => (
                  <li key={cue} className="flex items-start gap-2.5 text-xs text-slate-700 leading-relaxed">
                    <span className="font-mono font-semibold text-orange-700 shrink-0">
                      0{idx + 1}.
                    </span>
                    <span>{cue}</span>
                  </li>
                ))}
              </ol>
            </article>
          ))}
        </div>
      </section>

      {/* X3 Band Resistance Reference Table */}
      <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-lg font-bold text-slate-900">X3 Resistance Band Progression</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Variable force scales dramatically from bottom stretch to peak top lockout.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                <th className="py-3 px-6">Band Color</th>
                <th className="py-3 px-4 text-right">Single Loop</th>
                <th className="py-3 px-4 text-right">Doubled Peak</th>
                <th className="py-3 px-6">Typical Progression Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {X3_BANDS.map((band) => (
                <tr key={band.id}>
                  <td className="py-3.5 px-6 font-semibold text-slate-900 whitespace-nowrap">
                    <span className="inline-flex items-center gap-2.5">
                      <span
                        className="w-4 h-4 rounded-xs border shrink-0"
                        style={{
                          backgroundColor: band.swatchHex,
                          borderColor: band.swatchBorderHex,
                        }}
                        aria-hidden="true"
                      />
                      <span>{band.name}</span>
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-slate-700 tabular-nums whitespace-nowrap">
                    {band.singleRangeLbs}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                    {band.doubledPeakLbs}+ lbs
                  </td>
                  <td className="py-3.5 px-6 text-xs text-slate-600">{band.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
