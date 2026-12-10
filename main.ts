// Sunny Acre Farm — entrypoint for make.fun best-farming-game-20261210-0800.
//
// A farming game shipped as plain static files: game/index.html plus the
// scripts and assets it loads, playable in a desktop browser with no
// network. This file's job is to stage that game for the judge: copy
// game/ and screenshots/ next to this file into the output directory, then
// write output/dossier.json through the vendored make.fun library.
//
// Run it from the repo root, Node 22, standard library only:
//   MAKEFUN_OUTPUT_DIR=out node main.ts
// The grader runs it in a container where the repository is read-only and
// /output is the writable output directory, so with no MAKEFUN_OUTPUT_DIR
// set it writes to /output; locally the variable stands in for /output.
// The dossier is deterministic: the same game/ and screenshots/ always
// produce the same dossier.json bytes.

import { closeSync, cpSync, existsSync, lstatSync, mkdirSync, openSync, readSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  buildDossier,
  type DossierCaps,
} from './vendor/makefun-game.ts';

// Where this file lives, and where the staged entry goes.
const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this bounty (from its gate.json). Only
// text_max_bytes shapes the dossier's bytes; the rest refuse an entry the
// scorer would refuse, so this program enforces the same limits up front:
// at most 4 screenshots, each at most 256 KiB; game/ holds at most 993
// entries and 48 MiB of files (the grader caps /output itself at 1000
// entries, and game/ counts alongside screenshots/ and dossier.json), and
// no path under game/ longer than 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

stageEntry(repoRoot, outputDir);

try {
  writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at the first refusal it meets. List every one, so
  // a local run shows the whole picture before anything is submitted.
  console.error(reportRefusals(outputDir, err));
  process.exitCode = 1;
}

/** Copy game/ and screenshots/ from the repo into the output directory. */
function stageEntry(from: string, to: string): void {
  mkdirSync(to, { recursive: true });
  cpSync(join(from, 'game'), join(to, 'game'), { recursive: true });
  mkdirSync(join(to, 'screenshots'), { recursive: true });
  if (existsSync(join(from, 'screenshots'))) {
    cpSync(join(from, 'screenshots'), join(to, 'screenshots'), { recursive: true });
  }
}

// ---------------------------------------------------------------------------
// Refusal reporting: every reason buildDossier could refuse this entry,
// one line each, so the author sees all of them at once instead of fixing
// them one run at a time.
// ---------------------------------------------------------------------------

/** Format a count with thousands separators for readable messages. */
function grouped(n: number): string {
  return n.toLocaleString('en-US');
}

/** True when path exists and is a directory; false for anything else. */
function isDir(path: string): boolean {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
}

/** Read a directory's entries, or record that it cannot be read. */
function readDir(path: string, shown: string, problems: string[]): import('node:fs').Dirent[] {
  try {
    return readdirSync(path, { withFileTypes: true });
  } catch {
    problems.push(`${shown} cannot be read`);
    return [];
  }
}

