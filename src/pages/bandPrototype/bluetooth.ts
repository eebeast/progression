// Can the Band 10 supply standard step summaries and heart rate on each foreground reconnect?
// Temporary Web Bluetooth bindings for the subset used here (not in lib.dom).
import { heartRate, stepDecoder, type StepSummary } from './readings';

interface Characteristic extends EventTarget {
  properties: { read: boolean; indicate: boolean; notify: boolean };
  value?: DataView;
  readValue(): Promise<DataView>;
  startNotifications(): Promise<unknown>;
}
interface Server {
  connected: boolean;
  connect(): Promise<Server>;
  disconnect(): void;
  getPrimaryService(id: number): Promise<{ getCharacteristic(id: number): Promise<Characteristic> }>;
}
interface Device extends EventTarget {
  name?: string;
  gatt?: Server;
}
export const bluetooth = (navigator as Navigator & {
  bluetooth?: { requestDevice(options: { acceptAllDevices: true; optionalServices: number[] }): Promise<Device> };
}).bluetooth;

type Metric = 'steps' | 'heart';
type Sample<T> = { value: T; at: number };
export type Snapshot = {
  state: 'Idle' | 'Selecting' | 'Connecting' | 'Checking services' | 'Connected' | 'Disconnected' | 'Retrying';
  message: string;
  device?: string;
  connections: number;
  heart: string;
  steps: string;
  huawei: string;
  pulse?: Sample<number>;
  summary?: Sample<StepSummary>;
  connectedAt?: number;
};
const unchecked = { steps: 'Not checked', heart: 'Not checked', huawei: 'Not checked' };
export const initial: Snapshot = {
  state: 'Idle', message: 'Choose your band in the Bluetooth picker.', connections: 0, ...unchecked,
};

function reason(error: unknown) {
  return error instanceof DOMException ? error.name : 'Connection error';
}

