import { createRequire } from "node:module";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const root = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const requiredFiles = [
  "index.html",
  "styles.css",
  "src/app.js",
  "src/game.js",
  "src/data.js",
  "assets/table-ronda.svg",
];

for (const file of requiredFiles) {
  const path = join(root, file);
  if (!existsSync(path)) {
    throw new Error(`Falta ${file}`);
  }
}

const game = require("../src/game.js");
const data = require("../src/data.js");

if (game.MODES.length !== 5) {
  throw new Error("La app debe exponer cinco modos de juego.");
}

for (const mode of game.MODES) {
  const count = data.BUILT_IN_CARDS.filter((card) => card.mode === mode.id).length;
  if (count < 5) {
    throw new Error(`El modo ${mode.id} necesita al menos cinco cartas.`);
  }
}

const textFiles = requiredFiles.filter((file) => !file.endsWith(".svg"));
for (const file of textFiles) {
  const text = readFileSync(join(root, file), "utf8");
  if (/[ÃÂð]/.test(text)) {
    throw new Error(`Parece haber texto mal codificado en ${file}`);
  }
}

console.log("Validación completa: archivos, datos y codificación OK.");
