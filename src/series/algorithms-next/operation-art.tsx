import type { Drawing } from '../types';
import {
  amber,
  Arrow,
  at,
  center,
  ink,
  jade,
  local,
  pearl,
  rust,
  secondary,
  smoke,
  Tag,
  teal,
  Word,
} from './ink';
import {
  binaryPower,
  bracketScores,
  deferred,
  draws,
  pattern,
  preference,
  priority,
  reservoirTrace,
  rollingSearch,
  selection,
  streamText,
  tournament,
  unsorted,
} from '../../models/algorithms-next/operation-models';

const search = rollingSearch(streamText, pattern, 3, 7);
export const rolling: Drawing = (frame) => {
  const line = at(frame.value, search.length);
  const event = search[line];
  const x = center(frame),
    dx = frame.narrow ? 31 : 46;
  const y = frame.narrow ? 95 : 108;
  const px = (i: number) => x + (i - (streamText.length - 1) / 2) * dx;
  const cell = dx - 3;
  return (
    <g>
      {Array.from(streamText).map((letter, i) => {
        const current = i >= line && i < line + pattern.length;
        return (
          <Tag
            key={i}
            x={px(i)}
            y={y}
            w={cell}
            h={43}
            fill={current ? jade : pearl}
            stroke={current ? teal : smoke}
          >
            {letter}
          </Tag>
        );
      })}
      <rect
        x={px(line) - dx / 2 - 4}
        y={y - 28}
        width={pattern.length * dx + 8}
        height="56"
        rx="9"
        fill="none"
        stroke={teal}
        strokeWidth="2.6"
      />
      {line > 0 && (
        <g>
          <Arrow from={[px(line - 1), y + 27]} to={[px(line - 1), y + 72]} color={rust} />
          <Arrow
            from={[px(line + pattern.length - 1), y + 72]}
            to={[px(line + pattern.length - 1), y + 29]}
            color={teal}
          />
        </g>
      )}
      {!frame.cover && (
        <g>
          <Word x={x} y={y + 102} size={21}>
            {event.window} → {event.hash}　　 {pattern} → {event.fingerprint}
          </Word>
          <Word
            x={x}
            y={y + 146}
            size={18}
            fill={event.candidate ? (event.match ? teal : rust) : secondary}
          >
            {event.candidate
              ? event.match
                ? local(frame, '逐字相等，确认命中', 'Characters agree: a match')
                : local(frame, '指纹相等，逐字比对失败', 'Hash equal, characters differ')
              : local(frame, '指纹不同，跳过此窗口', 'Different hashes: skip this window')}
          </Word>
        </g>
      )}
    </g>
  );
};

const samples = reservoirTrace(3, 10, (seen) => draws[seen - 4]);
export const reservoir: Drawing = (frame) => {
  const n = at(frame.value, samples.length);
  const event = samples[n],
    old = samples[Math.max(n - 1, 0)];
  const x = center(frame),
    dx = frame.narrow ? 31 : 45;
  const px = (i: number) => x + (i - 5.5) * dx;
  const itemY = frame.narrow ? 61 : 74;
  const slotY = frame.narrow ? 161 : 191;
  const slotX = (i: number) => x + (i - 2) * (frame.narrow ? 85 : 107);
  return (
    <g>
      {[...Array(10)].map((_, i) => {
        const id = i + 1;
        const ready = id <= n;
        return (
          <Tag
            key={i}
            x={px(id)}
            y={itemY}
            w={dx - 4}
            h={34}
            fill={id === n ? amber : event.ids.includes(id) ? jade : pearl}
            size={17}
            stroke={ready ? teal : smoke}
          >
            {id}
          </Tag>
        );
      })}
      {n > 0 && event.slot <= 3 && (
        <path
          d={`M ${px(n)} ${itemY + 23} C ${px(n)} ${slotY - 38} ${slotX(event.slot)} ${itemY + 32} ${slotX(event.slot)} ${slotY - 23}`}
          stroke={teal}
          strokeWidth="3.5"
          fill="none"
          strokeLinecap="round"
        />
      )}
      {[1, 2, 3].map((slot) => (
        <Tag
          key={slot}
          x={slotX(slot)}
          y={slotY}
          w={66}
          h={48}
          fill={n > 0 && event.slot === slot ? teal : jade}
          stroke={teal}
          color={n > 0 && event.slot === slot ? pearl : ink}
        >
          {event.ids[slot - 1] ?? '–'}
        </Tag>
      ))}
      {!frame.cover && (
        <g>
          <Word x={x} y={slotY + 54} size={18} fill={secondary}>
            {n === 0
              ? local(frame, '等待第一项', 'Waiting for the first item')
              : n <= 3
                ? local(frame, '先填满三个位置', 'Fill the three slots first')
                : event.slot <= 3
                  ? local(
                      frame,
                      `抽到 ${event.slot} · 换掉 ${old.ids[event.slot - 1]}`,
                      `Draw ${event.slot} · Replace item ${old.ids[event.slot - 1]}`,
                    )
                  : local(
                      frame,
                      `抽到 ${event.slot} · 样本保持`,
                      `Draw ${event.slot} · Keep the sample`,
                    )}
          </Word>
          {n > 0 && (
            <Word x={x} y={slotY + 85} size={19} fill={teal}>
              {local(
                frame,
                `每项留存概率 ${Math.min(3, n)}/${n}`,
                `Chance for each item: ${Math.min(3, n)}/${n}`,
              )}
            </Word>
          )}
        </g>
      )}
    </g>
  );
};

