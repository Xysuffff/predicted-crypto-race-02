// Sandboxed entrypoint (program/v1): menyalin PREDICTED.json (artefak bind)
// ke direktori output. Jalur bebas jaringan dan deterministik — digulirkan dua
// kali harus byte-identik, tidak menulis apa pun selain salinan.
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

// Direktori artefak bot: dipasang di /bot oleh sandbox; MAKEFUN_BOT_DIR atau cwd untuk uji lokal.
const botDir = process.env.MAKEFUN_BOT_DIR || process.cwd();
// Direktori output: /output di sandbox; MAKEFUN_OUTPUT_DIR memungkinkan simulasi berdampingan.
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

const src = resolve(botDir, "PREDICTED.json");
if (!existsSync(src)) {
  console.error(`PREDICTED.json tidak ditemukan di ${botDir}`);
  process.exit(1);
}
mkdirSync(outDir, { recursive: true });
const dest = resolve(outDir, "PREDICTED.json");
copyFileSync(src, dest);
console.log(`PREDICTED.json tersalin (${botDir}/PREDICTED.json -> ${dest})`);
