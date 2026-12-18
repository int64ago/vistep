import { describe, expect, it } from 'vitest';
import {
  criticalFlow,
  drainingTank,
  gravity,
  jumpDepth,
  parallelPipes,
  piezometer,
  pipePoiseuille,
  pumpOperatingPoint,
  vaneMomentum,
} from './hydraulics';
import {
  contactTemperature,
  coolingSphere,
  counterflow,
  finTemperature,
  heatedSlab,
  periodicGround,
  radiationShields,
  surfaceStep,
  twoLayerWall,
} from './heat';
import {
  densityExchange,
  evaporatingDrop,
  hinderedSettling,
  impulsivePlate,
  jetMode,
  layeredDarcy,
  oscillatoryPlate,
  rotatingWater,
  shearDispersion,
  tracerConcentration,
} from './transport';

describe('water flow', () => {
  it('drains to the outlet level and halves jet speed at a quarter of the head', () => {
    const start = drainingTank(0);
    const halfway = drainingTank(start.emptyAt / 2);
    expect(halfway.head).toBeCloseTo(0.25);
    expect(halfway.velocity).toBeCloseTo(start.velocity / 2);
    expect(start.rangeAtDrop(0.25)).toBeCloseTo(1);
    expect(halfway.rangeAtDrop(0.25)).toBeCloseTo(0.5);
    expect(drainingTank(4).rangeAtDrop(0.25)).toBeLessThan(start.rangeAtDrop(0.25));
    expect(drainingTank(start.emptyAt + 1).rangeAtDrop(0.25)).toBe(0);
    expect(drainingTank(2 * start.emptyAt).head).toBe(0);
  });

  it('obeys no slip and radius-to-the-fourth volume flow', () => {
    expect(pipePoiseuille(3, 1).velocity).toBe(0);
    expect(pipePoiseuille(4).volumeRate / pipePoiseuille(2).volumeRate).toBeCloseTo(16);
    expect(pipePoiseuille(2).centerVelocity).toBeCloseTo(0.04);
  });

  it('reconciles a pressure drop with faster flow and an irreversible total-head drop', () => {
    const before = piezometer(2.5, 0.499);
    const after = piezometer(2.5, 0.5);
    expect(after.velocity).toBeGreaterThan(before.velocity);
    expect(after.totalHead).toBeLessThan(before.totalHead);
    expect(after.pressureHead + after.velocityHead).toBeCloseTo(after.totalHead);
    expect(piezometer(0, 1).pressureHead).toBe(1.25);
  });

  it('divides parallel flow in proportion to conductance', () => {
    const split = parallelPipes(0.5);
    expect(split.branchTwo).toBeCloseTo(1 / 17);
    expect(split.branchOne + split.branchTwo).toBe(1);
    expect(parallelPipes(1).branchOne).toBe(0.5);
  });

  it('solves the pump and system curves at the same flow', () => {
    const first = pumpOperatingPoint(0.1),
      second = pumpOperatingPoint(0.6);
    expect(first.pumpHead(first.flow)).toBeCloseTo(first.systemHead(first.flow));
    expect(second.flow).toBeLessThan(first.flow);
    expect(second.head).toBeGreaterThan(first.head);
  });

  it('reverses the momentum reaction on an ideal vane', () => {
    expect(vaneMomentum(0).forceX).toBe(0);
    expect(vaneMomentum(90).forceY).toBeCloseTo(-1.6);
    expect(vaneMomentum(180).forceX).toBeCloseTo(3.2);
    expect(vaneMomentum(180).forceY).toBeCloseTo(0);
  });

  it('conserves discharge and momentum flux across a jump while losing energy', () => {
    const {
      upstreamDepth: a,
      downstreamDepth: b,
      discharge: q,
      upstreamVelocity: u,
      downstreamVelocity: v,
      energyLoss,
    } = jumpDepth(2.6);
    expect(a * u).toBeCloseTo(b * v, 12);
    expect((a * a) / 2 + (q * q) / (gravity * a)).toBeCloseTo(
      (b * b) / 2 + (q * q) / (gravity * b),
      12,
    );
    expect(energyLoss).toBeCloseTo(a + (u * u) / (2 * gravity) - b - (v * v) / (2 * gravity), 12);
    expect(jumpDepth(1).energyLoss).toBe(0);
  });

  it('places the specific-energy minimum exactly at unit Froude number', () => {
    const m = criticalFlow(0.4);
    const h = m.criticalDepth;
    expect(m.speed / Math.sqrt(gravity * h)).toBeCloseTo(1);
    expect(m.energy(h)).toBeLessThan(m.energy(h * 0.9));
    expect(m.energy(h)).toBeLessThan(m.energy(h * 1.1));
  });
});

