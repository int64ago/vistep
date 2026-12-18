/** Exercise each StudyPlayer through its published bilingual routes. The general
 * browser smoke still covers the homepage, other engines and fault injection. */
import assert from 'node:assert/strict';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { REVIEW_VIEWPORTS } from './browser-review.mjs';
import { sourceFingerprint, startStaticPreview } from './browser-review-node.mjs';

const read = (file) => JSON.parse(readFileSync(file, 'utf8'));
const films = read('src/data/film-timeline.json');
const capture = process.argv.includes('--capture');
const directory = process.env.STUDY_BUILD ?? 'dist-preview';
const out = process.env.STUDY_OUTPUT ?? 'artifacts/browser-review/latest/studies';
const groups = readdirSync('src/series', { withFileTypes: true }).filter((d) => d.isDirectory());
const studies = groups.flatMap(({ name }) =>
  Object.entries(read('src/series/' + name + '/instruments.json')).map(([slug, scene]) => ({
    slug,
    scene,
    group: name,
  })),
);
const queue = studies.flatMap((entry) => ['zh', 'en'].map((locale) => ({ ...entry, locale })));
assert(queue.length && new Set(studies.map((s) => s.slug)).size === studies.length);
mkdirSync(out, { recursive: true });
const report = {
  owner: 'review-studies',
  source: sourceFingerprint(),
  startedAt: new Date(),
  directory,
  browser: null,
  viewports: REVIEW_VIEWPORTS,
  reducedMotion: true,
  completePlayback: false,
  listening: false,
  physicalDevice: false,
  status: 'not-run',
  cases: [],
};
const save = () => writeFileSync(out + '/report.json', JSON.stringify(report, null, 2));
save();

function inspect() {
  const svg = document.querySelector('.principle-drawing');
  const player = document.querySelector('.showcase');
  const transport = document.querySelector('.film-transport');
  const bounds = svg.getBoundingClientRect();
  const smallTargets = [...player.querySelectorAll('.film-transport button, input, select')]
    .filter((el) => {
      const box = el.getBoundingClientRect();
      return box.width < 43.9 || box.height < 43.9;
    })
    .map((el) => el.className || el.tagName);
  const cropped = [...svg.querySelectorAll('text')]
    .filter((el) => {
      const r = el.getBoundingClientRect();
      return (
        r.width &&
        (r.left < bounds.left - 1 ||
          r.right > bounds.right + 1 ||
          r.top < bounds.top - 1 ||
          r.bottom > bounds.bottom + 1)
      );
    })
    .map((el) => el.textContent);
  return {
    chapter: Number(player.dataset.chapter),
    seconds: Number(player.querySelector('.film-timeline input').value),
    viewportOverflow: document.documentElement.scrollWidth - innerWidth,
    playerHeight: Math.ceil(player.getBoundingClientRect().height),
    controlBottom: Math.ceil(transport.getBoundingClientRect().bottom + scrollY),
    drawable:
      bounds.width > 0 &&
      bounds.height > 0 &&
      svg.childElementCount > 0 &&
      !/NaN|Infinity/.test(svg.innerHTML),
    smallTargets,
    cropped,
  };
}

