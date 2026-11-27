import { besselJ } from './optical-models';

export const phaseSpeed = 1;
export const groupSpeed = 1.5;

export function dispersivePacket(x: number, time: number, dispersion: number) {
  const width0 = 0.9;
  const center = groupSpeed * time;
  const dx = x - center;
  const a = width0 ** 2;
  const b = dispersion * time;
  const width = Math.hypot(a, b) / width0;
  const envelope = Math.sqrt(width0 / width) * Math.exp(-0.5 * (dx / width) ** 2);
  const chirp = 0.5 * ((dx ** 2 * b) / (a * a + b * b) - Math.atan2(b, a));
  return {
    envelope,
    value: envelope * Math.cos(5 * (x - phaseSpeed * time) + chirp),
    center,
    width,
  };
}

export function diatomic(q: number) {
  const light = 1,
    heavy = 2.5;
  const a = 2 / light,
    b = 2 / heavy;
  const coupling = (2 * Math.cos((q * Math.PI) / 2)) / Math.sqrt(light * heavy);
  const midpoint = (a + b) / 2;
  const split = Math.hypot((a - b) / 2, coupling);
  const angle = Math.atan2(2 * coupling, a - b) / 2;
  return {
    low: Math.sqrt(Math.max(0, midpoint - split)),
    high: Math.sqrt(midpoint + split),
    lowVector: [Math.sin(angle) / Math.sqrt(light), Math.cos(angle) / Math.sqrt(heavy)],
    highVector: [Math.cos(angle) / Math.sqrt(light), -Math.sin(angle) / Math.sqrt(heavy)],
  };
}

export function cellDisplacement(q: number, site: number, phase: number, mode: number) {
  const s = diatomic(q);
  return (
    (mode === 0 ? s.lowVector : s.highVector)[site % 2] * Math.cos((site * q * Math.PI) / 2 - phase)
  );
}

export function coupled(time: number) {
  const coupling = 0.18;
  const fast = Math.sqrt(1 + 2 * coupling);
  const symmetric = Math.cos(time);
  const anti = Math.cos(fast * time);
  const left = (symmetric + anti) / 2,
    right = (symmetric - anti) / 2;
  const vs = -Math.sin(time),
    va = -fast * Math.sin(fast * time);
  return {
    left,
    right,
    leftEnergy: (left ** 2 + ((vs + va) / 2) ** 2) / 2,
    rightEnergy: (right ** 2 + ((vs - va) / 2) ** 2) / 2,
    springEnergy: (coupling * (left - right) ** 2) / 2,
    transferTime: Math.PI / (fast - 1),
  };
}

export const drumModes = [
  { order: 0, root: 2.4048255577, inner: 0 },
  { order: 1, root: 3.8317059702, inner: 0 },
  { order: 2, root: 5.1356223018, inner: 0 },
  { order: 0, root: 5.5200781103, inner: 2.4048255577 },
  { order: 1, root: 7.0155866698, inner: 3.8317059702 },
];

export function drumDisplacement(mode: number, radius: number, angle: number) {
  const m = drumModes[mode];
  return besselJ(m.order, m.root * radius) * Math.cos(m.order * angle);
}

export function roomDecay(absorption: number, seconds: number) {
  const volume = 150;
  const rt60 = (0.161 * volume) / absorption;
  return { rt60, decibels: (-60 * seconds) / rt60 };
}
