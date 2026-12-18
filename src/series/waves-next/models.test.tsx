import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import instruments from './instruments.json';
import { drawings } from './drawings';
import * as E from '../../models/waves-next/electric-models';
import * as O from '../../models/waves-next/optical-models';
import * as W from '../../models/waves-next/wave-models';

describe('ideal circuits', () => {
  it('satisfies current conservation at a loaded divider and recovers its open voltage', () => {
    expect(E.divider(10).output).toBeCloseTo(10 / 3);
    for (const load of [1, 5, 10, 100, 1e9]) {
      const { totalMa, referenceMa, loadMa } = E.divider(load);
      expect(totalMa).toBeCloseTo(referenceMa + loadMa, 12);
    }
    expect(E.divider(1e9).output).toBeCloseTo(5, 7);
  });

  it('transfers 10 mW at the matched resistor and zero into a short', () => {
    expect(E.transferPower(0).loadMw).toBe(0);
    const matched = E.transferPower(1);
    expect(matched.loadMw).toBe(10);
    expect(matched.internalMw).toBe(10);
    for (const ratio of [0.25, 0.7, 1.3, 4]) {
      expect(E.transferPower(ratio).loadMw).toBeLessThan(matched.loadMw);
    }
  });

  it('agrees with independent nodal elimination for every DAC word', () => {
    for (let code = 0; code < 16; code++) {
      const nodes = Array.from({ length: 4 }, (_, i) => {
        const neighbors = i === 0 || i === 3 ? 1 : 2;
        const termination = i === 3 ? 0.5 : 0;
        const drivenVolts = (code & (8 >> i)) === 0 ? 0 : 4;
        return { diagonal: neighbors + 0.5 + termination, source: drivenVolts / 2 };
      });
      // Eliminate the ground-terminated end toward the open output.
      for (let i = 3; i >= 1; i--) {
        nodes[i - 1].diagonal -= 1 / nodes[i].diagonal;
        nodes[i - 1].source += nodes[i].source / nodes[i].diagonal;
      }
      expect(E.ladder(code).output).toBeCloseTo(nodes[0].source / nodes[0].diagonal, 12);
    }
  });

  it('gives symmetric series-current amplitudes on reciprocal frequency ratios', () => {
    expect(E.seriesRlc(1).current).toBe(1);
    expect(E.seriesRlc(1).net).toBe(0);
    expect(E.seriesRlc(0.5).current).toBeCloseTo(E.seriesRlc(2).current, 12);
    expect(E.seriesRlc(0.5).phase).toBeCloseTo(-E.seriesRlc(2).phase, 12);
  });

  it('starts to drop voltage across the limiter resistor only when a diode conducts', () => {
    expect(E.clampWave(0.7, 0.7).resistorV).toBe(0);
    expect(E.clampWave(1, 0.7).resistorV).toBeCloseTo(0.3);
    expect(E.clampWave(-1, 0.7).output).toBe(-0.7);
  });

  it('keeps the short terminal at zero and gives no echo into a matched line', () => {
    for (const time of [0.8, 0.95, 1, 1.12]) {
      const { incident, reflected } = E.travelingPulse(1, time, E.lineReflection(0).voltage);
      expect(incident + reflected).toBeCloseTo(0, 12);
    }
    expect(E.lineReflection(50).power).toBe(0);
    expect(E.lineReflection(50).delivered).toBe(1);
  });

  it('recovers copper skin depth and inverse-square-root frequency scaling', () => {
    expect(E.skinDepth(1)).toBeCloseTo(2.09, 2);
    expect(E.skinField(E.skinDepth(100), 100)).toBeCloseTo(1 / Math.E, 12);
    expect(E.skinDepth(100) / E.skinDepth(400)).toBe(2);
  });

  it('keeps wanted differential amplitude fixed while CMRR attenuates a common signal', () => {
    const weak = E.differentialInput(0.24, 10);
    const strong = E.differentialInput(0.24, 30);
    expect((weak.positive + weak.negative) / 2).toBeCloseTo(weak.common, 12);
    expect(weak.positive - weak.negative).toBeCloseTo(strong.difference, 12);
    expect(weak.leakage / strong.leakage).toBeCloseTo(10, 12);
  });

  it('shows the common input before comparing the two differential outputs', () => {
    const at = (chapter: number, value: number) =>
      renderToStaticMarkup(
        <svg>
          {drawings['common-mode-rejection']({
            chapter,
            value,
            progress: 1,
            en: true,
            narrow: true,
          })}
        </svg>,
      );
    expect(at(0, 70)).toContain('Input mean');
    expect(at(0, 70)).toBe(at(0, 14));
    expect(at(1, 14)).toContain('Input-referred output');
    expect(at(2, 72)).toContain('Input-referred output');
  });

  it('matches coax boundary potentials and obtains constant rE across the dielectric', () => {
    expect(E.coaxialField(0.7, 5)).toEqual({ potential: 5, field: 0 });
    expect(E.coaxialField(6, 5)).toEqual({ potential: 0, field: 0 });
    expect(2 * E.coaxialField(2, 5).field).toBeCloseTo(3 * E.coaxialField(3, 5).field, 12);
  });

  it('places the TE₁₀ cutoff where both possible axial exponents vanish', () => {
    expect(E.rectangularGuide(1)).toEqual({ propagates: false, axialWavenumber: 0, decay: 0 });
    expect(E.rectangularGuide(0.8).decay).toBeCloseTo(0.6 * Math.PI, 12);
    expect(E.rectangularGuide(1.25).axialWavenumber).toBeCloseTo(0.75 * Math.PI, 12);
  });
});