async function checkPage(page, origin, { slug, locale, scene }, result) {
  const film = films[slug];
  const url = origin + (locale === 'en' ? '/en' : '') + '/explore/' + slug + '/';
  await page.goto(url + '#t=0', { waitUntil: 'domcontentloaded' });
  const drawing = page.locator('.principle-drawing');
  await drawing.waitFor();
  assert(
    await drawing.evaluate((svg) => getComputedStyle(svg.parentElement).display === 'grid'),
    'study stylesheet missing',
  );
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await drawing.getAttribute('aria-label'), scene.label[locale === 'en' ? 1 : 0]);
  for (const viewport of REVIEW_VIEWPORTS) {
    const { width } = viewport;
    await page.setViewportSize(viewport);
    await page.waitForFunction(
      (phone) =>
        document.querySelector('.principle-drawing')?.viewBox.baseVal.width === (phone ? 360 : 600),
      width < 600,
    );
    for (const [chapter, item] of film.chapters.entries()) {
      const end = film.chapters[chapter + 1]?.at ?? film.duration;
      const time = Number((item.at + (end - item.at) * 0.62).toFixed(1));
      await page.goto(url + '#t=' + time, { waitUntil: 'commit' });
      await page.waitForFunction(
        (time) => Number(document.querySelector('.film-timeline input')?.value) === time,
        time,
      );
      const state = await page.evaluate(inspect);
      result.frames.push({ width, ...state });
      assert.equal(state.chapter, chapter, 'wrong seek chapter');
      assert(state.drawable, 'missing or invalid SVG');
      assert.deepEqual(state.cropped, [], 'clipped SVG labels');
      assert(state.controlBottom <= viewport.height, 'transport extends below first screen');
      assert(state.viewportOverflow <= 1, 'horizontal overflow');
      assert(state.playerHeight <= viewport.height, 'player taller than viewport');
      assert.deepEqual(state.smallTargets, [], 'control under 44px');
      if (capture && ((locale === 'zh' && width === 320) || (locale === 'en' && width === 1440))) {
        const path = slug + '-' + locale + '-' + width + '-' + chapter + '.png';
        await drawing.screenshot({ path: out + '/' + path, animations: 'disabled' });
        result.frames.at(-1).screenshot = path;
      }
    }
  }

  await page.setViewportSize(REVIEW_VIEWPORTS[0]);
  await page.waitForFunction(
    () => document.querySelector('.principle-drawing')?.viewBox.baseVal.width === 360,
  );
  await page.locator('.film-mode').click();
  const select = page.locator('.principle-settings select');
  const range = page.locator('.principle-input input');
  const output = page.locator('.principle-input output');
  const expected = film.chapters.map((_, i) => i).filter((i) => scene.samples?.[i] !== null);
  assert.equal(await select.locator('option:enabled').count(), expected.length);
  const checkValue = async () => {
    const value = Number(await range.inputValue());
    assert.equal(
      Number.parseFloat(await output.textContent()),
      value,
      'readout and slider disagree',
    );
    return value;
  };
  assert.equal(await checkValue(), scene.initial);
  const initial = await page.evaluate(inspect);
  result.explore = initial;
  assert(
    initial.viewportOverflow <= 1 && initial.drawable && !initial.smallTargets.length,
    'invalid exploration layout',
  );
  assert.deepEqual(initial.cropped, [], 'clipped exploration labels');
  const examples = new Set();
  for (const index of expected) {
    await select.selectOption(String(index));
    examples.add(await drawing.innerHTML());
    result.examples.push(await checkValue());
    const example = await page.evaluate(inspect);
    assert(example.drawable && !example.cropped.length, 'invalid chapter example');
  }
  assert.equal(examples.size, expected.length, 'duplicate chapter examples');
  await range.press('Home');
  assert.equal(await checkValue(), scene.min);
  const low = await drawing.innerHTML();
  const min = await page.evaluate(inspect);
  assert(min.drawable && !min.cropped.length, 'invalid minimum');
  await range.press('End');
  assert.equal(await checkValue(), scene.max);
  const max = await page.evaluate(inspect);
  assert(max.drawable && !max.cropped.length, 'invalid maximum');
  assert.equal(await select.inputValue(), '');
  assert(low !== (await drawing.innerHTML()), 'slider did not update the model');
}

let browser, server;
async function worker() {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  page.setDefaultTimeout(30000);
  await page.addInitScript(() => localStorage.setItem('vistep:narration', 'off'));
  let errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 300));
  });
  while (queue.length) {
    const job = queue.shift();
    const { slug, group, locale } = job;
    errors = [];
    const result = { slug, group, locale, status: 'not-run', frames: [], examples: [], errors };
    try {
      await checkPage(page, server.origin, job, result);
      assert(!errors.length, 'browser errors');
      result.status = 'passed';
    } catch (error) {
      result.status = 'failed';
      errors.push(error.message);
      await page
        .screenshot({ path: out + '/' + slug + '-' + locale + '-failure.png' })
        .catch(() => {});
      console.error(slug, locale, errors);
    }
    report.cases.push(result);
    if (report.cases.length % 20 === 0) {
      save();
      console.log('Reviewed ' + report.cases.length + ' study routes');
    }
  }
  await page.close();
}

try {
  server = await startStaticPreview(directory);
  browser = await chromium.launch({ headless: true });
  report.browser = browser.version();
  await Promise.all(Array.from({ length: 4 }, worker));
  report.cases.sort((a, b) => a.slug.localeCompare(b.slug) || a.locale.localeCompare(b.locale));
  const failed = report.cases.filter((r) => r.status !== 'passed');
  assert.equal(report.cases.length, studies.length * 2);
  assert.equal(failed.length, 0, 'failing study routes');
  report.status = 'passed';
} catch (error) {
  report.status = 'failed';
  throw error;
} finally {
  await browser?.close();
  await server?.close();
  report.finishedAt = new Date();
  save();
}
