import { createStudy, type Instrument } from '../../series/StudyPlayer';
import instruments from '../../series/signals/instruments.json';
import { drawings } from '../../series/signals/drawings';

export default createStudy(
  instruments['ordered-dithering'] as Instrument,
  drawings['ordered-dithering'],
);
