import { BandId, BandSpec, ExerciseId, ExerciseSpec, WorkoutType } from '../types/x3';

export const X3_BANDS: BandSpec[] = [
  {
    id: 'ultra-light',
    name: 'Purple',
    shortName: 'Purple',
    rank: 1,
    singleRangeLbs: '5–25 lbs',
    doubledPeakLbs: 50,
    swatchHex: '#7C3AED',
    swatchBorderHex: '#5B21B6',
    textColorHex: '#FFFFFF',
    description: 'Ultra-light resistance for joint adaptation, curls, and overhead stability.',
  },
  {
    id: 'white',
    name: 'White',
    shortName: 'White',
    rank: 2,
    singleRangeLbs: '10–50 lbs',
    doubledPeakLbs: 100,
    swatchHex: '#FFFFFF',
    swatchBorderHex: '#64748B',
    textColorHex: '#1E293B',
    description: 'Standard week-one starting band across all Push and Pull movements.',
  },
  {
    id: 'light-grey',
    name: 'Light Grey',
    shortName: 'Lt Grey',
    rank: 3,
    singleRangeLbs: '25–80 lbs',
    doubledPeakLbs: 160,
    swatchHex: '#A1A8B3',
    swatchBorderHex: '#6B7280',
    textColorHex: '#1F2937',
    description: 'Intermediate progression band for upper body and lighter leg sessions.',
  },
  {
    id: 'dark-grey',
    name: 'Dark Grey',
    shortName: 'Dk Grey',
    rank: 4,
    singleRangeLbs: '50–120 lbs',
    doubledPeakLbs: 240,
    swatchHex: '#4B5563',
    swatchBorderHex: '#374151',
    textColorHex: '#FFFFFF',
    description: 'Heavy progression band suited for presses, rows, squats, and deadlifts.',
  },
  {
    id: 'black',
    name: 'Black',
    shortName: 'Black',
    rank: 5,
    singleRangeLbs: '60–150 lbs',
    doubledPeakLbs: 300,
    swatchHex: '#111827',
    swatchBorderHex: '#030712',
    textColorHex: '#FFFFFF',
    description: 'Maximum standard kit band for advanced high-force compound sets.',
  },
  {
    id: 'elite',
    name: 'Elite Orange',
    shortName: 'Elite',
    rank: 6,
    singleRangeLbs: '110–300 lbs',
    doubledPeakLbs: 600,
    swatchHex: '#EA580C',
    swatchBorderHex: '#C2410C',
    textColorHex: '#FFFFFF',
    description: 'Optional heavy-duty band for lifters who exceed 40 reps on Black.',
  },
];

export const BAND_MAP: Record<BandId, BandSpec> = X3_BANDS.reduce(
  (acc, band) => {
    acc[band.id] = band;
    return acc;
  },
  {} as Record<BandId, BandSpec>
);

const assetUrl = (relativePath: string) =>
  `${import.meta.env.BASE_URL}${relativePath.replace(/^\/+/, '')}`;

