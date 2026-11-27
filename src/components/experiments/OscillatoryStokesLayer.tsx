import { createStudy, type Instrument } from '../../series/StudyPlayer';
import instruments from '../../series/thermal-next/instruments.json';
import { drawings } from '../../series/thermal-next/drawings';

export default createStudy(
  instruments['oscillatory-stokes-layer'] as Instrument,
  drawings['oscillatory-stokes-layer'],
);
