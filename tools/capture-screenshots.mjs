// Optional: capture real homepage banners for every project into assets/shots/.
// Run once from the repo root (needs Node 18+):
//   npm i -D playwright && npx playwright install chromium
//   node tools/capture-screenshots.mjs
// Then commit the assets/shots folder. The site uses these local images first
// and falls back to live mShots screenshots for anything missing.
import { chromium } from 'playwright';
import { readFile, writeFile, mkdir } from 'node:fs/promises';

const src = await readFile(new URL('../script.js', import.meta.url), 'utf8');
const PROJECTS = JSON.parse(src.match(/const PROJECTS=(\[[\s\S]*?\]\]);/)[1]);
const slug = s => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const outDir = new URL('../assets/shots/', import.meta.url);
await mkdir(outDir, { recursive: true });

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 1600 }, deviceScaleFactor: 0.75 });
const manifest = {};
for (const [name, , url] of PROJECTS) {
  const file = `${slug(name)}.jpg`;
  const page = await ctx.newPage();
  try {
    await page.goto(url, { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
    await page.waitForTimeout(2500); // let sliders / fonts / lazy images settle
    await page.screenshot({ path: new URL(file, outDir).pathname, type: 'jpeg', quality: 72 });
    manifest[slug(name)] = `assets/shots/${file}`;
    console.log('✓', name);
  } catch (e) { console.log('✗', name, e.message); }
  await page.close();
}
await browser.close();
await writeFile(new URL('manifest.json', outDir), JSON.stringify(manifest, null, 2));
console.log(`Saved ${Object.keys(manifest).length}/${PROJECTS.length} screenshots + manifest.json`);
