import { createStudy, type Instrument } from '../../series/StudyPlayer';
import instruments from '../../series/mathematics-next/instruments.json';
import { drawings } from '../../series/mathematics-next/drawings';

export default createStudy(
  instruments['logistic-period-doubling'] as Instrument,
  drawings['logistic-period-doubling'],
);
