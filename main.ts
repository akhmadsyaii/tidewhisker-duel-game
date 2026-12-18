// Tidewhisker Duel dossier builder.
// Copies game/ and screenshots/ into the output directory (MAKEFUN_OUTPUT_DIR
// locally, /output in the grader) and writes dossier.json with the kit's
// buildDossier, under this competition's caps: dossier text at most
// 1,572,864 bytes, at most 4 screenshots of at most 262,144 bytes each.
import { cpSync, mkdirSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(out, { recursive: true });
for (const part of ['game', 'screenshots']) {
  const dest = join(out, part);
  if (existsSync(dest)) rmSync(dest, { recursive: true, force: true });
  cpSync(join(here, part), dest, { recursive: true });
}

const dossier = buildDossier(out, {
  text_max_bytes: 1572864,
  screenshots: { max: 4, max_bytes: 262144 },
});
writeFileSync(join(out, 'dossier.json'), dossier);
console.log('dossier.json ' + dossier.length + ' bytes -> ' + out);
