import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { exampleFrame, type Instrument } from './StudyPlayer';
import type { Drawing, Frame } from './types';
import timeline from '../data/film-timeline.json';

const instruments = import.meta.glob<Record<string, Instrument>>('./*/instruments.json', {
  eager: true,
  import: 'default',
});
const drawings = import.meta.glob<Record<string, Drawing>>('./*/drawings.tsx', {
  eager: true,
  import: 'drawings',
});

for (const [path, group] of Object.entries(instruments)) {
  const art = drawings[path.replace('instruments.json', 'drawings.tsx')];
  describe(path, () => {
    it('uses the same instruments as the published drawings', () => {
      expect(Object.keys(group).sort()).toEqual(Object.keys(art).sort());
    });
    for (const [slug, scene] of Object.entries(group)) {
      it(slug + ' has distinct chapter examples and an adjustable complete model', () => {
        const chapters = timeline[slug as keyof typeof timeline].chapters;
        expect(chapters.length).toBe(scene.stops.length);
        if (scene.samples) expect(scene.samples.length).toBe(chapters.length);
        const onGrid = (value: number) => {
          expect(value).toBeGreaterThanOrEqual(scene.min);
          expect(value).toBeLessThanOrEqual(scene.max);
          const tick = (value - scene.min) / scene.step;
          expect(tick).toBeCloseTo(Math.round(tick), 7);
        };
        expect(scene.step).toBeGreaterThan(0);
        onGrid(scene.initial);
        onGrid(scene.max);
        for (const [from, to] of scene.stops) {
          onGrid(from);
          onGrid(to);
        }
        const render = (frame: Frame) => {
          const svg = renderToStaticMarkup(<svg>{art[slug](frame)}</svg>);
          expect(svg).not.toMatch(/NaN|Infinity|undefined/);
          return svg;
        };
        for (const en of [false, true])
          for (const narrow of [false, true]) {
            const examples = chapters.flatMap((_, index) => {
              if (scene.samples?.[index] === null) return [];
              const frame = exampleFrame(scene, index, en, narrow);
              expect(frame.progress).toBeGreaterThanOrEqual(0);
              expect(frame.progress).toBeLessThanOrEqual(1);
              onGrid(frame.value);
              return [render(frame)];
            });
            expect(examples.length).toBeGreaterThanOrEqual(2);
            expect(new Set(examples).size).toBe(examples.length);
            const manual = (value: number) =>
              render({ chapter: chapters.length - 1, progress: 1, value, en, narrow });
            expect(manual(scene.min)).not.toEqual(manual(scene.max));
          }
      });
    }
  });
}
