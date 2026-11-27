import { createStudy, type Instrument } from '../../series/StudyPlayer';
import instruments from '../../series/control/instruments.json';
import { drawings } from '../../series/control/drawings';

export default createStudy(
  instruments['redundant-arm-nullspace'] as Instrument,
  drawings['redundant-arm-nullspace'],
);
