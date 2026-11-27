import { createStudy, type Instrument } from '../../series/StudyPlayer';
import instruments from '../../series/thermal-next/instruments.json';
import { drawings } from '../../series/thermal-next/drawings';

export default createStudy(
  instruments['pipe-taylor-dispersion'] as Instrument,
  drawings['pipe-taylor-dispersion'],
);
