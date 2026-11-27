export function counterflow(ntu: number, x: number) {
  const halfExchange = 30 * (1 - Math.exp(-2 * ntu * x));
  const totalExchange = (60 * ntu) / (1 + ntu);
  return {
    parallelHot: 80 - halfExchange,
    parallelCold: 20 + halfExchange,
    counterHot: 80 - totalExchange * x,
    counterCold: 20 + totalExchange * (1 - x),
  };
}

export function finTemperature(length: number, x: number) {
  const m = 18;
  const tipCorrection = Math.cosh(m * length);
  return {
    temperature: 20 + (60 * Math.cosh(m * (length - x))) / tipCorrection,
    fractionOfInfinite: Math.tanh(m * length),
  };
}

export function coolingSphere(radiusCm: number, time: number) {
  const radius = radiusCm / 100;
  const heatCapacityPerVolume = 2.42e6;
  const h = 60;
  const characteristicLength = radius / 3;
  const timeConstant = (heatCapacityPerVolume * characteristicLength) / h;
  return {
    timeConstant,
    temperature: 20 + 60 * Math.exp(-time / timeConstant),
    biot: (h * characteristicLength) / 170,
  };
}

// Abramowitz–Stegun 7.1.26, maximum absolute error about 1.5e-7.
export function erfc(x: number) {
  const t = 1 / (1 + 0.3275911 * Math.abs(x));
  const tail =
    t *
    (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))) *
    Math.exp(-x * x);
  if (x === 0) return 1;
  return x < 0 ? 2 - tail : tail;
}

export function contactTemperature(e: number) {
  const skinEffusivity = 1050;
  return (33 * skinEffusivity + 20 * e) / (skinEffusivity + e);
}

export function surfaceStep(
  initial: number,
  boundary: number,
  depth: number,
  diffusivity: number,
  time: number,
) {
  if (time <= 0) return depth === 0 ? boundary : initial;
  return initial + (boundary - initial) * erfc(depth / (2 * Math.sqrt(diffusivity * time)));
}

export function twoLayerWall(insulationMm: number) {
  const masonryResistance = 0.12 / 0.8;
  const insulationResistance = insulationMm / 1000 / 0.045;
  const flux = 40 / (masonryResistance + insulationResistance);
  return { flux, interfaceTemperature: 50 - flux * masonryResistance };
}

export function periodicGround(depth: number, phase: number) {
  const day = 86400;
  const diffusivity = 8e-7;
  const skinDepth = Math.sqrt((diffusivity * day) / Math.PI);
  const phaseDelay = depth / skinDepth;
  return {
    amplitude: 10 * Math.exp(-phaseDelay),
    lagHours: (phaseDelay * 24) / (2 * Math.PI),
    temperature: 20 + 10 * Math.exp(-phaseDelay) * Math.cos(phase - phaseDelay),
  };
}

export function heatedSlab(powerKwPerM3: number, fraction: number) {
  const halfThickness = 0.025;
  const conductivity = 0.65;
  const source = powerKwPerM3 * 1000;
  return {
    temperature: 25 + ((source * halfThickness ** 2) / (2 * conductivity)) * (1 - fraction ** 2),
    flux: source * halfThickness * fraction,
  };
}

export function radiationShields(shieldCount: number) {
  const count = Math.round(shieldCount);
  const hot = 480;
  const cold = 290;
  const stefanBoltzmann = 5.670374419e-8;
  const hotFourth = hot ** 4;
  const difference = hotFourth - cold ** 4;
  return {
    flux: (stefanBoltzmann * difference) / (count + 1),
    temperatures: Array.from(
      { length: count + 2 },
      (_, i) => (hotFourth - (difference * i) / (count + 1)) ** 0.25,
    ),
  };
}
