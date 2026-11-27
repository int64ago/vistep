import { createStudy, type Instrument } from '../../series/StudyPlayer';
import instruments from '../../series/waves-next/instruments.json';
import { drawings } from '../../series/waves-next/drawings';

export default createStudy(
  instruments['quarter-wave-retarder'] as Instrument,
  drawings['quarter-wave-retarder'],
);
