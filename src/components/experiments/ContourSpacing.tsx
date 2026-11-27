import { createStudy, type Instrument } from '../../series/StudyPlayer';
import instruments from '../../series/observatory/instruments.json';
import { drawings } from '../../series/observatory/drawings';

export default createStudy(
  instruments['contour-spacing'] as Instrument,
  drawings['contour-spacing'],
);
