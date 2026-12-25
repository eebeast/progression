import type { Exercise, ExerciseCategory } from '@/types';

export const EXERCISE_CATEGORIES: ExerciseCategory[] = ['Chest', 'Legs', 'Back', 'Shoulder', 'Core', 'Arms', 'Compound'];

/** Preconfigured organizational categories, not estimates of muscle activation. */
export const EXERCISE_CATALOG: { name: string; category: ExerciseCategory }[] = [
  { name: 'Barbell Bench Press', category: 'Chest' },
  { name: 'Push-ups', category: 'Chest' },
  { name: 'Incline Dumbbell Press', category: 'Chest' },
  { name: 'Incline Barbell Press', category: 'Chest' },
  { name: 'Dumbbell Bench Press', category: 'Chest' },
  { name: 'Dips', category: 'Chest' },
  { name: 'Weighted Dips', category: 'Chest' },
  { name: 'Dumbbell Fly', category: 'Chest' },
  { name: 'Barbell Squat', category: 'Legs' },
  { name: 'Squat', category: 'Legs' },
  { name: 'Sumo Squat', category: 'Legs' },
  { name: 'Lunges', category: 'Legs' },
  { name: 'Dumbbell Lunges', category: 'Legs' },
  { name: 'Split Squats', category: 'Legs' },
  { name: 'Leg Press', category: 'Legs' },
  { name: 'Leg Curl', category: 'Legs' },
  { name: 'Standing Calf Raises', category: 'Legs' },
  { name: 'Weighted Pull-ups', category: 'Back' },
  { name: 'Pull-ups', category: 'Back' },
  { name: 'Face Pull', category: 'Shoulder' },
  { name: 'Barbell Row', category: 'Back' },
  { name: 'T-Bar Row', category: 'Back' },
  { name: 'One-arm Dumbbell Row', category: 'Back' },
  { name: 'Dumbbell Row', category: 'Back' },
  { name: 'Reverse Fly', category: 'Shoulder' },
  { name: 'Reverse Dumbbell Fly', category: 'Shoulder' },
  { name: 'Ab Roller', category: 'Core' },
  { name: 'Dead Bug', category: 'Core' },
  { name: 'Hanging Knee Raises', category: 'Core' },
  { name: 'Plank', category: 'Core' },
  { name: 'Crunches', category: 'Core' },
  { name: 'Cable Crunch', category: 'Core' },
  { name: 'Sit-ups', category: 'Core' },
  { name: 'Leg Raises', category: 'Core' },
  { name: 'Hanging Leg Raises', category: 'Core' },
  { name: 'Russian Twist', category: 'Core' },
  { name: 'Bicycle Crunch', category: 'Core' },
  { name: 'Reverse Crunch', category: 'Core' },
  { name: 'Barbell Curl', category: 'Arms' },
  { name: 'Dumbbell Curl', category: 'Arms' },
  { name: 'Cable Curl', category: 'Arms' },
  { name: 'Preacher Curl', category: 'Arms' },
  { name: 'Concentration Curl', category: 'Arms' },
  { name: 'Incline Dumbbell Curl', category: 'Arms' },
  { name: 'Triceps Pushdown', category: 'Arms' },
  { name: 'Rope Triceps Pushdown', category: 'Arms' },
  { name: 'Triceps Extension', category: 'Arms' },
  { name: 'Single-arm Triceps Extension', category: 'Arms' },
  { name: 'Single-arm Overhead Triceps Extension', category: 'Arms' },
  { name: 'Barbell Skull Crusher', category: 'Arms' },
  { name: 'Dumbbell Skull Crusher', category: 'Arms' },
  { name: 'Triceps Kickback', category: 'Arms' },
  { name: 'EZ Bar Curl', category: 'Arms' },
  { name: 'Hammer Curl', category: 'Arms' },
  { name: 'EZ Bar Skull Crushers', category: 'Arms' },
  { name: 'Overhead Dumbbell Triceps Extension', category: 'Arms' },
  { name: 'Close-grip Bench Press', category: 'Arms' },
  { name: 'Dumbbell Lateral Raise', category: 'Shoulder' },
  { name: 'Lateral Raise', category: 'Shoulder' },
  { name: 'Dumbbell Front Raise', category: 'Shoulder' },
  { name: 'Barbell Front Raise', category: 'Shoulder' },
  { name: 'Rear Delt Fly', category: 'Shoulder' },
  { name: 'Deadlift', category: 'Compound' },
  { name: 'Romanian Deadlift', category: 'Compound' },
  { name: 'Clean and Press', category: 'Compound' },
  { name: 'Standing Overhead Press', category: 'Compound' },
  { name: 'Barbell Shoulder Press', category: 'Compound' },
];
const normalize = (name: string) => name.trim().toLowerCase().replace(/[-\s]+/g, ' ')
  .replace(/\bdumbell\b/g, 'dumbbell').replace(/\btricep(?:es)?\b/g, 'triceps').replace(/\bbicep\b/g, 'biceps');
