import { expect, it } from 'vitest';
import { makeDraft, matchesSearch, planLibrary, starterDays, starters } from './planEditor';

it('resolves every starter without precreating the catalog and keeps one ID per movement', () => {
  const { movements, catalog } = planLibrary([]);
  for (const starter of starters) {
    const days = starterDays(starter, catalog);
    expect(days.every(day => day.exercises.length === 4)).toBe(true);
    const draft = makeDraft(days, movements);
    expect(draft.newExercises.every(e => e.category)).toBe(true);
    expect(new Set(draft.newExercises.map(e => e.id))).toEqual(new Set(days.flatMap(d => d.exercises.map(r => r.exerciseId))));
  }
});

it('suggests abbreviations and spelling corrections without changing incompatible records', () => {
  const { movements } = planLibrary([{ id: 'old', name: 'Incline Barebell Press', createdAt: 1 }]);
  expect(movements.filter(m => matchesSearch(m, 'Incline Barbell Press')).map(e => e.id)).toEqual(['old']);
  expect(movements.find(m => m.name === 'Dumbbell Row' && matchesSearch(m, 'DB row'))).toBeDefined();
  expect(movements.find(m => m.name === 'Dumbbell Row' && matchesSearch(m, 'Dumbebll row'))).toBeDefined();
});
