import { createStudy, type Instrument } from '../../series/StudyPlayer';
import instruments from '../../series/algorithms-next/instruments.json';
import { drawings } from '../../series/algorithms-next/drawings';

export default createStudy(
  instruments['avl-tree-rotation'] as Instrument,
  drawings['avl-tree-rotation'],
);
