import { describe, it, expect } from 'vitest';
import { printerDrive, printerMotion } from '../models/mechanisms';
import {
  previewDuration,
  printPattern,
  printPreview,
  printSelection,
  printStepTime,
} from './print-preview';

describe('home printer preview', () => {
  it('clamps seeks and holds the complete last step', () => {
    for (const t of [-1, 0, NaN])
      expect(printPreview(t)).toEqual({ progress: 0, step: 0, fraction: 0 });
    for (const t of [previewDuration, previewDuration + 1, Infinity])
      expect(printPreview(t)).toEqual({ progress: 6, step: 5, fraction: 1 });
  });
  it('tracks an actual printed dot through each contact on the machine', () => {
    const { drum, charge, developer, fuser } = printerDrive;
    const at = (step: number) =>
      printerMotion(printPreview(step * printStepTime).progress, printSelection);
    expect(printPattern[at(0).selectedRow][printSelection % 8]).toBe('1');
    expect(at(0).theta).toBeCloseTo(Math.atan2(charge.y - drum.y, charge.x - drum.x));
    expect(at(1).theta).toBeCloseTo(Math.PI / 2);
    expect(at(2).theta).toBeCloseTo(Math.atan2(developer.y - drum.y, developer.x - drum.x));
    expect(at(3).theta).toBeCloseTo(-Math.PI / 2);
    const x = (s: number) => at(s).paperX + (at(s).selectedRow - 3.5) * 0.18;
    expect(x(3)).toBeCloseTo(drum.x);
    expect(x(4)).toBeCloseTo(fuser.x);
    expect(x(5)).toBeGreaterThan(fuser.x);
    for (let i = 1; i <= 120; i++) {
      const s = i / 20;
      expect(x(s)).toBeGreaterThan(x(s - 0.05));
      expect(x(s) - x(0)).toBeCloseTo(-drum.radius * at(s).rotation, 8);
    }
  });
});
