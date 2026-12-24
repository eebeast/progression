import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DexieRepository } from './DexieRepository';
import { DEFAULT_SETTINGS } from '@/storage/defaults';
import type { Observable } from '@/storage/repository';
import type { BackupShape } from '@/storage/legacyBackup';
import type { WorkoutTemplate } from '@/types';
import Dexie from 'dexie';
import { suggestedNames, planExerciseMigration } from '../exerciseMigration';

const repo = new DexieRepository();
const template: WorkoutTemplate = {
  id: 'plan', name: 'Original plan', order: 0, estimatedMinutes: 30,
  createdAt: 1, updatedAt: 1,
  exercises: [{ assignmentId: 'assignment', exerciseId: 'exercise', name: 'Squat', targetSets: 3, targetRepRange: '8-12', order: 0 }],
};
const source: BackupShape = {
  app: 'workout-tracker', version: 1, exportedAt: 10,
  data: {
    settings: [DEFAULT_SETTINGS],
    exercises: [{ id: 'exercise', name: 'Squat', createdAt: 1 }],
    templates: [template],
    sessions: [{ id: 'session', templateId: 'plan', templateName: 'Old plan name', date: 2,
      startTime: 2, endTime: 3, notes: '', feeling: null, status: 'completed' }],
    logs: [{ id: 'set', sessionId: 'session', exerciseId: 'exercise', exerciseName: 'Old squat name',
      setNumber: 1, weight: 45, reps: 8, timestamp: 2 }],
    runs: [{ id: 'run', date: 4, distanceKm: 5, durationSeconds: 1800, createdAt: 4 }],
    bodyWeights: [{ id: 'weight', date: 5, weight: 70, createdAt: 5 }],
  },
};

function file(value: unknown): File {
  return { text: async () => JSON.stringify(value) } as File;
}

function first<T>(observable: Observable<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const subscription = observable.subscribe({
      next(value) { subscription.unsubscribe(); resolve(value); },
      error: reject,
    });
  });
}

async function exportBackup(): Promise<BackupShape> {
  let blob: Blob | undefined;
  vi.stubGlobal('URL', {
    createObjectURL(value: Blob) { blob = value; return 'blob:test'; },
    revokeObjectURL: vi.fn(),
  });
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  try {
    await repo.exportData();
    const text = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsText(blob!);
    });
    return JSON.parse(text);
  } finally {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  }
}

beforeEach(async () => { await repo.importData(file(source)); });

describe('plan drafts', () => {
  it('adopts an edited starter, archives previous days and starts only the selection', async () => {
    const { name, exercises, estimatedMinutes } = template;
    const input = { name, exercises, estimatedMinutes };
    const { sessionId } = await repo.savePlanDraft({
      days: [input, { ...input, name: 'Second day' }], newExercises: [],
      replace: [{ id: template.id, updatedAt: 1 }], startIndex: 1,
    });
    expect((await first(repo.observeTemplates())).map(d => d.name)).toEqual([name, 'Second day']);
    expect((await repo.getTemplate(template.id))?.archivedAt).toBeTruthy();
    expect(await repo.getActiveSession()).toMatchObject({ id: sessionId, templateName: 'Second day', exercises });
    await expect(repo.savePlanDraft({ days: [input], newExercises: [], startIndex: 0 })).rejects.toThrow(/current workout/);
    expect(await first(repo.observeTemplates())).toHaveLength(2);
  });

  it('rolls back exercises, archived days, a started workout and partial days on failure', async () => {
    const before = (await repo.createBackup()).data;
    const day = { name: 'One', exercises: template.exercises, estimatedMinutes: 20 };
    await expect(repo.savePlanDraft({ days: [day, { ...day, exercises: [{ ...day.exercises[0], exerciseId: 'missing' }] }],
      newExercises: [{ id: 'new', name: 'New', category: 'Back', createdAt: 1 }],
      replace: [{ id: 'plan', updatedAt: 1 }], startIndex: 0 })).rejects.toThrow(/missing/);
    expect((await repo.createBackup()).data).toEqual(before);
  });
});

