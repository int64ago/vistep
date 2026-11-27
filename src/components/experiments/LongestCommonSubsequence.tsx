import { createStudy, type Instrument } from '../../series/StudyPlayer';
import instruments from '../../series/algorithms/instruments.json';
import { drawings } from '../../series/algorithms/drawings';

export default createStudy(
  instruments['longest-common-subsequence'] as Instrument,
  drawings['longest-common-subsequence'],
);
