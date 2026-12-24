import { useEffect, useRef, useState } from 'react';
import { Bluetooth, Footprints, HeartPulse, RefreshCw, Unplug } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { bandSession, bluetooth, initial, type Snapshot } from './bluetooth';
import type { StepSummary } from './readings';

const panel = 'rounded-2xl border-2 border-border bg-card p-4 sm:p-5';
const label = 'text-xs font-bold uppercase tracking-wider text-muted-foreground';

function stamp(at?: number) {
  return at ? new Date(at).toLocaleString(undefined, { month: 'short', day: 'numeric',
    hour: 'numeric', minute: '2-digit', second: '2-digit' }) : 'No reading yet';
}

function counts(report?: StepSummary) {
  if (!report) return '—';
  return [report.walking != null && report.walking.toLocaleString() + ' walking',
    report.intensity != null && report.intensity.toLocaleString() + ' intensity',
    report.floor != null && report.floor.toLocaleString() + ' floor'].filter(Boolean).join(' · ');
}

type Entry = { id: number; connectedAt: number; bpm?: number; steps?: StepSummary };

export default function BandPrototype() {
  const [state, setState] = useState<Snapshot>(initial);
  const [recent, setRecent] = useState<Entry[]>([]);
  const session = useRef<ReturnType<typeof bandSession>>();
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.uiStyle = 'bold';
    root.classList.add('dark');
    let alive = true;
    const band = bandSession(next => {
      if (!alive) return;
      setState(next);
      const at = next.connectedAt;
      if (!at) { setRecent([]); return; }
      setRecent(items => {
        const entry: Entry = { id: next.connections, connectedAt: at,
          bpm: next.pulse?.value, steps: next.summary?.value };
        return [entry, ...items.filter(item => item.id !== entry.id)].slice(0, 8);
      });
    });
    session.current = band;
    const end = () => band.stop('Page closed. Select your band again to reconnect.');
    window.addEventListener('pagehide', end);
    return () => {
      alive = false;
      window.removeEventListener('pagehide', end);
      band.stop();
    };
  }, []);

  const active = !['Idle', 'Disconnected', 'Selecting'].includes(state.state);
  const error = !window.isSecureContext ? 'Open the forwarded localhost link or use HTTPS. A plain Wi-Fi address cannot access Bluetooth.'
    : !bluetooth ? 'Web Bluetooth is unavailable here. Try Chrome on your Android phone.' : null;
  const serviceRows = [
    ['Heart rate · 180D', state.heart],
    ['Step summary · 183E', state.steps],
    ['Huawei · FE86', state.huawei],
  ];
  const steps = state.summary?.value;
  return <main className="app-shell-background min-h-dvh bg-background text-foreground">
    <div className="mx-auto max-w-2xl space-y-4 px-4 pb-14 pt-7">
      <div className="flex items-center justify-between gap-2">
        <a href="/settings" className="text-sm font-bold text-muted-foreground">← Settings</a>
        <span className="rounded bg-muted px-2 py-1 text-xs font-bold uppercase tracking-wide">Local prototype</span>
      </div>
      <section className={panel} aria-label="Bluetooth connection">
        <div className="flex items-center gap-3">
          <Bluetooth size={44} className="shrink-0 rounded-lg bg-primary p-2 text-primary-foreground"/>
          <div className="min-w-0">
            <p className={label}>{error ? 'Unavailable' : state.state}</p>
            <h1 className="break-words text-3xl leading-tight">{state.device || 'Huawei Band 10'}</h1>
          </div>
        </div>
        <p role="status" className="my-4 text-sm">{error ?? state.message}</p>
        <div className="flex flex-wrap gap-2">
          {!active ? <Button className="w-full" disabled={!!error || state.state === 'Selecting'}
            onClick={() => void session.current?.select()}>Connect band</Button> : <>
            {state.state === 'Retrying' && <Button className="flex-1 text-sm" onClick={() => void session.current?.reconnect()}>
              <RefreshCw size={16}/>Retry now</Button>}
            <Button variant="outline" className="flex-1 text-sm" onClick={() => session.current?.stop()}><Unplug size={16}/>Disconnect</Button>
          </>}
        </div>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">Keep this page open. It retries when the band comes back in range or you return to this tab. Disconnect stops retries.</p>
      </section>
      <section className="grid gap-3 sm:grid-cols-2" aria-label="Last readings">
        <article className={panel}>
          <div className="flex items-center gap-2"><Footprints size={19} className="text-primary"/><h2 className="text-xl">Session steps</h2></div>
          <p className="mt-3 break-words text-2xl font-bold tabular-nums">{counts(steps)}</p>
          <p className="mt-1 text-xs text-muted-foreground">{stamp(state.summary?.at)}</p>
          <p className="mt-3 text-sm">{state.steps}</p>
          <p className="mt-1 text-xs text-muted-foreground">{steps && 'Session ' + steps.session + (steps.subSession === 65535 ? '' : ' / ' + steps.subSession) + ' · '}Daily total unverified</p>
        </article>
        <article className={panel}>
          <div className="flex items-center gap-2"><HeartPulse size={19} className="text-[var(--coral)]"/><h2 className="text-xl">Heart rate</h2></div>
          <p className="mt-3 text-2xl font-bold tabular-nums">{state.pulse?.value ?? '—'} <span className="text-sm text-muted-foreground">bpm</span></p>
          <p className="mt-1 text-xs text-muted-foreground">{stamp(state.pulse?.at)}</p>
          <p className="mt-3 text-sm">{state.heart}</p>
          <p className="mt-1 text-xs text-muted-foreground">Last sample from this connection</p>
        </article>
      </section>
      <section className={panel}>
        <div className="flex items-center justify-between"><h2 className="text-xl">Recent connections</h2>
          <button className="min-h-10 text-sm font-bold text-primary disabled:text-muted-foreground" disabled={!state.connections}
            onClick={() => session.current?.clear()}>Clear &amp; stop</button></div>
        {!recent.length && <p className="my-2 text-sm text-muted-foreground">The last reading from each connection will appear here.</p>}
        <ol className="divide-y divide-border">{recent.map(item => <li className="py-2 text-sm" key={item.id}>
          <p className="font-bold">#{item.id} · {stamp(item.connectedAt)}</p>
          <p className="mt-1 text-muted-foreground">{item.steps ? counts(item.steps) : 'No steps received'} · {item.bpm ? item.bpm + ' bpm' : 'No pulse received'}</p>
        </li>)}</ol>
        <p className="mt-3 border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground">Up to 8 connections in this tab. Reload clears readings. No workout records or cloud uploads.</p>
      </section>
      <details className={panel} open={state.state === 'Connected'}>
        <summary className="cursor-pointer font-bold">Bluetooth services</summary>
        <dl className="mt-3 divide-y divide-border">{serviceRows.map(([name, status]) =>
          <div key={name} className="flex justify-between gap-4 py-2 text-sm">
            <dt className="shrink-0">{name}</dt><dd className="min-w-0 break-words text-right text-muted-foreground">{status}</dd>
          </div>)}</dl>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">Only these three services are checked. The Huawei service is detected only. No private commands are sent. No readings may mean the band requires its own app.</p>
      </details>
    </div>
  </main>;
}
