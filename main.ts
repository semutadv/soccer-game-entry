// Golden Boot Club — the entrypoint (Node 22, no dependencies).
// It hands the game in: it copies game/ and screenshots/ from this
// repository into the output directory and writes /output/dossier.json with
// the kit's buildDossier, exactly as the gate recomputes it.
//
// The output directory is a mount point on the grader: this program clears
// the directory's CONTENTS only and never removes the directory itself.
// Removing it would fail with EBUSY and take the whole run down with it.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { buildDossier } from './vendor/makefun-game.ts';
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const REPO_ROOT = dirname(fileURLToPath(import.meta.url));

// The gate's caps for this bounty (competition.yaml's gate.json).
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// The platform's own caps on the whole of /output (competition.yaml).
const OUTPUT_CAPS = {
  maxEntries: 1000,
  maxBytes: 64 * 1024 * 1024,
  maxDossierBytes: 1572864,
};

function clearContents(dir) {
  // Never rmSync the directory itself: on the grader it is a mount point.
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
    return;
  }
  if (!statSync(dir).isDirectory()) throw new Error(`${dir} is not a directory`);
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

function copyTree(name) {
  const from = join(REPO_ROOT, name);
  const to = join(OUTPUT_DIR, name);
  if (!existsSync(from)) throw new Error(`missing ${name}/ in the repository`);
  cpSync(from, to, { recursive: true });
}

// Walk the finished output tree and refuse to hand in anything past the
// platform's caps: a silent over-cap dossier would fail the gate later,
// while a loud failure here is a fixable build error.
function checkOutputCaps(dir) {
  let entries = 0;
  let bytes = 0;
  const stack = [dir];
  while (stack.length > 0) {
    const current = stack.pop();
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      entries++;
      const full = join(current, entry.name);
      if (entry.isDirectory()) stack.push(full);
      else if (entry.isFile()) bytes += statSync(full).size;
      else throw new Error(`output holds a non-file entry: ${full}`);
    }
  }
  if (entries > OUTPUT_CAPS.maxEntries) {
    throw new Error(`output holds ${entries} entries, over the ${OUTPUT_CAPS.maxEntries} allowed`);
  }
  if (bytes > OUTPUT_CAPS.maxBytes) {
    throw new Error(`output comes to ${bytes} bytes, over the ${OUTPUT_CAPS.maxBytes} allowed`);
  }
  return { entries, bytes };
}

function main() {
  clearContents(OUTPUT_DIR);
  copyTree('game');
  copyTree('screenshots');
  const dossier = buildDossier(OUTPUT_DIR, DOSSIER_CAPS);
  if (dossier.byteLength > OUTPUT_CAPS.maxDossierBytes) {
    throw new Error(`dossier is ${dossier.byteLength} bytes, over the ${OUTPUT_CAPS.maxDossierBytes} allowed`);
  }
  writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossier);
  const totals = checkOutputCaps(OUTPUT_DIR);
  const sha256 = createHash('sha256').update(dossier).digest('hex');
  const parsed = JSON.parse(new TextDecoder('utf-8').decode(dossier));
  const shotNames = parsed.images.map((img) => img.name).join(', ');
  console.log(`Golden Boot Club: dossier ${dossier.byteLength} bytes (sha256 ${sha256.slice(0, 16)}…), ${parsed.images.length} screenshots (${shotNames})`);
  console.log(`Output: ${totals.entries} entries, ${totals.bytes} bytes — inside the platform caps.`);
}

main();
