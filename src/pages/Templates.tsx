import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, Copy, Download, Dumbbell, Plus } from 'lucide-react';
import { useRepo } from '@/storage/RepositoryProvider';
import { useObservable } from '@/hooks/useObservable';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { PlanSheet } from '@/components/PlanSheet';
import { PlanLibrary } from '@/components/PlanLibrary';
import { movementInfo, planLibrary, planName, starters, type Movement } from '@/utils/planEditor';
import { cn } from '@/lib/utils';
import { PlanTransfer } from '@/components/PlanTransfer';
import { downloadPlans } from '@/utils/planSharing';
import type { WorkoutTemplate } from '@/types';

function StarterPlans({ existing, browse }: { existing: boolean; browse(): void }) {
  const navigate = useNavigate();
  const panel = 'rounded-xl border-2 border-border bg-card';
  const caption = 'text-xs font-bold uppercase tracking-wider text-muted-foreground';
  return <section className="mx-auto max-w-4xl space-y-5 pb-6 sm:space-y-7 sm:pt-6">
    <div>
      <p className="mb-2 text-xs font-bold uppercase tracking-widest text-primary">{existing ? 'Choose a new routine' : 'No days planned'}</p>
      <h1 className="text-4xl leading-tight sm:text-5xl">{existing ? 'Starter templates' : 'Build your first plan'}</h1>
      <p className="mt-2 text-sm text-muted-foreground">Choose a template or start from scratch. Edit any day before you save.</p>
    </div>
    <div className="grid gap-4 lg:grid-cols-2">
      {starters.map(({ title, days }) => <article key={title} className={cn(panel, 'flex flex-col p-4 sm:p-6')}>
        <div className="flex items-center gap-4">
          <div className="grid size-14 shrink-0 place-items-center rounded-lg bg-primary text-3xl font-black tracking-tight text-primary-foreground">0{days.length}</div>
          <div>
            <p className={caption}>{days.length}-day template</p>
            <h2 className="text-2xl leading-tight sm:text-3xl">{title}</h2>
          </div>
        </div>
        <ul className="my-4 flex-1 divide-y divide-border">
          {days.map(d => <li key={d.name} className="flex items-center justify-between gap-2 py-2">
            <span className="text-sm font-bold">{d.name}</span>
            <span className="text-xs text-muted-foreground">{d.exercises.length} exercises</span>
          </li>)}
        </ul>
        <Button className="w-full text-sm" onClick={() => navigate('/templates/new?starter=' + days.length)}>Preview {days.length}-day plan <ChevronRight size={18}/></Button>
      </article>)}
    </div>
    <div className="grid gap-3 lg:grid-cols-2">
      <Button variant="outline" onClick={() => navigate('/templates/new')} className="text-sm"><Plus size={18}/>Start from scratch</Button>
      <Button variant="outline" onClick={browse} className="text-sm"><Dumbbell size={18}/>Exercise library</Button>
    </div>
  </section>;
}


function StandaloneLibrary({ days, close }: { days: WorkoutTemplate[]; close(): void }) {
  const repo = useRepo();
  const exercises = useObservable(() => repo.observeExercises(), [repo]);
  const { movements } = React.useMemo(() => planLibrary(exercises ?? []), [exercises]);
  const [selected, setSelected] = React.useState<Movement>();
  const [notice, setNotice] = React.useState('');
  const pick = async (m: Movement) => {
    if (m.source === 'custom') {
      await repo.createExercise({ name: m.name, category: m.category, separateHistory: m.separateHistory });
      setNotice('Added ' + m.name + ' to your library.');
    } else setSelected(m);
  };
  if (!exercises) return <p className="p-4">Loading exercises…</p>;
  return <div className="mx-auto max-w-2xl space-y-3 p-4">
    {notice && <p role="status" className="break-words text-sm">{notice}</p>}
    <PlanLibrary days={days} library={movements} cancel={close} pick={pick} />
    {selected && <PlanSheet title={planName(selected.name)} close={() => setSelected(undefined)}>
      <p>{movementInfo(selected)}</p>
      <p className="mt-3 text-sm">Open a training day and choose Add exercise to use this movement.</p>
    </PlanSheet>}
  </div>;
}

