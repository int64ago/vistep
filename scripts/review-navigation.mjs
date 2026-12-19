/** Exercise the routes connecting the catalog, textbook and player on built pages. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { startStaticPreview } from './browser-review-node.mjs';

const build = 'dist-preview';
const topics = Object.keys(JSON.parse(readFileSync(build + '/catalog.json', 'utf8')));
const server = await startStaticPreview(build);
const viewport = { width: 320, height: 844 };

async function checkReading(browser, home, prefix) {
  const page = await browser.newPage({ viewport, javaScriptEnabled: false });
  try {
    await page.goto(server.origin + home);
    await page.locator('#topic-index summary').click();
    const links = page.locator('#topic-index a');
    await links.first().waitFor();
    const hrefs = await links.evaluateAll((rows) => rows.map((row) => row.getAttribute('href')));
    assert.deepEqual(hrefs.sort(), topics.map((slug) => prefix + '/explore/' + slug + '/').sort());
    await page.goto(server.origin + prefix + '/explore/printer/');
    assert.equal(await page.locator('.lab-loading').isVisible(), false);
    await page.locator('.lesson-transcript summary').click();
    await page.locator('.lesson-transcript p').first().waitFor();
  } finally {
    await page.close();
  }
}

async function checkPlayback(browser, home, prefix) {
  const page = await browser.newPage({ viewport, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => localStorage.setItem('vistep:narration', 'off'));
  try {
    // Withhold the full-text index. The local directory must still work.
    let online = false;
    await page.route('**/catalog.json', (route) => (online ? route.continue() : route.abort()));
    await page.goto(server.origin + home);
    await page.locator('.home-object[data-view="section"]').waitFor();
    for (const [index, button] of (await page.locator('.print-steps button').all()).entries()) {
      await button.click();
      assert.equal(await page.locator('.home-object').getAttribute('data-step'), String(index));
    }
    assert.equal(await page.locator('.home-object').getAttribute('data-step'), '5');
    await page.locator('#scene-search').fill('printer');
    await page.locator('.discovery-fallback button').waitFor();
    await page.locator('a.discovery-card[data-slug="printer"]').waitFor();
    online = true;
    await page.locator('.discovery-fallback button').click();
    await page.locator('.discovery-grid[aria-busy="false"]').waitFor();
    assert.equal(await page.locator('.discovery-fallback').isVisible(), false);
    await page.locator('#scene-search').fill('torricelli');
    await page.locator('a.discovery-card[data-slug="torricelli-drain"]').click();
    await page.locator('.principle-drawing').waitFor();
    const quick = page.locator('.film-quick-control');
    const bounds = await quick.boundingBox();
    assert(bounds && bounds.height >= 44 && bounds.width >= 44);
    assert(bounds.y + bounds.height <= (await page.locator('#experiment').boundingBox()).y);
    await quick.click();
    await page.locator('.showcase[data-playing="true"]').waitFor();
    await quick.click();
    await page.locator('.showcase[data-playing="false"]').waitFor();
    await page.locator('.lesson-transcript summary').click();
    const second = page.locator('.lesson-transcript a').nth(1);
    for (let i = 0; i < 2; i++) {
      await second.click();
      await page.locator('.lesson-transcript [data-cue="1"][aria-current="step"]').waitFor();
      assert.equal(await page.evaluate(() => document.activeElement.id), 'experiment');
      assert.equal(new URL(page.url()).hash, await second.getAttribute('href'));
      await page.locator('.film-timeline input').press('End');
      await page.locator('.showcase[data-chapter="2"]').waitFor();
    }
    // This lesson starts at a nonzero offset in a shared recording.
    const textbook = prefix + '/teaching/pep-high-school-physics/';
    await page.goto(server.origin + textbook);
    await page.locator('#teaching-search').fill('２２');
    const lesson = page.locator('a.teaching-experiment-row[href$="/required-1-tape-speed/"]');
    await lesson.click();
    const slider = page.locator('.film-timeline input');
    const start = Number(await slider.getAttribute('min'));
    const end = Number(await slider.getAttribute('max'));
    assert(start > 0 && end > start);
    const schema = await page.locator('script[type="application/ld+json"]').textContent();
    const resource = JSON.parse(schema)['@graph'].find(
      (node) => node['@type'] === 'LearningResource',
    );
    assert.equal(resource.timeRequired, 'PT' + (end - start) + 'S');
    await page.locator('.lesson-transcript summary').click();
    const cues = await page.locator('.lesson-transcript a').all();
    assert.equal(cues.length, resource.hasPart.length);
    await cues.at(-1).click();
    const at = Number(new URL(resource.hasPart.at(-1).url).hash.slice(3));
    await page.locator('.language-switch').click();
    await page.waitForFunction(
      (t) => Number(document.querySelector('.film-timeline input')?.value) === t,
      at,
    );
    assert.equal(await page.locator('.showcase').getAttribute('data-playing'), 'false');
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}

let browser;
try {
  browser = await chromium.launch({ args: ['--disable-webgl'] });
  for (const [home, prefix] of [
    ['/zh/', ''],
    ['/en/', '/en'],
  ]) {
    await checkReading(browser, home, prefix);
    await checkPlayback(browser, home, prefix);
    console.log('Navigation checks passed', home);
  }
} finally {
  await browser?.close();
  await server.close();
}
