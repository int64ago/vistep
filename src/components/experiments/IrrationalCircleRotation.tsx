import { createStudy, type Instrument } from '../../series/StudyPlayer';
import instruments from '../../series/mathematics-next/instruments.json';
import { drawings } from '../../series/mathematics-next/drawings';

export default createStudy(
  instruments['irrational-circle-rotation'] as Instrument,
  drawings['irrational-circle-rotation'],
);
