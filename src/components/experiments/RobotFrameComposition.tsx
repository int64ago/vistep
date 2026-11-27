import { createStudy, type Instrument } from '../../series/StudyPlayer';
import instruments from '../../series/control/instruments.json';
import { drawings } from '../../series/control/drawings';

export default createStudy(
  instruments['robot-frame-composition'] as Instrument,
  drawings['robot-frame-composition'],
);
