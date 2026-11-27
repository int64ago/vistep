// Projected angles are in radians unless a returned field explicitly names degrees.
export const tau = Math.PI * 2;
const radians = (degrees: number) => (degrees * Math.PI) / 180;
const degrees = (rads: number) => (rads * 180) / Math.PI;
const unitClamp = (n: number) => Math.min(1, Math.max(-1, n));

/** Uniform stellar disk with radius 1. The planet centre traverses the diameter. */
export function transit(radius: number, offset: number) {
  const k = Math.max(0, Math.min(1, radius));
  const d = Math.abs(offset);
  if (!k || d >= 1 + k) return 1;
  if (d <= 1 - k) return 1 - k * k;
  const a = Math.acos(unitClamp((d * d + k * k - 1) / (2 * d * k)));
  const b = Math.acos(unitClamp((d * d + 1 - k * k) / (2 * d)));
  const area =
    k * k * a +
    b -
    0.5 * Math.sqrt(Math.max(0, (-d + k + 1) * (d + k - 1) * (d - k + 1) * (d + k + 1)));
  return 1 - area / Math.PI;
}

export function radialVelocity(inclination: number, turns: number) {
  const phase = tau * turns,
    i = radians(inclination);
  const velocity = 30 * Math.cos(phase) * Math.sin(i);
  return {
    x: Math.cos(phase),
    y: Math.sin(phase) * Math.cos(i),
    velocity,
    shiftPm: (500000 * velocity) / 299792458,
  };
}

export function lens(impact: number, along: number) {
  const u = Math.hypot(impact, along);
  const radical = Math.sqrt(u * u + 4);
  const amplification = (u * u + 2) / (u * radical);
  const positions = [(u + radical) / 2, -2 / (u + radical)];
  return {
    u,
    amplification,
    images: positions.map((r, index) => ({
      x: (r * along) / u,
      y: (r * impact) / u,
      gain: (amplification + (index === 0 ? 1 : -1)) / 2,
    })),
  };
}

export function sightline(radius: number, day: number) {
  const t = (tau * day) / 365.25;
  const p = t / radius ** 1.5;
  const earth = [Math.cos(t), Math.sin(t)];
  const outer = [radius * Math.cos(p), radius * Math.sin(p)];
  return { earth, outer, longitude: degrees(Math.atan2(outer[1] - earth[1], outer[0] - earth[0])) };
}

export function synchronousOrbit(spins: number, turns: number) {
  const orbit = tau * turns;
  const spot = Math.PI + orbit * spins;
  return {
    x: Math.cos(orbit),
    y: Math.sin(orbit),
    spotX: Math.cos(spot),
    spotY: Math.sin(spot),
    relativeDeg: degrees(orbit * (spins - 1)),
  };
}

export function trail(hours: number, radius: number) {
  const angle = (tau * hours) / 23.934;
  return { angle, length: angle * radius };
}

export function solarTracer(latitude: number, days: number) {
  const rate = 14.4 - 2.8 * Math.sin(radians(latitude)) ** 2;
  return { equator: 14.4 * days, tracer: rate * days, drift: (14.4 - rate) * days };
}

export function echo(sheetZ: number, delay: number) {
  const radius = Math.sqrt(delay * (delay + 2 * sheetZ));
  return {
    radius,
    scatteredLeg: Math.hypot(radius, sheetZ),
    excess: Math.hypot(radius, sheetZ) - sheetZ,
  };
}

export function pulse(view: number, rotation: number) {
  const i = radians(view),
    tilt = radians(45),
    phase = tau * rotation;
  const angle = Math.acos(
    unitClamp(Math.cos(i) * Math.cos(tilt) + Math.sin(i) * Math.sin(tilt) * Math.cos(phase)),
  );
  return { angle: degrees(angle), intensity: Math.exp(-0.5 * (angle / radians(8)) ** 2) };
}

export function isostasy(elevationKm: number) {
  const rootKm = (2700 * elevationKm) / (3300 - 2700);
  const crustKm = 30 + elevationKm + rootKm;
  const mantleKm = 40 - rootKm;
  return { rootKm, crustKm, mantleKm, columnMass: (2700 * crustKm + 3300 * mantleKm) * 1000 };
}

// Synthetic reversal times, in Myr after the beginning of crust production.
const reversalTimes = [0, 0.5, 1.3, 1.7, 2.8, 3.3, 4.4, 4.8, 5.5, 6];
export function seafloor(rate: number, age: number) {
  return reversalTimes.slice(0, -1).flatMap((start, i) => {
    if (start >= age) return [];
    const end = Math.min(age, reversalTimes[i + 1]);
    return [
      { inner: rate * (age - end), outer: rate * (age - start), normal: i % 2 === 0, start, end },
    ];
  });
}

export function glacier(equilibrium: number) {
  const bands = Array.from({ length: 9 }, (_, i) => {
    const height = 1900 + 150 * i;
    return { height, balance: (height - equilibrium) * 0.004 };
  });
  return { bands, mean: bands.reduce((s, b) => s + b.balance, 0) / bands.length };
}

export function mountainParcel(peak: number, fraction: number) {
  const height = peak * (1 - Math.abs(2 * fraction - 1));
  const cooling = (z: number) => 9.8 * Math.min(z, 1) + 6 * Math.max(0, z - 1);
  const temperature =
    fraction <= 0.5 ? 20 - cooling(height) : 20 - cooling(peak) + 9.8 * (peak - height);
  return {
    height,
    temperature,
    saturated: fraction <= 0.5 && height >= 1,
    endTemperature: 20 - cooling(peak) + 9.8 * peak,
  };
}

export function stratigraphy(earlierBeds: number, eventCount: number) {
  const earlier = Math.min(4, Math.max(1, Math.round(earlierBeds)));
  const intrusion = eventCount > earlier;
  return {
    beds: Math.min(4, Math.floor(eventCount) - (intrusion ? 1 : 0)),
    intrusion,
    cutBeds: intrusion ? earlier : 0,
  };
}

export function watershed(start: number) {
  let x = start,
    y = 0;
  const route = [{ x, y }];
  for (let step = 1; step <= 100; step++) {
    // RK4 for dx/dy = 4x(1−x²)/0.8; y = 0…1 downstream.
    const slope = (u: number) => 5 * u * (1 - u * u);
    const dy = 0.01,
      k1 = slope(x),
      k2 = slope(x + (dy * k1) / 2),
      k3 = slope(x + (dy * k2) / 2),
      k4 = slope(x + dy * k3);
    x += (dy * (k1 + 2 * k2 + 2 * k3 + k4)) / 6;
    y = step / 100;
    route.push({ x, y });
  }
  return route;
}

export function contours(angle: number) {
  const tangent = Math.tan(radians(angle));
  return {
    spacing: 20 / tangent,
    slices: Array.from({ length: 5 }, (_, i) => ({
      height: i * 20,
      radius: (100 - i * 20) / tangent,
    })),
  };
}

export function soil(rate: number, hours: number) {
  const rain = rate * hours,
    stored = Math.min(rain, 30 * hours, 20);
  return { rain, stored, runoff: rain - stored, empty: 20 - stored };
}