const aliases: Record<string, string> = {
  'incline barebell press': 'incline barbell press',
  'barbell bent over row': 'barbell row', 'bent over barbell row': 'barbell row',
  'bench press': 'barbell bench press', 'ez bar biceps curl': 'ez bar curl',
  'push up': 'push ups', pushup: 'push ups', pushups: 'push ups',
  'dumbbell rows': 'dumbbell row', 'db row': 'dumbbell row', 'db rows': 'dumbbell row',
  'db fly': 'dumbbell fly', 'db flyes': 'dumbbell fly', 'dumbbell flyes': 'dumbbell fly',
  'reverse flyes': 'reverse fly', 'lateral raises': 'dumbbell lateral raise',
  'rear delt flies': 'rear delt fly', 'rear delt raises': 'rear delt fly',
  'dumbbell lateral raises': 'dumbbell lateral raise',
  'single arm triceps extensions': 'single arm triceps extension',
  'single arm triceps overhead extension': 'single arm overhead triceps extension',
  'single arm triceps overhead extensions': 'single arm overhead triceps extension',
  'single arm overhead triceps extensions': 'single arm overhead triceps extension',
  'barbell skull crushers': 'barbell skull crusher', 'dumbbell skull crushers': 'dumbbell skull crusher',
  'dead bugs': 'dead bug', 'sumo squats': 'sumo squat', lunge: 'lunges',
  // Original seeded names must still resolve after the catalog was expanded.
  'incline db press': 'incline dumbbell press', 'overhead press': 'standing overhead press',
  'lateral raise': 'dumbbell lateral raise',
  'pull up': 'pull ups', pullup: 'pull ups', pullups: 'pull ups',
  'weighted pull up': 'weighted pull ups', 'face pulls': 'face pull',
  'calf raise': 'standing calf raises', 'calf raises': 'standing calf raises',
  'standing calf raise': 'standing calf raises',
  skullcrusher: 'ez bar skull crushers', skullcrushers: 'ez bar skull crushers',
  'skull crusher': 'ez bar skull crushers',
  'barbell biceps curl': 'barbell curl', 'barbell curls': 'barbell curl',
  'dumbbell biceps curl': 'dumbbell curl', 'dumbbell curls': 'dumbbell curl',
  'biceps curl': 'dumbbell curl', 'biceps curls': 'dumbbell curl',
  'triceps extensions': 'triceps extension', 'cable triceps extension': 'triceps extension',
  'dumbbell triceps extension': 'overhead dumbbell triceps extension',
  'cable triceps pushdown': 'triceps pushdown', 'triceps cable pushdown': 'triceps pushdown',
  'rope pushdown': 'rope triceps pushdown', 'triceps rope pushdown': 'rope triceps pushdown',
  'skull crushers': 'ez bar skull crushers',
  crunch: 'crunches', 'cable crunches': 'cable crunch', 'sit up': 'sit ups',
  situp: 'sit ups', situps: 'sit ups',
  'leg raise': 'leg raises', 'hanging leg raise': 'hanging leg raises',
  'hanging knee raise': 'hanging knee raises', 'knee raises': 'hanging knee raises',
  'ab wheel': 'ab roller', 'ab wheel rollout': 'ab roller', 'ab rollouts': 'ab roller',
  'ab wheel rollouts': 'ab roller', 'ab rollout': 'ab roller',
  'russian twists': 'russian twist', 'bicycle crunches': 'bicycle crunch', 'reverse crunches': 'reverse crunch',
};
/** Used for matching catalog display names only; actual exercise IDs are never merged. */
export const exerciseNameKey = (name: string) => aliases[normalize(name)] ?? normalize(name);
const configured = new Map(EXERCISE_CATALOG.map((exercise) => [exerciseNameKey(exercise.name), exercise.category]));
export const configuredCategory = (name: string): ExerciseCategory | undefined => configured.get(exerciseNameKey(name));
const savedGroups: Record<string, ExerciseCategory> = {
  back: 'Back', lats: 'Back', chest: 'Chest', pecs: 'Chest',
  shoulder: 'Shoulder', shoulders: 'Shoulder', delts: 'Shoulder',
  arms: 'Arms', biceps: 'Arms', triceps: 'Arms', forearms: 'Arms',
  leg: 'Legs', legs: 'Legs', quads: 'Legs', quadriceps: 'Legs', hamstrings: 'Legs', glutes: 'Legs', calves: 'Legs',
  core: 'Core', abs: 'Core', abdominals: 'Core', compound: 'Compound',
};

