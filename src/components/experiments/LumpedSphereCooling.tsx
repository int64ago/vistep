import { createStudy, type Instrument } from '../../series/StudyPlayer';
import instruments from '../../series/thermal-next/instruments.json';
import { drawings } from '../../series/thermal-next/drawings';

export default createStudy(
  instruments['lumped-sphere-cooling'] as Instrument,
  drawings['lumped-sphere-cooling'],
);
