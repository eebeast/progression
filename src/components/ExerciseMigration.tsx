import { useMemo, useState } from 'react';
import { useRepo } from '@/storage/RepositoryProvider';
import { planExerciseMigration, suggestedNames, type MigrationData, type NameChoice } from '@/storage/exerciseMigration';
import { movementInfo } from '@/utils/planEditor';
import { Button } from './ui/button';
import { Input } from './ui/input';

const count = (n: number, unit: string) => n + ' ' + unit + (n === 1 ? '' : 's');

export default function ExerciseMigration() {
  const repo = useRepo();
  const [data, setData] = useState<MigrationData>();
  const [choices, setChoices] = useState<NameChoice[]>([]);
  const [busy, setBusy] = useState(false);
  const [backup, setBackup] = useState(false);
  const [message, setMessage] = useState('');
  const preview = useMemo(() => {
    if (!data) return;
    try { return planExerciseMigration(data, choices, 1); }
    catch (e) { return e instanceof Error ? e.message : 'Invalid name mapping'; }
  }, [data, choices]);
  const run = async (action: () => Promise<void>) => {
    if (busy) return;
    setBusy(true); setMessage('');
    try { await action(); }
    catch (e) { setMessage(e instanceof Error ? e.message : 'Could not finish migration.'); }
    finally { setBusy(false); }
  };
  const review = () => run(async () => {
    const snapshot = await repo.exerciseMigrationData();
    setData(snapshot); setChoices(suggestedNames(snapshot.exercises)); setBackup(false);
  });
  const apply = () => {
    if (!data || !backup || !preview || typeof preview === 'string' || !preview.changes.length) return;
    if (!window.confirm('Apply the reviewed exercise names to this library, plans, workout snapshots and sets? Duplicate definitions will be archived. Signed-in changes sync to your account.')) return;
    void run(async () => {
      await repo.applyExerciseMigration(data, choices);
      setData(undefined); setChoices([]); setBackup(false);
      setMessage('Migration applied locally. Review again to verify. If signed in, wait for sync to finish.');
    });
  };
  return <fieldset disabled={busy} className="space-y-4 rounded-xl border-2 border-border bg-card p-4">
    <h2 className="text-2xl">Review exercise names</h2>
    <p className="text-sm">This one-time tool affects only the current library. It updates names and exercise links in plans, workouts and sets. It keeps weights, reps, dates and set IDs.</p>
    <Button variant="outline" onClick={review}>{data ? 'Refresh preview' : 'Preview migration'}</Button>
    {data && <>
      <details>
        <summary className="cursor-pointer font-bold">Review all names and other spellings</summary>
        <p className="my-3 text-sm">Give matching exercises the same destination. Leave a field blank to skip it. Archived and explicitly separate exercises are excluded. Different muscle groups and equipment stay separate.</p>
        {data.exercises.filter(e => !e.archivedAt && !e.merge && !e.separateHistory).map(e =>
          <label key={e.id} className="mb-3 block break-words text-sm">{e.name} · {movementInfo(e)} · {e.id.slice(0, 8)}
            <Input placeholder="Skip" value={choices.find(c => c.id === e.id)?.name ?? ''} onChange={event => {
              const name = event.target.value;
              const rest = choices.filter(c => c.id !== e.id);
              setChoices(name.trim() ? [...rest, { id: e.id, name }] : rest);
              setBackup(false);
            }} />
          </label>)}
      </details>
      {typeof preview === 'string' ? <p role="alert">{preview}</p> : preview && <>
        <p className="text-sm font-semibold">{[
          count(preview.updates.exercises.length, 'definition'), count(preview.updates.templates.length, 'plan'),
          count(preview.updates.sessions.length, 'workout'), count(preview.updates.logs.length, 'set'),
        ].join(' · ')}</p>
        {preview.changes.length ? <>
          <ul className="max-h-72 divide-y divide-border overflow-y-auto text-sm">
            {preview.changes.map(({ from, to }) => <li key={from.id} className="break-words py-2">
              {from.name} ({from.id.slice(0, 8)}) → <strong>{to.name}</strong> ({to.id.slice(0, 8)})
              <span className="block text-xs text-muted-foreground">{movementInfo(from)} · {from.id !== to.id ? 'Merge and archive duplicate' : 'Standardize name'}</span>
            </li>)}
          </ul>
          <Button variant="outline" className="w-full" onClick={() => run(async () => { await repo.exportData(); setBackup(true); })}>Download backup</Button>
          <p className="text-xs">Verify the download before applying. Account imports do not automatically undo merges.</p>
          <Button className="w-full" disabled={!backup} onClick={apply}>Apply migration</Button>
        </> : <p>No pending changes for these names.</p>}
      </>}
    </>}
    {message && <p role="status">{message}</p>}
  </fieldset>;
}
