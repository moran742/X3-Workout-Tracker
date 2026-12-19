export type WorkoutType = 'push' | 'pull';

export type BandId =
  | 'ultra-light'
  | 'white'
  | 'light-grey'
  | 'dark-grey'
  | 'black'
  | 'elite';

export type ExerciseId =
  | 'chest-press'
  | 'tricep-press'
  | 'overhead-press'
  | 'front-squat'
  | 'deadlift'
  | 'bent-row'
  | 'bicep-curl'
  | 'calf-raise';

export interface BandSpec {
  id: BandId;
  name: string;
  shortName: string;
  rank: number;
  singleRangeLbs: string;
  doubledPeakLbs: number;
  swatchHex: string;
  swatchBorderHex: string;
  textColorHex: string;
  description: string;
}

export interface ExerciseSpec {
  id: ExerciseId;
  name: string;
  workoutType: WorkoutType;
  order: number;
  primaryMuscles: string;
  setupLabel: string;
  bandConfig: 'behind-back' | 'ground-plate';
  imagePath?: string;
  svgKey?: 'bicep-curl' | 'calf-raise';
  targetRepsHint: string;
  setupSummary: string;
  formCues: string[];
}

export interface ExerciseLogEntry {
  exerciseId: ExerciseId;
  bandId: BandId;
  reps: number;
  partialReps: number;
  notes?: string;
}

export interface WorkoutSession {
  id: string;
  date: string; // YYYY-MM-DD
  workoutType: WorkoutType;
  locked: boolean;
  lockedAt?: string;
  updatedAt: string;
  entries: Record<ExerciseId, ExerciseLogEntry>;
}

export type AppView = 'log' | 'progress' | 'history' | 'guide';
