import type { Drawing } from '../types';
import {
  alignment,
  countingTrace,
  fenwickQuery,
  insertionTrace,
  integer,
  kmpTrace,
  radixTrace,
  rangePrefix,
  segmentQuery,
  trieQuery,
} from './sequences';
import {
  circle,
  equation,
  gold,
  green,
  index,
  ink,
  label,
  leaf,
  light,
  line,
  muted,
  ochre,
  pale,
  paper,
  pill,
  plum,
  red,
  row,
  screen,
  stage,
  type,
} from './graphics';

export const insertion: Drawing = (f) => {
  const { w, h, margin } = screen(f),
    n = integer(f.value, 1, 6),
    a = [1, 2, 3, 4, 5, 6];
  a.splice(0, n, ...a.slice(0, n).reverse());
  const all = insertionTrace(a),
    s = all[index(all.length, stage(f, 0.2))],
    cell = (w - 2 * margin) / 6,
    y = h * 0.48;
  return (
    <>
      {line(margin, y + 30, w - margin, y + 30)}
      {s.cards.map((card, i) => {
        const up = card.id === s.active,
          x = margin + i * cell + 2,
          top = y - card.value * 6 - (up ? 19 : 0),
          bottom = y + 24 - (up ? 19 : 0);
        return (
          <g key={card.id}>
            {pill(
              x,
              top,
              cell - 5,
              bottom - top,
              up ? gold : i < s.boundary ? leaf : paper,
              up ? ochre : pale,
            )}
            {type(x + (cell - 5) / 2, bottom - 15, card.value, { size: 24 })}
          </g>
        );
      })}
      {line(margin + 2, y + 40, margin + cell * s.boundary - 3, y + 40, green, 5)}
      {equation(f, label(f, '相邻交换 ', 'Exchanges  ') + s.moves)}
    </>
  );
};

export const counting: Drawing = (f) => {
  const { w, h, margin } = screen(f),
    n = integer(f.value, 0, 4),
    a = [3, 1, 0, 3, 1];
  for (let i = 0; i < n; i++) a.splice(i * 2, 0, 2);
  const frames = countingTrace(a, 4),
    split = a.length / (frames.length - 1);
  const t =
    f.chapter === 0 ? split * f.progress : f.chapter === 1 ? split + (1 - split) * f.progress : 1;
  const s = frames[index(frames.length, t)],
    width = w - margin * 2,
    cw = width / 4,
    base = h * 0.62;
  return (
    <>
      {row(a, margin, 25, width, (i) =>
        i === s.read - 1 && !s.sorted.length ? gold : i < s.read ? light : paper,
      )}
      {s.counts.map((c, i) => {
        const x = margin + cw * (i + 0.5),
          bar = Math.min(cw * 0.56, 60);
        return (
          <g key={i}>
            {pill(x - bar / 2, base - 88, bar, 88, paper, pale)}
            {Array.from({ length: c }, (_, k) => (
              <g key={k}>
                {pill(
                  x - bar / 2 + 3,
                  base - (k + 1) * 20,
                  bar - 6,
                  17,
                  i === s.bucket ? gold : leaf,
                )}
              </g>
            ))}
            {type(x, base + 16, i, { color: muted })}
          </g>
        );
      })}
      {s.sorted.length > 0
        ? row(s.sorted, margin, h - 65, width / sortedScale(a.length, s.sorted.length), () => leaf)
        : line(margin, h - 44, w - margin, h - 44, pale, 2, '4 6')}
    </>
  );
};
function sortedScale(total: number, filled: number) {
  return total / filled;
}

