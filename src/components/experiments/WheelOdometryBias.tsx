import { createStudy, type Instrument } from '../../series/StudyPlayer';
import instruments from '../../series/control/instruments.json';
import { drawings } from '../../series/control/drawings';

export default createStudy(
  instruments['wheel-odometry-bias'] as Instrument,
  drawings['wheel-odometry-bias'],
);
