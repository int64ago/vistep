import { erfc } from './heat';
import { gravity } from './hydraulics';

export function impulsivePlate(time: number, heightM: number) {
  if (time <= 0) return heightM === 0 ? 1 : 0;
  return erfc(heightM / (2 * Math.sqrt(0.0002 * time)));
}

export function oscillatoryPlate(frequency: number, phase: number, heightM: number) {
  const penetration = Math.sqrt(0.0002 / (Math.PI * frequency));
  const offset = heightM / penetration;
  return { penetration, speed: Math.exp(-offset) * Math.cos(phase - offset) };
}

export function rotatingWater(rpm: number, radiusM: number) {
  const angularSpeed = (rpm * Math.PI) / 30;
  const tankRadius = 0.16;
  const coefficient = angularSpeed ** 2 / (2 * gravity);
  return {
    height: 0.14 + coefficient * (radiusM ** 2 - tankRadius ** 2 / 2),
    rise: coefficient * tankRadius ** 2,
    inwardAcceleration: angularSpeed ** 2 * radiusM,
  };
}

export function jetMode(wavenumber: number) {
  const squareTerm = (wavenumber / 2) ** 2;
  let term0 = 1,
    term1 = wavenumber / 2;
  let bessel0 = term0,
    bessel1 = term1;
  for (let m = 1; m <= 10; m++) {
    term0 *= squareTerm / m ** 2;
    term1 *= squareTerm / (m * (m + 1));
    bessel0 += term0;
    bessel1 += term1;
  }
  const rateSquared = (wavenumber * (1 - wavenumber ** 2) * bessel1) / bessel0;
  return {
    growth: Math.sqrt(Math.max(0, rateSquared)),
    frequency: Math.sqrt(Math.max(0, -rateSquared)),
  };
}

export function shearDispersion(peclet: number, t: number) {
  const molecular = 0.007;
  const effective = molecular * (1 + peclet ** 2 / 48);
  return {
    effective,
    molecular,
    variance: 0.012 + 2 * effective * t,
    referenceVariance: 0.012 + 2 * molecular * t,
  };
}

export function tracerConcentration(x: number, center: number, variance: number) {
  return Math.exp(-((x - center) ** 2) / (2 * variance)) / Math.sqrt(2 * Math.PI * variance);
}

export function layeredDarcy(ratio: number) {
  return {
    horizontal: (1 + ratio) / 2,
    vertical: (2 * ratio) / (1 + ratio),
    tightHeadFraction: 1 / (1 + ratio),
  };
}

export function densityExchange(contrastPerMille: number, time: number) {
  const depth = 0.16;
  const reducedGravity = (gravity * contrastPerMille) / 1000;
  const speed = 0.5 * Math.sqrt(reducedGravity * depth);
  return { speed, distance: speed * time };
}

export function hinderedSettling(percent: number) {
  const fraction = percent / 100;
  return 0.01 * (1 - fraction) ** 4.65;
}

export function evaporatingDrop(radiusMicrometers: number, time: number) {
  const coefficient = 100;
  const squareRadius = Math.max(0, radiusMicrometers ** 2 - coefficient * time);
  return {
    radius: Math.sqrt(squareRadius),
    squareRadius,
    lifetime: radiusMicrometers ** 2 / coefficient,
  };
}
