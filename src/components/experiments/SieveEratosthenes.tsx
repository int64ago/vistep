import { createStudy, type Instrument } from '../../series/StudyPlayer';
import instruments from '../../series/algorithms/instruments.json';
import { drawings } from '../../series/algorithms/drawings';

export default createStudy(
  instruments['sieve-eratosthenes'] as Instrument,
  drawings['sieve-eratosthenes'],
);