export const radix: Drawing = (f) => {
  const { w, h, margin } = screen(f),
    a = [7, 2, 3, integer(f.value, 0, 8), 1],
    all = radixTrace(a),
    pass = a.length + 2;
  const idx =
    f.chapter === 0
      ? index(pass, f.progress)
      : f.chapter === 1
        ? pass + index(pass, f.progress)
        : all.length - 1;
  const s = all[idx],
    width = w - 2 * margin,
    col = width / 3,
    base = h - 65,
    tern = (v: number) => v.toString(3).padStart(2, '0');
  return (
    <>
      {row(
        s.order.map(tern),
        margin,
        27,
        width,
        (i) => (s.collected ? leaf : i === s.read - 1 ? gold : paper),
        { height: 42, textSize: 23 },
      )}
      {s.buckets.map((bucket, i) => {
        const x = margin + i * col + 3,
          slot = col - 6;
        return (
          <g key={i}>
            {pill(x, base - 137, slot, 137, '#ebeee4', pale, 9)}
            {bucket.map((key, k) => (
              <g key={k}>
                {pill(x + 7, base - 27 * (k + 1) - 4, slot - 14, 24, paper)}
                {type(x + slot / 2, base - 27 * (k + 1) + 9, tern(key), { size: 19 })}
              </g>
            ))}
            {type(x + slot / 2, base + 21, s.digit === 0 ? '·' + i : i + '·', { color: ochre })}
          </g>
        );
      })}
    </>
  );
};

const numbers = [3, 1, 4, 2, 6, 2, 5, 1];
export const prefix: Drawing = (f) => {
  const { w, h, margin } = screen(f),
    s = rangePrefix(numbers, 2, integer(f.value, 2, 8)),
    cw = (w - 2 * margin) / 8;
  const shown = f.chapter === 0 ? Math.round(f.progress * 8) : 8;
  const y = h * 0.48,
    mark = (i: number) => margin + i * cw;
  return (
    <>
      {numbers.map((n, i) => (
        <g key={i}>
          {pill(
            mark(i) + 2,
            y,
            cw - 4,
            44,
            f.chapter > 0 && i >= 2 && i < s.end ? leaf : paper,
            pale,
          )}
          {type(mark(i) + cw / 2, y + 23, n)}
        </g>
      ))}
      {s.prefix.map(
        (sum, i) =>
          i <= shown && (
            <g key={i}>
              {line(mark(i), y - 12, mark(i), y - 3, muted)}
              {type(mark(i), y - 31, sum, {
                size: 19,
                color: f.chapter > 0 && (i === 2 || i === s.end) ? green : muted,
              })}
            </g>
          ),
      )}
      {f.chapter > 0 && (
        <>
          {line(mark(2), y + 57, mark(s.end), y + 57, green, 4)}
          {circle(mark(2), y + 57, 4, green)}
          {circle(mark(s.end), y + 57, 4, green)}
          {equation(f, s.prefix[s.end] + ' − ' + s.prefix[2] + ' = ' + s.sum)}
        </>
      )}
    </>
  );
};

export const fenwick: Drawing = (f) => {
  const { w, h, margin } = screen(f),
    end = integer(f.value, 1, 8),
    s = fenwickQuery(numbers, end),
    cw = (w - margin * 2) / 8;
  const count =
    f.chapter === 0
      ? 0
      : f.chapter === 1
        ? Math.min(s.visited.length, Math.floor(f.progress * (s.visited.length + 1)))
        : s.visited.length;
  const chosen = s.visited.slice(0, count),
    base = h - 87,
    levelH = f.narrow ? 34 : 42;
  return (
    <>
      {s.blocks.map((b, i) => {
        const level = Math.log2(b.end - b.start),
          bottom = base - level * levelH,
          x = margin + b.start * cw + 2,
          width = (b.end - b.start) * cw - 4;
        const picked = chosen.some((c) => c.end === b.end);
        return (
          <g key={i}>
            {pill(x, bottom - 31, width, 31, picked ? leaf : paper, picked ? green : pale)}
            {type(x + width / 2, bottom - 15, b.value, { size: 19 })}
          </g>
        );
      })}
      {numbers.map((_, i) => (
        <g key={i}>{type(margin + (i + 0.5) * cw, base + 20, i + 1, { size: 19, color: muted })}</g>
      ))}
      {equation(
        f,
        count
          ? chosen.map((b) => b.value).join(' + ') +
              ' = ' +
              chosen.reduce((sum, b) => sum + b.value, 0)
          : label(f, '前缀 ', 'Prefix  ') + end,
      )}
    </>
  );
};

