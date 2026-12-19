import { useEffect } from 'react';
import { X } from 'lucide-react';
import { ExerciseSpec } from '../types/x3';
import { ExerciseIllustration } from './ExerciseIllustration';

interface FormGuideModalProps {
  exercise: ExerciseSpec | null;
  onClose: () => void;
}

export function FormGuideModal({ exercise, onClose }: FormGuideModalProps) {
  useEffect(() => {
    if (!exercise) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [exercise, onClose]);

  if (!exercise) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 backdrop-blur-[2px] p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="form-guide-modal-title"
    >
      <div
        className="w-full max-w-2xl bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-slate-200">
          <div>
            <p className="text-xs font-medium text-slate-500">
              {exercise.workoutType === 'push' ? 'Push Day' : 'Pull Day'} · Exercise {exercise.order} of 4
            </p>
            <h2 id="form-guide-modal-title" className="text-xl font-bold text-slate-900 mt-0.5">
              {exercise.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600"
            aria-label="Close form guide"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          <ExerciseIllustration exercise={exercise} size="modal" />

          <div className="grid sm:grid-cols-2 gap-4 text-sm">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
              <p className="text-xs font-medium text-slate-500">Target Muscles</p>
              <p className="font-medium text-slate-900 mt-1">{exercise.primaryMuscles}</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
              <p className="text-xs font-medium text-slate-500">X3 Band Setup</p>
              <p className="font-medium text-slate-900 mt-1">{exercise.setupLabel}</p>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">Setup</h3>
            <p className="text-sm text-slate-600 leading-relaxed mt-1.5">{exercise.setupSummary}</p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">Key Form Cues</h3>
            <ol className="mt-2 space-y-2">
              {exercise.formCues.map((cue, index) => (
                <li key={cue} className="flex items-start gap-3 text-sm text-slate-700 leading-relaxed">
                  <span className="font-mono text-xs font-semibold text-orange-700 mt-0.5 shrink-0">
                    0{index + 1}.
                  </span>
                  <span>{cue}</span>
                </li>
              ))}
            </ol>
          </div>

          <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">
            Protocol Target: {exercise.targetRepsHint}. Perform one continuous set to complete fatigue.
          </p>
        </div>
      </div>
    </div>
  );
}
