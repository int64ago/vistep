import { createStudy, type Instrument } from '../../series/StudyPlayer';
import instruments from '../../series/geometry/instruments.json';
import { drawings } from '../../series/geometry/drawings';

export default createStudy(
  instruments['sierpinski-sieve'] as Instrument,
  drawings['sierpinski-sieve'],
);