export const segment: Drawing = (f) => {
  const { w, h, margin } = screen(f),
    end = integer(f.value, 2, 8),
    s = segmentQuery(numbers, 1, end),
    cw = (w - margin * 2) / 8;
  const count =
    f.chapter === 0
      ? 0
      : f.chapter === 1
        ? Math.round(f.progress * s.accepted.length)
        : s.accepted.length;
  const selected = s.accepted.slice(0, count),
    levelHeight = (h - 160) / 3,
    deepest = f.chapter === 0 ? 3 - Math.round(3 * f.progress) : 0;
  return (
    <>
      {s.nodes.map((n, i) => {
        if (n.level < deepest) return null;
        const x = margin + n.left * cw + 2,
          width = (n.end - n.left) * cw - 4,
          y = 28 + n.level * levelHeight;
        const use = selected.includes(n);
        return (
          <g key={i}>
            {pill(x, y, width, 33, use ? leaf : paper, use ? green : pale)}
            {type(x + width / 2, y + 17, n.min, { size: 19, color: use ? green : ink })}
          </g>
        );
      })}
      {line(margin + cw, h - 81, margin + end * cw, h - 81, ochre, 4)}
      {equation(
        f,
        selected.length
          ? 'min (' +
              selected.map((n) => n.min).join(', ') +
              ') = ' +
              Math.min(...selected.map((n) => n.min))
          : label(f, '每块保存最小值', 'Each block stores its minimum'),
      )}
    </>
  );
};

const dict = ['CAR', 'CART', 'CAT', 'CAP', 'DOG'];
const trieX: Record<string, number> = {
  '': 0.47,
  C: 0.34,
  CA: 0.34,
  CAR: 0.15,
  CART: 0.15,
  CAT: 0.35,
  CAP: 0.55,
  D: 0.78,
  DO: 0.78,
  DOG: 0.78,
};
export const trie: Drawing = (f) => {
  const { w, h, margin } = screen(f),
    query = 'CARTS'.slice(0, integer(f.value, 0, 5)),
    s = trieQuery(dict, query),
    dy = f.narrow ? 44 : 53;
  const point = (prefix: string) => [
    margin + (w - margin * 2) * trieX[prefix],
    33 + prefix.length * dy,
  ];
  return (
    <>
      {[...s.edges].map(([prefix, letters]) => {
        const [x, y] = point(prefix);
        return [...letters].map((l) => {
          const to = prefix + l,
            [xx, yy] = point(to),
            on = s.path.includes(to);
          return <g key={to}>{line(x, y, xx, yy, on ? green : pale, on ? 4 : 2)}</g>;
        });
      })}
      {[...s.edges.keys()].map((p) => {
        const [x, y] = point(p),
          on = s.path.includes(p),
          end = s.terminal.has(p);
        return (
          <g key={p}>
            {circle(x, y, end ? 18 : 15, on ? leaf : paper, on ? green : pale)}
            {end && circle(x, y, 14, 'none', on ? green : muted, 1)}
            {type(x, y + 1, p.slice(-1) || '·', { size: 19 })}
          </g>
        );
      })}
      {equation(
        f,
        (query || '∅') +
          '  →  ' +
          s.completions.length +
          (f.en ? (s.completions.length === 1 ? ' word' : ' words') : ' 个词'),
        s.found ? green : red,
      )}
    </>
  );
};

export const kmp: Drawing = (f) => {
  const { w, h, margin } = screen(f),
    text = 'AB'.repeat(integer(f.value, 1, 5)) + 'AC',
    pattern = 'ABAC',
    s = kmpTrace(text, pattern);
  const first = s.frames.findIndex((fr) => fr.phase === 'mismatch');
  const split = first < 0 ? 0.5 : first / (s.frames.length - 1);
  const fr = s.frames[index(s.frames.length, stage(f, split))];
  // A sliding six-to-eight-character window keeps letterforms legible on a phone.
  const capacity = f.narrow ? 7 : 10,
    visible = Math.min(capacity, text.length),
    lo = Math.min(Math.max(fr.start - 1, 0), text.length - visible);
  const cw = (w - 2 * margin) / visible,
    x = (i: number) => margin + (i - lo) * cw,
    y = h * 0.4;
  return (
    <>
      {row(
        text.slice(lo, lo + visible).split(''),
        margin,
        y,
        w - 2 * margin,
        (k) => (lo + k === fr.i ? gold : paper),
        { height: 39 },
      )}
      {pattern.split('').map((c, j) => {
        const i = fr.start + j;
        if (i < lo || i >= lo + visible) return null;
        return (
          <g key={j}>
            {pill(
              x(i) + 2,
              y + 49,
              cw - 4,
              39,
              j < fr.j ? leaf : paper,
              j === fr.j && fr.phase === 'mismatch' ? red : pale,
            )}
            {type(x(i) + cw / 2, y + 69, c)}
          </g>
        );
      })}
      {type(margin, y - 24, 'i = ' + fr.i, { align: 'start', color: muted })}
      {equation(
        f,
        fr.j === 4
          ? label(f, '首次匹配位置 ', 'Match offset  ') + fr.start
          : 'π(ABAC) = [0, 0, 1, 0]',
        fr.j === 4 ? green : ink,
      )}
    </>
  );
};

