import { expect, it } from 'vitest';
import { fitSocialTitle } from './social-title';

it('wraps wide title lines before they meet the illustration', () => {
  expect(fitSocialTitle('When a secant becomes a tangent').lines).toEqual([
    'When a secant',
    'becomes a tangent',
  ]);
  expect(fitSocialTitle('Why groundwater moves more easily along layers').lines).toEqual([
    'Why groundwater',
    'moves more easily',
    'along layers',
  ]);
});

it('reduces long titles to fit the four-line height while preserving the words', () => {
  const title =
    'A carefully measured comparison of groundwater and rainfall over different layers of sediment';
  const { lines, fontSize } = fitSocialTitle(title);
  expect(lines.join(' ')).toBe(title);
  expect(lines).toHaveLength(4);
  expect(fontSize).toBeLessThan(51);
});
