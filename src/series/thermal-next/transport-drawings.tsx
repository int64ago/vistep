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
  water,
} from './graphics';
import {
  densityExchange,
  evaporatingDrop,
  hinderedSettling,
  impulsivePlate,
  jetMode,
  layeredDarcy,
  oscillatoryPlate,
  rotatingWater,
  shearDispersion,
  tracerConcentration,
} from '../../models/thermal-next/transport';

const startPlate: Drawing = (f) => {
  const { height, left, right } = dimensions(f);
  const bottom = height - 57,
    top = 55,
    length = (right - left) * 0.62;
  const zero = left + 36,
    maxDepth = 0.24;
  const y = (d: number) => bottom - (d / maxDepth) * (bottom - top);
  const x = (d: number, t = f.value) => zero + length * impulsivePlate(t, d);
  const profile = (t: number) =>
    path(samples(66).map((s) => [x(s * maxDepth, t), y(s * maxDepth)]));
  return (
    <>
      <rect x={left} y={top} width={right - left} height={bottom - top} rx={11} fill="#e7f1e9" />
      <rect x={left} y={bottom} width={right - left} height={14} rx={5} fill={ink} />
      <path d={`M${zero},${bottom}V${top}`} stroke={muted} strokeDasharray="4 6" />
      {f.chapter > 1 && (
        <path d={profile(5)} stroke={muted} strokeDasharray="4 5" fill="none" strokeWidth="2" />
      )}
      <path d={profile(f.value)} stroke={aqua} strokeWidth="3" fill="none" />
      {samples(10)
        .slice(0, -1)
        .map((d) => (
          <Arrow
            key={d}
            x={zero}
            y={y(d * maxDepth)}
            dx={x(d * maxDepth) - zero}
            color={d === 0 ? hot : aqua}
            weight={2}
          />
        ))}
      {!f.cover && (
        <>
          <Label x={left} y={34}>
            {title(f, '板启动后', 'Since plate started')} · {f.value.toFixed(1)} s
          </Label>
          {f.chapter === 2 && (
            <Label x={right} y={height - 17} anchor="end" color={aqua}>
              √t
            </Label>
          )}
        </>
      )}
    </>
  );
};

const oscillation: Drawing = (f) => {
  const { height, left, right, middle } = dimensions(f);
  const bottom = height - 60,
    top = 52,
    scale = (right - left) * 0.41;
  const phase = (f.chapter === 0 ? f.progress * 0.5 : f.progress + 0.5) * 2 * Math.PI;
  const maxHeight = 0.065;
  const y = (p: number) => bottom - p * (bottom - top);
  const row = (r: number) => oscillatoryPlate(f.value, phase, r * maxHeight);
  const centerLine = path(samples(70).map((p) => [middle + scale * row(p).speed, y(p)]));
  const envelope = (sign: number) =>
    path(
      samples(55).map((p) => [
        middle + sign * scale * Math.exp((-p * maxHeight) / row(0).penetration),
        y(p),
      ]),
    );
  return (
    <>
      <rect x={left} y={top} width={right - left} height={bottom - top} rx={12} fill="#e7f1e9" />
      <path d={`M${middle},${top}V${bottom}`} stroke={grid} strokeWidth="1.6" />
      {f.chapter > 0 &&
        [-1, 1].map((s) => (
          <path
            key={s}
            d={envelope(s)}
            stroke={gold}
            strokeWidth="1.65"
            strokeDasharray="5 5"
            fill="none"
          />
        ))}
      <path d={centerLine} stroke={aqua} strokeWidth="3" fill="none" />
      {samples(11)
        .slice(0, -1)
        .map((p) => (
          <Arrow
            key={p}
            x={middle}
            y={y(p)}
            dx={scale * row(p).speed}
            color={p === 0 ? hot : aqua}
            weight={2}
          />
        ))}
      <rect
        x={left + 16 + 18 * Math.sin(phase)}
        y={bottom}
        width={right - left - 32}
        height={13}
        rx={5}
        fill={ink}
      />
      {!f.cover && (
        <>
          <Label x={left} y={34}>
            {f.value.toFixed(2)} Hz
          </Label>
          <Label x={right} y={height - 20} anchor="end" color={aqua}>
            {title(f, '渗透深度', 'Skin depth')} · {(row(0).penetration * 1000).toFixed(1)} mm
          </Label>
        </>
      )}
    </>
  );
};

