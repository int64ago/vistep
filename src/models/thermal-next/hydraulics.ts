export const gravity = 9.81;

export function drainingTank(time: number, initialHead = 1, areaRatio = 0.025) {
  const rootHead = Math.max(0, Math.sqrt(initialHead) - areaRatio * Math.sqrt(gravity / 2) * time);
  const velocity = Math.sqrt(2 * gravity) * rootHead;
  return {
    head: rootHead ** 2,
    velocity,
    // A horizontal jet falls through the same distance in the same flight time.
    rangeAtDrop: (drop: number) => velocity * Math.sqrt((2 * drop) / gravity),
    emptyAt: Math.sqrt((2 * initialHead) / gravity) / areaRatio,
  };
}

export function pipePoiseuille(radiusMm: number, radialFraction = 0) {
  const radius = radiusMm / 1000;
  const pressureGradient = 400;
  const viscosity = 0.01;
  const centerVelocity = (pressureGradient * radius ** 2) / (4 * viscosity);
  return {
    centerVelocity,
    velocity: centerVelocity * (1 - radialFraction ** 2),
    volumeRate: (Math.PI * radius ** 2 * centerVelocity) / 2,
  };
}

export function piezometer(dischargeLps: number, x: number) {
  const diameters = [0.05, 0.035];
  const length = Math.min(1, Math.max(0, x));
  const side = length < 0.5 ? 0 : 1;
  const area = (Math.PI * diameters[side] ** 2) / 4;
  const velocity = dischargeLps / 1000 / area;
  const velocityHead = velocity ** 2 / (2 * gravity);
  const dischargeRatio = (dischargeLps / 2.5) ** 2;
  const frictionLoss =
    dischargeRatio * (0.1 * Math.min(length, 0.5) + 0.22 * Math.max(0, length - 0.5));
  const totalHead = 1.25 - frictionLoss - (side ? 0.09 * dischargeRatio : 0);
  return { velocity, velocityHead, totalHead, pressureHead: totalHead - velocityHead };
}

export function parallelPipes(ratio: number) {
  const relativeConductance = ratio ** 4;
  return {
    branchOne: 1 / (1 + relativeConductance),
    branchTwo: relativeConductance / (1 + relativeConductance),
    relativeConductance,
  };
}

export function pumpOperatingPoint(resistance: number) {
  const staticHead = 2;
  const shutoffHead = 7;
  const pumpCoefficient = 0.27;
  const flow = Math.sqrt((shutoffHead - staticHead) / (resistance + pumpCoefficient));
  return {
    flow,
    head: staticHead + resistance * flow ** 2,
    pumpHead: (q: number) => shutoffHead - pumpCoefficient * q ** 2,
    systemHead: (q: number) => staticHead + resistance * q ** 2,
  };
}

export function vaneMomentum(angleDeg: number) {
  const angle = (angleDeg * Math.PI) / 180;
  const massRate = 0.8;
  const speed = 2;
  const outY = angleDeg === 180 ? 0 : speed * Math.sin(angle);
  return {
    angle,
    speed,
    outX: speed * Math.cos(angle),
    outY,
    forceX: massRate * speed * (1 - Math.cos(angle)),
    forceY: -massRate * outY,
  };
}

export function jumpDepth(froude: number, upstreamDepth = 0.14) {
  const depthRatio = (Math.sqrt(1 + 8 * froude ** 2) - 1) / 2;
  const discharge = froude * upstreamDepth * Math.sqrt(gravity * upstreamDepth);
  const downstreamDepth = upstreamDepth * depthRatio;
  return {
    upstreamDepth,
    downstreamDepth,
    discharge,
    upstreamVelocity: discharge / upstreamDepth,
    downstreamVelocity: discharge / downstreamDepth,
    energyLoss: (downstreamDepth - upstreamDepth) ** 3 / (4 * downstreamDepth * upstreamDepth),
  };
}

export function criticalFlow(width: number, discharge = 0.28) {
  const perWidth = discharge / width;
  const criticalDepth = Math.cbrt(perWidth ** 2 / gravity);
  return {
    criticalDepth,
    speed: perWidth / criticalDepth,
    energy: (depth: number) => depth + perWidth ** 2 / (2 * gravity * depth ** 2),
  };
}