describe('IndexedDB persistence', () => {
  it('round-trips every collection and re-imports without changing IDs or values', async () => {
    await repo.importData(file(source));
    expect((await exportBackup()).data).toEqual(source.data);
    const reopened = new DexieRepository();
    expect(await first(reopened.observeSessionLogs('session'))).toEqual(source.data.logs);
    expect(await first(reopened.observeRuns())).toEqual(source.data.runs);
  });

  it('rejects duplicate template IDs before replacing existing data', async () => {
    await expect(repo.importData(file({ ...source, data: { ...source.data, templates: [template, template] } })))
      .rejects.toThrow('duplicate id');
    expect((await exportBackup()).data).toEqual(source.data);
  });

  it('rolls back every store if replacement fails part way through', async () => {
    const put = IDBObjectStore.prototype.put;
    const failure = vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(function (this: IDBObjectStore, ...args) {
      if (this.name === 'runs') throw new DOMException('Storage full', 'QuotaExceededError');
      return put.apply(this, args);
    });
    try {
      await expect(repo.importData(file({ ...source, data: { ...source.data, exercises: [] } }))).rejects.toThrow();
    } finally {
      failure.mockRestore();
    }
    expect((await exportBackup()).data).toEqual(source.data);
  });

  it('updates an active workout from plan edits and freezes its snapshot at completion', async () => {
    const id = await repo.startSession(template);
    const editedExercises = [{ ...template.exercises[0], targetRepRange: '5-8' }];
    await repo.updateTemplate(template.id, { ...template, name: 'Changed', exercises: editedExercises });
    const active = await first(repo.observeSession(id));
    expect(active?.templateName).toBe('Changed');
    expect(active?.exercises).toEqual(editedExercises);

    await repo.finishSession(id, { notes: '', feeling: null });
    await repo.updateTemplate(template.id, { ...template, name: 'Later edit', exercises: [] });
    await repo.deleteTemplate(template.id);
    const completed = await first(repo.observeSession(id));
    expect(completed?.templateName).toBe('Changed');
    expect(completed?.exercises).toEqual(editedExercises);
  });

  it('allocates distinct consecutive numbers for simultaneous set writes', async () => {
    const input = { sessionId: 'session', exerciseId: 'exercise', exerciseName: 'Squat', weight: 50, reps: 8 };
    await Promise.all([repo.addSet(input), repo.addSet(input), repo.addSet(input)]);
    const logs = await first(repo.observeSessionLogs('session'));
    expect(logs.map((log) => log.setNumber).sort()).toEqual([1, 2, 3, 4]);
    expect(new Set(logs.map((log) => log.id)).size).toBe(4);
  });

  it('keeps an empty rotation and existing exercise library on startup', async () => {
    await repo.importData(file({ ...source, data: { ...source.data, templates: [] } }));
    await repo.ensureSeeded();
    expect(await first(repo.observeTemplates())).toEqual([]);
    expect(await repo.listExercises()).toContainEqual(source.data.exercises[0]);
  });

  it('does not pick an arbitrary equipment variant when installing a preset into an existing library', async () => {
    await repo.importData(file({ ...source, data: { ...source.data, templates: [], exercises: [
      ...source.data.exercises,
      { id: 'barbell', name: 'Bench Press', equipment: 'barbell', createdAt: 1 },
      { id: 'machine', name: 'Bench Press', equipment: 'machine', createdAt: 1 },
    ] } }));
    await repo.ensureSeeded();
    await repo.installFourDayPlan();
    const push = (await first(repo.observeTemplates())).find((day) => day.name === 'Push')!;
    expect(['barbell', 'machine']).not.toContain(push.exercises[0].exerciseId);
    expect((await repo.listExercises()).filter((exercise) => ['barbell', 'machine'].includes(exercise.id))).toHaveLength(2);
  });
});

