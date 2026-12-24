import { useState, useRef, useLayoutEffect } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowDown, ArrowLeft, ArrowUp, Check, ChevronRight, Clock, ListChecks, Pencil, Play, Plus, Trash2 } from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Stepper } from '@/components/Stepper';
import { PlanSheet } from '@/components/PlanSheet';
import { PlanLibrary } from '@/components/PlanLibrary';
import { useRepo } from '@/storage/RepositoryProvider';
import { useObservable } from '@/hooks/useObservable';
import { cn } from '@/lib/utils';
import { assignment, editableDay, makeDraft, movementInfo, planLibrary, starterDays, starters,
  type DraftDay as Day, type Movement } from '@/utils/planEditor';
import type { Exercise, TemplateExercise as Row, WorkoutTemplate } from '@/types';

const panel = 'rounded-xl border-2 border-border bg-card';
const caption = 'text-xs font-bold uppercase tracking-wider text-muted-foreground';
const icon = 'grid size-10 shrink-0 place-items-center rounded-md hover:bg-muted disabled:opacity-30';
const exerciseCount = (n: number) => n === 1 ? '1 exercise' : n + ' exercises';

function Prescription({ row, description, editing, close, save, remove }: {
  row: Row; description: string; editing: boolean; close(): void; save(row: Row): void; remove(): void;
}) {
  const [draft, setDraft] = useState({ ...row, metric: row.metric ?? 'reps' });
  const time = draft.metric === 'time';
  return (
    <PlanSheet title={editing ? 'Edit exercise' : 'Add exercise'} close={close}>
      <div className="space-y-5">
        <div className="rounded-lg bg-muted p-4">
          <p className={caption}>{description}</p>
          <p className="mt-1 break-words font-bold">{row.name}</p>
        </div>
        <div className="chart-switch grid grid-cols-2">
          {(['reps', 'time'] as const).map(metric => (
            <button key={metric} aria-pressed={draft.metric === metric}
              onClick={() => metric !== draft.metric && setDraft({ ...draft, metric,
                targetRepRange: (row.metric ?? 'reps') === metric ? row.targetRepRange : metric === 'time' ? '30–45' : '8–12' })}>
              {metric === 'time' ? 'Time' : 'Reps'}
            </button>
          ))}
        </div>
        <Stepper label="Sets" min={1} value={draft.targetSets} onChange={targetSets => setDraft({ ...draft, targetSets })} />
        <label className="block text-sm font-semibold">{time ? 'Seconds' : 'Rep range'}
          <Input className="mt-2" value={draft.targetRepRange} onChange={e => setDraft({ ...draft, targetRepRange: e.target.value })} />
        </label>
        <div className="flex items-center gap-2">
          {editing && <button className="flex min-h-11 items-center gap-1 text-sm font-bold text-destructive" onClick={remove}><Trash2 size={16} /> Remove</button>}
          <Button className="flex-1 px-2 text-sm" disabled={!draft.targetRepRange.trim() || draft.targetSets < 1} onClick={() => save(draft)}>
            <Check size={18} />{editing ? 'Apply' : 'Add to day'}
          </Button>
        </div>
      </div>
    </PlanSheet>
  );
}

function DayDetails({ day, save, close }: { day?: Day; save(day: Day): void; close(): void }) {
  const [name, setName] = useState(day?.name ?? '');
  const [minutes, setMinutes] = useState(day?.estimatedMinutes ?? 60);
  return <PlanSheet title={day ? 'Day details' : 'New day'} close={close}>
    <label className="block text-sm font-bold">Day name
      <Input className="mt-2" placeholder="e.g. Upper body" value={name} onChange={e => setName(e.target.value)} />
    </label>
    <div className="my-5"><Stepper label="Duration" unit="min" value={minutes} step={5} min={5} onChange={setMinutes} /></div>
    <Button className="w-full" disabled={!name.trim()} onClick={() => save({ ...day, name: name.trim(), estimatedMinutes: minutes, exercises: day?.exercises ?? [] })}>
      {day ? 'Apply' : 'Create day'}
    </Button>
  </PlanSheet>;
}


type Overlay = { type: 'new' | 'details' | 'delete' } | { type: 'row'; row: Row; custom?: Movement } |
  { type: 'duplicate'; movement: Movement };

