import { createStudy, type Instrument } from '../../series/StudyPlayer';
import instruments from '../../series/waves-next/instruments.json';
import { drawings } from '../../series/waves-next/drawings';

export default createStudy(
  instruments['diode-wave-limiter'] as Instrument,
  drawings['diode-wave-limiter'],
);