describe('canonical exercise management', () => {
  it.each([{ equipment: 'Machine' }, { category: 'Arms' as const }])('keeps an incompatible legacy Bench Press separate when installing a preset: %j', async (metadata) => {
    const original = { id: 'legacy-bench', name: 'Bench Press', createdAt: 1, ...metadata };
    await repo.bulkCreateExercises([original]);
    await repo.installFourDayPlan();
    const assignments = (await first(repo.observeTemplates())).flatMap((day) => day.exercises);
    const bench = assignments.find((row) => row.name === 'Barbell Bench Press')!;
    expect(bench.exerciseId).not.toBe(original.id);
    expect((await repo.listExercises()).find((row) => row.id === original.id)).toEqual(original);
    expect((await repo.listExercises()).find((row) => row.id === bench.exerciseId)?.category).toBe('Chest');
  });

  it.each([
    ['Bench Press', 'Barbell Bench Press'], ['Barbell Row', 'Barbell Bent-over Row'],
    ['EZ Bar Curl', 'EZ Bar Biceps Curl'], ['Overhead Press', 'Standing Overhead Press'],
  ])('reuses historical %s when installing the preset %s', async (legacyName, presetName) => {
    await repo.bulkCreateExercises([{ id: 'legacy-movement', name: legacyName, createdAt: 1 }]);
    await repo.installFourDayPlan();
    const templates = await first(repo.observeTemplates());
    const assignment = templates.flatMap((day) => day.exercises).find((row) => row.name === presetName);
    expect(assignment?.exerciseId).toBe('legacy-movement');
  });

  it('reads every alias set for history/previous values without changing backup IDs or set values', async () => {
    const oldSet = { ...source.data.logs[0], exerciseId: 'old-bench', exerciseName: 'Bench Press' };
    const data = { ...source.data,
      exercises: [...source.data.exercises, { id: 'old-bench', name: 'Bench Press', createdAt: 1 }, { id: 'new-bench', name: 'Barbell Bench Press', createdAt: 2 }],
      logs: [oldSet],
    };
    await repo.importData(file({ ...source, data }));
    const before = (await repo.createBackup()).data;
    expect(await first(repo.observeExerciseLogs('new-bench'))).toEqual([oldSet]);
    expect((await repo.getLastPerformedSets('new-bench', 'today'))?.sets).toEqual([oldSet]);
    expect((await repo.createBackup()).data).toEqual(before);
  });

  it('persists explicit exercise categories through backup export', async () => {
    const id = await repo.createExercise({ name: 'My movement', category: 'Compound' });
    expect((await repo.createBackup()).data.exercises.find((exercise) => exercise.id === id)?.category).toBe('Compound');
    await repo.updateExercise(id, { category: 'Back' });
    expect((await repo.listExercises()).find((exercise) => exercise.id === id)?.category).toBe('Back');
  });
  it('renames future plans while preserving session and set name snapshots', async () => {
    const id = await repo.startSession(template);
    await repo.updateExercise('exercise', { name: 'Barbell squat', primaryMuscle: 'Quads' });
    expect((await repo.getTemplate('plan'))?.exercises[0].name).toBe('Barbell squat');
    expect((await first(repo.observeSession(id)))?.exercises?.[0].name).toBe('Squat');
    expect((await first(repo.observeSessionLogs('session')))[0].exerciseName).toBe('Old squat name');
  });
  it('merges references transactionally, keeps historical names and retains an audited source', async () => {
    const targetId = await repo.createExercise({ name: 'Canonical squat' });
    await repo.startSession(template);
    expect(await repo.previewExerciseMerge('exercise', targetId)).toEqual({ templates: 1, sessions: 1, sets: 1 });
    await repo.mergeExercises('exercise', targetId);
    expect((await first(repo.observeSessionLogs('session')))[0]).toMatchObject({ exerciseId: targetId, exerciseName: 'Old squat name' });
    expect((await repo.listExercises()).find((e) => e.id === 'exercise')).toMatchObject({ merge: { targetId }, archivedAt: expect.any(Number) });
    await expect(repo.mergeExercises('exercise', targetId)).rejects.toThrow();
  });
  it('archives an exercise without deleting recorded history', async () => {
    await repo.updateExercise('exercise', { archivedAt: 10 });
    expect(await first(repo.observeSessionLogs('session'))).toHaveLength(1);
    expect((await repo.getTemplate('plan'))?.exercises).toHaveLength(1);
  });
});

it('migrates known shoulder isolations from old categories without changing custom categories', async () => {
  const name = 'shoulder-category-migration';
  const oldDb = new Dexie(name);
  oldDb.version(4).stores({
    settings: 'id', exercises: 'id, name', templates: 'id, order',
    sessions: 'id, date, status, templateId', logs: 'id, sessionId, exerciseId, [sessionId+exerciseId], timestamp',
    runs: 'id, date, createdAt', bodyWeights: 'id, date', outbox: '++queueId, &id',
    versions: 'key', syncMeta: 'id', syncConflicts: 'id',
  });
  await oldDb.table('exercises').bulkAdd([
    { id: 'lateral', name: 'Dumbbell Lateral Raise', category: 'Arms', createdAt: 1 },
    { id: 'reverse', name: 'Reverse Fly', category: 'Back', createdAt: 1 },
    { id: 'custom', name: 'Custom Raise', category: 'Arms', createdAt: 1 },
  ]);
  oldDb.close();

  const upgraded = new DexieRepository(name);
  const result = await upgraded.listExercises();
  expect(result.find(({ id }) => id === 'lateral')?.category).toBe('Shoulder');
  expect(result.find(({ id }) => id === 'reverse')?.category).toBe('Shoulder');
  expect(result.find(({ id }) => id === 'custom')?.category).toBe('Arms');
  upgraded.close();
  await Dexie.delete(name);
});

