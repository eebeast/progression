import * as React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Dumbbell, Footprints, Layers, SlidersHorizontal } from 'lucide-react';
import { useRepo } from '@/storage/RepositoryProvider';
import { useObservable } from '@/hooks/useObservable';
import { useSettings } from '@/hooks/useSettings';
import { PageHeader } from '@/components/PageHeader';
import { CategoryActivityChart } from '@/components/CategoryActivityChart';
import { CategoryRecords } from '@/components/CategoryRecords';
import { OverviewChart } from '@/components/OverviewChart';
import { BmiSummary } from '@/components/BmiSummary';
import { Calendar } from '@/components/Calendar';
import { dateKey, todayKey, keyToLocalMidnight } from '@/utils/activity';
import { ActivityStreakCard } from '@/components/ActivityStreakCard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { activityTimeline, categoryActivity, calendarRange, customRange, dateInputValue, inRange, summarizeGym, summarizeRuns } from '@/utils/analytics';
import { formatDuration } from '@/utils/format';
import { formatPace } from '@/utils/runMetrics';
import { EXERCISE_CATEGORIES } from '@/utils/exerciseIdentity';
import { activityStreaks, type StreakPeriod } from '@/utils/activityStreaks';

const panel = 'activity-panel min-w-0 rounded-xl border border-border bg-card p-5';
const pill = (active: boolean) => cn('rounded-lg px-3 py-2 text-sm font-semibold transition-colors', active ? 'bg-card text-primary shadow-sm' : 'text-muted-foreground hover:text-foreground');
const number = (value: number) => value.toLocaleString(undefined, { maximumFractionDigits: 2 });
const dateLabel = (date: number) => new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

function EmptyChart({ children }: { children: React.ReactNode }) {
  return <div className="chart-empty flex min-h-56 flex-col items-center justify-center rounded-lg bg-muted/40 px-6 text-center">
    <Layers className="mb-3 h-6 w-6 text-muted-foreground/60" aria-hidden="true" />
    <p className="text-sm text-muted-foreground">{children}</p>
  </div>;
}

