import { hydraulicDrawings } from './hydraulic-drawings';

import { heatDrawings } from './heat-drawings';

import { transportDrawings } from './transport-drawings';

export const drawings = { ...hydraulicDrawings, ...heatDrawings, ...transportDrawings };
