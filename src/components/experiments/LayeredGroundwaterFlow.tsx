import { createStudy, type Instrument } from '../../series/StudyPlayer';
import instruments from '../../series/thermal-next/instruments.json';
import { drawings } from '../../series/thermal-next/drawings';

export default createStudy(
  instruments['layered-groundwater-flow'] as Instrument,
  drawings['layered-groundwater-flow'],
);