const vortex: Drawing = (f) => {
  const { height, left, right, middle } = dimensions(f);
  const half = (right - left) * 0.39;
  const bottom = height - 66;
  const open = bottom - (0.275 * (bottom - 37)) / 0.3;
  const position = (p: number) => middle + (2 * p - 1) * half;
  const level = (p: number) =>
    bottom - (rotatingWater(f.value, (2 * p - 1) * 0.16).height * (bottom - 37)) / 0.3;
  const top = path(samples(51).map((p) => [position(p), level(p)]));
  const reference = level(0.5) - ((rotatingWater(f.value, 0).rise / 2) * (bottom - 37)) / 0.3;
  return (
    <>
      <path d={`${top}V${bottom}H${position(0)}Z`} fill={water} />
      <path d={top} fill="none" stroke={aqua} strokeWidth="3" />
      <path
        d={`M${position(0)},${open}V${bottom}H${position(1)}V${open}`}
        fill="none"
        stroke={ink}
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path d={`M${middle},${open - 6}V${bottom + 11}`} stroke={muted} strokeDasharray="4 6" />
      {f.chapter > 0 && (
        <path
          d={`M${position(0)},${reference}H${position(1)}`}
          stroke={gold}
          strokeDasharray="5 5"
        />
      )}
      {f.chapter > 1 &&
        [-0.76, -0.46, 0.46, 0.76].map((p) => (
          <Arrow
            key={p}
            x={middle + p * half}
            y={bottom - 12}
            dx={
              (-Math.sign(p) *
                half *
                0.29 *
                rotatingWater(f.value, Math.abs(p * 0.16)).inwardAcceleration) /
              rotatingWater(125, 0.16).inwardAcceleration
            }
            color={hot}
          />
        ))}
      {!f.cover && (
        <>
          <Label x={left} y={33}>
            {Math.round(f.value)} rpm
          </Label>
          <Label x={right} y={height - 19} anchor="end" color={aqua}>
            {title(f, '边缘高出中心', 'Rim above centre')} ·{' '}
            {(rotatingWater(f.value, 0).rise * 100).toFixed(1)} cm
          </Label>
        </>
      )}
    </>
  );
};

const breakup: Drawing = (f) => {
  const { height, left, right, middle } = dimensions(f);
  const wave = f.value;
  const { growth, frequency } = jetMode(wave);
  const radius = f.narrow ? 27 : 35;
  const time = f.chapter === 0 ? 0 : f.chapter === 1 ? f.progress * 5 : 1 + f.progress * 3;
  const amplitude = 0.08 * (growth > 0 ? Math.exp(growth * time) : Math.cos(frequency * time));
  const length = right - left;
  const cy = height * 0.45;
  const r = (p: number) =>
    radius * (1 + amplitude * Math.sin(((p - 0.5) * length * wave) / radius));
  const points = samples(99);
  const x = (p: number) => left + p * length;
  const edges = points
    .map((p) => [x(p), cy - r(p)])
    .concat(points.toReversed().map((p) => [x(p), cy + r(p)]));
  const curveY = height - 53;
  return (
    <>
      <path
        d={path(edges) + 'Z'}
        fill={water}
        stroke={aqua}
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <path d={`M${left},${cy}H${right}`} stroke={muted} strokeDasharray="4 6" />
      {f.chapter > 0 && (
        <path
          d={`M${left},${cy - radius}H${right}M${left},${cy + radius}H${right}`}
          stroke={muted}
          strokeDasharray="3 6"
          opacity=".72"
        />
      )}
      {f.chapter > 1 && (
        <>
          <path
            d={`M${left},${curveY}H${right}`}
            stroke={grid}
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d={`M${left},${curveY}H${left + (length * (1 - 0.35)) / (1.45 - 0.35)}`}
            stroke={hot}
            strokeWidth="5"
            strokeLinecap="round"
          />
          <circle
            cx={left + (length * (wave - 0.35)) / (1.45 - 0.35)}
            cy={curveY}
            r="6"
            fill={gold}
            stroke="#fff"
            strokeWidth="1.5"
          />
        </>
      )}
      {!f.cover && (
        <>
          <Label x={left} y={33}>
            kR = {wave.toFixed(2)}
          </Label>
          <Label x={middle} y={height - 20} color={growth > 0 ? hot : aqua} anchor="middle">
            {growth > 0
              ? title(f, '小波纹增长', 'Perturbation grows')
              : title(
                  f,
                  frequency > 0 ? '小波纹振荡' : '临界波长',
                  frequency > 0 ? 'Perturbation oscillates' : 'Neutral wavelength',
                )}
          </Label>
        </>
      )}
    </>
  );
};

