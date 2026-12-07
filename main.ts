// main.ts — Harbour Lights' hand-in. The game is the game/ folder beside this
// file (plain static files, no build step, no network), the four frames are
// in screenshots/, and this program copies both into the output directory
// and writes dossier.json there with the kit's own buildDossier, so the
// dossier is byte for byte the one the gate rebuilds and compares.
//
// Run it locally the way the grader's container does, minus the container:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// It runs under Node 22 on the standard library alone, twice to the same
// bytes: the copies are plain file copies and buildDossier is canonical.

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// The scorer's caps, so a local run refuses exactly what the scorer refuses:
// the source text the judge reads is capped at 160 KiB, screenshots at four
// frames of 256 KiB, and game/ at 993 entries, 48 MiB and 1,000-byte paths.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, "game"), join(out, "game"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(join(here, "screenshots"))) {
  cpSync(join(here, "screenshots"), join(out, "screenshots"), { recursive: true });
}

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, "dossier.json"), dossier);
  console.log(`dossier.json written: ${dossier.length} bytes`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