export const X3_EXERCISES: ExerciseSpec[] = [
  // PUSH DAY
  {
    id: 'chest-press',
    name: 'Chest Press',
    workoutType: 'push',
    order: 1,
    primaryMuscles: 'Chest · Front Delts · Triceps',
    setupLabel: 'Doubled band behind upper back',
    bandConfig: 'behind-back',
    imagePath: assetUrl('src/assets/images/x3_chest_press_1797640346087.jpg'),
    targetRepsHint: '15–40 slow controlled reps + partials',
    setupSummary:
      'Hook the doubled band onto the X3 bar, step through so the band rests securely behind your upper back and rear deltoids (below the neck), and grip the bar at chest height.',
    formCues: [
      'Keep elbows tucked at roughly 45 degrees from your torso to protect your shoulders.',
      'Press straight forward until arms reach near-lockout without snapping the elbows.',
      'Control a slow 2-second negative return and continue with partial reps after full-range fatigue.',
    ],
  },
  {
    id: 'tricep-press',
    name: 'Tricep Press',
    workoutType: 'push',
    order: 2,
    primaryMuscles: 'Triceps',
    setupLabel: 'Band behind shoulders · Narrow grip',
    bandConfig: 'behind-back',
    imagePath: assetUrl('src/assets/images/x3_tricep_press_1797640347023.jpg'),
    targetRepsHint: '15–40 controlled reps + partials',
    setupSummary:
      'Loop the band over your shoulders behind your upper back, grip the bar with hands narrower than shoulder width, and pin your upper arms to your ribcage.',
    formCues: [
      'Keep elbows locked tightly against your sides throughout the entire set.',
      'Hinge strictly at the elbow, driving the bar downward toward your upper thighs.',
      'Avoid letting shoulders round forward; pause briefly at peak extension before a controlled return.',
    ],
  },
  {
    id: 'overhead-press',
    name: 'Overhead Press',
    workoutType: 'push',
    order: 3,
    primaryMuscles: 'Shoulders · Triceps · Upper Chest',
    setupLabel: 'Ground plate · Single loop',
    bandConfig: 'ground-plate',
    imagePath: assetUrl('src/assets/images/x3_overhead_press_1797640348464.jpg'),
    targetRepsHint: '15–40 reps (typically lighter band)',
    setupSummary:
      'Place a single-loop band under the ground plate, stand centered with feet shoulder-width apart, and rack the bar across your upper chest and clavicles.',
    formCues: [
      'Brace your abs and glutes firmly so your lower back stays neutral during pressing.',
      'Drive the bar straight overhead, moving your head slightly forward as it clears your chin.',
      'Lower slowly back to clavicle height without resting at the bottom.',
    ],
  },
  {
    id: 'front-squat',
    name: 'Front Squat',
    workoutType: 'push',
    order: 4,
    primaryMuscles: 'Quadriceps · Glutes · Core',
    setupLabel: 'Ground plate · Front shoulder rack',
    bandConfig: 'ground-plate',
    imagePath: assetUrl('src/assets/images/x3_front_squat_1797640349367.jpg'),
    targetRepsHint: '15–40 deep reps + diminishing partials',
    setupSummary:
      'Anchor the band beneath the ground plate, stand hip-to-shoulder width apart, and rest the X3 bar across your front deltoids with arms crossed securely over the bar.',
    formCues: [
      'Keep elbows lifted high and chest upright so the bar stays balanced on your shoulders.',
      'Sit hips back and down until thighs reach parallel while knees track over toes.',
      'Drive powerfully through mid-foot and heels to stand tall against peak top tension.',
    ],
  },

  // PULL DAY
  {
    id: 'deadlift',
    name: 'Deadlift',
    workoutType: 'pull',
    order: 1,
    primaryMuscles: 'Hamstrings · Glutes · Lower Back',
    setupLabel: 'Ground plate · Doubled band',
    bandConfig: 'ground-plate',
    imagePath: assetUrl('src/assets/images/x3_deadlift_1797640349104.jpg'),
    targetRepsHint: '15–40 reps (heaviest band tier)',
    setupSummary:
      'Double the band under the ground plate so there is firm tension near the bottom, stand hip-width apart, and grip the bar overhand with arms straight.',
    formCues: [
      'Maintain a flat, neutral spine with chest lifted and lats packed before initiating the pull.',
      'Hinge at the hips and drive your feet through the plate to stand upright, squeezing glutes at top.',
      'Lower under control by pushing hips backward first, keeping the bar close to your legs.',
    ],
  },
  {
    id: 'bent-row',
    name: 'Bent Row',
    workoutType: 'pull',
    order: 2,
    primaryMuscles: 'Lats · Mid-Back · Rear Delts',
    setupLabel: 'Ground plate · 45° hip hinge',
    bandConfig: 'ground-plate',
    imagePath: assetUrl('src/assets/images/x3_bent_row_1797640350473.jpg'),
    targetRepsHint: '15–40 reps + top partials',
    setupSummary:
      'Stand centered on the ground plate with the band anchored underneath, hinge forward roughly 45 degrees at the hips with soft knees, and grip the bar shoulder-width.',
    formCues: [
      'Lock your torso angle steady—avoid jerking upright with lower-back momentum.',
      'Pull the bar toward your lower ribs/navel by driving elbows backward past your torso.',
      'Squeeze shoulder blades together at peak contraction, then extend slowly.',
    ],
  },
  {
    id: 'bicep-curl',
    name: 'Bicep Curl',
    workoutType: 'pull',
    order: 3,
    primaryMuscles: 'Biceps · Forearms',
    setupLabel: 'Ground plate · Underhand drag curl',
    bandConfig: 'ground-plate',
    svgKey: 'bicep-curl',
    targetRepsHint: '15–40 reps (strict elbow position)',
    setupSummary:
      'Stand on the ground plate with the band hooked underneath and hold the bar with a shoulder-width underhand grip, arms extended against light starting tension.',
    formCues: [
      'Keep shoulders pulled back and elbows tucked gently beside or slightly behind your ribs.',
      'Curl the bar smoothly upward toward chest height without swinging your torso.',
      'Resist the band on a slow 2-second lowering phase to maintain continuous bicep tension.',
    ],
  },
  {
    id: 'calf-raise',
    name: 'Calf Raise',
    workoutType: 'pull',
    order: 4,
    primaryMuscles: 'Calves (Gastrocnemius · Soleus)',
    setupLabel: 'Ground plate edge · Standing press',
    bandConfig: 'ground-plate',
    svgKey: 'calf-raise',
    targetRepsHint: '20–40 full-stretch reps + partials',
    setupSummary:
      'Anchor the band beneath the ground plate, position the balls of your feet near the back edge so heels can drop freely, and hold the bar with straight arms (or racked at shoulders).',
    formCues: [
      'Lower heels slowly for a deep calf stretch at the bottom of every rep.',
      'Drive straight up onto the balls of your feet to maximum ankle extension without bouncing.',
      'Pause briefly at the top peak tension before lowering with strict control.',
    ],
  },
];

export const EXERCISE_MAP: Record<ExerciseId, ExerciseSpec> = X3_EXERCISES.reduce(
  (acc, ex) => {
    acc[ex.id] = ex;
    return acc;
  },
  {} as Record<ExerciseId, ExerciseSpec>
);

export function getExercisesByType(type: WorkoutType): ExerciseSpec[] {
  return X3_EXERCISES.filter((ex) => ex.workoutType === type).sort((a, b) => a.order - b.order);
}

/**
 * Computes a clean, comparable progression score combining band tier and reps.
 * Used for personal best comparisons and estimated peak load tracking.
 */
export function getEstimatedPeakLoad(bandId: BandId, exerciseId: ExerciseId): number {
  const band = BAND_MAP[bandId];
  // Overhead press & bicep curl typically use single-loop configuration (~50% of doubled peak)
  const isSingleLoopTypical = exerciseId === 'overhead-press' || exerciseId === 'bicep-curl';
  return isSingleLoopTypical ? Math.round(band.doubledPeakLbs * 0.5) : band.doubledPeakLbs;
}