export function bandSession(render: (s: Snapshot) => void) {
  let current = initial;
  let device: Device | undefined;
  let generation = 0;
  let failures = 0;
  let timer: number | undefined;
  let connecting = false;
  const subscriptions: (() => void)[] = [];
  const update = (patch: Partial<Snapshot>) => {
    current = { ...current, ...patch };
    render(current);
  };

  function cleanup() {
    generation++;
    window.clearTimeout(timer);
    for (const unsubscribe of subscriptions.splice(0)) unsubscribe();
    connecting = false;
  }

  function retry(message: string) {
    cleanup();
    if (!device) return;
    const delay = Math.min(30, 3 * 2 ** failures++);
    update({
      state: 'Retrying', message: message + (document.hidden ? ' Retry when you return.' : ' Retrying in ' + delay + 's.'),
      ...unchecked,
    });
    if (!document.hidden) timer = window.setTimeout(connect, delay * 1000);
  }

  const lost = () => retry('Band disconnected.');
  const visible = () => {
    if (!document.hidden && device && !connecting && !device.gatt?.connected) void connect();
  };

  async function listen(server: Server, token: number, metric: Metric, service: number, id: number) {
    const decode = stepDecoder();
    const status = (text: string) => {
      if (token === generation) update({ [metric]: text });
    };
    let stage = 'Service';
    let received = false;
    try {
      const primary = await server.getPrimaryService(service);
      if (token !== generation) return;
      stage = 'Measurement';
      const ch = await primary.getCharacteristic(id);
      if (token !== generation) return;
      const receive = (value: DataView) => {
        if (token !== generation) return;
        const at = Date.now();
        if (metric === 'heart') {
          const bpm = heartRate(value);
          if (bpm === undefined) return status('No valid pulse. Check sensor contact.');
          update({ pulse: { value: bpm, at }, heart: 'Reading received' });
        } else {
          const summary = decode(value);
          if (!summary) return status('Waiting for a complete step report');
          update({ summary: { value: summary, at }, steps: 'Report received' });
        }
        received = true;
      };
      const { read, notify, indicate } = ch.properties;
      if (!read && !notify && !indicate) return status('No readable data');
      if (read) {
        stage = 'Read';
        try { receive(await ch.readValue()); }
        catch (e) { if (!notify && !indicate) throw e; }
      }
      if (token !== generation || (!notify && !indicate)) return;
      stage = 'Subscription';
      const onValue = () => { if (ch.value) receive(ch.value); };
      ch.addEventListener('characteristicvaluechanged', onValue);
      subscriptions.push(() => ch.removeEventListener('characteristicvaluechanged', onValue));
      await ch.startNotifications();
      if (!received) status('Listening for data');
    } catch (error) {
      status(reason(error) === 'NotFoundError' ? stage + ' unavailable' : stage + ' failed · ' + reason(error));
    }
  }

  async function connect() {
    const server = device?.gatt;
    if (connecting || !server || document.hidden) return;
    cleanup();
    connecting = true;
    const token = generation;
    update({ state: 'Connecting', message: 'Connecting to the selected band…', ...unchecked });
    try {
      if (!server.connected) await server.connect();
      if (token !== generation) {
        if (device?.gatt !== server && server.connected) server.disconnect();
        return;
      }
      update({ state: 'Checking services', connections: current.connections + 1, connectedAt: Date.now(),
        pulse: undefined, summary: undefined,
        message: 'Checking which measurements are available…' });
      // Android GATT requests need to run one at a time.
      await listen(server, token, 'heart', 0x180d, 0x2a37);
      if (token !== generation) return;
      await listen(server, token, 'steps', 0x183e, 0x2b40);
      if (token !== generation) return;
      // Detect the Huawei service only. No proprietary commands or pairing changes.
      let huawei = 'Detected';
      try { await server.getPrimaryService(0xfe86); }
      catch (error) { huawei = reason(error) === 'NotFoundError' ? 'Not exposed' : reason(error); }
      if (token !== generation) return;
      failures = 0;
      connecting = false;
      const absent = current.heart.endsWith('unavailable') && current.steps.endsWith('unavailable');
      update({ state: 'Connected', huawei, message: absent
        ? 'Neither standard measurement is available on this connection. No data synced.'
        : 'Service check complete. Readings appear when the band sends them.' });
    } catch (error) {
      if (token !== generation) return;
      if (['NotAllowedError', 'SecurityError', 'NotSupportedError'].includes(reason(error))) {
        stop('Connection blocked. Check Chrome Bluetooth permissions.');
      } else retry('Connection failed · ' + reason(error) + '.');
    }
  }

  function stop(message = 'Automatic reconnect is off. Last readings stay until you clear or reload.') {
    cleanup();
    document.removeEventListener('visibilitychange', visible);
    device?.removeEventListener('gattserverdisconnected', lost);
    device?.gatt?.disconnect();
    device = undefined;
    current = { ...current, state: 'Disconnected', ...unchecked, message };
    render(current);
  }

  async function select() {
    if (device || !bluetooth || current.state === 'Selecting') return;
    const token = ++generation;
    update({ state: 'Selecting', message: 'Select only your own band.' });
    try {
      const chosen = await bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: [0x180d, 0x183e, 0xfe86] });
      if (token !== generation) return;
      if (!chosen.gatt) return stop('This device does not expose Bluetooth LE services.');
      device = chosen;
      failures = 0;
      update({ ...initial, device: chosen.name || 'Selected band', pulse: undefined, summary: undefined, connectedAt: undefined });
      device.addEventListener('gattserverdisconnected', lost);
      document.addEventListener('visibilitychange', visible);
      if (document.hidden) retry('Band selected.');
      else await connect();
    } catch (error) {
      if (token === generation) stop(reason(error) === 'NotFoundError'
        ? 'No device selected. Check Bluetooth and keep the band nearby.'
        : 'Could not open the picker · ' + reason(error) + '. Check site permissions.');
    }
  }

  return { select, stop, reconnect: connect, clear: () => { stop(); current = initial; render(current); } };
}