describe('heat transfer', () => {
  it('balances equal stream capacity rates and permits counterflow exit temperatures to cross', () => {
    const left = counterflow(2, 0),
      right = counterflow(2, 1);
    expect(left.counterCold).toBe(60);
    expect(right.counterHot).toBe(40);
    expect(left.counterHot - left.counterCold).toBe(right.counterHot - right.counterCold);
    expect(right.parallelCold).toBeLessThan(50);
    expect(counterflow(0, 1).counterHot).toBe(80);
  });

  it('keeps the fin base at its imposed temperature and approaches a limiting heat flow', () => {
    expect(finTemperature(0.1, 0).temperature).toBe(80);
    expect(finTemperature(0.1, 0.1).temperature).toBeGreaterThan(20);
    expect(finTemperature(0.2, 0).fractionOfInfinite).toBeGreaterThan(0.998);
    expect(finTemperature(0, 0).fractionOfInfinite).toBe(0);
  });

  it('cools equal spheres alike and doubles the cooling time at double radius', () => {
    const small = coolingSphere(1, 180),
      big = coolingSphere(2, 180);
    expect(big.timeConstant / small.timeConstant).toBeCloseTo(2);
    expect(big.temperature).toBeGreaterThan(small.temperature);
    expect(coolingSphere(3.25, 180).biot).toBeLessThan(0.1);
    expect(coolingSphere(2, 0).temperature).toBe(80);
  });

  it('joins the two contact profiles at one temperature bounded by the initial temperatures', () => {
    const junction = contactTemperature(1050);
    expect(junction).toBe(26.5);
    expect(surfaceStep(33, junction, 0, 1.3e-7, 0.3)).toBe(junction);
    expect(surfaceStep(20, junction, 0, 1.3e-7, 0.3)).toBe(junction);
    expect(surfaceStep(20, junction, 0.01, 1.3e-7, 0.3)).toBeCloseTo(20);
    expect(contactTemperature(16000)).toBeGreaterThan(20);
  });

  it('closes the heat budget across the two wall layers', () => {
    const withInsulation = twoLayerWall(45);
    expect((50 - withInsulation.interfaceTemperature) / 0.15).toBeCloseTo(withInsulation.flux);
    expect(withInsulation.interfaceTemperature - 10).toBeCloseTo(withInsulation.flux);
    expect(twoLayerWall(0).interfaceTemperature).toBeCloseTo(10);
  });

  it('attenuates and phase-delays the daily ground temperature', () => {
    const initial = periodicGround(0, 0);
    const deep = periodicGround(0.2, 0);
    expect(initial.temperature).toBe(30);
    expect(deep.amplitude).toBeLessThan(initial.amplitude);
    expect(deep.lagHours).toBeCloseTo(2 * periodicGround(0.1, 0).lagHours);
    expect(periodicGround(0.2, (deep.lagHours * Math.PI) / 12).temperature).toBeCloseTo(
      20 + deep.amplitude,
    );
  });

  it('sends all slab generation out of both outer faces', () => {
    const left = heatedSlab(140, -1),
      right = heatedSlab(140, 1);
    expect(left.temperature).toBe(25);
    expect(right.temperature).toBe(25);
    expect(heatedSlab(140, 0).flux).toBe(0);
    expect(right.flux - left.flux).toBe(140000 * 0.05);
  });

  it('makes all inter-shield net fluxes equal and halves the flux with one shield', () => {
    const bare = radiationShields(0),
      shielded = radiationShields(1);
    const [a, b, c] = shielded.temperatures;
    expect(a ** 4 - b ** 4).toBeCloseTo(b ** 4 - c ** 4, 3);
    expect(shielded.flux).toBeCloseTo(bare.flux / 2);
    expect(radiationShields(5).flux).toBeCloseTo(bare.flux / 6);
  });
});

