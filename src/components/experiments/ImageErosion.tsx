import { createStudy, type Instrument } from '../../series/StudyPlayer';
import instruments from '../../series/signals/instruments.json';
import { drawings } from '../../series/signals/drawings';

export default createStudy(instruments['image-erosion'] as Instrument, drawings['image-erosion']);
