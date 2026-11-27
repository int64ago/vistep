// Ideal low-signal circuits and lossless guides. Resistances are in Ω unless noted.
export function divider(loadKohm: number) {
  const top = 10;
  const bottom = 10;
  const supply = 10;
  const shunt = (bottom * loadKohm) / (bottom + loadKohm);
  const output = (supply * shunt) / (top + shunt);
  return {
    output,
    totalMa: (supply - output) / top,
    referenceMa: output / bottom,
    loadMa: output / loadKohm,
  };
}

export function transferPower(loadRatio: number) {
  const sourceV = 2;
  const sourceOhm = 100;
  const current = sourceV / (sourceOhm * (1 + loadRatio));
  const loadV = current * sourceOhm * loadRatio;
  return {
    current,
    loadV,
    loadMw: current * loadV * 1000,
    internalMw: current * current * sourceOhm * 1000,
  };
}

export function ladder(code: number) {
  const bits = [8, 4, 2, 1].map((mask) => Number((Math.round(code) & mask) !== 0));
  const volts = bits.map((bit, i) => (bit * 4) / 2 ** (i + 1));
  return { bits, volts, output: volts.reduce((sum, voltage) => sum + voltage, 0) };
}

export function seriesRlc(frequencyRatio: number) {
  const quality = 2.5;
  const inductive = quality * frequencyRatio;
  const capacitive = quality / frequencyRatio;
  const net = inductive - capacitive;
  return {
    inductive,
    capacitive,
    net,
    current: 1 / Math.hypot(1, net),
    phase: Math.atan(net),
  };
}

export function clampWave(input: number, limit: number) {
  const output = Math.max(-limit, Math.min(limit, input));
  return { output, resistorV: input - output };
}

export function lineReflection(load: number, impedance = 50) {
  const voltage = (load - impedance) / (load + impedance);
  return { voltage, power: voltage ** 2, delivered: 1 - voltage ** 2 };
}

export function travelingPulse(x: number, time: number, gamma: number) {
  const pulse = (d: number) => (Math.abs(d) < 0.22 ? (1 + Math.cos((Math.PI * d) / 0.22)) / 2 : 0);
  return { incident: pulse(x - time), reflected: gamma * pulse(x + time - 2) };
}

export function skinDepth(frequencyKHz: number) {
  const copperConductivity = 5.8e7;
  const vacuumPermeability = 4e-7 * Math.PI;
  return 1000 / Math.sqrt(Math.PI * frequencyKHz * 1000 * vacuumPermeability * copperConductivity);
}

export function skinField(depthMm: number, frequencyKHz: number) {
  const depths = depthMm / skinDepth(frequencyKHz);
  return Math.exp(-depths);
}

export function differentialInput(phase: number, cmrrDb: number) {
  const common = 0.6 * Math.sin(phase * 3);
  const difference = 0.18 * Math.sin(phase);
  const leakage = common * 10 ** (-cmrrDb / 20);
  return {
    positive: common + difference / 2,
    negative: common - difference / 2,
    common,
    difference,
    leakage,
    output: difference + leakage,
  };
}

export function coaxialField(r: number, outerRadius: number) {
  const innerRadius = 1;
  const innerVoltage = 5;
  const logRatio = Math.log(outerRadius / innerRadius);
  if (r < innerRadius) return { potential: innerVoltage, field: 0 };
  if (r > outerRadius) return { potential: 0, field: 0 };
  return {
    potential: (innerVoltage * Math.log(outerRadius / r)) / logRatio,
    field: innerVoltage / (r * logRatio),
  };
}

export function rectangularGuide(frequencyRatio: number) {
  const longitudinal = frequencyRatio ** 2 - 1;
  return {
    propagates: longitudinal > 0,
    axialWavenumber: Math.PI * Math.sqrt(Math.max(0, longitudinal)),
    decay: Math.PI * Math.sqrt(Math.max(0, -longitudinal)),
  };
}