describe('momentum and mass transport', () => {
  it('penetrates twice as far after four times the interval from startup', () => {
    expect(impulsivePlate(0, 0.01)).toBe(0);
    expect(impulsivePlate(5, 0)).toBe(1);
    expect(impulsivePlate(5, 0.02)).toBeCloseTo(impulsivePlate(20, 0.04), 10);
  });

  it('matches the oscillating wall and decreases penetration as frequency rises', () => {
    const low = oscillatoryPlate(0.25, Math.PI, 0);
    expect(low.speed).toBeCloseTo(-1);
    expect(oscillatoryPlate(1, Math.PI, 0).penetration).toBeCloseTo(low.penetration / 2);
    expect(oscillatoryPlate(0.25, 1, low.penetration).speed).toBeCloseTo(Math.exp(-1));
  });

  it('conserves liquid volume in the rotating bucket and quadruples rise with rotation rate', () => {
    expect(rotatingWater(0, 0).height).toBe(0.14);
    expect(rotatingWater(90, 0.16).rise).toBeCloseTo(4 * rotatingWater(45, 0.16).rise);
    const rings = Array.from({ length: 1000 }, (_, i) => 0.16 * Math.sqrt((i + 0.5) / 1000));
    expect(
      rings.reduce((sum, r) => sum + rotatingWater(125, r).height, 0) / rings.length,
    ).toBeCloseTo(0.14, 10);
  });

  it('transitions from Rayleigh growth to neutral response to capillary oscillation', () => {
    expect(jetMode(0.697).growth).toBeCloseTo(0.343, 3);
    expect(jetMode(1)).toEqual({ growth: 0, frequency: 0 });
    expect(jetMode(1.2).frequency).toBeGreaterThan(0);
  });

  it('recovers ordinary diffusion without shear and conserves the tracer mass', () => {
    expect(shearDispersion(0, 2).variance).toBe(shearDispersion(0, 2).referenceVariance);
    const m = shearDispersion(32, 2);
    expect(m.variance).toBeGreaterThan(m.referenceVariance);
    const variance = m.variance,
      width = 16 * Math.sqrt(variance);
    const mass = Array.from({ length: 1000 }, (_, i) => width * ((i + 0.5) / 1000 - 0.5)).reduce(
      (sum, x) => sum + (tracerConcentration(x, 0, variance) * width) / 1000,
      0,
    );
    expect(mass).toBeCloseTo(1, 8);
  });

  it('recovers isotropy for identical Darcy strata and cuts vertical flow in the barrier limit', () => {
    expect(layeredDarcy(1).horizontal).toBe(1);
    expect(layeredDarcy(1).vertical).toBe(1);
    expect(layeredDarcy(0).vertical).toBe(0);
    expect(layeredDarcy(0).horizontal).toBe(0.5);
  });

  it('does not exchange fluid at zero contrast and doubles front speed at fourfold contrast', () => {
    expect(densityExchange(0, 4).distance).toBe(0);
    expect(densityExchange(24, 4).distance).toBeCloseTo(2 * densityExchange(6, 4).distance);
  });

  it('recovers the isolated settling limit and slows a crowded suspension', () => {
    expect(hinderedSettling(0)).toBe(0.01);
    expect(hinderedSettling(20) / 0.01).toBeCloseTo(0.354, 2);
    expect(hinderedSettling(35)).toBeLessThan(hinderedSettling(20));
  });

  it('reduces squared droplet radius at a fixed rate and scales lifetime with initial area', () => {
    expect(evaporatingDrop(48, 0).lifetime / evaporatingDrop(24, 0).lifetime).toBe(4);
    expect(evaporatingDrop(48, 2).squareRadius).toBe(48 * 48 - 200);
    expect(evaporatingDrop(24, 9).radius).toBe(0);
  });
});