const acceptance = deferred(preference, priority);
const people = 'ABC';
const seats = 'XYZ';
export const stable: Drawing = (frame) => {
  const event = acceptance[at(frame.value, acceptance.length)];
  const x = center(frame),
    l = x * (frame.narrow ? 0.42 : 0.49),
    r = 2 * x - l;
  const top = frame.narrow ? 51 : 67;
  const py = (i: number) => top + i * (frame.narrow ? 62 : 77);
  const last = event.candidate;
  const released = event.released;
  return (
    <g>
      {event.held.map((person, seat) =>
        person < 0 ? null : (
          <path
            key={seat}
            d={`M ${l + 22} ${py(person)} C ${x} ${py(person)} ${x} ${py(seat)} ${r - 22} ${py(seat)}`}
            fill="none"
            stroke={teal}
            strokeWidth={person === last ? 5 : 3}
          />
        ),
      )}
      {released >= 0 && (
        <path
          d={`M ${l + 22} ${py(released)} C ${x} ${py(released)} ${x} ${py(event.seat)} ${r - 22} ${py(event.seat)}`}
          fill="none"
          stroke={rust}
          strokeWidth="3"
          strokeDasharray="5 5"
        />
      )}
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <Tag
            x={l}
            y={py(i)}
            w={44}
            h={37}
            fill={i === released ? amber : event.held.includes(i) ? jade : pearl}
            stroke={i === released ? rust : smoke}
          >
            {people[i]}
          </Tag>
          <Tag
            x={r}
            y={py(i)}
            w={44}
            h={37}
            fill={i === event.seat ? jade : pearl}
            stroke={i === event.seat ? teal : smoke}
          >
            {seats[i]}
          </Tag>
          {!frame.cover && (
            <g>
              <Word x={l} y={py(i) + 28} size={16} fill={secondary}>
                {preference[i].map((k) => seats[k]).join(' › ')}
              </Word>
              <Word x={r} y={py(i) + 28} size={16} fill={secondary}>
                {priority[i].map((k) => people[k]).join(' › ')}
              </Word>
            </g>
          )}
        </g>
      ))}
      {!frame.cover && (
        <Word x={x} y={frame.narrow ? 258 : 306} size={18}>
          {last < 0
            ? local(frame, '从首选开始请求', 'Start with each top choice')
            : released < 0
              ? local(
                  frame,
                  `${seats[event.seat]} 暂时保留 ${people[last]}`,
                  `${seats[event.seat]} holds ${people[last]}`,
                )
              : local(
                  frame,
                  `${seats[event.seat]} 保留 ${people[event.held[event.seat]]} · 拒绝 ${people[released]}`,
                  `${seats[event.seat]} holds ${people[event.held[event.seat]]} · releases ${people[released]}`,
                )}
        </Word>
      )}
    </g>
  );
};

