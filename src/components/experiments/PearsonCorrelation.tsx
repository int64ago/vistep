import { createStudy, type Instrument } from '../../series/StudyPlayer';
import instruments from '../../series/chance/instruments.json';
import { drawings } from '../../series/chance/drawings';

export default createStudy(
  instruments['pearson-correlation'] as Instrument,
  drawings['pearson-correlation'],
);
