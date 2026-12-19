import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { drainingTank, vaneMomentum } from '../../models/thermal-next/hydraulics';
import { exampleFrame, type Instrument } from '../StudyPlayer';
import { hydraulicDrawings } from './hydraulic-drawings';
import instruments from './instruments.json';

it('compares the initial jet with a quarter of the head, then an empty tank', () => {
  const instrument = instruments['torricelli-drain'] as Instrument;
  const [initial, quarter, empty] = instrument.stops.map((_, chapter) =>
    drainingTank(exampleFrame(instrument, chapter, false, true).value),
  );
  expect(initial.head).toBe(1);
  expect(quarter.head).toBeCloseTo(0.25, 3);
  expect(quarter.velocity).toBeCloseTo(initial.velocity / 2, 3);
  expect(empty.velocity).toBe(0);
});

it('holds a straight jet until the vane turns, then compares a right angle with reversal', () => {
  const instrument = instruments['jet-vane-momentum'] as Instrument;
  expect(instrument.stops[0]).toEqual([0, 0]);
  const [straight, turn, reverse] = instrument.stops.map((_, chapter) =>
    vaneMomentum(exampleFrame(instrument, chapter, false, true).value),
  );
  expect(straight.forceX).toBe(0);
  expect(turn.forceY).toBeLessThan(0);
  expect(reverse.forceX).toBeCloseTo(2 * turn.forceX);
});

it.each([0, 0.01, 179.99, 180])('avoids a rounded negative zero at %s degrees', (value) => {
  const svg = renderToStaticMarkup(
    <svg>
      {hydraulicDrawings['jet-vane-momentum']({
        value,
        chapter: 2,
        progress: 1,
        en: true,
        narrow: true,
      })}
    </svg>,
  );
  expect(svg).toContain('Fᵧ 0.00 N');
});

describe.each([true, false])('drain projection (narrow = %s)', (narrow) => {
  it('reserves zero readings for an empty tank even when the head is below display precision', () => {
    const readings = (value: number) =>
      renderToStaticMarkup(
        <svg>
          {hydraulicDrawings['torricelli-drain']({
            value,
            chapter: 2,
            progress: 1,
            en: true,
            narrow,
          })}
        </svg>,
      );
    const { emptyAt } = drainingTank(0);
    const flowing = readings(17.23);
    expect(flowing).toContain('Head · &lt; 0.01 m');
    expect(flowing).toContain('0.20 m/s');
    expect(readings(emptyAt - 0.01)).toContain('&lt; 0.01 m/s');
    const empty = readings(20);
    expect(empty).toContain('Head · 0.00 m');
    expect(empty).toContain('0.00 m/s');
  });

  it('shortens the visible jet as soon as the head falls, at a fixed drop and scale', () => {
    function jet(value: number) {
      const svg = renderToStaticMarkup(
        <svg>
          {hydraulicDrawings['torricelli-drain']({
            value,
            chapter: 0,
            progress: 1,
            en: false,
            narrow,
          })}
        </svg>,
      );
      const path = svg.match(/<path d="(M[\d.,L]+)"[^>]*stroke-linecap="round"/)?.[1];
      if (!path) return null;
      const points = path
        .slice(1)
        .split('L')
        .map((pair) => pair.split(',').map(Number));
      const [x, y] = points[0];
      const [endX, endY] = points.at(-1)!;
      expect(endX).toBeLessThan(narrow ? 360 : 600);
      return { range: endX - x, drop: endY - y };
    }
    const initial = jet(0)!;
    for (const t of [1, 4, 7, drainingTank(0).emptyAt / 2]) {
      const current = jet(t)!;
      expect(current.range).toBeLessThan(initial.range);
      expect(current.drop).toEqual(initial.drop);
      expect(current.range / initial.range).toBeCloseTo(
        drainingTank(t).velocity / drainingTank(0).velocity,
        3,
      );
    }
    expect(jet(20)).toBeNull();
  });
});
