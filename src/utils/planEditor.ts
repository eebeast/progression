import type { Exercise, TemplateExercise, WorkoutTemplate } from '@/types';
import type { PlanDraft, TemplateInput } from '@/storage/repository';
import { newId } from './format';
import { EXERCISE_CATALOG, exerciseNameKey, muscleGroup } from './muscleGroups';
import { reusableExercise } from './exerciseHistory';

export type DraftDay = TemplateInput & { id?: string; updatedAt?: number; archivedAt?: number };
export type Movement = Exercise & { source: 'saved' | 'catalog' | 'custom' };

export function planName(name: string) {
  return /^incline barebell press$/i.test(name.trim()) ? 'Incline Barbell Press' : name;
}

export function movementInfo(exercise: Exercise) {
  const category = muscleGroup(exercise);
  return [category !== 'Unspecified' && category, exercise.equipment, exercise.separateHistory && 'Separate history']
    .filter(Boolean).join(' · ');
}

export function planLibrary(saved: Exercise[]) {
  const movements: Movement[] = saved.filter(m => !m.archivedAt).map(m => ({ ...m, source: 'saved' }));
  const catalog = new Map<string, Movement>();
  for (const item of EXERCISE_CATALOG) {
    const key = exerciseNameKey(item.name);
    if (catalog.has(key)) continue;
    const existing = reusableExercise(saved, item.name);
    const choice = existing && movements.find(m => m.id === existing.id);
    if (choice) catalog.set(key, choice);
    else {
      const movement: Movement = { ...item, id: newId(), createdAt: Date.now(), source: 'catalog' };
      catalog.set(key, movement);
      movements.push(movement);
    }
  }
  return { movements, catalog };
}

function closeWord(term: string, word: string) {
  if (word.startsWith(term)) return true;
  if (term.length < 4 || Math.abs(word.length - term.length) > 1) return false;
  let i = 0;
  while (i < word.length && word[i] === term[i]) i++;
  if (word.length !== term.length) return word.length > term.length
    ? word.slice(i + 1) === term.slice(i) : term.slice(i + 1) === word.slice(i);
  return word.slice(i + 1) === term.slice(i + 1) ||
    (word[i] === term[i + 1] && word[i + 1] === term[i] && word.slice(i + 2) === term.slice(i + 2));
}

// Near matches are suggestions only. They never decide identity or attach history.
export function matchesSearch(movement: Exercise, query: string) {
  const key = exerciseNameKey(query).replace(/\bdb\b/g, 'dumbbell').replace(/\bbb\b/g, 'barbell');
  const words = [exerciseNameKey(movement.name), planName(movement.name), movement.equipment].join(' ').toLowerCase();
  return words.includes(key) || key.split(' ').every(term => words.split(/[-\s]+/).some(word => closeWord(term, word)));
}

export function assignment(movement: Movement): TemplateExercise {
  return { exerciseId: movement.id, assignmentId: newId(), name: planName(movement.name),
    targetSets: 3, targetRepRange: '8–12', metric: 'reps', order: 0 };
}

export function editableDay(day: WorkoutTemplate): DraftDay {
  const { id, updatedAt, archivedAt, name, estimatedMinutes } = day;
  return { id, updatedAt, archivedAt, name, estimatedMinutes,
    exercises: [...day.exercises].sort((a, b) => a.order - b.order).map(row => ({
      ...row, name: planName(row.name), assignmentId: row.assignmentId ?? newId(),
    })) };
}

function starterDay(name: string, exercises: string[]) { return { name, exercises }; }

export const starters = [
  {
    title: 'Full body',
    days: [
      starterDay('Full Body A', ['Barbell Squat', 'Barbell Bench Press', 'Dumbbell Row', 'Dead Bug']),
      starterDay('Full Body B', ['Romanian Deadlift', 'Standing Overhead Press', 'Pull-ups', 'Lunges']),
    ],
  },
  {
    title: 'Push / Pull / Legs',
    days: [
      starterDay('Push', ['Barbell Bench Press', 'Incline Dumbbell Press', 'Dumbbell Lateral Raise', 'Triceps Pushdown']),
      starterDay('Pull', ['Pull-ups', 'Barbell Row', 'Face Pull', 'Dumbbell Curl']),
      starterDay('Legs', ['Barbell Squat', 'Romanian Deadlift', 'Lunges', 'Standing Calf Raises']),
    ],
  },
];


export function starterDays(starter: typeof starters[number], catalog: Map<string, Movement>): DraftDay[] {
  return starter.days.map(day => ({
    name: day.name, estimatedMinutes: 40,
    exercises: day.exercises.map(name => assignment(catalog.get(exerciseNameKey(name))!)),
  }));
}

export function makeDraft(days: DraftDay[], library: Movement[], start?: DraftDay): PlanDraft {
  const ids = new Set(days.flatMap(day => day.exercises.map(row => row.exerciseId)));
  return {
    days: days.map(({ id, updatedAt, name, estimatedMinutes, exercises }) => ({
      id, updatedAt, name: name.trim(), estimatedMinutes, exercises: exercises.map((row, order) => ({ ...row, order })),
    })),
    newExercises: library.filter(m => m.source !== 'saved' && ids.has(m.id))
      .map(({ source: _source, ...exercise }) => exercise),
    startIndex: start ? days.indexOf(start) : undefined,
  };
}
