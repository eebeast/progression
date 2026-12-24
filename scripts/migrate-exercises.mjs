// One-time offline rehearsal. In production use Settings to preserve sync state.
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { createServer } from 'vite';

const { positionals, values } = parseArgs({
  allowPositionals: true, options: { output: { type: 'string' }, mapping: { type: 'string' } },
});
if (positionals.length !== 1) {
  console.error('Usage: node scripts/migrate-exercises.mjs BACKUP.json [--mapping names.json] [--output NEW.json]');
  process.exit(1);
}
const root = fileURLToPath(new URL('../', import.meta.url));
const vite = await createServer({
  root, configFile: false, envFile: false, resolve: { alias: { '@': root + 'src' } },
  server: { middlewareMode: true, watch: null, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true },
});
try {
  const { parseLegacyBackup } = await vite.ssrLoadModule('/src/storage/legacyBackup.ts');
  const { planExerciseMigration, suggestedNames } = await vite.ssrLoadModule('/src/storage/exerciseMigration.ts');
  const original = JSON.parse(await readFile(positionals[0], 'utf8'));
  const { backup, report } = parseLegacyBackup(original);
  for (const warning of report.warnings) console.warn(warning);
  const selections = new Map(suggestedNames(backup.data.exercises).map(e => [e.id, e.name]));
  if (values.mapping) {
    const overrides = JSON.parse(await readFile(values.mapping, 'utf8'));
    if (!overrides || Array.isArray(overrides) || typeof overrides !== 'object') throw Error('Expected an object keyed by exercise ID.');
    for (const [id, name] of Object.entries(overrides)) {
      if (name === null) selections.delete(id);
      else if (typeof name === 'string' && name.trim()) selections.set(id, name);
      else throw Error('Use a destination name or null to exclude an exercise.');
    }
  }
  const choices = [...selections].map(([id, name]) => ({ id, name }));
  const result = planExerciseMigration(backup.data, choices, Date.now());
  console.table(result.changes.map(({ from, to }) => ({
    id: from.id, source: from.name, target: to.name, targetId: to.id,
  })));
  for (const [store, rows] of Object.entries(result.updates)) console.log(store, rows.length);
  if (!values.output) console.log('Preview only. No files changed.');
  else {
    const recovery = backup.recovery;
    if (recovery?.accountIdentity || recovery?.operations.length || recovery?.conflicts.length || recovery?.versions.length) {
      throw Error('Use the signed-in Settings tool to migrate account data with sync.');
    }
    if (backup.data.sessions.some(session => session.status === 'active')) throw Error('Finish the active workout first.');
    const migrated = { ...original, data: { ...original.data, ...result.data } };
    parseLegacyBackup(migrated);
    await writeFile(values.output, JSON.stringify(migrated, null, 2), { flag: 'wx', mode: 0o600 });
    console.log('Wrote a separate local backup to', values.output);
  }
} finally {
  await vite.close();
}
