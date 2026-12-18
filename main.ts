// Brass & Briar — make.fun entry hand-in (Node standard library only).
// Copies game/ and screenshots/ beside this file to MAKEFUN_OUTPUT_DIR (or /output)
// and writes dossier.json via the vendored make.fun library under the scorer's caps.
import { cpSync, existsSync, mkdirSync, writeFileSync, readdirSync, lstatSync, openSync, readSync, closeSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function refusalReport(dir: string, err: Error): string {
  const lines: string[] = [];
  const walk = (rel: string): { entries: number; bytes: number } => {
    let entries = 0, bytes = 0;
    let items: ReturnType<typeof readdirSync> = [];
    try { items = readdirSync(join(dir, 'game', rel), { withFileTypes: true }); }
    catch { lines.push(`dossier: game/${rel} cannot be read`); return { entries, bytes }; }
    for (const e of items) {
      const p = rel ? `${rel}/${e.name}` : e.name;
      entries++;
      if (Buffer.byteLength(p) > (caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES))
        lines.push(`dossier cap: game/${p} path too long`);
      const st = lstatSync(join(dir, 'game', p));
      if (st.isDirectory()) { const sub = walk(p); entries += sub.entries; bytes += sub.bytes; }
      else if (st.isFile()) {
        bytes += st.size;
        if (p === 'index.html' && st.size > INDEX_HTML_MAX_BYTES)
          lines.push(`dossier cap: game/index.html is ${st.size} bytes (max ${INDEX_HTML_MAX_BYTES})`);
      } else lines.push(`dossier: game/${p} is a link or special file`);
    }
    return { entries, bytes };
  };
  if (!existsSync(join(dir, 'game'))) lines.push('dossier: game/ is missing');
  else {
    const t = walk('');
    if (t.entries > (caps.game_max_files ?? 993)) lines.push(`dossier cap: game/ has ${t.entries} entries (max ${caps.game_max_files})`);
    if (t.bytes > (caps.game_max_bytes ?? 50331648)) lines.push(`dossier cap: game/ files total ${t.bytes} bytes (max ${caps.game_max_bytes})`);
    if (!existsSync(join(dir, 'game', 'index.html'))) lines.push('dossier: game/index.html is missing');
  }
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir)) lines.push('dossier: screenshots/ is missing');
  else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.')).map((e) => e.name).sort();
    const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
    const maxBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
    if (shots.length === 0) lines.push('dossier: screenshots/ holds no image');
    if (shots.length > maxShots) lines.push(`dossier cap: screenshots/ has ${shots.length} files (max ${maxShots})`);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const p = join(shotsDir, name), size = lstatSync(p).size;
      if (size > maxBytes) lines.push(`dossier cap: screenshots/${name} is ${size} bytes (max ${maxBytes})`);
      const head = Buffer.alloc(8), fd = openSync(p, 'r');
      try { readSync(fd, head, 0, 8, 0); } finally { closeSync(fd); }
      if (!head.equals(png) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff))
        lines.push(`dossier: screenshots/${name} is neither PNG nor JPEG`);
    }
  }
  if (lines.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [`main.ts: no dossier.json written: buildDossier refuses this entry (${lines.length} reason(s)):`,
    ...lines.map((l) => `  ${l}`), `(buildDossier stopped at the first it met: ${err.message})`].join('\n');
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`dossier.json written to ${join(out, 'dossier.json')}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(out, err));
  process.exitCode = 1;
}
