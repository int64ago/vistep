import { createStudy, type Instrument } from '../../series/StudyPlayer';
import instruments from '../../series/mathematics-next/instruments.json';
import { drawings } from '../../series/mathematics-next/drawings';

export default createStudy(
  instruments['barycentric-coordinates'] as Instrument,
  drawings['barycentric-coordinates'],
);
