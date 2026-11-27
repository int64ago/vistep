import { createStudy, type Instrument } from '../../series/StudyPlayer';
import instruments from '../../series/mathematics-next/instruments.json';
import { drawings } from '../../series/mathematics-next/drawings';

export default createStudy(
  instruments['continued-fraction-convergents'] as Instrument,
  drawings['continued-fraction-convergents'],
);