export default function Analytics() {
  const repo = useRepo(); const { settings, loading } = useSettings();
  const sessions = useObservable(() => repo.observeCompletedSessions(), [repo]);
  const logs = useObservable(() => repo.observeAllLogs(), [repo]);
  const exercises = useObservable(() => repo.observeExercises(), [repo]);
  const templates = useObservable(() => repo.observeTemplates(), [repo]);
  const runs = useObservable(() => repo.observeRuns(), [repo]);
  const weights = useObservable(() => repo.observeBodyWeights(), [repo]);
  const [period, setPeriod] = React.useState<'week' | 'month' | 'year' | 'custom'>('week');
  const [start, setStart] = React.useState(dateInputValue(Date.now())); const [end, setEnd] = React.useState(start);
  const [exerciseId, setExercise] = React.useState(''); const [muscle, setMuscle] = React.useState(''); const [templateId, setTemplate] = React.useState('');
  const [showFilters, setShowFilters] = React.useState(false);
  const [metric, setMetric] = React.useState<'workouts' | 'distanceKm'>('workouts');
  const [selectedCategory, setSelectedCategory] = React.useState<string | null>(null);
  const recordsRef = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => { recordsRef.current?.scrollIntoView?.({ behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); }, [selectedCategory]);
  const [selectedDate, setSelectedDate] = React.useState(todayKey);
  const [streakPeriod, setStreakPeriod] = React.useState<StreakPeriod>('week');
  const range = period === 'custom' ? customRange(start, end) : calendarRange(period);
  if (loading || !sessions || !logs || !exercises || !templates || !runs || !weights) return <p role="status" className="p-6">Loading recorded activity…</p>;
  const filters = { exerciseId, muscle, templateId };
  const gym = range ? summarizeGym(sessions, logs, exercises, range, filters) : null;
  const running = range ? summarizeRuns(runs, range) : null;
  const timeline = range ? activityTimeline(sessions, logs, exercises, runs, range, filters) : [];
  const measurements = range ? weights.filter((entry) => inRange(entry.date, range)).sort((a, b) => a.date - b.date || a.createdAt - b.createdAt || a.id.localeCompare(b.id)) : [];
  const muscles = EXERCISE_CATEGORIES;
  const filterCount = [exerciseId, muscle, templateId].filter(Boolean).length;
  const metricLabel = { workouts: 'Workouts', distanceKm: 'Running distance' }[metric];
  const chartHasData = timeline.some((point) => point[metric] > 0);
  const categories = range ? categoryActivity(sessions, logs, exercises, range, filters) : [];
  const recordSessions = sessions.filter((session) => session.status === 'completed');
  const historicalCategories = categoryActivity(sessions, logs, exercises, { from: -Infinity, to: Infinity });
  const selectedWorkouts = sessions.filter((session) => dateKey(session.date) === selectedDate).length;
  const selectedRuns = runs.filter((run) => dateKey(run.date) === selectedDate).length;
  const selectClass = 'mt-1.5 w-full rounded-lg border border-input bg-background p-2.5 text-foreground';
  const bold = settings.uiStyle !== 'classic';
  const filterButton = (
    <Button variant="outline" size="sm" aria-expanded={showFilters} aria-controls="overview-filters" onClick={() => setShowFilters(!showFilters)}>
      <SlidersHorizontal className="h-4 w-4" />Gym filters{filterCount ? ` (${filterCount})` : ''}
    </Button>
  );
  const consistency = (
    <div className={bold ? 'grid gap-4 lg:grid-cols-2' : 'contents'}>
      <ActivityStreakCard bold={bold} streak={activityStreaks(sessions, runs, streakPeriod)} period={streakPeriod} onPeriodChange={setStreakPeriod} />
      <section aria-label="Activity calendar" className={cn(panel, 'p-4 sm:p-5')}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div><h2 className="font-semibold">Activity calendar</h2><p className="mt-1 text-xs text-muted-foreground">Select a date to view its workout and run records.</p></div></div>
        <Calendar embedded activeKeys={new Set([...sessions.map((session) => dateKey(session.date)), ...runs.map((run) => dateKey(run.date))])} selectedKey={selectedDate} onSelectDay={setSelectedDate} />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground"><span>{dateLabel(keyToLocalMidnight(selectedDate))} · {selectedWorkouts} {selectedWorkouts === 1 ? 'workout' : 'workouts'} · {selectedRuns} {selectedRuns === 1 ? 'run' : 'runs'}</span><Link className="font-semibold text-primary" to={`/history?date=${selectedDate}`}>View records</Link></div>
      </section>
    </div>
  );
  return <div>
    <PageHeader title="Dashboard" />
    <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-6 sm:px-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-4">
        <div className={cn('activity-title', bold && 'flex flex-wrap items-center justify-between gap-2 max-xl:w-full xl:gap-6')}>
          <div>
            <h1 className="text-2xl font-bold sm:text-3xl">{bold ? 'Overview' : 'Training dashboard'}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{range ? `${dateLabel(range.from)} – ${dateLabel(range.to - 1)}, ${new Date(range.to - 1).getFullYear()}` : 'Choose a date range'}</p>
          </div>
          {bold && filterButton}
        </div>
        <div role="group" aria-label="Period" className="chart-switch grid w-full grid-cols-4 gap-1 rounded-xl bg-muted p-1 sm:flex sm:w-auto">
          {([['week', 'This week', 'Week'], ['month', 'This month', 'Month'], ['year', 'This year', 'Year'], ['custom', 'Custom', 'Custom']] as const).map(([value, label, compactLabel]) => <button key={value} type="button" aria-label={label} aria-pressed={period === value} onClick={() => setPeriod(value)} className={cn('min-h-11 min-w-0 rounded-lg px-1.5 py-2 text-xs font-semibold transition-colors sm:flex-none sm:px-3 sm:text-sm', period === value ? 'bg-card text-primary shadow-sm' : 'text-muted-foreground hover:text-foreground')}><span className="sm:hidden">{compactLabel}</span><span className="hidden sm:inline">{label}</span></button>)}
        </div>
      </div>
      {period === 'custom' && <div className="grid w-full max-w-md grid-cols-2 gap-3"><label className="min-w-0 text-sm font-medium">From<Input className="mt-1.5 min-w-0" type="date" value={start} onChange={(e) => setStart(e.target.value)} /></label><label className="min-w-0 text-sm font-medium">Through<Input className="mt-1.5 min-w-0" type="date" value={end} onChange={(e) => setEnd(e.target.value)} /></label></div>}
      {!range && <p role="alert" className="text-sm text-destructive">Choose valid dates with the end on or after the start.</p>}
      {!bold && <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">Completed workouts and recorded runs.</p>
        {filterButton}
      </div>}
      {(showFilters || filterCount > 0) && <section id="overview-filters" aria-label="Gym filters" className={panel}>
        {showFilters && <div className="grid gap-4 sm:grid-cols-3">
          <label className="text-sm font-medium">Exercise<select className={selectClass} value={exerciseId} onChange={(e) => setExercise(e.target.value)}><option value="">All exercises</option>{exercises.map((e) => <option value={e.id} key={e.id}>{e.name}</option>)}</select></label>
          <label className="text-sm font-medium">Muscle group<select className={selectClass} value={muscle} onChange={(e) => setMuscle(e.target.value)}><option value="">All groups</option>{muscles.map((m) => <option key={m}>{m}</option>)}</select></label>
          <label className="text-sm font-medium">Plan<select className={selectClass} value={templateId} onChange={(e) => setTemplate(e.target.value)}><option value="">All plans</option>{[...new Map([...templates.map((t) => [t.id, t.name] as const), ...sessions.map((s) => [s.templateId, s.templateName] as const)]).entries()].map(([id, name]) => <option value={id} key={id}>{name}</option>)}</select></label>
        </div>}
        <div className={cn('flex flex-wrap items-center justify-between gap-3', showFilters && 'mt-3')}><p className="text-xs text-muted-foreground">{filterCount ? `${filterCount} gym ${filterCount === 1 ? 'filter' : 'filters'} applied. ` : ''}Filters apply to workout activity. Historical category loads always include all exercises. Running and body weight show all records in this period.</p>{filterCount > 0 && <button type="button" className="text-sm font-semibold text-primary" onClick={() => { setExercise(''); setMuscle(''); setTemplate(''); }}>Clear filters</button>}</div>
      </section>}
      {!bold && consistency}
      {gym && running && <>
        <div className={cn('activity-totals grid', bold ? 'grid-cols-3 gap-2 sm:gap-4' : 'grid-cols-2 gap-3 sm:grid-cols-3')}>
          {[
            { label: 'Workouts', tone: 'tile-accent', value: number(gym.sessions), detail: 'Completed in this period', icon: Dumbbell },
            { label: 'Categories trained', tone: 'tile-ink', value: number(categories.filter((row) => row.workouts > 0).length), detail: 'From completed workouts', icon: Layers },
            { label: 'Running distance', tone: 'tile-coral', value: number(running.distanceKm), suffix: 'km', detail: `${running.count} ${running.count === 1 ? 'run' : 'runs'} recorded`, icon: Footprints },
          ].map(({ label, tone, value, suffix, detail, icon: Icon }) => <section key={label} aria-label={label} className={cn(panel, 'stat-tile p-4 sm:p-5', tone, !bold && label === 'Running distance' && 'col-span-2 sm:col-span-1')}>
            <div className="mb-5 flex items-center justify-between gap-2"><h2 className="text-sm font-medium text-muted-foreground">{label}</h2><Icon className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" /></div>
            <p className="stat-value text-3xl font-bold tabular-nums sm:text-4xl">{value}{suffix && <span className="ml-1.5 text-sm font-medium text-muted-foreground">{suffix}</span>}</p>
            <p className="mt-2 text-xs text-muted-foreground">{detail}</p>
          </section>)}
        </div>
        <div className={cn('grid gap-5 lg:grid-cols-3', bold && 'xl:grid-cols-6')}>
          <section className={cn(panel, 'lg:col-span-2', bold && 'xl:col-span-4')} aria-label="Activity over time">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold">Activity over time</h2><p className="mt-1 text-xs text-muted-foreground">{{ day: 'Daily totals', days: 'Totals grouped across multiple days', month: 'Monthly totals', months: 'Totals grouped across multiple months' }[timeline[0]?.bucket ?? 'day']} · Weeks begin Monday</p></div>
              <div className="chart-switch flex rounded-lg bg-muted p-1" role="group" aria-label="Chart metric">{([['workouts', 'Workouts'], ['distanceKm', 'Run km']] as const).map(([value, label]) => <button key={value} type="button" className={pill(metric === value)} aria-pressed={metric === value} onClick={() => setMetric(value)}>{label}</button>)}</div>
            </div>
            {chartHasData ? <OverviewChart bold={bold} points={timeline.map((point) => ({ ...point, value: point[metric] }))} label={metricLabel} unit={metric === 'distanceKm' ? 'km' : ''} /> : <EmptyChart>{metric === 'distanceKm' ? 'No running distance logged in this period.' : 'No completed workouts in this period.'}</EmptyChart>}
          </section>
          <section className={cn(panel, 'running-summary', bold && 'xl:col-span-2')} aria-label="Running summary">
            <div className="flex items-center justify-between"><h2 className="font-semibold">Running</h2><Footprints className="h-5 w-5 text-primary" aria-hidden="true" /></div><p className="mt-1 text-xs text-muted-foreground">All runs in the selected period</p>
            <dl className="mt-5 divide-y divide-border">{[
              ['Runs logged', number(running.count)], ['Recorded time', formatDuration(running.durationSeconds * 1000)],
              ['Longest run', running.longestKm ? `${number(running.longestKm)} km` : '—'],
              ['Pace', formatPace({ distanceKm: running.pairedDistanceKm, durationSeconds: running.pairedDurationSeconds })],
            ].map(([label, value]) => <div className="flex items-center justify-between gap-2 py-3" key={label}><dt className="text-sm text-muted-foreground">{label}</dt><dd className="text-sm font-semibold tabular-nums">{value}</dd></div>)}</dl>
            <p className="mt-3 text-xs text-muted-foreground">Pace uses recorded time and distance from runs with both values.{running.incomplete > 0 && ` ${running.incomplete} ${running.incomplete === 1 ? 'run has' : 'runs have'} incomplete pace data.`}</p>
          </section>
          <section className={cn(panel, 'lg:col-span-2', bold && 'xl:col-span-3')} aria-label="Category activity">
            <h2 className="font-semibold">Recorded load by category</h2><p className="mb-4 mt-1 text-xs text-muted-foreground">Heaviest logged set in each category · All history and all exercises. Choose a category for every exercise’s set-by-set load graph.</p>
            <CategoryActivityChart bold={bold} unit={settings.unit} rows={historicalCategories} selected={selectedCategory} onSelect={setSelectedCategory} />
          </section>
          <section className={cn(panel, bold && 'xl:col-span-3')} aria-label="Body-weight history">
            <div className="mb-5"><h2 className="font-semibold">Body weight</h2><p className="mt-1 text-xs text-muted-foreground">{measurements.length} {measurements.length === 1 ? 'measurement' : 'measurements'} in this period · {settings.unit}</p></div>
            {measurements.length ? <OverviewChart points={measurements.map((entry) => ({ date: entry.date, value: entry.weight }))} label="Body weight" unit={settings.unit} line /> : <EmptyChart>No body-weight entries in this period. Add a measurement in Today.</EmptyChart>}
            <BmiSummary heightCm={settings.heightCm} weights={weights} unit={settings.unit} />
          </section>
        </div>
        {selectedCategory && <div ref={recordsRef} className="scroll-mt-20"><CategoryRecords category={selectedCategory} exercises={exercises} sessions={recordSessions} logs={logs} unit={settings.unit} /></div>}
      </>}
      {bold && consistency}
      <Link to="/history" className="flex items-center justify-between rounded-xl border border-border bg-card px-5 py-4 text-sm font-semibold hover:bg-muted/50">Open Logbook<ChevronRight className="h-4 w-4 text-primary" /></Link>
    </div>
  </div>;
}