/** Explicit categories win; older records retain saved labels or use configured names. */
export function muscleGroup(exercise?: Exercise, historicalName = ''): ExerciseCategory | 'Unspecified' {
  if (exercise?.category && EXERCISE_CATEGORIES.includes(exercise.category)) return exercise.category;
  const saved = exercise?.primaryMuscle?.trim().toLowerCase();
  return (saved && savedGroups[saved]) || configuredCategory(exercise?.name ?? '') || configuredCategory(historicalName) || 'Unspecified';
}
import type { ExerciseLog } from '@/types';

/** Shared compatibility policy for catalog reuse and read-only history families. */
function catalogIdentity(exercise: Exercise): string | undefined {
  if (exercise.separateHistory || !configuredCategory(exercise.name)) return undefined;
  const name = exerciseNameKey(exercise.name);
  // Verified catalog names supply legacy equipment only when none was saved.
  const catalogEquipment = /\bbarbell\b/.test(name) ? 'barbell' : /\bdumbbell\b/.test(name) ? 'dumbbell' : '';
  const equipment = exercise.equipment?.trim().toLowerCase() || catalogEquipment;
  return JSON.stringify(['catalog', name, equipment]);
}

function reuseIdentity(exercise: Exercise): string | undefined {
  const identity = catalogIdentity(exercise);
  return identity ? JSON.stringify([identity, muscleGroup(exercise)]) : undefined;
}

/** Catalog families use the verified category even when a saved alias differs. */
export function historyCategory(exercise?: Exercise, historicalName = ''): ExerciseCategory | 'Unspecified' {
  if (exercise?.separateHistory) return muscleGroup(exercise, historicalName);
  return configuredCategory(exercise?.name ?? historicalName) ?? muscleGroup(exercise, historicalName);
}

/** Matching names may reuse an ID; this never rewrites or merges saved records. */
export function matchingExercises(exercises: Exercise[], name: string): Exercise[] {
  const known = configuredCategory(name) !== undefined;
  const key = known ? exerciseNameKey(name) : name.trim().toLowerCase();
  return exercises.filter((exercise) => !exercise.archivedAt &&
    (known ? exerciseNameKey(exercise.name) : exercise.name.trim().toLowerCase()) === key);
}

/** Reuse only one unambiguous movement family, including its already-recorded aliases. */
export function reusableExercise(exercises: Exercise[], name: string): Exercise | undefined {
  const matches = matchingExercises(exercises, name).filter((exercise) => !exercise.separateHistory);
  if (!matches.length) return undefined;
  const requested = reuseIdentity({ id: '', name, createdAt: 0 });
  if (requested && matches.some((exercise) => reuseIdentity(exercise) !== requested)) return undefined;
  const family = exerciseHistoryIds(matches).get(matches[0].id) ?? [];
  if (family.length !== matches.length) return undefined;
  return matches.sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id))[0];
}

/** Read-only families for verified catalog aliases. Unknown/distinct movements stay separate. */
export function exerciseHistoryIds(exercises: Exercise[], logs: ExerciseLog[] = []): Map<string, string[]> {
  const definitions = new Map(exercises.map((exercise) => [exercise.id, exercise]));
  const orphanNames = new Map<string, Set<string>>();
  for (const log of logs) if (!definitions.has(log.exerciseId)) {
    const names = orphanNames.get(log.exerciseId) ?? new Set<string>();
    names.add(typeof log.exerciseName === 'string' ? log.exerciseName : ''); orphanNames.set(log.exerciseId, names);
  }
  for (const [id, names] of orphanNames) {
    const keys = new Set([...names].map(exerciseNameKey));
    const name = [...names][0];
    definitions.set(id, { id, name, createdAt: 0, separateHistory: keys.size !== 1 });
  }

  const families = new Map<string, string[]>();
  for (const exercise of definitions.values()) {
    const key = catalogIdentity(exercise) ?? JSON.stringify(['exercise', exercise.id]);
    const family = families.get(key) ?? [];
    family.push(exercise.id); families.set(key, family);
  }
  const result = new Map<string, string[]>();
  for (const ids of families.values()) {
    ids.sort();
    for (const id of ids) result.set(id, ids);
  }
  return result;
}