describe('optical fields', () => {
  it('closes a symmetric evanescent gap with perfect transmission and conserves power', () => {
    expect(O.opticalGap(0).transmission).toBe(1);
    for (const gap of [0.01, 0.1, 0.3, 0.7, 1.4]) {
      const s = O.opticalGap(gap);
      expect(s.transmission + s.reflection).toBe(1);
      expect(s.gapIntensity(gap)).toBeCloseTo(s.transmission, 12);
      expect(O.opticalGap(2 * gap).transmission).toBeLessThan(s.transmission);
    }
  });

  it('places the circular-aperture minimum at the tabulated Bessel zero', () => {
    expect(O.airyIntensity(0)).toBe(1);
    expect(O.airyIntensity(O.firstAiryZero)).toBeLessThan(1e-15);
    expect(O.airyRadiusMm(100)).toBeCloseTo(2.0125, 3);
    expect(O.airyRadiusMm(100) / O.airyRadiusMm(200)).toBe(2);
  });

  it('narrows etalon transmission without moving or lowering the lossless maxima', () => {
    for (const r of [0.1, 0.7, 0.93]) {
      expect(O.etalon(0, r)).toBe(1);
      expect(O.etalon(1, r)).toBeCloseTo(1, 12);
    }
    expect(O.etalon(0.04, 0.93)).toBeLessThan(O.etalon(0.04, 0.7));
  });

  it('keeps total interferometer output fixed through a full phase turn', () => {
    expect(O.interferometer(0)).toEqual({ top: 1, bottom: 0 });
    expect(O.interferometer(180).bottom).toBe(1);
    for (const phase of [15, 48, 90, 112, 242, 359]) {
      const s = O.interferometer(phase);
      expect(s.top + s.bottom).toBeCloseTo(1, 12);
    }
  });

  it('keeps retarder vector length constant only in the circular examples', () => {
    const phases = [0, 0.19, 1.1, 2.5, 5.8];
    for (const phase of phases)
      expect(Math.hypot(...O.retarder(90, phase))).toBeCloseTo(Math.SQRT1_2, 12);
    expect(Math.hypot(...O.retarder(0, Math.PI / 2))).toBeCloseTo(0, 12);
  });

  it('constructs the coffee-cup caustic from specular rays, including the central cusp', () => {
    expect(O.circularReflector(0).envelope).toEqual([0.5, 0]);
    for (const theta of [0.09, 0.4, 0.9, 1.4]) {
      const s = O.circularReflector(theta);
      expect(Math.hypot(...s.hit)).toBeCloseTo(1, 12);
      expect(Math.hypot(...s.next)).toBeCloseTo(1, 12);
      expect(s.hit[0] * s.direction[0] + s.hit[1] * s.direction[1]).toBeCloseTo(
        -Math.cos(theta),
        12,
      );
    }
  });

  it('aligns two wavelengths at the doublet design point and reverses the signed focus gap beyond it', () => {
    expect(O.doublet(0).blue).toBeLessThan(O.doublet(0).red);
    expect(O.doublet(1).blue).toBeCloseTo(O.doublet(1).red, 12);
    expect(O.doublet(1).midpoint).not.toBeCloseTo(O.doublet(1).blue, 4);
    expect(O.doublet(1.2).blue).toBeGreaterThan(O.doublet(1.2).red);
  });

  it('aligns all six open zones at the paraxial design distance', () => {
    const aligned = O.fresnelZones(1).filter((z) => z.open);
    expect(aligned).toHaveLength(6);
    for (const z of aligned) {
      expect(z.real).toBeCloseTo(0, 12);
      expect(z.imaginary).toBeCloseTo(1, 12);
    }
    const offset = O.fresnelZones(1.45);
    expect(
      Math.hypot(
        offset.reduce((s, z) => s + z.real, 0),
        offset.reduce((s, z) => s + z.imaginary, 0),
      ),
    ).toBeLessThan(6);
  });

  it('maps the DC component alone to uniform light and transmits every input term above the cutoff', () => {
    expect(O.coherentImage(0.1, 0)).toBe(O.coherentImage(0.37, 0));
    expect(O.coherentImage(0, 10)).toBeCloseTo(0.99 ** 2, 12);
    expect(O.coherentImage(0, 4.5)).toBeCloseTo(0.91 ** 2, 12);
  });

  it('gives perfect central visibility and faster broad-spectrum loss', () => {
    expect(O.coherence(0, 0)).toEqual({ visibility: 1, intensity: 1 });
    expect(O.coherence(0, 1)).toEqual({ visibility: 1, intensity: 1 });
    expect(O.coherence(5, 1).visibility).toBeLessThan(O.coherence(5, 0).visibility);
    expect(O.coherence(-4, 1)).toEqual(O.coherence(4, 1));
  });
});

