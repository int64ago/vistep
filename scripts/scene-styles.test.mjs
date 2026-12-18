import { expect, it, vi } from 'vitest';
import { sceneStyles } from './scene-styles.mjs';

it('keeps a shared stylesheet in one scene module across different import paths', async () => {
  const plugin = sceneStyles();
  const sheet = '/site/src/styles/optics.css';
  const context = { resolve: vi.fn(async () => ({ id: sheet })) };
  const first = await plugin.resolveId.call(
    context,
    '../../styles/optics.css',
    '/site/src/components/experiments/CameraLens.tsx',
  );
  const second = await plugin.resolveId.call(
    context,
    '@/styles/optics.css',
    '/site/src/components/experiments/Aperture.tsx',
  );
  expect(first).toBeTruthy();
  expect(second).toBe(first);
  expect(plugin.load(first)).toContain(JSON.stringify(sheet + '?inline'));
  expect(plugin.load(sheet)).toBeUndefined();
});

it('leaves page styles, explicit CSS queries, CSS modules and lazy scripts to Vite', async () => {
  const plugin = sceneStyles();
  const player = '/site/src/series/StudyPlayer.tsx';
  const context = { resolve: vi.fn(async () => ({ id: '/site/src/series/studies.css' })) };
  for (const [source, importer] of [
    ['../styles/global.css', '/site/src/layouts/Base.astro'],
    ['../styles/brand-opening.css', '/site/src/components/BrandMorph.tsx'],
    ['./studies.css?inline', player],
    ['./local.module.css', player],
    ['./studies.css', undefined],
    ['./drawings', player],
  ]) {
    expect(await plugin.resolveId.call(context, source, importer)).toBeUndefined();
  }
  expect(context.resolve).not.toHaveBeenCalled();
  expect(await plugin.resolveId.call(context, './studies.css', player)).toBeTruthy();
  expect(context.resolve).toHaveBeenCalledOnce();
});
