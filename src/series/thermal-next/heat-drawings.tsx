import type { Drawing } from '../types';
import {
  Arrow,
  Label,
  aqua,
  dimensions,
  gold,
  grid,
  hot,
  ink,
  muted,
  path,
  samples,
  title,
} from './graphics';
import {
  contactTemperature,
  coolingSphere,
  counterflow,
  finTemperature,
  heatedSlab,
  periodicGround,
  radiationShields,
  surfaceStep,
  twoLayerWall,
} from '../../models/thermal-next/heat';

const temperatureColor = (temperature: number, low: number, high: number) => {
  const ratio = Math.min(1, Math.max(0, (temperature - low) / (high - low)));
  const cool = [110, 170, 184];
  const warm = [234, 202, 120];
  const heated = [167, 71, 46];
  const [from, to, mix]: [number[], number[], number] =
    ratio < 0.5 ? [cool, warm, ratio * 2] : [warm, heated, ratio * 2 - 1];
  return (
    '#' +
    from
      .map((channel, i) =>
        Math.round(channel + (to[i] - channel) * mix)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
};

const exchanger: Drawing = (f) => {
  const { height, left, right, middle } = dimensions(f);
  const bottom = height - 78;
  const top = 55;
  const showCounter = f.chapter !== 0;
  const m = (x: number) => counterflow(f.value, x);
  const x = (f: number) => left + f * (right - left);
  const y = (t: number) => bottom - ((t - 15) / 70) * (bottom - top);
  const curve = (key: keyof ReturnType<typeof m>) =>
    path(samples(31).map((t) => [x(t), y(m(t)[key])]));
  const ends = showCounter
    ? [m(0).counterCold, m(1).counterHot]
    : [m(1).parallelCold, m(1).parallelHot];
  return (
    <>
      {[20, 50, 80].map((t) => (
        <path key={t} d={`M${left},${y(t)}H${right}`} stroke={grid} />
      ))}
      {f.chapter > 1 && (
        <>
          <path d={curve('parallelHot')} stroke={hot} strokeDasharray="4 5" fill="none" />
          <path d={curve('parallelCold')} stroke={aqua} strokeDasharray="4 5" fill="none" />
        </>
      )}
      <path
        d={curve(showCounter ? 'counterHot' : 'parallelHot')}
        stroke={hot}
        strokeWidth="3"
        fill="none"
      />
      <path
        d={curve(showCounter ? 'counterCold' : 'parallelCold')}
        stroke={aqua}
        strokeWidth="3"
        fill="none"
      />
      {samples(6)
        .slice(1, -1)
        .map((t) => {
          const local = m(t);
          const a = y(showCounter ? local.counterHot : local.parallelHot);
          const b = y(showCounter ? local.counterCold : local.parallelCold);
          return (
            <Arrow
              key={t}
              x={x(t)}
              y={a + 4}
              dx={0}
              dy={(b - a) * 0.72}
              color={gold}
              weight={1.55}
            />
          );
        })}
      <Arrow x={middle - 52} y={height - 58} dx={104} color={hot} />
      <Arrow
        x={middle + (showCounter ? 52 : -52)}
        y={height - 39}
        dx={showCounter ? -104 : 104}
        color={aqua}
      />
      {!f.cover && (
        <>
          <Label x={left} y={33}>
            {title(
              f,
              showCounter ? '两股水逆向' : '两股水同向',
              showCounter ? 'Counterflow' : 'Parallel flow',
            )}
          </Label>
          <Label x={left} y={height - 13} color={aqua}>
            {ends[0].toFixed(1)} °C
          </Label>
          <Label x={right} y={height - 13} anchor="end" color={hot}>
            {ends[1].toFixed(1)} °C
          </Label>
        </>
      )}
    </>
  );
};

const fin: Drawing = (f) => {
  const { left, right, middle, height } = dimensions(f);
  const length = f.value / 100;
  const shapeX = left + 29,
    shapeY = height * 0.53;
  const available = right - shapeX;
  const fullLength = 0.2;
  const finLength = (available * length) / fullLength;
  const temp = (x: number) => finTemperature(length, x).temperature;
  const eta = finTemperature(length, 0).fractionOfInfinite;
  return (
    <>
      <rect x={left} y={shapeY - 65} height={130} width={shapeX - left} rx="6" fill={hot} />
      {samples(41)
        .slice(0, -1)
        .map((t, i) => {
          const x = t * length;
          return (
            <rect
              key={i}
              x={shapeX + t * finLength}
              y={shapeY - 19}
              width={finLength / 40 + 0.25}
              height={38}
              fill={temperatureColor(temp(x), 20, 80)}
            />
          );
        })}
      <path
        d={`M${shapeX},${shapeY - 19}H${shapeX + finLength}V${shapeY + 19}H${shapeX}`}
        fill="none"
        stroke={ink}
        strokeWidth="2"
      />
      {samples(Math.max(3, Math.min(8, Math.floor(finLength / 13) + 1)))
        .slice(1, -1)
        .map((t) => {
          const dy = (temp(length * t) - 20) * 0.78;
          return (
            <g key={t}>
              <Arrow
                x={shapeX + finLength * t}
                y={shapeY - 23}
                dx={0}
                dy={-dy}
                color={hot}
                weight={2}
              />
              {f.chapter !== 0 && (
                <Arrow
                  x={shapeX + finLength * t}
                  y={shapeY + 23}
                  dx={0}
                  dy={dy}
                  color={hot}
                  weight={2}
                />
              )}
            </g>
          );
        })}
      {f.chapter > 1 && (
        <>
          <rect x={shapeX} y={height - 57} width={available} height={8} rx="4" fill={grid} />
          <rect x={shapeX} y={height - 57} width={available * eta} height={8} rx="4" fill={hot} />
        </>
      )}
      {!f.cover && (
        <>
          <Label x={left} y={35}>
            {title(f, '从底座到翅片尖端', 'Base to fin tip')}
          </Label>
          <Label x={middle} y={height - 20} color={hot} anchor="middle">
            {temp(length).toFixed(1)} °C · {(100 * eta).toFixed(1)}%
          </Label>
        </>
      )}
    </>
  );
};

const sphere: Drawing = (f) => {
  const { left, right, middle, height } = dimensions(f);
  const time = f.chapter === 0 ? 0 : f.chapter === 1 ? f.progress * 180 : 180;
  const model = (size: number) => coolingSphere(size, time);
  const positions = [left + (right - left) * 0.23, left + (right - left) * 0.76];
  const values = [1, f.value];
  const cy = height * 0.44;
  return (
    <>
      {values.map((size, i) => {
        const x = positions[i],
          r = size * (f.narrow ? 18 : 21);
        const result = model(size);
        return (
          <g key={i}>
            <circle
              cx={x}
              cy={cy}
              r={r}
              fill={temperatureColor(result.temperature, 20, 80)}
              stroke={ink}
              strokeWidth="2.2"
            />
            <path
              d={`M${x - r * 0.64},${cy - r * 0.24}Q${x - r * 0.48},${cy - r * 0.62} ${x - r * 0.11},${cy - r * 0.7}`}
              fill="none"
              stroke="#fff"
              opacity=".56"
              strokeWidth="4"
              strokeLinecap="round"
            />
            {f.chapter > 0 &&
              [-1, 0, 1].map((a) => (
                <Arrow
                  key={a}
                  x={x + a * r * 0.46}
                  y={cy + r + 3}
                  dx={a * 11}
                  dy={(result.temperature - 20) * 0.6}
                  color={hot}
                  weight={2}
                />
              ))}
            {!f.cover && (
              <Label x={x} y={height - 46} anchor="middle">
                {result.temperature.toFixed(1)} °C
              </Label>
            )}
          </g>
        );
      })}
      {!f.cover && (
        <>
          <Label x={middle} y={29} anchor="middle">
            t = {time.toFixed(0)} s
          </Label>
          <Label x={middle} y={height - 18} anchor="middle" color={muted}>
            r₁ = 1 cm · r₂ = {f.value.toFixed(2)} cm
          </Label>
        </>
      )}
    </>
  );
};

const contact: Drawing = (f) => {
  const { left, right, middle, height } = dimensions(f);
  const touch = contactTemperature(f.value);
  const t = 1;
  const depth = 0.0019;
  const x = (i: number) => middle + (i * (right - left)) / 2;
  const top = 65,
    bottom = height - 65;
  const y = (c: number) => bottom - ((bottom - top) * (c - 19)) / 15;
  const skin = (x: number) => surfaceStep(33, touch, depth * x, 1.3e-7, t);
  const sample = (x: number) => surfaceStep(20, touch, depth * x, 1.3e-7, t);
  return (
    <>
      {samples(45)
        .slice(0, -1)
        .map((p, i) => (
          <g key={i}>
            <rect
              width={(right - left) / 88 + 0.35}
              height={bottom - top}
              y={top}
              x={x(-p - 1 / 44)}
              fill={temperatureColor(skin(p), 19, 34)}
              opacity=".42"
            />
            <rect
              width={(right - left) / 88 + 0.35}
              height={bottom - top}
              y={top}
              x={x(p)}
              fill={temperatureColor(sample(p), 19, 34)}
              opacity=".42"
            />
          </g>
        ))}
      <path
        d={path(samples(50).map((p) => [x(-p), y(skin(p))]))}
        stroke={hot}
        strokeWidth="3"
        fill="none"
      />
      <path
        d={path(samples(50).map((p) => [x(p), y(sample(p))]))}
        stroke={aqua}
        strokeWidth="3"
        fill="none"
      />
      <path d={`M${middle},${top - 7}V${bottom + 7}`} stroke={ink} strokeDasharray="4 5" />
      <circle cx={middle} cy={y(touch)} r={5.5} fill={gold} stroke="#fff" strokeWidth="1.5" />
      {f.chapter > 0 && (
        <Arrow x={middle - 38} y={height - 50} dx={(33 - touch) * 5.8} color={hot} />
      )}
      {!f.cover && (
        <>
          <Label x={left} y={35}>
            {title(f, '指尖', 'Finger')}
          </Label>
          <Label x={right} y={35} anchor="end">
            {title(f, '材料', 'Material')}
          </Label>
          <Label x={middle} y={height - 19} anchor="middle" color={ink}>
            {touch.toFixed(1)} °C
          </Label>
        </>
      )}
    </>
  );
};

const wall: Drawing = (f) => {
  const { left, right, middle, height } = dimensions(f);
  const thickness = f.value / 1000;
  const m = twoLayerWall(f.value);
  const start = left,
    joint = middle,
    end = joint + ((right - joint) * thickness) / 0.12;
  const top = 61,
    bottom = height - 69;
  const y = (t: number) => bottom - ((bottom - top) * (t - 7)) / 46;
  return (
    <>
      <rect x={start} y={top} width={joint - start} height={bottom - top} fill="#e8cab6" />
      {end > joint && (
        <rect x={joint} y={top} width={end - joint} height={bottom - top} fill="#d6e3d2" />
      )}
      {samples(5)
        .slice(1, -1)
        .map((t) => (
          <path
            key={t}
            d={`M${start},${top + t * (bottom - top)}H${joint}`}
            stroke="#c99b85"
            opacity=".52"
          />
        ))}
      <path
        d={`M${start},${y(50)}L${joint},${y(m.interfaceTemperature)}L${end},${y(10)}`}
        fill="none"
        stroke={hot}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <circle
        cx={joint}
        cy={y(m.interfaceTemperature)}
        r={5}
        fill={gold}
        stroke="white"
        strokeWidth="1.5"
      />
      {f.chapter > 0 && (
        <Arrow x={start} y={bottom + 17} dx={((right - start) * m.flux) / 270} color={hot} />
      )}
      {!f.cover && (
        <>
          <Label x={start} y={36}>
            50 °C
          </Label>
          <Label x={end} y={36} anchor="end">
            10 °C
          </Label>
          <Label x={middle} y={height - 18} anchor="middle" color={hot}>
            {m.flux.toFixed(1)} W/m²
          </Label>
        </>
      )}
    </>
  );
};

const ground: Drawing = (f) => {
  const { left, right, middle, height } = dimensions(f);
  const sw = right - left,
    top = 61,
    bottom = height - 70;
  const depth = f.value / 100;
  const x = (p: number) => left + sw * p;
  const y = (temp: number) => bottom - ((bottom - top) * (temp - 8)) / 24;
  const phases = samples(73);
  const temps = (d: number) =>
    path(phases.map((p) => [x(p), y(periodicGround(d, p * 2 * Math.PI).temperature)]));
  const m = periodicGround(depth, 0);
  return (
    <>
      <rect x={left} y={top} width={sw} height={bottom - top} rx="8" fill="#ece4d3" />
      <line
        x1={left}
        x2={right}
        y1={y(20)}
        y2={y(20)}
        stroke={muted}
        strokeDasharray="4 4"
        opacity=".6"
      />
      <path d={temps(0)} fill="none" stroke={hot} strokeWidth="2.6" />
      {depth > 0 && <path d={temps(depth)} fill="none" stroke={aqua} strokeWidth="3.3" />}
      {f.chapter > 0 && (
        <>
          <circle cx={x(0)} cy={y(30)} r={5} fill={hot} />
          <circle cx={x(m.lagHours / 24)} cy={y(20 + m.amplitude)} r={5} fill={aqua} />
          <Arrow x={left + 2} y={bottom + 13} dx={(sw * m.lagHours) / 24} color={aqua} />
        </>
      )}
      {!f.cover && (
        <>
          <Label x={left} y={35}>
            {depth.toFixed(2)} m
          </Label>
          <Label x={right} y={35} anchor="end" color={aqua}>
            ±{m.amplitude.toFixed(1)} °C
          </Label>
          <Label x={middle} y={height - 21} anchor="middle" color={muted}>
            {title(f, '峰值推迟', 'Peak delay')} · {m.lagHours.toFixed(1)} h
          </Label>
        </>
      )}
    </>
  );
};

const slab: Drawing = (f) => {
  const { height, left, right, middle } = dimensions(f);
  const shapeY = height * 0.51;
  const xx = (x: number) => middle + x * (right - left) * 0.42;
  const temp = (x: number) => heatedSlab(f.value, x).temperature;
  const q = heatedSlab(f.value, 1).flux;
  return (
    <>
      {samples(49)
        .slice(0, -1)
        .map((p, i) => (
          <rect
            key={i}
            x={xx(p * 2 - 1)}
            y={shapeY - 55}
            height={110}
            width={(xx(1) - xx(-1)) / 48 + 0.45}
            fill={temperatureColor(temp(p * 2 - 1), 25, 135)}
          />
        ))}
      {[-1, 1].map((p) => (
        <path key={p} d={`M${xx(p)},${shapeY - 64}V${shapeY + 64}`} stroke={ink} strokeWidth="3" />
      ))}
      <path
        d={path(
          samples(60).map((p) => [xx(p * 2 - 1), shapeY + 48 - (temp(p * 2 - 1) - 25) * 0.92]),
        )}
        stroke="#fff8e9"
        strokeWidth="3.5"
        fill="none"
      />
      {f.chapter > 0 &&
        [-0.8, -0.53, -0.26, 0.26, 0.53, 0.8].map((x) => (
          <Arrow
            key={x}
            x={xx(x)}
            y={shapeY + 82}
            dx={(heatedSlab(f.value, x).flux / heatedSlab(220, 1).flux) * (right - left) * 0.11}
            color={hot}
          />
        ))}
      {!f.cover && (
        <>
          <Label x={middle} y={35} anchor="middle">
            {title(f, '中心温度', 'Centre temperature')} · {temp(0).toFixed(1)} °C
          </Label>
          <Label x={middle} y={height - 17} anchor="middle" color={hot}>
            {q.toFixed(0)} W/m²
          </Label>
        </>
      )}
    </>
  );
};

const shields: Drawing = (f) => {
  const { left, right, middle, height } = dimensions(f);
  const model = radiationShields(f.value),
    n = model.temperatures.length;
  const y = height * 0.46;
  const x = (i: number) => left + 17 + ((right - left - 34) * i) / (n - 1);
  const ref = radiationShields(0).flux;
  const opacity = Math.max(0.2, model.flux / ref);
  return (
    <>
      {model.temperatures.slice(1).map((_, i) => (
        <g key={i} opacity={opacity}>
          {[0, 1, 2].map((k) => (
            <Arrow
              key={k}
              x={x(i) + 10}
              y={y - 27 + k * 27}
              dx={Math.max(0, x(i + 1) - x(i) - 20)}
              color={hot}
              weight={2.1}
            />
          ))}
        </g>
      ))}
      {model.temperatures.map((c, i) => (
        <g key={i}>
          <rect
            x={x(i) - 5}
            y={y - 61}
            width={10}
            height={122}
            rx={4}
            fill={temperatureColor(c, 290, 480)}
            stroke={ink}
            strokeWidth="1.5"
          />
          {!f.cover && (n < 5 || i === 0 || i === n - 1) && (
            <Label x={x(i)} y={y - 77} size={f.narrow ? 16 : 18} anchor="middle">
              {c.toFixed(0)} K
            </Label>
          )}
        </g>
      ))}
      {f.chapter > 1 && (
        <>
          <rect x={left} y={height - 62} width={right - left} height={8} rx={4} fill={grid} />
          <rect
            x={left}
            y={height - 62}
            width={((right - left) * model.flux) / ref}
            height={8}
            rx={4}
            fill={hot}
          />
        </>
      )}
      {!f.cover && (
        <Label x={middle} y={height - 23} anchor="middle" color={hot}>
          {model.flux.toFixed(0)} W/m²
        </Label>
      )}
    </>
  );
};

export const heatDrawings: Record<string, Drawing> = {
  'counterflow-exchanger': exchanger,
  'heat-sink-fin': fin,
  'lumped-sphere-cooling': sphere,
  'thermal-touch-effusivity': contact,
  'layered-wall-heat': wall,
  'daily-ground-temperature': ground,
  'self-heating-slab': slab,
  'radiation-shields': shields,
};