describe('wave and vibration models', () => {
  it('moves a Gaussian packet at its prescribed group speed and spreads only with curvature', () => {
    expect(W.dispersivePacket(0, 0, 0).width).toBe(0.9);
    expect(W.dispersivePacket(6, 4, 0).center).toBe(6);
    expect(W.dispersivePacket(6, 4, 0).envelope).toBe(1);
    expect(W.dispersivePacket(6, 4, 0.65).width).toBeGreaterThan(0.9);
  });

  it('keeps both branches separate and isolates the heavy and light masses at the zone boundary', () => {
    const center = W.diatomic(0),
      edge = W.diatomic(1);
    expect(center.low).toBeCloseTo(0, 7);
    expect(center.lowVector[0]).toBeCloseTo(center.lowVector[1], 12);
    expect(edge.lowVector[0]).toBeCloseTo(0, 12);
    expect(edge.highVector[1]).toBeCloseTo(0, 12);
    expect(edge.low).toBeLessThan(edge.high);
  });

  it('conserves energy as the initially still pendulum takes over', () => {
    const initial = W.coupled(0);
    const handoff = W.coupled(initial.transferTime);
    expect(initial.right).toBe(0);
    expect(initial.rightEnergy).toBe(0);
    expect(handoff.rightEnergy).toBeGreaterThan(handoff.leftEnergy);
    for (const time of [0, 1, 4.5, 12.1, 19, 26.2, 38]) {
      const s = W.coupled(time);
      expect(s.leftEnergy + s.rightEnergy + s.springEnergy).toBeCloseTo(0.59, 12);
    }
  });

  it('places exact nodes at the fixed rim and at the analytical internal ring and diameter', () => {
    for (let i = 0; i < W.drumModes.length; i++) {
      const mode = W.drumModes[i];
      expect(W.drumDisplacement(i, 1, 0.1)).toBeCloseTo(0, 8);
      if (mode.inner) expect(W.drumDisplacement(i, mode.inner / mode.root, 0)).toBeCloseTo(0, 8);
      if (mode.order)
        expect(W.drumDisplacement(i, 0.4, Math.PI / (2 * mode.order))).toBeCloseTo(0, 12);
    }
  });

  it('drops exactly 60 dB at RT60 and halves that time when absorption doubles', () => {
    const a = W.roomDecay(12, 0),
      b = W.roomDecay(24, 0);
    expect(a.rt60).toBeCloseTo(2.0125, 12);
    expect(a.rt60 / b.rt60).toBe(2);
    expect(W.roomDecay(24, b.rt60).decibels).toBe(-60);
  });
});

it('renders finite bilingual chapter states, both responsive views and model-derived covers for every wave study', () => {
  expect(Object.keys(instruments)).toHaveLength(25);
  expect(Object.keys(drawings).sort()).toEqual(Object.keys(instruments).sort());
  for (const [slug, instrument] of Object.entries(instruments)) {
    const render = drawings[slug];
    for (const narrow of [true, false]) {
      for (const en of [true, false]) {
        for (const [chapter, [from, to]] of instrument.stops.entries()) {
          for (const [value, progress] of [
            [from, 0],
            [to, 1],
            [instrument.min, 0.54],
            [instrument.max, 0.76],
          ]) {
            const markup = renderToStaticMarkup(
              <svg>{render({ value, chapter, progress, en, narrow })}</svg>,
            );
            expect(markup, slug).toMatch(/<(path|circle|rect|polyline|line)\b/);
            expect(markup, slug).not.toMatch(/NaN|Infinity|undefined/);
          }
        }
      }
    }
    expect(
      renderToStaticMarkup(
        <svg>
          {render({
            value: instrument.initial,
            chapter: 1,
            progress: 0.65,
            en: true,
            narrow: false,
            cover: true,
          })}
        </svg>,
      ),
      slug,
    ).not.toContain('<text');
  }
});