it('loads the requested four-day plan without changing history and reuses shared exercise identities', async () => {
  await repo.installFourDayPlan();
  const days = await first(repo.observeTemplates());
  expect(days.map((day) => day.name)).toEqual(['Pull', 'Legs + Abs', 'Mix', 'Push']);
  expect(days.map((day) => day.exercises.length)).toEqual([7, 8, 9, 6]);
  expect(days[0].exercises[0]).toMatchObject({ name: 'Weighted Pull-ups', targetSets: 3, targetRepRange: '6–10' });
  expect(days[1].exercises[2]).toMatchObject({ name: 'Dumbbell Lunges', targetRepRange: '10 each leg' });
  expect(days[2].exercises.find((e) => e.name === 'Dumbbell Lateral Raise')!.exerciseId)
    .toBe(days[3].exercises.find((e) => e.name === 'Dumbbell Lateral Raise')!.exerciseId);
  expect(days[1].exercises.find((e) => e.name === 'Ab Roller')!.exerciseId)
    .toBe(days[2].exercises.find((e) => e.name === 'Ab Roller')!.exerciseId);
  expect(await first(repo.observeSessionLogs('session'))).toEqual(source.data.logs);
  expect((await repo.getTemplate('plan'))?.archivedAt).toEqual(expect.any(Number));
  expect(await first(repo.observeTemplates(true))).toHaveLength(5);
  await repo.installFourDayPlan();
  expect(await first(repo.observeTemplates())).toHaveLength(4);
  expect(await first(repo.observeTemplates(true))).toHaveLength(5);
});

describe('one-time exercise migration', () => {
  it('refuses incompatible or active changes without writing a partial migration', async () => {
    const before = await repo.exerciseMigrationData();
    await expect(repo.applyExerciseMigration(before, [{ id: 'exercise', name: 'Barbell Curl' }])).rejects.toThrow(/muscle groups/);
    expect(await repo.exerciseMigrationData()).toEqual(before);
    await repo.startSession(template);
    const active = await repo.exerciseMigrationData();
    await expect(repo.applyExerciseMigration(active, suggestedNames(active.exercises))).rejects.toThrow(/active workout/);
    expect(await repo.exerciseMigrationData()).toEqual(active);
  });

  it('consolidates reviewed spellings across all stores once and preserves every set', async () => {
    const original = { ...source.data, exercises: [
      { id: 'exercise', name: 'Bareballs Press', createdAt: 1 }, { id: 'press', name: 'Barbell Press', createdAt: 3 },
      { id: 'curl', name: 'Dumbell Curl', createdAt: 3 }, { id: 'curl2', name: 'Dumbbell Curl', createdAt: 4 },
      { id: 'distinct', name: 'Dumbell Curl', separateHistory: true, createdAt: 2 },
      { id: 'machine', name: 'Bench Press', equipment: 'machine', createdAt: 2 },
      { id: 'other', name: 'Other custom movement', createdAt: 2 },
    ], sessions: [{ ...source.data.sessions[0], exercises: template.exercises }],
    logs: [source.data.logs[0], { ...source.data.logs[0], id: 'set-2', exerciseId: 'curl', isWarmup: true }] };
    await repo.importData(file({ ...source, data: original }));
    const before = await repo.exerciseMigrationData();
    const choices = suggestedNames(before.exercises);
    expect(choices.map(x => x.id).sort()).toEqual(['curl', 'curl2', 'exercise', 'press']);
    await repo.applyExerciseMigration(before, choices);
    const after = await repo.exerciseMigrationData();
    expect(after.templates[0].exercises[0]).toEqual({ ...template.exercises[0], exerciseId: 'press', name: 'Barbell Press' });
    expect(after.sessions[0].exercises).toEqual(after.templates[0].exercises);
    expect(after.logs).toEqual([{ ...original.logs[0], exerciseId: 'press', exerciseName: 'Barbell Press' },
      { ...original.logs[1], exerciseId: 'curl2', exerciseName: 'Dumbbell Curl' }]);
    expect(after.exercises.find(e => e.id === 'exercise')?.merge?.targetId).toBe('press');
    expect(planExerciseMigration(after, suggestedNames(after.exercises), 123).changes).toEqual([]);
    await expect(repo.applyExerciseMigration(before, choices)).rejects.toThrow(/changed/);
  });
});