export default function Templates() {
  const navigate = useNavigate();
  const repo = useRepo();
  const [busy, setBusy] = React.useState(false);
  const [duplicating, setDuplicating] = React.useState<string | null>(null);
  const [error, setError] = React.useState('');
  const [exportError, setExportError] = React.useState('');
  const [browse, setBrowse] = React.useState(false);
  const [choosing, setChoosing] = React.useState(false);
  const all = useObservable(() => repo.observeTemplates(true), [repo]);
  if (!all) return <p className="p-4">Loading plans…</p>;
  const templates = all.filter((day) => !day.archivedAt);
  const previous = all.filter((day) => !!day.archivedAt);
  const applyPreset = async () => {
    if (busy) return;
    if (!window.confirm(`Use the four-day plan? A backup will download first. Existing days are kept under Previous days; logged workouts stay unchanged.`)) return;
    setBusy(true);
    setError('');
    try {
      await repo.exportData();
      await repo.installFourDayPlan();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Plan could not be loaded.');
    } finally {
      setBusy(false);
    }
  };

  const renderPlan = (template: WorkoutTemplate, index: number, archived = false) => (
    <article className="ui-plan-card rounded-md border-2 border-border bg-card p-4 shadow-[4px_4px_0_0_rgba(0,0,0,0.2)] sm:p-5" key={template.id}>
      <div className="flex items-center gap-2">
        <button className="flex min-w-0 flex-1 items-center justify-between gap-3 text-left" onClick={() => navigate(`/templates/${template.id}`)}>
          <div className="min-w-0">
            {!archived && <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Day {index + 1}</p>}
            <h2 className="mt-1 break-words text-xl font-semibold">{template.name}</h2>
            {archived && <p className="text-sm text-muted-foreground">Previous plan</p>}
          </div>
          <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" />
        </button>
        <button
          type="button"
          aria-label={`Duplicate ${template.name}`}
          disabled={busy || duplicating !== null}
          className="ui-icon-action flex h-11 w-11 shrink-0 items-center justify-center rounded-md border-2 border-border text-primary hover:border-primary hover:bg-muted disabled:opacity-40"
          onClick={async () => {
            if (duplicating) return;
            setDuplicating(template.id);
            setError('');
            try {
              await repo.duplicateTemplate(template.id);
            } catch (reason) {
              setError(reason instanceof Error ? reason.message : 'Plan could not be duplicated.');
            } finally {
              setDuplicating(null);
            }
          }}
        >
          <Copy className="h-5 w-5" />
        </button>
        <button
          type="button"
          aria-label={`Export ${template.name}`}
          className="ui-icon-action flex h-11 w-11 shrink-0 items-center justify-center rounded-md border-2 border-border text-primary hover:border-primary hover:bg-muted"
          onClick={() => {
            setExportError('');
            try {
              downloadPlans([template]);
            } catch {
              setExportError('Could not export this plan. Please try again.');
            }
          }}
        >
          <Download className="h-5 w-5" />
        </button>
      </div>
      <div className="mt-4 divide-y divide-border">
        {[...template.exercises].sort((a, b) => a.order - b.order).map((exercise, position) => (
          <div className="flex items-center justify-between gap-3 py-2.5 text-sm" key={exercise.assignmentId ?? `${exercise.exerciseId}-${position}`}>
            <span>{planName(exercise.name)}</span>
            <span className="shrink-0 tabular-nums text-muted-foreground">{exercise.targetSets} × {exercise.targetRepRange}{exercise.metric === 'time' && ' s'}</span>
          </div>
        ))}
      </div>
      <button className="mt-4 text-sm font-semibold text-primary" onClick={() => navigate(`/templates/${template.id}`)}>Edit exercises</button>
    </article>
  );

  if (browse) return <StandaloneLibrary days={templates} close={() => setBrowse(false)} />;
  return (
    <div>
      <PageHeader title="Plans" right={<button type="button" aria-label="New plan" onClick={() => navigate('/templates/new')} className="flex h-11 w-11 items-center justify-center rounded-full text-primary hover:bg-muted"><Plus className="h-6 w-6" /></button>} />
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-5 py-5">
        {!!templates.length && <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setChoosing(!choosing)}>{choosing ? 'View plans' : 'Starter templates'}</Button>
          {!choosing && <Button variant="outline" size="sm" onClick={() => setBrowse(true)}><Dumbbell size={16}/>Exercise library</Button>}
        </div>}
        {error && <p role="alert" className="text-destructive">{error}</p>}
        {exportError && <p role="alert" className="text-destructive">{exportError}</p>}
        {!templates.length || choosing
          ? <StarterPlans existing={!!templates.length} browse={() => setBrowse(true)} />
          : <div className="grid gap-4 lg:grid-cols-2">
              {templates.map((template, index) => renderPlan(template, index))}
            </div>}
        <PlanTransfer templates={templates} />
        <details className="text-sm text-muted-foreground">
          <summary className="cursor-pointer">Plan options</summary>
          <div className="mt-3 flex flex-col items-start gap-3">
            <Button variant="outline" disabled={busy} onClick={applyPreset}>Use 4-day plan</Button>
            <Button variant="outline" onClick={() => navigate('/templates/new')}>Add another day</Button>
            {!!previous.length && <div className="w-full"><p className="mb-2 font-medium">Previous days</p><div className="grid gap-4 md:grid-cols-2">{previous.map((day, index) => renderPlan(day, index, true))}</div></div>}
          </div>
        </details>
      </div>
    </div>
  );
}