const tracer: Drawing = (f) => {
  const { height, left, right } = dimensions(f);
  const now =
    f.chapter === 0 ? 0 : 0.25 + (f.chapter === 1 ? f.progress : 1 + f.progress * 2) * 0.65;
  const middle = left + (right - left) * 0.55;
  const width = right - left;
  const x = (p: number) => middle + p * width * 0.45;
  const drawY = height - 66;
  const m = shearDispersion(f.value, now);
  if (f.chapter === 0) {
    const center = height * 0.52;
    const velocityScale = (width * 0.62 * f.value) / 40;
    const curve = path(
      samples(40).map((t) => [
        left + 24 + velocityScale * 4 * t * (1 - t),
        center + (t - 0.5) * 118,
      ]),
    );
    return (
      <>
        <rect x={left} y={center - 59} width={width} height={118} rx={9} fill={water} />
        <path
          d={`M${left},${center - 59}H${right}M${left},${center + 59}H${right}`}
          stroke={ink}
          strokeWidth="3"
        />
        <path d={curve} stroke={aqua} fill="none" strokeWidth="3" />
        {samples(9)
          .slice(1, -1)
          .map((t) => (
            <Arrow
              key={t}
              x={left + 24}
              y={center + (t - 0.5) * 118}
              dx={velocityScale * 4 * t * (1 - t)}
            />
          ))}
        {!f.cover && (
          <Label x={left} y={33}>
            {title(f, '从近壁到管轴', 'From wall to axis')} · Pe {f.value.toFixed(0)}
          </Label>
        )}
      </>
    );
  }
  const vmax = 3.75;
  const profile = (variance: number) =>
    path(
      samples(92)
        .map((p) => p * 2.28 - 1.23)
        .map((p) => [x(p), drawY - (tracerConcentration(p, 0, variance) / vmax) * (drawY - 62)]),
    );
  return (
    <>
      <path
        d={`M${left},${drawY}H${right}M${middle},${drawY}V54`}
        stroke={grid}
        fill="none"
        strokeWidth="2"
      />
      <path
        d={profile(m.referenceVariance)}
        stroke={muted}
        strokeDasharray="5 5"
        strokeWidth="2"
        fill="none"
      />
      <path d={profile(m.variance)} stroke={aqua} strokeWidth="3.2" fill="none" />
      {!f.cover && (
        <>
          <Label x={left} y={33}>
            {title(f, '沿管轴的浓度', 'Axial concentration')}
          </Label>
          <Label x={right} y={height - 22} anchor="end" color={aqua}>
            Dₑ / D = {(m.effective / m.molecular).toFixed(2)}
          </Label>
        </>
      )}
    </>
  );
};