export default function TemplateEditor() {
  const repo = useRepo();
  const { templateId } = useParams();
  const [params] = useSearchParams();
  const templates = useObservable(() => repo.observeTemplates(true), [repo]);
  const exercises = useObservable(() => repo.observeExercises(), [repo]);
  const starter = !templateId ? starters.find(item => String(item.days.length) === params.get('starter')) : undefined;
  if (!templates || !exercises) return <p className="p-5">Loading plans…</p>;
  return <Editor key={templateId ?? starter?.title ?? 'blank'} {...{ templates, exercises, starter, templateId }} />;
}

function Editor({ templates, exercises, starter, templateId }: {
  templates: WorkoutTemplate[]; exercises: Exercise[]; starter?: typeof starters[number]; templateId?: string;
}) {
  const repo = useRepo();
  const navigate = useNavigate();
  const [initial] = useState(() => {
    const { movements, catalog } = planLibrary(exercises);
    const active = templates.filter(d => !d.archivedAt);
    const selected = templates.find(d => d.id === templateId);
    const saved = templateId ? (selected?.archivedAt ? [selected] : active).map(editableDay) : [];
    const days = templateId ? saved : starter ? starterDays(starter, catalog) : [];
    return { movements, days, active, saved, index: templateId ? days.findIndex(d => d.id === templateId) : 0 };
  });
  const { saved } = initial;
  const [days, setDays] = useState(initial.days);
  const [index, setIndex] = useState(initial.index);
  const [custom, setCustom] = useState<Movement[]>([]);
  const [overlay, setOverlay] = useState<Overlay | undefined>(initial.days.length ? undefined : { type: 'new' });
  const [browsing, setBrowsing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const selectedDay = useRef<HTMLButtonElement>(null);
  const day = days[index];
  const rows = day?.exercises ?? [];
  const library = [...custom, ...initial.movements];
  const emptyDay = days.find(d => !d.exercises.length);
  const dirty = days.length !== saved.length || days.some((d, i) => d !== saved[i]);
  const description = (row: Row) => {
    const m = library.find(m => m.id === row.exerciseId) ?? exercises.find(m => m.id === row.exerciseId);
    return m ? movementInfo(m) : '';
  };
  useLayoutEffect(() => {
    const button = selectedDay.current;
    const strip = button?.parentElement;
    if (button && strip && strip.scrollWidth > strip.clientWidth) {
      strip.scrollLeft += button.getBoundingClientRect().left - strip.getBoundingClientRect().left
        - (strip.clientWidth - button.offsetWidth) / 2;
    }
  }, [index, days]);

  const back = () => navigate('/templates', { replace: true });
  const cancel = () => {
    if (browsing) setBrowsing(false);
    else if (!dirty || window.confirm('Discard the unsaved plan changes?')) back();
  };
  const close = () => days.length ? setOverlay(undefined) : back();
  const changeRows = (exercises: Row[], message = '') => {
    setDays(days.map((d, i) => i === index ? { ...d, exercises } : d));
    setNotice(message);
    setBrowsing(false);
    close();
  };
  const move = (from: number, to: number) => {
    const next = [...rows];
    next.splice(to, 0, ...next.splice(from, 1));
    changeRows(next);
  };
  const pick = (movement: Movement) => {
    if (rows.some(row => row.exerciseId === movement.id)) setOverlay({ type: 'duplicate', movement });
    else setOverlay({ type: 'row', row: assignment(movement), custom: movement.source === 'custom' ? movement : undefined });
  };

  const save = async (start: boolean) => {
    if (emptyDay || busy || !days.length) return;
    const replace = !!starter && initial.active.length > 0;
    if (replace && !window.confirm('Replace your rotation? A backup will download first. Existing days move to Previous days. Logged workouts stay unchanged.')) return;
    setBusy(true);
    setError('');
    try {
      const changes = days.filter((d, i) => d !== saved[i] || (start && d === day));
      if (!changes.length) return back();
      const draft = makeDraft(changes, library, start ? day : undefined);
      if (starter) draft.replace = initial.active.map(({ id, updatedAt }) => ({ id, updatedAt }));
      if (replace) await repo.exportData();
      const { sessionId } = await repo.savePlanDraft(draft);
      navigate(sessionId ? '/workout/' + sessionId : '/templates', { replace: true });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to save your plan.');
    } finally { setBusy(false); }
  };

  const remove = async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (day.id) await repo.deleteTemplate(day.id);
      if (days.length === 1 || day.id) return back();
      setDays(days.filter(d => d !== day));
      setIndex(Math.max(0, index - 1));
      close();
    } catch (e) {
      close();
      setError(e instanceof Error ? e.message : 'Could not delete this day.');
    } finally { setBusy(false); }
  };
  if (index < 0) return <div className="p-5">Day unavailable. <Button onClick={back}>Back to plans</Button></div>;
  const navigation = (
    <aside className="min-w-0">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-2xl">Training days</h2>
        <button className="flex min-h-9 items-center gap-1 text-sm font-bold text-primary" disabled={!!day?.archivedAt} onClick={() => setOverlay({ type: 'new' })}><Plus size={17} /> New day</button>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1 lg:flex-col">
        {days.map((d, i) => <button key={i} ref={i === index ? selectedDay : null} onClick={() => { setIndex(i); setBrowsing(false); setNotice(''); }}
          aria-pressed={i === index} className={cn('flex min-h-12 shrink-0 items-center gap-3 rounded-xl border-2 px-3 py-2 text-left',
            'lg:py-4', i === index ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card hover:border-foreground')}>
          <span className="text-xs font-bold tabular-nums opacity-70">{String(i + 1).padStart(2, '0')}</span>
          <span className="min-w-0">
            <span className="block max-w-44 truncate text-sm font-bold">{d.name}</span>
            <span className="mt-1 hidden text-xs opacity-80 lg:block">{exerciseCount(d.exercises.length)} · {d.estimatedMinutes} min</span>
          </span>
          {d !== saved[i] && <span aria-label="Unsaved" className="ml-auto size-2 rounded-full bg-current" />}
        </button>)}
      </div>
    </aside>
  );
  const editor = day && (
    <section className="min-w-0 space-y-3">
      <div className={cn(panel, 'flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5')}>
        <div className="min-w-0">
          <button onClick={() => setOverlay({ type: 'details' })} className="flex max-w-full items-center gap-3 text-left" aria-label="Edit day details">
            <h1 className="break-words text-4xl leading-none sm:text-5xl">{day.name}</h1>
            <Pencil size={16} className="shrink-0 text-muted-foreground" />
          </button>
          <p className="mt-2 flex items-center gap-1 text-xs font-semibold text-muted-foreground">
            <ListChecks size={15} /> {exerciseCount(rows.length)} <Clock className="ml-2" size={14} /> {day.estimatedMinutes} min
          </p>
        </div>
        <Button className="px-3 text-sm" onClick={() => setBrowsing(true)}><Plus size={17} /> Add exercise</Button>
      </div>
      <div className={cn(panel, 'divide-y divide-border')}>
        {!rows.length && <p className="p-6 text-center text-sm text-muted-foreground">Add your first exercise to this day.</p>}
        {rows.map((row, i) => <div key={row.assignmentId} className="flex items-center gap-1 pl-3 pr-1 sm:pl-5 sm:pr-3">
          <button className="flex min-w-0 flex-1 items-center gap-3 py-3 text-left hover:text-primary sm:gap-5" onClick={() => setOverlay({ type: 'row', row })}>
            <span className="hidden text-sm font-bold tabular-nums text-muted-foreground sm:block">{String(i+1).padStart(2, '0')}</span>
            <span className="min-w-0 flex-1">
              <span className="block break-words text-sm font-bold sm:text-base">{row.name}</span>
              <span className="block text-xs text-muted-foreground">{description(row)}</span>
            </span>
            <span className="max-w-[35%] break-words text-right text-sm font-bold tabular-nums">{row.targetSets} × {row.targetRepRange}{row.metric === 'time' && ' s'}</span>
            <ChevronRight size={16} className="shrink-0 text-muted-foreground" />
          </button>
          <div className="flex shrink-0">
            <button aria-label={'Move ' + row.name + ' up'} className={icon} disabled={!i} onClick={() => move(i,i-1)}><ArrowUp size={16}/></button>
            <button aria-label={'Move ' + row.name + ' down'} className={icon} disabled={i === rows.length-1} onClick={() => move(i,i+1)}><ArrowDown size={16}/></button>
          </div>
        </div>)}
      </div>
      <p className="text-center text-xs text-muted-foreground">Tap an exercise to edit sets, reps or time.</p>
      {!day.archivedAt && <Button disabled={!!emptyDay} className="w-full text-sm" onClick={() => save(true)}>
        <Play size={17}/>{dirty ? 'Save and start workout' : 'Start workout'}</Button>}
      <Button variant="ghost" className="w-full text-sm" onClick={() => setOverlay({ type: 'delete' })}>
        <Trash2 size={16}/>Delete day</Button>
    </section>
  );

  return <div>
    <PageHeader title={browsing ? 'Add exercise' : starter?.title ?? (templateId ? 'Edit plan' : 'New plan')}
      left={<button aria-label={browsing ? 'Back to day' : 'Cancel'} className={icon} disabled={busy}
        onClick={cancel}><ArrowLeft /></button>}
      right={!browsing && <button className="min-h-11 font-bold text-primary disabled:opacity-40"
        disabled={!day || !!emptyDay || busy} onClick={() => save(false)}>Save</button>} />
    <fieldset disabled={busy} className="mx-auto max-w-6xl space-y-3 px-3 py-4 sm:px-6">
      {error && <p role="alert" className="rounded-lg border border-destructive p-3">{error}</p>}
      {!browsing && <p role="status" className="text-sm text-muted-foreground">
        {busy ? 'Saving…' : emptyDay ? 'Add an exercise to ' + emptyDay.name + ' to save.' :
          notice || (starter ? 'Draft · Edit any day before saving.' : dirty ? 'Unsaved changes' : '')}
      </p>}
      <div className="grid items-start gap-5 lg:grid-cols-[220px_minmax(0,1fr)]">
        {navigation}
        {browsing ? <PlanLibrary library={library} days={days} day={day} pick={pick} cancel={() => setBrowsing(false)} /> : editor}
      </div>
    </fieldset>
    {overlay?.type === 'duplicate' && <PlanSheet title="Already in this day" close={close}>
      <p className="mb-4 break-words font-bold">{overlay.movement.name}</p>
      {rows.filter(r => r.exerciseId === overlay.movement.id).map(r =>
        <Button key={r.assignmentId} className="mb-2 w-full" onClick={() => setOverlay({ type: 'row', row: r })}>
          Edit {r.targetSets} × {r.targetRepRange}{r.metric === 'time' && ' s'}</Button>)}
      <Button variant="outline" className="w-full" onClick={() => setOverlay({ type: 'row', row: assignment(overlay.movement) })}>Add again</Button>
    </PlanSheet>}
    {overlay?.type === 'row' && <Prescription row={overlay.row} editing={rows.includes(overlay.row)} close={close}
      description={overlay.custom ? movementInfo(overlay.custom) : description(overlay.row)}
      save={row => {
        if (rows.includes(overlay.row)) changeRows(rows.map(r => r === overlay.row ? row : r), 'Updated ' + row.name);
        else {
          if (overlay.custom && !library.some(m => m.id === row.exerciseId)) setCustom([...custom, overlay.custom]);
          changeRows([...rows, row], 'Added ' + row.name);
        }
      }} remove={() => changeRows(rows.filter(r => r !== overlay.row), 'Removed ' + overlay.row.name)} />}
    {(overlay?.type === 'new' || overlay?.type === 'details') && <DayDetails day={overlay.type === 'new' ? undefined : day} close={close} save={next => {
      if (overlay.type === 'new') { setDays([...days, next]); setIndex(days.length); setBrowsing(false); }
      else setDays(days.map((d,i) => i === index ? next : d));
      setNotice(''); setOverlay(undefined);
    }} />}
    {overlay?.type === 'delete' && <PlanSheet title={'Delete ' + day.name + '?'} close={close}>
      <p className="mb-4 text-sm">Logged workouts stay in history. {day.id && dirty && 'Leaving the editor discards other unsaved changes.'}</p>
      <Button variant="destructive" disabled={busy} onClick={remove}>Delete day</Button>
    </PlanSheet>}
  </div>;
}