/** Check the staged game/ tree against the caps, appending any problems. */
function checkGameTree(dir: string, problems: string[]): void {
  const gameDir = join(dir, 'game');
  if (!isDir(gameDir)) {
    problems.push('game/ is missing or not a directory (it holds the static files, index.html at its root)');
    return;
  }
  const maxEntries = caps.game_max_files ?? Infinity;
  const maxBytes = caps.game_max_bytes ?? Infinity;
  const maxPath = caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES;

  const files: { rel: string; bytes: number }[] = [];
  const dirs: string[] = [];
  const overlong: string[] = [];
  const perTop = new Map<string, number>();
  let entries = 0;
  const pending = [''];
  while (pending.length > 0) {
    const rel = pending.pop()!;
    const shown = rel === '' ? 'game/' : `game/${rel}/`;
    for (const entry of readDir(rel === '' ? gameDir : join(gameDir, rel), shown, problems)) {
      const relPath = rel === '' ? entry.name : `${rel}/${entry.name}`;
      if (Buffer.byteLength(relPath) > maxPath) {
        overlong.push(`game/${relPath} is a path of ${grouped(Buffer.byteLength(relPath))} bytes (max ${grouped(maxPath)})`);
      }
      entries++;
      const top = relPath.split('/')[0]!;
      const st = lstatSync(join(gameDir, relPath));
      if (st.isDirectory()) {
        dirs.push(relPath);
        pending.push(relPath);
      } else if (st.isFile()) {
        files.push({ rel: relPath, bytes: st.size });
      } else {
        problems.push(`game/${relPath} is a symbolic link or special file (game/ holds plain files and directories only)`);
      }
      if (rel !== '') perTop.set(top, (perTop.get(top) ?? 0) + 1);
    }
  }
  for (const line of overlong.slice(0, 5)) problems.push(line);
  if (overlong.length > 5) problems.push(`... and ${grouped(overlong.length - 5)} more paths under game/ over ${grouped(maxPath)} bytes`);
  if (entries > maxEntries) {
    const busiest = [...perTop].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([top, n]) => `game/${top}/ (${grouped(n)})`);
    problems.push(`game/ has ${grouped(entries)} files and directories (max ${grouped(maxEntries)})${busiest.length > 0 ? `; the most in ${busiest.join(', ')}` : ''}`);
  }
  const total = files.reduce((sum, f) => sum + f.bytes, 0);
  if (total > maxBytes) {
    const largest = [...files].sort((a, b) => b.bytes - a.bytes).slice(0, 3).map((f) => `game/${f.rel} (${grouped(f.bytes)} bytes)`);
    problems.push(`game/'s files come to ${grouped(total)} bytes (max ${grouped(maxBytes)}); the largest: ${largest.join(', ')}`);
  }
  const index = files.find((f) => f.rel === 'index.html');
  if (dirs.includes('index.html')) {
    problems.push('game/index.html is a directory, not the page');
  } else if (index === undefined) {
    problems.push('game/index.html is missing (the page a browser opens, at game/\'s root)');
  } else if (index.bytes > INDEX_HTML_MAX_BYTES) {
    problems.push(`game/index.html is ${grouped(index.bytes)} bytes (max ${grouped(INDEX_HTML_MAX_BYTES)})`);
  }
}

/** Check the staged screenshots/ against the caps, appending any problems. */
function checkScreenshots(dir: string, problems: string[]): void {
  const shotsDir = join(dir, 'screenshots');
  if (!isDir(shotsDir)) {
    problems.push('screenshots/ is missing or not a directory (it holds the PNG or JPEG screenshots, the first by name the cover)');
    return;
  }
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  const shots = readDir(shotsDir, 'screenshots/', problems)
    .filter((e) => e.isFile() && !e.name.startsWith('.'))
    .map((e) => e.name)
    .sort();
  if (shots.length === 0) problems.push('screenshots/ holds no image (the first by name is the cover)');
  if (shots.length > maxShots) {
    problems.push(`screenshots/ has ${grouped(shots.length)} files (max ${grouped(maxShots)}): ${shots.join(', ')}`);
  }
  const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (const name of shots) {
    const path = join(shotsDir, name);
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
      problems.push(`screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
    }
    if (lstatSync(path).size > maxShotBytes) {
      problems.push(`screenshots/${name} is ${grouped(lstatSync(path).size)} bytes (max ${grouped(maxShotBytes)})`);
    }
    const head = Buffer.alloc(8);
    const fd = openSync(path, 'r');
    try {
      readSync(fd, head, 0, 8, 0);
    } finally {
      closeSync(fd);
    }
    const isPng = head.equals(pngMagic);
    const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    if (!isPng && !isJpeg) {
      problems.push(`screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images)`);
    }
  }
}

/** The full stderr report when buildDossier refuses: every problem found, then buildDossier's own words. */
function reportRefusals(dir: string, err: Error): string {
  const problems: string[] = [];
  try {
    checkGameTree(dir, problems);
    checkScreenshots(dir, problems);
  } catch {
    // A file that vanished mid-walk: buildDossier's own message below still names what it refused.
  }
  if (problems.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${problems.length === 1 ? '1 reason' : `${problems.length} reasons`}):`,
    ...problems.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
