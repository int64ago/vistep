import { createStudy, type Instrument } from '../../series/StudyPlayer';
import instruments from '../../series/control/instruments.json';
import { drawings } from '../../series/control/drawings';

export default createStudy(
  instruments['trapezoidal-motion-profile'] as Instrument,
  drawings['trapezoidal-motion-profile'],
);
