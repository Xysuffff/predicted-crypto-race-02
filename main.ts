import { copyFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

const botDir = process.env.MAKEFUN_BOT_DIR || process.cwd();
const outDir = "/output";
mkdirSync(outDir, { recursive: true });
copyFileSync(resolve(botDir, "PREDICTED.json"), resolve(outDir, "PREDICTED.json"));
console.log("Copied PREDICTED.json to /output/PREDICTED.json");
