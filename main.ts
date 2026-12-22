// Caldera Crown GP — entrypoint. Copies the static game and its screenshots
// into the output directory and writes the dossier the judge reads.
// Deterministic: sorted file order, no timestamps, byte-identical re-runs.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const repoDir = new URL('.', import.meta.url).pathname;

function copyTreeSorted(sourceDir: string, targetDir: string): number {
  mkdirSync(targetDir, { recursive: true });
  let copied = 0;
  const entries = readdirSync(sourceDir).sort();
  for (const entry of entries) {
    const source = join(sourceDir, entry);
    const target = join(targetDir, entry);
    if (statSync(source).isDirectory()) {
      copied += copyTreeSorted(source, target);
    } else {
      cpSync(source, target);
      copied += 1;
    }
  }
  return copied;
}

for (const required of ['game/index.html', 'screenshots']) {
  if (!existsSync(join(repoDir, required))) {
    throw new Error('caldera-crown-gp: missing ' + required + ' next to main.ts');
  }
}

rmSync(join(outputDir, 'game'), { recursive: true, force: true });
rmSync(join(outputDir, 'screenshots'), { recursive: true, force: true });
mkdirSync(outputDir, { recursive: true });

const gameFiles = copyTreeSorted(join(repoDir, 'game'), join(outputDir, 'game'));
const shotFiles = copyTreeSorted(join(repoDir, 'screenshots'), join(outputDir, 'screenshots'));

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);

console.log('caldera-crown-gp: wrote ' + gameFiles + ' game files, ' +
  shotFiles + ' screenshots, dossier ' + dossier.length + ' bytes to ' + outputDir);
