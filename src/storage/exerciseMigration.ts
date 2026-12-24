// One-time, opt-in migration. Keep it out of startup and schema upgrades.
import type { BackupShape } from './legacyBackup';
import { EXERCISE_CATALOG, exerciseNameKey, muscleGroup } from '@/utils/muscleGroups';
import { reusableExercise } from '@/utils/exerciseHistory';
import type { Exercise, TemplateExercise } from '@/types';

export type MigrationData = Pick<BackupShape['data'], 'exercises' | 'templates' | 'sessions' | 'logs'>;
export type NameChoice = { id: string; name: string };

const catalog = new Map<string, string>();
for (const m of EXERCISE_CATALOG) {
  const key = exerciseNameKey(m.name);
  if (!catalog.has(key)) catalog.set(key, m.name);
}
const normalize = (name: string) => name.trim().replace(/\s+/g, ' ').toLowerCase();
const eligible = (e: Exercise) => !e.archivedAt && !e.merge && !e.separateHistory;

export function proposedName(exercise: Exercise) {
  if (!eligible(exercise)) return;
  const corrected = exercise.name.trim().replace(/\s+/g, ' ')
    .replace(/\b(?:barebells?|bareballs?|barbells?)\b/gi, 'Barbell')
    .replace(/\b(?:dumbells?|dumbbells?)\b/gi, 'Dumbbell');
  const standard = catalog.get(exerciseNameKey(corrected));
  if (standard && reusableExercise([{ ...exercise, name: corrected }], standard)) return standard;
  // A bare "press" does not prove bench, incline or overhead. Keep this family separate.
  if (/^barbell press$/i.test(corrected)) return 'Barbell Press';
  return;
}

export function suggestedNames(exercises: Exercise[]): NameChoice[] {
  return exercises.flatMap(e => {
    const name = proposedName(e);
    return name ? [{ id: e.id, name }] : [];
  });
}

function equipment(e: Exercise, target: string) {
  const label = (name: string) => name.toLowerCase().match(/\b(barbell|dumbbell|machine|cable|kettlebell)\b/)?.[1];
  return e.equipment?.trim().toLowerCase() || label(e.name) || label(target) || '';
}

/** Plan all rewrites first. ID mapping is one hop and never relies on approximate matching. */
export function planExerciseMigration(data: MigrationData, choices: NameChoice[], now: number) {
  const definitions = new Map(data.exercises.map(e => [e.id, e]));
  const chosen = new Map<string, string>();
  const destinations = new Map<string, string>();
  for (const { id, name } of choices) {
    const e = definitions.get(id);
    if (!e || !eligible(e) || !name.trim() || chosen.has(id)) throw new Error('Invalid or duplicate exercise selection.');
    const target = name.trim().replace(/\s+/g, ' ');
    const key = normalize(target);
    if (!destinations.has(key)) destinations.set(key, target);
    chosen.set(id, key);
  }
  const groups = new Map<string, Exercise[]>();
  for (const e of data.exercises) {
    if (!eligible(e)) continue;
    const key = chosen.get(e.id) ?? normalize(e.name);
    if (!destinations.has(key)) continue;
    const target = destinations.get(key)!;
    const category = muscleGroup(e);
    const targetCategory = muscleGroup(undefined, target);
    const group = category === 'Unspecified' ? targetCategory : category;
    if (chosen.has(e.id) && targetCategory !== 'Unspecified' && group !== targetCategory) {
      throw new Error('Different muscle groups for ' + e.name + ' and ' + target + '. Review the selection.');
    }
    const id = JSON.stringify([key, group, equipment(e, target)]);
    const list = groups.get(id) ?? [];
    list.push(e);
    groups.set(id, list);
  }
  const rewrites = new Map<string, { id: string; name: string }>();
  for (const group of groups.values()) {
    const selected = group.find(e => chosen.has(e.id));
    if (!selected) continue;
    const name = destinations.get(chosen.get(selected.id)!)!;
    const target = [...group].sort((a, b) => Number(b.name === name) - Number(a.name === name)
      || a.createdAt - b.createdAt || a.id.localeCompare(b.id))[0];
    for (const e of group) {
      if (e.id !== target.id && !chosen.has(e.id)) {
        throw new Error('Review all existing copies of “' + name + '” before merging.');
      }
      rewrites.set(e.id, { id: target.id, name });
    }
  }
  const changedIds = new Set<string>();
  const exercises = data.exercises.map(e => {
    const target = rewrites.get(e.id);
    if (!target || (e.id === target.id && e.name === target.name)) return e;
    changedIds.add(e.id);
    return e.id === target.id ? { ...e, name: target.name } :
      { ...e, archivedAt: now, merge: { targetId: target.id, timestamp: now } };
  });
  const updateRows = (rows: TemplateExercise[]) => rows.map(row => {
    const target = rewrites.get(row.exerciseId);
    if (!target || (row.exerciseId === target.id && row.name === target.name)) return row;
    changedIds.add(row.exerciseId);
    return { ...row, exerciseId: target.id, name: target.name };
  });
  const templates = data.templates.map(t => {
    const rows = updateRows(t.exercises);
    return rows.some((row, i) => row !== t.exercises[i]) ? { ...t, exercises: rows, updatedAt: now } : t;
  });
  const sessions = data.sessions.map(s => {
    if (!s.exercises) return s;
    const rows = updateRows(s.exercises);
    return rows.some((row, i) => row !== s.exercises![i]) ? { ...s, exercises: rows } : s;
  });
  const logs = data.logs.map(log => {
    const target = rewrites.get(log.exerciseId);
    if (!target || (target.id === log.exerciseId && log.exerciseName === target.name)) return log;
    changedIds.add(log.exerciseId);
    return { ...log, exerciseId: target.id, exerciseName: target.name };
  });
  const updates = {
    exercises: exercises.filter((e, i) => e !== data.exercises[i]),
    templates: templates.filter((t, i) => t !== data.templates[i]),
    sessions: sessions.filter((s, i) => s !== data.sessions[i]),
    logs: logs.filter((l, i) => l !== data.logs[i]),
  };
  const changes = [...changedIds].map(id => ({ from: definitions.get(id)!, to: rewrites.get(id)! }));
  return { changes, updates, data: { ...data, exercises, templates, sessions, logs } };
}
