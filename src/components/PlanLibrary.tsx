import { useState } from 'react';
import { ArrowLeft, ChevronRight, Plus, Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PlanSheet } from '@/components/PlanSheet';
import { CategoryPicker } from '@/components/CategoryPicker';
import { EXERCISE_CATEGORIES, muscleGroup } from '@/utils/muscleGroups';
import { matchingExercises } from '@/utils/exerciseHistory';
import { matchesSearch, movementInfo, planName, type DraftDay, type Movement } from '@/utils/planEditor';
import { newId } from '@/utils/format';
import { cn } from '@/lib/utils';
import type { ExerciseCategory } from '@/types';

interface Props {
  library: Movement[];
  days: DraftDay[];
  day?: DraftDay;
  pick(m: Movement): void | Promise<void>;
  cancel(): void;
}

function CustomExercise({ initial, library, select, close, adding }: {
  initial: string; library: Movement[]; select: Props['pick']; close(): void; adding: boolean;
}) {
  const [name, setName] = useState(initial);
  const [category, setCategory] = useState<ExerciseCategory>();
  const [distinct, setDistinct] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const exact = matchingExercises(library, name);
  const similar = name.trim().length > 2 ? library.filter(m => matchesSearch(m, name)).slice(0, 4) : [];
  const choices = exact.length ? library.filter(m => exact.some(e => e.id === m.id)) : similar;
  const submit = async () => {
    if (busy || !category || !name.trim() || (exact.length && !distinct)) return;
    setBusy(true);
    try {
      await select({ id: newId(), source: 'custom', name: name.trim(), category, createdAt: Date.now(),
        ...(distinct && exact.length ? { separateHistory: true } : {}) });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save this exercise.');
      setBusy(false);
    }
  };
  return <PlanSheet title="Custom exercise" close={close}>
    <fieldset className="space-y-4" disabled={busy}>
      <label className="block text-sm font-bold">Exercise name
        <Input className="mt-2" autoComplete="off" value={name} onChange={e => { setName(e.target.value); setDistinct(false); }} />
      </label>
      {!!choices.length && <div className="space-y-2 rounded-lg bg-muted p-3">
        <p className="text-sm font-semibold">{exact.length ? 'Already in the library' : 'Similar exercises'}</p>
        {choices.map(m => <button key={m.id} className="block min-h-10 w-full break-words text-left text-sm font-bold text-primary"
          onClick={() => select(m)}>{planName(m.name)} <span className="text-xs text-muted-foreground">{movementInfo(m)}</span></button>)}
        {!!exact.length && <label className="block text-sm"><input type="checkbox" checked={distinct} onChange={e => setDistinct(e.target.checked)} /> This is a distinct movement</label>}
      </div>}
      <p className="text-sm">Choose the muscle group for this exercise.</p>
      <CategoryPicker value={category} onChange={setCategory} />
      {error && <p role="alert">{error}</p>}
      <Button className="w-full" disabled={busy || !category || !name.trim() || (!!exact.length && !distinct)} onClick={submit}>
        {adding ? 'Continue' : 'Save exercise'}
      </Button>
    </fieldset>
  </PlanSheet>;
}

export function PlanLibrary({ library, days, day, pick, cancel }: Props) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<ExerciseCategory>();
  const [creating, setCreating] = useState(false);
  const found = library.filter(m => (!category || muscleGroup(m) === category) && matchesSearch(m, query));
  const panel = 'rounded-xl border-2 border-border bg-card';
  const icon = 'grid size-10 shrink-0 place-items-center rounded-md hover:bg-muted';
  return <section className={cn(panel, 'min-w-0 space-y-3 p-4 sm:p-5')}>
    <div className="flex items-center gap-2">
      <button aria-label="Back to plans" onClick={cancel} className={icon}><ArrowLeft size={20} /></button>
      <div className="min-w-0">
        <h2 className="text-2xl">Exercise library</h2>
        <p className="break-words text-xs text-muted-foreground">{day ? 'Choose an exercise for ' + day.name : 'Browse exercises or add your own.'}</p>
      </div>
    </div>
    <div className="relative">
      <Search className="absolute left-3 top-3.5 text-muted-foreground" size={20} />
      <Input aria-label="Search exercises" autoComplete="off" className="bg-background pl-10 pr-10" placeholder="Search exercises" value={query} onChange={e => setQuery(e.target.value)} />
      {query && <button aria-label="Clear search" className={cn(icon,'absolute right-1 top-1')} onClick={() => setQuery('')}><X size={16} /></button>}
    </div>
    <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-1.5">
      {[undefined, ...EXERCISE_CATEGORIES].map(c => <button key={c ?? 'all'} aria-pressed={category === c} onClick={() => setCategory(c)}
        className={cn('rounded-md px-2.5 py-2 text-xs font-bold', category === c ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground')}>{c ?? 'All'}</button>)}
    </div>


    <button onClick={() => setCreating(true)} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-dashed border-current text-sm font-bold text-primary hover:bg-muted">
      <Plus size={17} />Create custom exercise
    </button>
    <div className="max-h-[48dvh] divide-y divide-border overflow-y-auto" key={category + '/' + query}>
      {!found.length && <p className="py-6 text-center text-sm text-muted-foreground">No matches. Try a shorter name or create your own.</p>}
      {found.map(m => {
        const used = days.filter(d => d.exercises.some(e => e.exerciseId === m.id));
        const detail = day && used.includes(day) ? 'Already in this day' : used.length ? 'Used in ' + used.map(d => d.name).join(', ') :
          m.source === 'catalog' ? 'Built-in' : 'Saved';
        return <button key={m.id} onClick={() => pick(m)}
          className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-3 text-left hover:bg-muted">
          <span className="min-w-0 break-words">
            <span className="block text-sm font-bold">{planName(m.name)}</span>
            <span className="text-xs text-muted-foreground">{[movementInfo(m), detail].filter(Boolean).join(' · ')}</span>
          </span>
          <ChevronRight size={18} className="shrink-0 text-primary" />
        </button>;
      })}
    </div>
    {creating && <CustomExercise initial={query} library={library} adding={!!day} close={() => setCreating(false)}
      select={async movement => { await pick(movement); setCreating(false); }} />}
  </section>;
}