export const power: Drawing = (frame) => {
  const exponent = at(frame.value, 16);
  const model = binaryPower(3n, exponent, 4);
  const x = center(frame),
    gap = frame.narrow ? 78 : 100,
    w = gap - 9;
  const px = (i: number) => x + (1.5 - i) * gap;
  const y = frame.narrow ? 111 : 142;
  const count = frame.chapter < 2 ? Math.round(1 + 3 * frame.progress) : 4;
  const selected = model.factors.filter((item, i) => i < count && item.selected);
  return (
    <g>
      {model.factors.map(({ selected: bit, factor }, i) => (
        <g key={i} opacity={i < count ? 1 : 0.28}>
          <Tag
            x={px(i)}
            y={y}
            w={w}
            h={53}
            fill={frame.chapter > 0 && bit ? teal : jade}
            stroke={teal}
            color={frame.chapter > 0 && bit ? pearl : ink}
            size={21}
          >
            {String(factor)}
          </Tag>
          {!frame.cover && (
            <Word x={px(i)} y={y + 44} size={19} fill={secondary}>
              3{['¹', '²', '⁴', '⁸'][i]}
            </Word>
          )}
          {i > 0 && frame.chapter === 0 && (
            <path
              d={`M ${px(i - 1) - 3} ${y - 32} Q ${px(i) + gap / 2} ${y - 89} ${px(i) + 3} ${y - 32}`}
              stroke={teal}
              strokeWidth="2.3"
              fill="none"
            />
          )}
          {frame.chapter > 0 && !frame.cover && (
            <Word x={px(i)} y={y - 47} size={21} fill={bit ? teal : secondary}>
              {bit ? 1 : 0}
            </Word>
          )}
        </g>
      ))}
      {!frame.cover && (
        <g>
          <Word x={x} y={y + 99} size={18} fill={secondary}>
            {frame.chapter === 0
              ? local(frame, '每一格是上一格的平方', 'Square the previous factor')
              : selected.length
                ? selected
                    .toReversed()
                    .map(({ place }) => place)
                    .join(' + ') + (count === 4 ? ` = ${exponent}` : '')
                : '0'}
          </Word>
          {frame.chapter > 0 && (
            <Word x={x} y={y + 137} size={21} fill={teal}>
              {model.factors[count - 1].product.toString()}
            </Word>
          )}
        </g>
      )}
    </g>
  );
};

export const select: Drawing = (frame) => {
  const rank = at(frame.value - 1, unsorted.length) + 1;
  const trace = selection(unsorted, rank);
  const current =
    frame.chapter === 0
      ? 0
      : frame.chapter === 1
        ? Math.round(frame.progress * (trace.length - 1))
        : trace.length - 1;
  const event = trace[current];
  const remaining = event.groups[event.kept].length;
  const x = center(frame),
    span = frame.narrow ? 105 : 139,
    dx = frame.narrow ? 32 : 37;
  const top = frame.narrow ? 101 : 124;
  const lineY = frame.narrow ? 47 : 62;
  const groupX = (i: number) => x + (i - 1) * span;
  return (
    <g>
      {event.active.map(({ id, value }, i) => (
        <Tag
          key={id}
          x={x + (i - (event.active.length - 1) / 2) * (frame.narrow ? 42 : 47)}
          y={lineY}
          w={34}
          h={33}
          fill={id === event.pivot.id ? amber : pearl}
          stroke={id === event.pivot.id ? rust : smoke}
        >
          {value}
        </Tag>
      ))}
      {event.groups.map((group, index) => (
        <g key={index} opacity={frame.chapter > 0 && event.kept !== index ? 0.45 : 1}>
          <rect
            x={groupX(index) - span * 0.46}
            y={top - 9}
            width={span * 0.92}
            height="123"
            rx="13"
            fill={index === event.kept ? jade : pearl}
            stroke={index === event.kept ? teal : smoke}
            strokeWidth={index === event.kept ? 2 : 1}
          />
          <Word
            x={groupX(index)}
            y={top + 11}
            size={18}
            fill={index === event.kept ? teal : secondary}
          >
            {['<', '=', '>'][index]} {event.pivot.value}
          </Word>
          {group.map(({ id, value }, i) => (
            <Tag
              key={id}
              x={groupX(index) + ((i % 2) - 0.5) * dx}
              y={top + 41 + Math.floor(i / 2) * 25}
              w={dx - 5}
              h={22}
              size={17}
              fill={index === event.kept ? teal : jade}
              stroke={index === event.kept ? teal : smoke}
              color={index === event.kept ? pearl : ink}
            >
              {value}
            </Tag>
          ))}
        </g>
      ))}
      {!frame.cover && (
        <Word x={x} y={frame.narrow ? 265 : 300} size={18}>
          {event.kept === 1
            ? local(
                frame,
                `第 ${rank} 小的值是 ${event.pivot.value}`,
                `Rank ${rank} has value ${event.pivot.value}`,
              )
            : local(
                frame,
                `本轮找第 ${event.rank} 小 · 保留 ${remaining} 项`,
                `Local rank ${event.rank} · Keep ${remaining} ${remaining === 1 ? 'item' : 'items'}`,
              )}
        </Word>
      )}
    </g>
  );
};

