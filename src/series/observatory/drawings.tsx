import type { Drawing } from '../types';
import {
  transitScene,
  velocityScene,
  lensScene,
  retrogradeScene,
  lockedScene,
  trailsScene,
  solarScene,
  echoScene,
  pulsarScene,
} from './sky';
import {
  rootsScene,
  seafloorScene,
  glacierScene,
  rainShadowScene,
  strataScene,
  divideScene,
  contourScene,
  soilScene,
} from './land';

export const drawings: Record<string, Drawing> = {
  'exoplanet-transit': transitScene,
  'stellar-radial-velocity': velocityScene,
  'point-microlensing': lensScene,
  'apparent-retrograde': retrogradeScene,
  'synchronous-moon': lockedScene,
  'polar-star-trails': trailsScene,
  'solar-differential-rotation': solarScene,
  'dust-light-echo': echoScene,
  'pulsar-beam': pulsarScene,
  'mountain-roots': rootsScene,
  'magnetic-seafloor': seafloorScene,
  'glacier-mass-budget': glacierScene,
  'mountain-rain-shadow': rainShadowScene,
  'rock-crosscutting': strataScene,
  'watershed-divide': divideScene,
  'contour-spacing': contourScene,
  'soil-water-bucket': soilScene,
};
