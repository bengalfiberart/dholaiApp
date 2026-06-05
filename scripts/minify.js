// Build script: minifies the three panel HTML files into ../dist/
// Usage: npm run build  (from backend/)
// Source files remain untouched — output goes to project-root/dist/

const fs   = require('fs');
const path = require('path');
const { minify } = require('html-minifier-terser');

const ROOT = path.resolve(__dirname, '..', '..');           // project root
const OUT  = path.join(ROOT, 'dist');
const FILES = ['dholai-customer.html', 'dholai-admin.html', 'dholai-staff.html'];

const OPTS = {
  collapseWhitespace: true,
  conservativeCollapse: true,
  removeComments: true,
  removeRedundantAttributes: true,
  removeScriptTypeAttributes: true,
  removeStyleLinkTypeAttributes: true,
  minifyCSS: true,
  minifyJS: { compress: { drop_console: false }, mangle: true },
  keepClosingSlash: false,
  decodeEntities: true
};

// Static assets copied as-is (no minification) — required at runtime
const STATIC_ASSETS = ['sw.js', 'logo.png', 'invoice-logo.png'];

(async () => {
  if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });
  // Copy static assets first
  for (const name of STATIC_ASSETS) {
    const src = path.join(ROOT, name);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, path.join(OUT, name));
      console.log(`· copied ${name}`);
    }
  }
  let totalIn = 0, totalOut = 0;
  for (const name of FILES) {
    const src = path.join(ROOT, name);
    if (!fs.existsSync(src)) { console.warn('skip (not found):', name); continue; }
    const raw = fs.readFileSync(src, 'utf8');
    const out = await minify(raw, OPTS);
    fs.writeFileSync(path.join(OUT, name), out, 'utf8');
    const inKB  = (raw.length / 1024).toFixed(1);
    const outKB = (out.length / 1024).toFixed(1);
    const pct   = (100 * (1 - out.length / raw.length)).toFixed(1);
    console.log(`✓ ${name.padEnd(22)} ${inKB.padStart(7)} KB → ${outKB.padStart(6)} KB  (-${pct}%)`);
    totalIn  += raw.length;
    totalOut += out.length;
  }
  const totalPct = (100 * (1 - totalOut / totalIn)).toFixed(1);
  console.log(`\nTotal: ${(totalIn/1024).toFixed(1)} KB → ${(totalOut/1024).toFixed(1)} KB  (-${totalPct}%)`);
  console.log(`Output: ${OUT}`);
})().catch(e => { console.error('Build failed:', e); process.exit(1); });
