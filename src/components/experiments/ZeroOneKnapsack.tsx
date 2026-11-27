import { createStudy, type Instrument } from '../../series/StudyPlayer';
import instruments from '../../series/algorithms-next/instruments.json';
import { drawings } from '../../series/algorithms-next/drawings';

export default createStudy(
  instruments['zero-one-knapsack'] as Instrument,
  drawings['zero-one-knapsack'],
);
