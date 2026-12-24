import { Check, Flame } from 'lucide-react';
import { useObservable } from '@/hooks/useObservable';
import { useRepo } from '@/storage/RepositoryProvider';
import { activityStreaks } from '@/utils/activityStreaks';
import type { WorkoutSession } from '@/types';

type Streak = ReturnType<typeof activityStreaks>;

export function ActivityWeek({ days }: Pick<Streak, 'days'>) {
  return (
    <ol className="grid grid-cols-7 gap-1" aria-label="Activity this week">
      {days.map(({ date, count, future }) => {
        const day = new Date(date);
        const label = day.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' });
        return (
          <li key={date} className="text-center text-xs font-bold">
            <span className="sr-only">{label}, {future ? 'upcoming' : count ? 'active' : 'no activity'}</span>
            <span aria-hidden className={future ? 'opacity-50' : ''}>
              {day.toLocaleDateString(undefined, { weekday: 'narrow' })}
              <span className={count ? 'day-mark active-day' : 'day-mark'}>
                {count > 0 && <Check size={13} strokeWidth={3.5} />}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function TodayActivity({ sessions }: { sessions: WorkoutSession[] }) {
  const repo = useRepo();
  const runs = useObservable(() => repo.observeRuns(), [repo]);
  if (!runs) return null;
  const { current, days, activeDaysThisWeek } = activityStreaks(sessions, runs, 'week');
  return (
    <section aria-label="Weekly activity" className="mx-5 mt-2 grid grid-cols-[2fr_3fr] gap-2 sm:gap-4">
      <div className="stat-tile tile-coral flex flex-col justify-center rounded-xl border-2 p-3 sm:p-4">
        <Flame aria-hidden />
        <h2>Weekly streak</h2>
        <p className="stat-value flex flex-wrap items-baseline gap-x-1">
          {current} <span>{current === 1 ? 'week' : 'weeks'}</span>
        </p>
      </div>
      <div className="tile-ink flex min-w-0 flex-col justify-center rounded-xl border-2 border-border p-3 sm:p-4">
        <p className="mb-2 flex flex-wrap items-baseline justify-between gap-x-2 text-xs font-bold">
          <span className="uppercase tracking-wide">This week</span>
          <span>{activeDaysThisWeek} active {activeDaysThisWeek === 1 ? 'day' : 'days'}</span>
        </p>
        <ActivityWeek days={days} />
      </div>
    </section>
  );
}
