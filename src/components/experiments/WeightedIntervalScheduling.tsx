import { createStudy, type Instrument } from '../../series/StudyPlayer';
import instruments from '../../series/algorithms-next/instruments.json';
import { drawings } from '../../series/algorithms-next/drawings';

export default createStudy(
  instruments['weighted-interval-scheduling'] as Instrument,
  drawings['weighted-interval-scheduling'],
);
