import { createStudy, type Instrument } from '../../series/StudyPlayer';
import instruments from '../../series/thermal-next/instruments.json';
import { drawings } from '../../series/thermal-next/drawings';

export default createStudy(
  instruments['poiseuille-radius'] as Instrument,
  drawings['poiseuille-radius'],
);