export const runnerUp: Drawing = (frame) => {
  const scores = bracketScores.map((score, i) => (i === 3 ? Math.round(frame.value) : score));
  const model = tournament(scores);
  const x = center(frame),
    span = frame.narrow ? 42 : 62;
  const dy = frame.narrow ? 44 : 53;
  const position = (round: number, col: number) => {
    const leaves = 2 ** round;
    return [x + ((col + 0.5) * leaves - 4) * span, 53 + round * dy] as const;
  };
  const rounds = frame.chapter === 0 ? Math.round(3 * frame.progress) : 3;
  const shown = model.leaders.slice(0, rounds + 1);
  return (
    <g>
      {shown.slice(1).map((round, i) =>
        round.map((_, col) => {
          const [px, py] = position(i + 1, col);
          return (
            <g key={`${i}-${col}`}>
              {[0, 1].map((branch) => {
                const j = col * 2 + branch;
                const [fromX, fromY] = position(i, j);
                const marked = shown[i][j] === model.champion && frame.chapter > 0;
                return (
                  <path
                    key={branch}
                    d={`M ${fromX} ${fromY} V ${(fromY + py) / 2} H ${px} V ${py}`}
                    fill="none"
                    stroke={marked ? teal : smoke}
                    strokeWidth={marked ? 4 : 2}
                  />
                );
              })}
            </g>
          );
        }),
      )}
      {shown.map((round, r) =>
        round.map((id, i) => {
          const [px, py] = position(r, i);
          const spotlight = frame.chapter > 0 && id === model.champion;
          const contender =
            frame.chapter > 0 &&
            model.candidates.includes(id) &&
            shown[r + 1]?.some((winner) => winner === model.champion) &&
            shown[r + 1][Math.floor(i / 2)] === model.champion;
          return (
            <Tag
              key={`${r}-${id}`}
              x={px}
              y={py}
              w={frame.narrow ? 35 : 43}
              h={31}
              size={19}
              fill={spotlight ? teal : contender ? amber : pearl}
              stroke={spotlight ? teal : contender ? rust : smoke}
              color={spotlight ? pearl : ink}
            >
              {scores[id]}
            </Tag>
          );
        }),
      )}
      {!frame.cover && (
        <Word x={x} y={frame.narrow ? 252 : 293} size={18}>
          {frame.chapter === 0
            ? rounds === 3
              ? local(
                  frame,
                  `最高分 ${scores[model.champion]}`,
                  `Highest score: ${scores[model.champion]}`,
                )
              : local(frame, `第 ${rounds} 轮完成`, `Round ${rounds} complete`)
            : model.second === undefined
              ? ''
              : local(
                  frame,
                  `直接对手 ${model.candidates.map((id) => scores[id]).join('、')} · 次高 ${scores[model.second]}`,
                  `Lost to winner: ${model.candidates.map((id) => scores[id]).join(', ')} · Second: ${scores[model.second]}`,
                )}
        </Word>
      )}
    </g>
  );
};
