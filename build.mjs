#!/usr/bin/env node
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = __dirname;
const SRC = path.join(ROOT, 'src');

const jsOrder = [
  'ec2_engine.js',
  'content_bank.js',
  'audio.js',
  'pixel_art.js',
  'challenges.js',
  'game_engine.js',
  'ui_modals.js'
];

const css = fs.readFileSync(path.join(SRC, 'styles.css'), 'utf8');
const jsChunks = jsOrder.map(fn => {
  const code = fs.readFileSync(path.join(SRC, fn), 'utf8');
  return `/* === ${fn} === */\n${code}`;
});
const htmlTemplate = fs.readFileSync(path.join(SRC, 'template.html'), 'utf8');

const bundled = htmlTemplate
  .replace('{{INLINE_CSS}}', () => css)
  .replace('{{INLINE_JS}}', () => jsChunks.join('\n\n'));

// Sicherstellen, dass keine externen URLs (http:// oder https://) eingebettet sind
const externalMatches = bundled.match(/https?:\/\/[^\s"'<>]+/g);
if (externalMatches && externalMatches.length > 0) {
  console.error('FEHLER: Externe URLs im Bundle gefunden:', externalMatches);
  process.exit(1);
}

const outIndex = path.join(ROOT, 'index.html');
const outNamed = path.join(ROOT, 'Betonopoly.html');
fs.writeFileSync(outIndex, bundled, 'utf8');
fs.writeFileSync(outNamed, bundled, 'utf8');

console.log(`Bundle erfolgreich erstellt:`);
console.log(` - ${outIndex} (${(Buffer.byteLength(bundled, 'utf8') / 1024).toFixed(1)} KB)`);
console.log(` - ${outNamed} (${(Buffer.byteLength(bundled, 'utf8') / 1024).toFixed(1)} KB)`);
console.log(`Externe Abhängigkeiten: 0 (100 % offline-fähig)`);
