#!/usr/bin/env node
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = __dirname;
const SRC = path.join(ROOT, 'src');
const VENDOR = path.join(ROOT, 'vendor');

const jsOrder = [
  path.join(VENDOR, 'katex.min.js'),
  path.join(SRC, 'math_render.js'),
  path.join(SRC, 'formatters.js'),
  path.join(SRC, 'ec2_engine.js'),
  path.join(SRC, 'content_bank.js'),
  path.join(SRC, 'audio.js'),
  path.join(SRC, 'calc_parser.js'),
  path.join(SRC, 'sprites.js'),
  path.join(SRC, 'pixel_art.js'),
  path.join(SRC, 'challenges', 'shared.js'),
  path.join(SRC, 'challenges', 'verbund.js'),
  path.join(SRC, 'challenges', 'verankerung.js'),
  path.join(SRC, 'challenges', 'zugkraft.js'),
  path.join(SRC, 'challenges', 'stoss.js'),
  path.join(SRC, 'challenges', 'sonderstoss.js'),
  path.join(SRC, 'game_engine.js'),
  path.join(SRC, 'ui_reference.js'),
  path.join(SRC, 'ui_modals.js')
];

const katexCss = fs.readFileSync(path.join(VENDOR, 'katex.inline.css'), 'utf8');
const appCss = fs.readFileSync(path.join(SRC, 'styles.css'), 'utf8');
const css = `/* === vendor/katex.inline.css === */\n${katexCss}\n\n/* === styles.css === */\n${appCss}`;

// Sicherheitsprüfung: Kein eval() oder Function() im eigenen App-Code (CSP-Konformität)
const appJsFiles = jsOrder.filter(f => !f.startsWith(VENDOR));
for (const filePath of appJsFiles) {
  const code = fs.readFileSync(filePath, 'utf8');
  if (/\beval\s*\(|\bnew\s+Function\s*\(|\bFunction\s*\(/.test(code)) {
    console.error('FEHLER: Unsicheres eval()/Function() im App-Code gefunden:', path.relative(ROOT, filePath));
    process.exit(1);
  }
}

const jsChunks = jsOrder.map(filePath => {
  const rel = path.relative(ROOT, filePath);
  const code = fs.readFileSync(filePath, 'utf8');
  return `/* === ${rel} === */\n${code}`;
});
const htmlTemplate = fs.readFileSync(path.join(SRC, 'template.html'), 'utf8');

const bundled = htmlTemplate
  .replace('{{INLINE_CSS}}', () => css)
  .replace('{{INLINE_JS}}', () => jsChunks.join('\n\n'));

// Sicherstellen, dass keine externen URLs (ausser W3C XML-Namespaces) oder unaufgeloesten Fonts eingebettet sind
const allowedNamespaces = new Set([
  'http://www.w3.org/2000/svg',
  'http://www.w3.org/1998/Math/MathML'
]);
const externalMatches = (bundled.match(/https?:\/\/[^\s"'<>\\)]+/g) || [])
  .filter(u => !allowedNamespaces.has(u));
if (externalMatches.length > 0) {
  console.error('FEHLER: Externe URLs im Bundle gefunden:', externalMatches);
  process.exit(1);
}
if (/url\(\s*['"]?fonts\//i.test(bundled) || /<script[^>]+src=/i.test(bundled) || /<link[^>]+href=/i.test(bundled)) {
  console.error('FEHLER: Externe Font-/Script-/Stylesheet-Referenz im Bundle gefunden!');
  process.exit(1);
}

const outIndex = path.join(ROOT, 'index.html');
const outNamed = path.join(ROOT, 'Betonopoly.html');
fs.writeFileSync(outIndex, bundled, 'utf8');
fs.writeFileSync(outNamed, bundled, 'utf8');

console.log(`Bundle erfolgreich erstellt (${jsOrder.length} Module):`);
console.log(` - ${outIndex} (${(Buffer.byteLength(bundled, 'utf8') / 1024).toFixed(1)} KB)`);
console.log(` - ${outNamed} (${(Buffer.byteLength(bundled, 'utf8') / 1024).toFixed(1)} KB)`);
console.log(`Externe Abhängigkeiten: 0 · eval/Function im App-Code: 0 (100 % offline & CSP-sicher)`);