const darcy: Drawing = (f) => {
  const { height, middle, left, right } = dimensions(f);
  const model = layeredDarcy(f.value);
  const top = 67,
    bottom = height - 69,
    center = (top + bottom) / 2;
  const bedWidth = right - left;
  return (
    <>
      <rect x={left} y={top} width={bedWidth} height={center - top} rx={6} fill="#e8d4a9" />
      <rect x={left} y={center} width={bedWidth} height={bottom - center} rx={6} fill="#bedbd7" />
      {samples(12)
        .slice(1, -1)
        .map((p, i) => (
          <g key={i}>
            <circle
              cx={left + bedWidth * p}
              cy={top + 11 + (i % 3) * 10}
              r={2.5}
              fill={gold}
              opacity=".55"
            />
            <circle
              cx={left + bedWidth * p}
              cy={bottom - 11 - (i % 3) * 10}
              r={4}
              fill={aqua}
              opacity=".43"
            />
          </g>
        ))}
      {f.chapter !== 1 && (
        <>
          <Arrow
            x={left + 16}
            y={(center + top) / 2}
            dx={bedWidth * 0.86 * f.value}
            color={gold}
            weight={3.2}
          />
          <Arrow
            x={left + 16}
            y={(center + bottom) / 2}
            dx={bedWidth * 0.86}
            color={aqua}
            weight={3.2}
          />
        </>
      )}
      {f.chapter > 0 &&
        [-0.24, 0, 0.24].map((p) => {
          const x = middle + p * bedWidth;
          const dy = (center - top - 14) * model.vertical;
          return (
            <g key={p}>
              <path
                d={`M${x},${top - 4}V${bottom + 4}`}
                stroke={hot}
                strokeDasharray="4 6"
                opacity=".45"
              />
              <Arrow x={x} y={top + 8} dx={0} dy={dy} color={hot} weight={3} />
              <Arrow x={x} y={center + 8} dx={0} dy={dy} color={hot} weight={3} />
            </g>
          );
        })}
      {!f.cover && (
        <>
          <Label x={left} y={34}>
            {title(f, '低渗透层比值', 'Tight layer ratio')} · {f.value.toFixed(2)}
          </Label>
          <Label x={middle} y={height - 19} anchor="middle" color={ink}>
            K∥ {model.horizontal.toFixed(2)} · K⊥ {model.vertical.toFixed(2)}
          </Label>
        </>
      )}
    </>
  );
};

const densityCurrent: Drawing = (f) => {
  const { height, left, right, middle } = dimensions(f);
  const top = 71,
    bottom = height - 68,
    center = (top + bottom) / 2;
  const t = f.chapter === 0 ? f.progress * 2.5 : f.chapter === 1 ? 2.5 + f.progress * 2 : 4.5;
  const state = densityExchange(f.value, t);
  const scale = (right - left) / 1.7;
  const offset = Math.min(state.distance * scale, (right - left) * 0.46);
  const a = middle - offset,
    b = middle + offset;
  const nose = Math.min(20, offset * 0.55);
  const boundary = `M${a},${top}Q${a},${center} ${a + nose},${center}H${b - nose}Q${b},${center} ${b},${bottom}`;
  return (
    <>
      <rect x={left} y={top} width={right - left} height={bottom - top} fill="#e6eeed" />
      <path d={`${boundary}H${left}V${top}Z`} fill="#91c8cc" stroke={aqua} strokeWidth="2" />
      <path
        d={`M${left},${top}V${bottom}H${right}V${top}`}
        fill="none"
        stroke={ink}
        strokeWidth="3.5"
      />
      <path d={`M${middle},${top - 8}V${bottom + 7}`} stroke={muted} strokeDasharray="5 6" />
      {offset > 24 && (
        <>
          <Arrow x={middle + 13} y={bottom - 17} dx={Math.min(42, offset * 0.59)} color={aqua} />
          <Arrow x={middle - 13} y={top + 16} dx={-Math.min(42, offset * 0.59)} color={hot} />
        </>
      )}
      {!f.cover && (
        <>
          <Label x={left} y={35}>
            Δρ / ρ = {f.value.toFixed(1)}‰
          </Label>
          <Label x={right} y={height - 20} anchor="end" color={aqua}>
            {(state.speed * 100).toFixed(1)} cm/s · {t.toFixed(1)} s
          </Label>
        </>
      )}
    </>
  );
};

