/** Progress is measured in the six intervals of printerMotion. The last
 * interval follows the dot out of the fuser. All media use this clock. */
export const printSteps = [
  {
    name: ['充电', 'Charge'],
    caption: ['充电辊让鼓面均匀带电。', 'The roller charges the drum evenly.'],
  },
  {
    name: ['曝光', 'Expose'],
    caption: ['激光扫过，在鼓面写下一点电位差。', 'Light changes the charge at one spot.'],
  },
  {
    name: ['显影', 'Develop'],
    caption: ['墨粉吸附在刚才曝光的位置。', 'Toner settles on the exposed spot.'],
  },
  {
    name: ['转印', 'Transfer'],
    caption: ['电场把这一点墨粉从鼓面拉到纸上。', 'An electric field pulls the toner onto paper.'],
  },
  {
    name: ['定影', 'Fuse'],
    caption: ['热和压力让墨粉牢牢附着在纸上。', 'Heat and pressure bond toner to the paper.'],
  },
  {
    name: ['出纸', 'Exit'],
    caption: ['跟着橙色标记，找到纸上的那一点。', 'Find the orange dot on the finished print.'],
  },
] as const;
export const printStepTime = 4;
export const previewDuration = printStepTime * printSteps.length;
export const printPattern = [
  '01100110',
  '11111111',
  '11111111',
  '01111110',
  '00111100',
  '00011000',
  '00000000',
  '00000000',
];
export const printSelection = 11;
export function printPreview(time: number) {
  const progress =
    Math.max(0, Math.min(Number.isNaN(time) ? 0 : time, previewDuration)) / printStepTime;
  const step = Math.min(printSteps.length - 1, Math.floor(progress));
  return { progress, step, fraction: progress - step };
}
