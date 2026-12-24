import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { RepositoryProvider } from '@/storage/RepositoryProvider';
import { of, type WorkoutRepository } from '@/storage/repository';
import TemplateEditor from './TemplateEditor';

import { type Exercise, type WorkoutTemplate } from '@/types';

function setup(path: string, exercises: Exercise[] = [], templates: WorkoutTemplate[] = []) {
  const savePlanDraft = vi.fn().mockResolvedValue({});
  const repo = {
    observeExercises: () => of(exercises), observeTemplates: () => of(templates), savePlanDraft,
  } as unknown as WorkoutRepository;
  render(<MemoryRouter initialEntries={[path]}><RepositoryProvider repository={repo}><Routes>
    <Route path="/templates/new" element={<TemplateEditor />} />
    <Route path="/templates/:templateId" element={<TemplateEditor />} />
    <Route path="/templates" element={<p>Saved</p>} />
    <Route path="/workout/:sessionId" element={<p>Logging</p>} />
  </Routes></RepositoryProvider></MemoryRouter>);
  return { user: userEvent.setup(), savePlanDraft };
}

describe('plan exercise identity', () => {
  it('keeps the selected exercise, timer and assignment IDs on editing', async () => {
    const { user, savePlanDraft } = setup('/templates/plan', [
      { id: 'first', name: 'Squat', createdAt: 0 }, { id: 'original', name: 'Squat', createdAt: 0 },
    ], [{ id: 'plan', name: 'Legs', estimatedMinutes: 30, order: 0, updatedAt: 1, createdAt: 1, exercises: [
      { assignmentId: 'assignment', exerciseId: 'original', name: 'Squat', targetSets: 3, targetRepRange: '8', order: 0, restSeconds: 60 },
    ] }]);
    await user.click(await screen.findByRole('button', { name: /Squat Legs/ }));
    expect(screen.queryByText('Rest timer')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Time' }));
    await user.click(screen.getByRole('button', { name: 'Apply' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(savePlanDraft.mock.calls[0][0].days[0].exercises[0]).toMatchObject({
      exerciseId: 'original', assignmentId: 'assignment', restSeconds: 60, metric: 'time',
    });
    expect(await screen.findByText('Saved')).toBeInTheDocument();
  });

  it('requires a muscle group and retains the draft after a failed save', async () => {
    const { user, savePlanDraft } = setup('/templates/new');
    savePlanDraft.mockRejectedValueOnce(new Error('Storage full'));
    await user.type(await screen.findByLabelText('Day name'), 'Custom day');
    await user.click(screen.getByRole('button', { name: 'Create day' }));
    await user.click(screen.getByRole('button', { name: 'Add exercise' }));
    await user.click(screen.getByRole('button', { name: 'Create custom exercise' }));
    await user.type(screen.getByLabelText('Exercise name'), 'My cable movement');
    expect(screen.getByRole('button', { name: 'Continue' })).toBeDisabled();
    await user.click(screen.getByRole('radio', { name: 'Back' }));
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    await user.click(screen.getByRole('button', { name: 'Add to day' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Storage full');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(savePlanDraft.mock.calls[0][0].newExercises).toEqual([expect.objectContaining({ name: 'My cable movement', category: 'Back' })]);
    expect(savePlanDraft.mock.calls[1][0]).toEqual(savePlanDraft.mock.calls[0][0]);
    expect(await screen.findByText('Saved')).toBeInTheDocument();
  });

  it('keeps incompatible equipment separate and offers explicit duplicate handling', async () => {
    const { user, savePlanDraft } = setup('/templates/new?starter=3', [
      { id: 'machine', name: 'Bench Press', equipment: 'Machine', category: 'Chest', createdAt: 1 },
    ]);
    await user.click(await screen.findByRole('button', { name: 'Add exercise' }));
    await user.type(screen.getByLabelText('Search exercises'), 'bench press');
    expect(screen.getByText(/Machine/)).toBeVisible();
    await user.click(screen.getByRole('button', { name: /Barbell Bench Press.*Already/ }));
    await user.click(screen.getByRole('button', { name: 'Add again' }));
    await user.click(screen.getByRole('button', { name: 'Add to day' }));
    await user.click(screen.getByRole('button', { name: /02 Pull/ }));
    savePlanDraft.mockResolvedValue({ sessionId: 'new' });
    await user.click(screen.getByRole('button', { name: 'Save and start workout' }));
    const draft = savePlanDraft.mock.calls[0][0];
    expect(draft.startIndex).toBe(1);
    expect(draft.days).toHaveLength(3);
    const rows = draft.days[0].exercises;
    expect(rows[0].exerciseId).not.toBe('machine');
    expect(rows[4].exerciseId).toBe(rows[0].exerciseId);
    expect(rows[4].assignmentId).not.toBe(rows[0].assignmentId);
    expect(await screen.findByText('Logging')).toBeInTheDocument();
  });
});
