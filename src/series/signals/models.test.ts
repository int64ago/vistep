import { describe, expect, it } from 'vitest';
import * as m from './models';

describe('signals and imaging specimens', () => {
  it('keeps a bin-centred sine in one DFT bin; a Hann taper trades distant leakage for width', () => {
    const integer = m.spectrum(6, false).bins;
    expect(integer[6]).toBeCloseTo(1, 10);
    expect(Math.max(...integer.filter((_, i) => i !== 6))).toBeLessThan(1e-10);
    const rect = m.spectrum(6.5, false).bins;
    const tapered = m.spectrum(6.5, true).bins;
    expect(rect[6]).toBeGreaterThan(0.5);
    expect(rect[7]).toBeGreaterThan(0.5);
    expect(tapered[15]).toBeLessThan(rect[15] / 10);
    expect(m.spectrum(6, true).bins[5]).toBeCloseTo(0.5, 8);
  });
  it('locates the ridge using windowed power; longer observation narrows a slowly varying tone', () => {
    const map = m.spectrogram(32);
    const peak = (col: number[]) => col.indexOf(Math.max(...col));
    expect(peak(map[0])).toBeCloseTo(4, 0);
    expect(peak(map.at(-1)!)).toBeCloseTo(17, 0);
    const width = (col: number[]) => col.filter((x) => x > Math.max(...col) / 2).length;
    expect(width(m.spectrogram(8)[20])).toBeGreaterThan(width(m.spectrogram(40)[20]));
  });
  it('resolves the injected echo at exactly 13 samples in spite of background ripple', () => {
    const s = m.correlation(13);
    expect(s.scores.indexOf(Math.max(...s.scores))).toBe(13);
    expect(s.score).toEqual(Math.max(...s.scores));
    expect(m.correlation(26).score).toBeLessThan(s.score / 2);
  });
  it('places odd-half-period notches and passes every frequency at zero delay', () => {
    expect(m.comb(2, 250).gain).toBeLessThan(1e-14);
    expect(m.comb(2, 750).gain).toBeLessThan(1e-14);
    expect(m.comb(2, 500).gain).toBeCloseTo(1, 12);
    expect(m.comb(0, 791).gain).toBe(1);
  });
  it('median removes isolated spikes before the known three-pixel stripe', () => {
    expect(m.medianRow(0).filtered).toEqual(m.medianRow(0).row);
    expect(m.medianRow(1).filtered[9]).toBe(0.24);
    expect(m.medianRow(1).filtered[18]).toBe(0.8);
    expect(m.medianRow(3).filtered[18]).toBe(0.24);
    expect(m.medianRow(3).filtered[43]).toBe(0.8);
  });
  it('equalizes by occupied cumulative ranks, handling constant images and the zero blend', () => {
    expect(m.equalize([35, 35, 80, 150], 1)).toEqual([0, 0, 128, 255]);
    expect(m.equalize([88, 88], 1)).toEqual([88, 88]);
    expect(m.equalize(m.landscape, 0)).toEqual(m.landscape);
  });
  it('finds the first maximum of a two-tone Otsu plateau and devalues empty splits', () => {
    const { best, scores } = m.otsu([30, 30, 180, 180]);
    expect(best).toBe(30);
    expect(scores[30]).toBe(5625);
    expect(scores[179]).toBe(scores[30]);
    expect(scores[0]).toBe(0);
    expect(scores[255]).toBe(0);
    const split = m.otsu(m.beadImage);
    expect(split.best).toBeGreaterThan(70);
    expect(split.best).toBeLessThan(160);
  });
  it('connects a corner chain while preserving the separate island and foreground support', () => {
    const four = m.components(false),
      eight = m.components(true);
    expect(four.count).toBe(4);
    expect(eight.count).toBe(2);
    expect(four.labels.map(Boolean)).toEqual(eight.labels.map(Boolean));
  });
  it('puts eight bright sites in every half-tone Bayer tile and reaches both endpoints', () => {
    const count = (t: number) =>
      m.list(16, (i) => +m.dotOn(i % 4, Math.floor(i / 4), t)).reduce((s, x) => s + x, 0);
    expect([0, 0.25, 0.5, 1].map(count)).toEqual([0, 4, 8, 16]);
    expect(m.dotOn(0, 0, 0.5)).toBe(m.dotOn(4, 4, 0.5));
  });
  it('preserves endpoints in source-over and keeps stacking order observable', () => {
    expect(m.sourceOver([120], [60], 0)).toEqual([60]);
    expect(m.sourceOver([120], [60], 1)).toEqual([120]);
    expect(m.sourceOver([120], m.sourceOver([60], [0], 0.5), 0.5)).toEqual([75]);
    expect(m.sourceOver([60], m.sourceOver([120], [0], 0.5), 0.5)).toEqual([60]);
  });
  it('distinguishes the half-light code from the code halfway between black and white', () => {
    expect(Math.round(255 * m.encodeSRGB(0.5))).toBe(188);
    expect(m.decodeSRGB(0.5)).toBeCloseTo(0.214041, 5);
    [0, 0.003, 0.004, 0.5, 1].forEach((x) =>
      expect(m.decodeSRGB(m.encodeSRGB(x))).toBeCloseTo(x, 10),
    );
  });
  it('recovers exact corner samples and four equal centre weights in bilinear sampling', () => {
    expect(m.bilinear(0, 0).value).toBe(0.08);
    expect(m.bilinear(1, 1).value).toBe(0.2);
    expect(m.bilinear(0.5, 0.5).weights).toEqual([0.25, 0.25, 0.25, 0.25]);
    expect(m.sum(m.bilinear(0.23, 0.81).weights)).toBeCloseTo(1, 14);
  });
  it('rotates Sobel response between axes, with a nonzero diagonal response in both', () => {
    expect(Math.max(...m.sobel(0).gy)).toBe(0);
    expect(Math.max(...m.sobel(0).gx)).toBeGreaterThan(0.7);
    expect(Math.max(...m.sobel(90).gx)).toBeLessThan(1e-12);
    expect(Math.max(...m.sobel(45).gx)).toBeGreaterThan(0.5);
    expect(Math.max(...m.sobel(45).gy)).toBeGreaterThan(0.5);
  });
  it('preserves a flat field and generates signed overshoot near a slope change', () => {
    const zero = m.unsharp(0),
      strong = m.unsharp(4);
    expect(zero.output).toEqual(zero.input);
    expect(strong.output[0]).toBe(strong.input[0]);
    expect(Math.max(...strong.output)).toBeGreaterThan(0.7);
    expect(Math.min(...strong.output)).toBeLessThan(0.27);
  });
  it('bounds endpoint-inclusive PCM rounding error by half a step', () => {
    for (const bits of [1, 3, 8]) {
      for (const v of [-1, -0.84, -0.1, 0, 0.4, 0.97, 1]) {
        expect(Math.abs(v - m.quantize(v, bits))).toBeLessThanOrEqual(1 / (2 ** bits - 1) + 1e-12);
      }
      expect(m.quantize(-1, bits)).toBe(-1);
      expect(m.quantize(1, bits)).toBe(1);
    }
  });
  it('passes below-threshold levels and compresses only excess decibels', () => {
    expect(m.compress(-24, 4)).toBe(-24);
    expect(m.compress(-18, 4)).toBe(-18);
    expect(m.compress(-6, 4)).toBe(-15);
    expect(m.compress(-6, 1)).toBe(-6);
  });
  it('tests every square-footprint site; a bridge exactly three pixels wide survives once', () => {
    expect(m.erode(0)).toEqual(m.pixels((x, y) => +m.ink(x, y)));
    expect(m.erode(1)[8 * 26 + 13]).toBe(1);
    expect(m.erode(2)[8 * 26 + 13]).toBe(0);
    expect(m.erode(3)[8 * 26 + 20]).toBe(1);
  });
});