const settling: Drawing = (f) => {
  const { height, left, right } = dimensions(f);
  const now = f.chapter === 0 ? 0 : f.chapter === 1 ? f.progress * 8 : 8;
  const base = 0.01;
  const speeds = [base, hinderedSettling(f.value)];
  const pos = [left + (right - left) * 0.22, left + (right - left) * 0.73];
  const count = Math.round((f.value / 35) * 40);
  const top = 72,
    bottom = height - 63;
  return (
    <>
      {pos.map((x, i) => {
        const rise = ((speeds[i] * now) / 0.125) * (bottom - top);
        return (
          <g key={x}>
            <rect
              x={x - 47}
              y={top}
              width="94"
              height={bottom - top}
              rx={10}
              fill="#e7f1e9"
              stroke={ink}
              strokeWidth="2"
            />
            {i > 0 &&
              Array.from({ length: count }, (_, j) => {
                // A stable permutation keeps dots separated and the marker lane clear.
                const slot = (j * 17) % 40;
                const column = slot % 8;
                const row = Math.floor(slot / 8);
                const y = top + 14 + row * 13 + rise;
                return (
                  <circle
                    key={j}
                    cx={x - 39 + 9 * column + (column >= 4 ? 15 : 0) + (row % 2) * 2}
                    cy={Math.min(bottom - 7, y)}
                    r="3.4"
                    fill={aqua}
                    opacity=".61"
                  />
                );
              })}
            <circle cx={x} cy={top + 15 + rise} r={6} fill={hot} stroke="white" strokeWidth="1.4" />
            {f.chapter > 0 && (
              <Arrow x={x} y={top + 25 + rise} dx={0} dy={speeds[i] * 2600} color={hot} />
            )}
            {!f.cover && (
              <Label x={x} y={height - 25} anchor="middle">
                {(speeds[i] * 1000).toFixed(1)} mm/s
              </Label>
            )}
          </g>
        );
      })}
      {!f.cover && (
        <Label x={left} y={34}>
          {title(f, '右筒颗粒体积分数', 'Right column solids')} · {f.value.toFixed(0)}%
        </Label>
      )}
    </>
  );
};

const drop: Drawing = (f) => {
  const { height, left, right, middle } = dimensions(f);
  const time = f.chapter === 0 ? 0 : f.chapter === 1 ? f.progress * 18 : 18;
  const radii = [48, f.value];
  const colors = [aqua, hot];
  const shapeY = height * 0.34;
  const scale = f.narrow ? 0.66 : 0.78;
  const horizontal = [middle - (right - left) * 0.25, middle + (right - left) * 0.25];
  const mapX = (t: number) => left + (t / 68) * (right - left);
  const mapY = (q: number) => height - 47 - (q / 82 ** 2) * (height * 0.29);
  return (
    <>
      {radii.map((r, i) => {
        const m = evaporatingDrop(r, time);
        const x = horizontal[i];
        const c = colors[i];
        return (
          <g key={i}>
            <circle
              cx={x}
              cy={shapeY}
              r={r * scale}
              fill="none"
              stroke={grid}
              strokeDasharray="4 5"
            />
            <circle cx={x} cy={shapeY} r={m.radius * scale} fill={c} opacity=".67" />
            {m.radius > 9 && (
              <circle
                cx={x - m.radius * scale * 0.35}
                cy={shapeY - m.radius * scale * 0.32}
                r={m.radius * scale * 0.16}
                fill="white"
                opacity=".7"
              />
            )}
            {f.chapter > 0 && (
              <>
                <path
                  d={`M${mapX(0)},${mapY(r * r)}L${mapX(m.lifetime)},${mapY(0)}`}
                  stroke={c}
                  fill="none"
                  strokeWidth="2.65"
                />
                <circle
                  cx={mapX(Math.min(time, m.lifetime))}
                  cy={mapY(m.squareRadius)}
                  r="4"
                  fill={c}
                />
              </>
            )}
          </g>
        );
      })}
      {f.chapter > 0 && <path d={`M${left},${mapY(0)}H${right}`} stroke={muted} fill="none" />}
      {!f.cover && (
        <>
          <Label x={left} y={34}>
            t = {time.toFixed(1)} s
          </Label>
          <Label x={right} y={height - 18} anchor="end" color={hot}>
            {title(f, '第二滴寿命', 'Second drop lifetime')} ·{' '}
            {evaporatingDrop(f.value, 0).lifetime.toFixed(1)} s
          </Label>
        </>
      )}
    </>
  );
};

export const transportDrawings: Record<string, Drawing> = {
  'impulsive-plate-flow': startPlate,
  'oscillatory-stokes-layer': oscillation,
  'rotating-bucket-surface': vortex,
  'liquid-jet-breakup': breakup,
  'pipe-taylor-dispersion': tracer,
  'layered-groundwater-flow': darcy,
  'lock-exchange-current': densityCurrent,
  'hindered-settling': settling,
  'droplet-evaporation-square': drop,
};
