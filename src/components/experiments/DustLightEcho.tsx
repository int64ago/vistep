import { createStudy, type Instrument } from '../../series/StudyPlayer';
import instruments from '../../series/observatory/instruments.json';
import { drawings } from '../../series/observatory/drawings';

export default createStudy(
  instruments['dust-light-echo'] as Instrument,
  drawings['dust-light-echo'],
);
