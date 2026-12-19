// Skyward Rings — Dawn Patrol Flight: entrypoint for make.fun's flight-game bounty.
// The game itself is the static game/ folder (offline, keyboard + mouse, no network);
// this program hands it in: it copies game/ and screenshots/ beside this file into the
// output folder and writes dossier.json there with the vendored make.fun library.
// Run locally with: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Serve the game itself with: node serve.ts, then open http://localhost:8080.

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const sortie = {
  title: 'Skyward Rings — Dawn Patrol Flight',
  rings: 8,
  runway: '36',
  views: ['chase', 'cockpit'],
} as const;

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Scorer caps: 163840 bytes of dossier text, at most 4 screenshots of 256 KiB each,
// and the game tree limits the grader enforces beside its own output cap.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(name: string): void {
  const from = join(here, name);
  if (!existsSync(from)) throw new Error(`Skyward Rings: ${name}/ is missing beside main.ts`);
  cpSync(from, join(out, name), { recursive: true });
}

// Revision after the first local run: name the screenshot set in the log and refuse
// early, before copying, when the cover-first set is not the 3–4 shots the brief asks
// for — a silent dossier refusal at grading time helps nobody.
const shots = readdirSync(join(here, 'screenshots'))
  .filter((name) => !name.startsWith('.'))
  .sort();
if (shots.length < 3 || shots.length > caps.screenshots.max) {
  console.error(`Skyward Rings: screenshots/ holds ${shots.length} shots (${shots.join(', ')}), need 3-${caps.screenshots.max}`);
  process.exit(1);
}

mkdirSync(out, { recursive: true });
copyTree('game');
copyTree('screenshots');

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`${sortie.title}: ${sortie.rings} rings, runway ${sortie.runway}, dossier ${dossier.length} bytes`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`Skyward Rings: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
