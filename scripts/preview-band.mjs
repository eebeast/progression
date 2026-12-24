// Temporary USB-only launch for a single authorized Android device.
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';

const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT || join(homedir(), 'Library/Android/sdk');
const binary = join(sdk, 'platform-tools', 'adb');
const adb = (...args) => execFileSync(existsSync(binary) ? binary : 'adb', args, { encoding: 'utf8' });
const port = 5191;
const socket = 'tcp:' + port;
const url = 'http://127.0.0.1:' + port + '/settings?preview=band';
const devices = adb('devices').split('\n').filter(line => /^\S+\s+device\s*$/.test(line));
if (devices.length !== 1) {
  console.error('Connect one Android phone by USB, enable USB debugging, approve this Mac on your phone, then run npm run preview:band again.');
  process.exit(1);
}
const serial = devices[0].split(/\s/)[0];
const phone = (...args) => adb('-s', serial, ...args);
const server = await createServer({ server: { host: '127.0.0.1', port, strictPort: true, open: false } });
await server.listen();
try {
  phone('reverse', '--no-rebind', socket, socket);
} catch (error) {
  await server.close();
  throw error;
}
let closing = false;
async function close() {
  if (closing) return;
  closing = true;
  try { phone('reverse', '--remove', socket); }
  catch { console.warn('USB connection unavailable. Check forwarding if you reconnect.'); }
  await server.close();
}
process.once('SIGINT', close);
process.once('SIGTERM', close);
console.log('Band preview on Android Chrome: ' + url + '\nKeep USB attached. Press Ctrl+C to stop.');
try {
  phone('shell', 'am', 'start', '-a', 'android.intent.action.VIEW', '-d', url, '-p', 'com.android.chrome');
} catch {
  console.warn('Open the address above in Chrome on your Android phone.');
}
