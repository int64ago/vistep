export const tau = 2 * Math.PI;
export const radians = (degrees: number) => (degrees * Math.PI) / 180;

export function opticalGap(gapWavelengths: number) {
  // s polarization, equal glass on either side, all materials lossless.
  const theta = radians(50);
  const tangential = 1.5 * Math.sin(theta);
  const alpha = Math.sqrt(1.5 ** 2 - tangential ** 2) * tau;
  const kappa = Math.sqrt(tangential ** 2 - 1) * tau;
  const factor = (alpha ** 2 + kappa ** 2) ** 2 / (4 * alpha ** 2 * kappa ** 2);
  const transmission = 1 / (1 + factor * Math.sinh(kappa * gapWavelengths) ** 2);
  const gapIntensity = (z: number) => {
    const distanceToExit = gapWavelengths - z;
    return (
      transmission *
      (Math.cosh(kappa * distanceToExit) ** 2 +
        ((alpha / kappa) * Math.sinh(kappa * distanceToExit)) ** 2)
    );
  };
  return { theta, transmission, reflection: 1 - transmission, gapIntensity };
}

export function besselJ(order: number, x: number) {
  let term = 1;
  for (let i = 1; i <= order; i++) term *= x / (2 * i);
  let sum = term;
  for (let k = 1; k <= 70; k++) {
    term *= (-x * x) / (4 * k * (order + k));
    sum += term;
    if (Math.abs(term) < 1e-14) break;
  }
  return sum;
}

export const firstAiryZero = 3.8317059702075125;
export function airyIntensity(u: number) {
  return u === 0 ? 1 : ((2 * besselJ(1, u)) / u) ** 2;
}

export function airyRadiusMm(apertureUm: number) {
  return (firstAiryZero * 0.00055 * 300) / (Math.PI * apertureUm * 0.001);
}

export function etalon(detuningFSR: number, mirrorPower: number) {
  const coefficient = (4 * mirrorPower) / (1 - mirrorPower) ** 2;
  return 1 / (1 + coefficient * Math.sin(Math.PI * detuningFSR) ** 2);
}

export function interferometer(phaseDegrees: number) {
  const halfPhase = radians(phaseDegrees) / 2;
  return { top: Math.cos(halfPhase) ** 2, bottom: Math.sin(halfPhase) ** 2 };
}

export function retarder(delayDegrees: number, phase: number) {
  const delay = radians(delayDegrees);
  return [Math.cos(phase) / Math.sqrt(2), Math.cos(phase - delay) / Math.sqrt(2)] as const;
}

export function circularReflector(angle: number) {
  const hit = [Math.cos(angle), Math.sin(angle)] as const;
  const direction = [-Math.cos(2 * angle), -Math.sin(2 * angle)] as const;
  const along = (t: number) => [hit[0] + direction[0] * t, hit[1] + direction[1] * t] as const;
  return { hit, direction, next: along(2 * Math.cos(angle)), envelope: along(Math.cos(angle) / 2) };
}

const crown = { C: 1.51432, d: 1.5168, F: 1.52238 };
const flint = { C: 1.61506, d: 1.62005, F: 1.63208 };

export function doublet(compensation: number) {
  const crownPower = 0.01;
  const dispersion = (g: typeof crown) => (g.F - g.C) / (g.d - 1);
  const flintPower = ((-crownPower * dispersion(crown)) / dispersion(flint)) * compensation;
  const f = (line: keyof typeof crown) =>
    1 /
    ((crownPower * (crown[line] - 1)) / (crown.d - 1) +
      (flintPower * (flint[line] - 1)) / (flint.d - 1));
  const red = f('C'),
    midpoint = f('d'),
    blue = f('F');
  return { red, midpoint, blue, separation: red - blue };
}

export const zoneCount = 12;
export function fresnelZones(focalRatio: number) {
  return Array.from({ length: zoneCount }, (_, i) => {
    const a = (i * Math.PI) / focalRatio;
    const b = ((i + 1) * Math.PI) / focalRatio;
    const open = i % 2 === 0;
    return {
      outerRadius: Math.sqrt((i + 1) / zoneCount),
      open,
      real: open ? (Math.sin(b) - Math.sin(a)) / 2 : 0,
      imaginary: open ? (Math.cos(a) - Math.cos(b)) / 2 : 0,
    };
  });
}

export const objectTerms = [
  { frequency: 1, amplitude: 0.24 },
  { frequency: 4, amplitude: 0.15 },
  { frequency: 8, amplitude: 0.08 },
];

export function coherentImage(x: number, cutoff: number) {
  const amplitude = objectTerms.reduce(
    (acc, { frequency, amplitude }) =>
      acc + (frequency <= cutoff ? amplitude * Math.cos(tau * frequency * x) : 0),
    0.52,
  );
  return amplitude ** 2;
}

export const coherenceCases = [
  { wavelengthUm: 0.55, wavenumberWidth: 0.026 },
  { wavelengthUm: 0.55, wavenumberWidth: 0.27 },
];

export function coherence(delayUm: number, mode: number) {
  const { wavelengthUm, wavenumberWidth } = coherenceCases[mode];
  const visibility = Math.exp(-((Math.PI * wavenumberWidth * delayUm) ** 2) / (4 * Math.log(2)));
  return { visibility, intensity: (1 + visibility * Math.cos((tau * delayUm) / wavelengthUm)) / 2 };
}
