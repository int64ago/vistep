import { Resvg } from '@resvg/resvg-js';
import { resolve } from 'node:path';

const font = {
  fontFiles: ['Manrope.ttf', 'ManropeGreek.ttf', 'NotoArrow.ttf', 'NotoScientific.ttf'].map(
    (name) => resolve('scripts/assets', name),
  ),
  loadSystemFonts: false,
  defaultFontFamily: 'Manrope',
};

const titleColumn = 500;
const letterSpacing = -2;

function fittedWidth(text: string, fontSize: number) {
  const escaped = text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const bounds = new Resvg(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><text x="0" y="200" font-family="Manrope" font-size="${fontSize}" letter-spacing="${letterSpacing}">${escaped}</text></svg>`,
    { font },
  ).getBBox();
  return bounds ? bounds.x + bounds.width : 0;
}

export function fitSocialTitle(title: string) {
  const words = title.trim().split(/\s+/);
  let fontSize = 51;
  for (;;) {
    const lines: string[] = [];
    let line = '';
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (line && fittedWidth(candidate, fontSize) > titleColumn) {
        lines.push(line);
        line = word;
      } else {
        line = candidate;
      }
    }
    if (line) lines.push(line);
    if (lines.length <= 4 && lines.every((item) => fittedWidth(item, fontSize) <= titleColumn))
      return { lines, fontSize, letterSpacing };
    fontSize *= 0.9;
  }
}
