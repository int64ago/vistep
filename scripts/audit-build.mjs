import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { resolve, join, basename } from 'node:path';

const directory = resolve(process.argv[2] || 'dist');
const preview = process.argv.includes('--preview');
const origin = 'https://vistep.ai';
const narration = JSON.parse(
  readFileSync(new URL('../src/data/narration.json', import.meta.url), 'utf8'),
);
const headers = readFileSync(join(directory, '_headers'), 'utf8');
assert.equal(
  /X-Robots-Tag:.*noindex/i.test(headers),
  preview,
  'Wrong indexing policy for deployment target',
);
const robots = readFileSync(join(directory, 'robots.txt'), 'utf8');
assert(!/Disallow:\s*\//.test(robots), 'Crawlers must be able to read indexing directives');
assert.equal(robots.includes(`Sitemap: ${origin}/sitemap-index.xml`), !preview);
const index = readFileSync(join(directory, 'sitemap-index.xml'), 'utf8');
assert(index.includes('<sitemapindex'), 'Sitemap index is not XML');
const locs = (xml) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
const maps = locs(index);
assert(maps.length > 0, 'Missing sitemap files');
const urls = maps.flatMap((map) => {
  const url = new URL(map);
  assert.equal(url.origin, origin);
  const xml = readFileSync(join(directory, url.pathname), 'utf8');
  assert(xml.includes('<urlset'), 'Child sitemap is not XML');
  return locs(xml);
});
assert.equal(new Set(urls).size, urls.length, 'Duplicate sitemap URLs');
const files = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? files(join(dir, entry.name)) : [join(dir, entry.name)],
  );
const pages = files(directory).filter((file) => basename(file) === 'index.html');
assert.equal(pages.length, urls.length, 'Sitemap omits or invents pages');
function attr(tag, name) {
  return tag.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1];
}
// The grouped directory's data-order defines the shared browsing order.
const catalog = JSON.parse(readFileSync(join(directory, 'catalog.json'), 'utf8'));
const slugs = Object.keys(catalog).sort();
assert.deepEqual(slugs, Object.keys(narration).sort(), 'Search index topics');
for (const slug of slugs) {
  const fields = catalog[slug];
  assert(
    Array.isArray(fields) &&
      fields.length === 2 &&
      fields.every((field) => typeof field === 'string' && field.trim()),
    `Missing keywords or full text: ${slug}`,
  );
}
let browseOrder;
function checkCatalog(html, path) {
  const prefix = path === '/zh/' ? '/explore/' : '/en/explore/';
  const contents = html.match(
    /<details\b(?=[^>]*\sid="topic-index")[^>]*>([\s\S]*?)<\/details>/,
  )?.[1];
  assert(contents, `Missing static topic directory: ${path}`);
  const links = contents.match(/<a\b[^>]*>/g) || [];
  const order = (link) => Number(attr(link, 'data-order'));
  const ordered = links
    .sort((a, b) => order(a) - order(b))
    .map((link, i) => {
      const href = attr(link, 'href');
      const slug = href?.split('/').at(-2);
      assert.equal(attr(link, 'data-order'), String(i), `Topic order: ${path} ${href}`);
      assert(
        href === `${prefix}${slug}/` && Object.hasOwn(catalog, slug),
        `Topic link: ${path} ${href}`,
      );
      const title = attr(link, 'title')
        ?.replaceAll('&#39;', "'")
        .replaceAll('&quot;', '"')
        .replaceAll('&amp;', '&');
      assert(title && catalog[slug][1].includes(title), `Indexed title: ${path} ${href}`);
      return slug;
    });
  assert.deepEqual([...ordered].sort(), slugs, `Incomplete or duplicate topic links: ${path}`);
  browseOrder ??= ordered;
  assert.deepEqual(ordered, browseOrder, `Different topic order: ${path}`);
  const cards = (html.match(/<a\b[^>]*>/g) || []).filter((tag) =>
    attr(tag, 'class')?.split(/\s+/).includes('discovery-card'),
  );
  assert.deepEqual(
    cards.map((tag) => attr(tag, 'href')),
    ordered.slice(0, 12).map((slug) => `${prefix}${slug}/`),
    `Expected only the first batch of cards: ${path}`,
  );
}
// Check the emitted HTML, since a dynamic scene import alone does not guarantee
// that Astro kept its CSS out of every other page. Count uncompressed bytes.
const stylesheetSizes = new Map();
let maxLinks = 0,
  maxInline = 0,
  maxTotal = 0;