export const edit: Drawing = (f) => {
  const { w, h, mid } = screen(f),
    a = 'CAT',
    b = 'CUT',
    s = alignment(a, b, 'edit', integer(f.value, 1, 4));
  const cw = f.narrow ? 42 : 53,
    ch = f.narrow ? 39 : 46,
    left = mid - cw * 1.6,
    top = 56,
    visible =
      f.chapter === 0
        ? 0
        : f.chapter === 1
          ? Math.ceil(s.cells.length * f.progress)
          : s.cells.length;
  const x = (j: number) => left + j * cw,
    y = (i: number) => top + i * ch;
  return (
    <>
      {('∅' + b).split('').map((c, j) => (
        <g key={j}>{type(x(j), top - 28, c, { color: ochre })}</g>
      ))}
      {('∅' + a).split('').map((c, i) => (
        <g key={i}>{type(left - 39, y(i), c, { color: ochre })}</g>
      ))}
      {s.d.map((r, i) =>
        r.map((v, j) => {
          const show = !i || !j || (i - 1) * b.length + j <= visible;
          const path = f.chapter === 2 && s.path.some(([u, v]) => u === i && v === j);
          return (
            <g key={i + '-' + j}>
              {pill(
                x(j) - cw / 2 + 2,
                y(i) - ch / 2 + 2,
                cw - 4,
                ch - 4,
                path ? leaf : !i || !j ? light : paper,
                pale,
              )}
              {show && type(x(j), y(i), v, { size: 21 })}
            </g>
          );
        }),
      )}
      {equation(
        f,
        visible === s.cells.length
          ? 'CAT → CUT  =  ' + s.value
          : label(f, '插入 1 · 删除 1', 'Insert 1 · Delete 1'),
      )}
    </>
  );
};

export const lcs: Drawing = (f) => {
  const { w, h, margin } = screen(f),
    a = 'BACDA',
    b = 'ABCDA'.slice(0, integer(f.value, 0, 5)),
    s = alignment(a, b, 'lcs');
  const cw = (w - margin * 2) / 5,
    cell = (i: number) => margin + (i + 0.5) * cw,
    top = h * 0.29,
    bottom = h * 0.67;
  return (
    <>
      {s.matches.map(([i, j]) => (
        <path
          key={i}
          d={`M${cell(i)},${top} C${cell(i)},${top + 47} ${cell(j)},${bottom - 47} ${cell(j)},${bottom}`}
          fill="none"
          stroke={green}
          strokeWidth={4}
        />
      ))}
      {a.split('').map((c, i) => (
        <g key={i}>
          {circle(cell(i), top, 19, s.matches.some((m) => m[0] === i) ? leaf : paper, pale)}
          {type(cell(i), top + 1, c)}
        </g>
      ))}
      {b.split('').map((c, i) => (
        <g key={i}>
          {circle(cell(i), bottom, 19, s.matches.some((m) => m[1] === i) ? gold : paper, pale)}
          {type(cell(i), bottom + 1, c)}
        </g>
      ))}
      {equation(
        f,
        s.matches.map(([i]) => a[i]).join('') +
          (s.value ? '  ·  ' : '') +
          label(f, '长度 ', 'Length  ') +
          s.value,
      )}
    </>
  );
};
