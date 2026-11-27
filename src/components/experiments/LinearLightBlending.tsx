import { createStudy, type Instrument } from '../../series/StudyPlayer';
import instruments from '../../series/signals/instruments.json';
import { drawings } from '../../series/signals/drawings';

export default createStudy(
  instruments['linear-light-blending'] as Instrument,
  drawings['linear-light-blending'],
);