function checkStyles(html, links, entry) {
  const sheets = links.filter((tag) => attr(tag, 'rel') === 'stylesheet');
  let inline = 0;
  for (const [, content] of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g))
    inline += Buffer.byteLength(content);
  let total = inline;
  for (const tag of sheets) {
    const href = attr(tag, 'href');
    assert(href?.startsWith('/'), `Expected a local stylesheet: ${entry} ${href}`);
    if (!stylesheetSizes.has(href))
      stylesheetSizes.set(href, statSync(join(directory, new URL(href, origin).pathname)).size);
    total += stylesheetSizes.get(href);
  }
  // Allow headroom above the shared base, page and teaching stylesheets.
  assert(sheets.length <= 6, `Too many stylesheets (${sheets.length}): ${entry}`);
  assert(inline <= 16 * 1024, `Too much inline CSS (${inline} bytes): ${entry}`);
  assert(total <= 300 * 1024, `Too much eager CSS (${total} bytes): ${entry}`);
  maxLinks = Math.max(maxLinks, sheets.length);
  maxInline = Math.max(maxInline, inline);
  maxTotal = Math.max(maxTotal, total);
}
function checkInternalLinks(html, entry) {
  for (const match of html.matchAll(/(?:href|src)="(\/[^"?#]*)(?:[?#][^"]*)?"/g)) {
    const path = decodeURI(match[1]);
    assert(
      existsSync(join(directory, path)) || existsSync(join(directory, path, 'index.html')),
      `Broken asset/link ${path} in ${entry}`,
    );
  }
}
for (const entry of urls) {
  const url = new URL(entry);
  assert.equal(url.origin, origin);
  assert(url.pathname.endsWith('/'));
  assert(!url.pathname.includes('404'));
  const html = readFileSync(join(directory, url.pathname, 'index.html'), 'utf8');
  if (['/', '/en/', '/zh/'].includes(url.pathname)) checkCatalog(html, url.pathname);
  const links = html.match(/<link\b[^>]*>/g) || [];
  checkStyles(html, links, entry);
  assert.equal(
    attr(links.find((tag) => attr(tag, 'rel') === 'canonical') || '', 'href'),
    entry,
    `Canonical: ${entry}`,
  );
  const description = (html.match(/<meta\b[^>]*>/g) || []).find(
    (tag) => attr(tag, 'name') === 'description',
  );
  assert((attr(description || '', 'content') || '').length > 15, `Description: ${entry}`);
  assert(
    html.includes(
      `<html lang="${url.pathname === '/' || url.pathname.startsWith('/en/') ? 'en' : 'zh-CN'}"`,
    ),
    `Language: ${entry}`,
  );
  for (const language of ['zh-CN', 'en', 'x-default']) {
    const alternate = attr(links.find((tag) => attr(tag, 'hreflang') === language) || '', 'href');
    assert(urls.includes(alternate), `Broken ${language} alternate: ${entry}`);
  }
  checkInternalLinks(html, entry);
  const metas = html.match(/<meta\b[^>]*>/g) || [];
  const meta = (name) =>
    attr(
      metas.find((tag) => attr(tag, 'property') === name || attr(tag, 'name') === name) || '',
      'content',
    );
  assert.equal(meta('twitter:card'), 'summary_large_image');
  const image = new URL(meta('og:image'));
  assert.equal(image.origin, origin);
  const png = readFileSync(join(directory, image.pathname));
  assert.equal(png.subarray(1, 4).toString(), 'PNG');
  assert.equal(png.readUInt32BE(16), 1200);
  assert.equal(png.readUInt32BE(20), 630);
  const json = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];
  assert(json, `Structured data: ${entry}`);
  const graph = JSON.parse(json)['@graph'];
  assert(graph.some((n) => n['@type'] === 'WebSite'));
  if (url.pathname.includes('/explore/')) {
    const resource = graph.find((n) => n['@type'] === 'LearningResource');
    assert(resource, `LearningResource: ${entry}`);
    const slug = url.pathname.split('/').filter(Boolean).at(-1);
    const locale = url.pathname.startsWith('/en/') ? 'en' : 'zh';
    const cues = narration[slug]?.cues;
    assert(
      cues?.length && cues.every((cue) => cue[locale].trim().length > 30),
      `Narration chapters: ${entry}`,
    );
    assert.equal(
      resource.audio.transcript,
      cues.map((cue) => cue[locale]).join('\n\n'),
      `Complete recorded transcript: ${entry}`,
    );
    assert(existsSync(join(directory, new URL(resource.audio.contentUrl).pathname)));
    const transcript = html.match(
      /<details\b(?=[^>]*\bclass="[^"]*\blesson-transcript\b[^"]*")[^>]*>([\s\S]*?)<\/details>/,
    )?.[1];
    assert(transcript, `Missing chapter transcript: ${entry}`);
    // Astro may add scoped-style attributes to both li and a. Compare the
    // actual chapter targets inside the transcript, independent of attribute order.
    const chapterTargets = [
      ...transcript.matchAll(/<li\b[^>]*>\s*<a\b[^>]*\bhref="(#t=[^"]+)"/g),
    ].map((match) => match[1]);
    assert.deepEqual(
      chapterTargets,
      resource.hasPart.map((part) => new URL(part.url).hash),
      `Chapter transcript: ${entry}`,
    );
  }
  assert(!/TODO|PLACEHOLDER/.test(html), `Unfinished content in ${entry}`);
}
assert(existsSync(join(directory, '404.html')), 'Missing static 404');
checkInternalLinks(readFileSync(join(directory, '404.html'), 'utf8'), '404.html');
console.log(
  `Page CSS maxima: ${maxLinks} linked sheets, ${maxInline} inline bytes, ${maxTotal} eager bytes.`,
);
console.log(
  `Build audit passed: ${urls.length} canonical bilingual pages, internal links/assets, sitemap, 404 and ${preview ? 'preview noindex' : 'production indexing'} policy.`,
);
