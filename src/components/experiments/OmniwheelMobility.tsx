import { createStudy, type Instrument } from '../../series/StudyPlayer';
import instruments from '../../series/control/instruments.json';
import { drawings } from '../../series/control/drawings';

export default createStudy(
  instruments['omniwheel-mobility'] as Instrument,
  drawings['omniwheel-mobility'],
);
