import { createStudy, type Instrument } from '../../series/StudyPlayer';
import instruments from '../../series/chance/instruments.json';
import { drawings } from '../../series/chance/drawings';

export default createStudy(
  instruments['bootstrap-means'] as Instrument,
  drawings['bootstrap-means'],
);
