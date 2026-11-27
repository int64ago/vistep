import { createStudy, type Instrument } from '../../series/StudyPlayer';
import instruments from '../../series/chance/instruments.json';
import { drawings } from '../../series/chance/drawings';

export default createStudy(
  instruments['residual-squares'] as Instrument,
  drawings['residual-squares'],
);
