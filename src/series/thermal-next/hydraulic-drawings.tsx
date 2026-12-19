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
  criticalFlow,
  drainingTank,
  jumpDepth,
  parallelPipes,
  piezometer,
  pipePoiseuille,
  pumpOperatingPoint,
  vaneMomentum,
} from '../../models/thermal-next/hydraulics';

// Keep the last trickle distinct from an empty tank at two-decimal precision.
const drainReading = (value: number) => (value > 0 && value < 0.01 ? '< 0.01' : value.toFixed(2));

const drain: Drawing = (f) => {
  const { height, middle, left } = dimensions(f);
  const bottom = height - 76;
  const rim = 56;
  const model = drainingTank(f.value);
  const tankX = left + 20;
  const outlet = middle + 4;
  const scale = bottom - rim - 13;
  const surfaceY = bottom - scale * model.head;
  const drop = 0.155;
  const jet = (range: number) =>
    path(samples(21).map((t) => [outlet + scale * t * range, bottom + scale * t * t * drop]));
  const initial = drainingTank(0);
  const showHead = f.chapter !== 2;
  return (
    <>
      <rect x={tankX} y={surfaceY} width={outlet - tankX} height={bottom - surfaceY} fill={water} />
      <path
        d={`M${tankX},${rim}V${bottom}H${outlet}M${outlet},${bottom - 8}V${rim}`}
        stroke={ink}
        strokeWidth="4"
        strokeLinejoin="round"
        fill="none"
      />
      <path d={`M${tankX},${surfaceY}H${outlet}`} stroke={aqua} strokeWidth="2" />
      {f.chapter < 2 && !f.cover && (
        <path
          d={jet(initial.rangeAtDrop(drop))}
          stroke={muted}
          strokeDasharray="4 5"
          strokeWidth="1.5"
          fill="none"
        />
      )}
      {model.velocity > 0 && (
        <path
          d={jet(model.rangeAtDrop(drop))}
          stroke={aqua}
          strokeWidth={Math.max(1.5, model.velocity * 1.15)}
          fill="none"
          strokeLinecap="round"
        />
      )}
      {showHead && model.head > 0.02 && (
        <>
          <line
            x1={tankX + 22}
            y1={surfaceY}
            x2={tankX + 22}
            y2={bottom}
            stroke={aqua}
            strokeDasharray="4 5"
          />
          <circle cx={tankX + 22} cy={surfaceY} r={4} fill={aqua} />
        </>
      )}
      {f.chapter === 1 && (
        <path
          d={`M${outlet + 7},${bottom - 18}h${initial.velocity * 16}`}
          stroke={muted}
          strokeDasharray="3 4"
        />
      )}
      <Arrow x={outlet + 7} y={bottom - 18} dx={model.velocity * 16} color={hot} />
      {!f.cover && (
        <>
          <Label x={tankX} y={34}>
            {title(f, '水位差', 'Head')} · {drainReading(model.head)} m
          </Label>
          <Label x={outlet + 90} y={height - 18} anchor="end" color={aqua}>
            {drainReading(model.velocity)} m/s
          </Label>
          {f.chapter === 2 && (
            <Label x={tankX} y={height - 18} color={muted}>
              {f.value.toFixed(2)} s
            </Label>
          )}
        </>
      )}
    </>
  );
};

const poiseuille: Drawing = (f) => {
  const { height, middle, left, right } = dimensions(f);
  const ref = pipePoiseuille(2);
  const estimate = pipePoiseuille(f.value);
  const y = height * 0.47;
  const radius = f.value * (f.narrow ? 16 : 22);
  const end = right - 19;
  const speedScale = (end - left - 32) / pipePoiseuille(5).centerVelocity;
  const curve = samples(25).map((t) => {
    const fraction = 2 * t - 1;
    return [
      left + 20 + pipePoiseuille(f.value, fraction).velocity * speedScale,
      y + fraction * radius,
    ];
  });
  return (
    <>
      <rect x={left} y={y - radius} width={end - left} height={radius * 2} rx="8" fill={water} />
      <path
        d={`M${left},${y - radius}H${end}M${left},${y + radius}H${end}`}
        stroke={ink}
        strokeWidth="3"
      />
      <line
        x1={left + 20}
        x2={left + 20}
        y1={y - radius}
        y2={y + radius}
        stroke={aqua}
        strokeDasharray="4 4"
      />
      <path d={path(curve)} stroke={hot} strokeWidth="2.5" fill="none" />
      {samples(9)
        .slice(1, -1)
        .map((t, i) => {
          const offset = 2 * t - 1;
          return (
            <Arrow
              key={i}
              x={left + 20}
              y={y + offset * radius}
              dx={pipePoiseuille(f.value, offset).velocity * speedScale}
            />
          );
        })}
      {f.chapter > 0 && (
        <>
          <rect x={left} y={height - 66} width={right - left} height={10} rx={5} fill={grid} />
          <rect
            x={left}
            y={height - 66}
            width={((right - left) * estimate.volumeRate) / pipePoiseuille(5).volumeRate}
            height={10}
            rx={5}
            fill={aqua}
          />
          <line
            x1={left + ((right - left) * ref.volumeRate) / pipePoiseuille(5).volumeRate}
            x2={left + ((right - left) * ref.volumeRate) / pipePoiseuille(5).volumeRate}
            y1={height - 70}
            y2={height - 51}
            stroke={hot}
            strokeWidth="2"
          />
        </>
      )}
      {!f.cover && (
        <>
          <Label x={middle} y={36} anchor="middle">
            r = {f.value.toFixed(2)} mm
          </Label>
          <Label x={middle} y={height - 23} anchor="middle" color={aqua}>
            {(estimate.volumeRate * 1e6).toFixed(2)} mL/s ·{' '}
            {(estimate.volumeRate / ref.volumeRate).toFixed(1)}×
          </Label>
        </>
      )}
    </>
  );
};

const piezometers: Drawing = (f) => {
  const { height, left, right } = dimensions(f);
  const start = left + 12,
    end = right - 12;
  const bottom = height - 50;
  const scale = (bottom - 38) / 1.3;
  const locations = [0.11, 0.38, 0.62, 0.91];
  const xmap = (t: number) => start + t * (end - start);
  const ymap = (head: number) => bottom - head * scale;
  const offsets = [0, 0.499, 0.5, 1];
  const headLine = (key: 'totalHead' | 'pressureHead') =>
    path(offsets.map((t) => [xmap(t), ymap(piezometer(f.value, t)[key])]));
  return (
    <>
      <path
        d={`M${start},${bottom - 13}H${xmap(0.5) - 20}L${xmap(0.5) + 12},${bottom - 8}H${end}M${start},${bottom + 13}H${xmap(0.5) - 20}L${xmap(0.5) + 12},${bottom + 8}H${end}`}
        stroke={ink}
        fill="none"
        strokeWidth="3"
      />
      <path
        d={headLine('pressureHead')}
        stroke={aqua}
        strokeDasharray="5 5"
        strokeWidth="1.7"
        fill="none"
      />
      {f.chapter > 0 && (
        <path
          d={headLine('totalHead')}
          stroke={hot}
          strokeDasharray="2 6"
          strokeWidth="2.4"
          fill="none"
        />
      )}
      {locations.map((t) => {
        const x = xmap(t),
          sample = piezometer(f.value, t);
        const y = ymap(sample.pressureHead);
        return (
          <g key={t}>
            <rect
              x={x - 5}
              y={33}
              width={10}
              height={bottom - 34}
              rx="5"
              fill="#f4faf5"
              stroke={grid}
            />
            <rect x={x - 3} y={y} width={6} height={bottom - y} rx="3" fill={aqua} />
            {f.chapter > 1 && (
              <line
                x1={x + 12}
                x2={x + 12}
                y1={y}
                y2={ymap(sample.totalHead)}
                stroke={hot}
                strokeWidth="2"
              />
            )}
          </g>
        );
      })}
      {!f.cover && (
        <Label x={end} y={height - 18} anchor="end" color={aqua}>
          Q = {f.value.toFixed(2)} L/s
        </Label>
      )}
    </>
  );
};

const branchFlow: Drawing = (f) => {
  const { height, left, right, middle } = dimensions(f);
  const y = height / 2;
  const start = left + 34,
    end = right - 34;
  const offsets = [-57, 57];
  const flows = parallelPipes(f.value);
  return (
    <>
      <path
        d={`M${left},${y}H${start}M${end},${y}H${right}`}
        stroke={ink}
        strokeWidth="11"
        strokeLinecap="round"
      />
      {offsets.map((offset, i) => {
        const flow = i ? flows.branchTwo : flows.branchOne;
        const lane = y + offset;
        const run = `M${start},${y}Q${start + 16},${lane} ${start + 42},${lane}H${end - 42}Q${end - 16},${lane} ${end},${y}`;
        return (
          <g key={offset}>
            <path
              d={run}
              fill="none"
              stroke={ink}
              strokeWidth={(i ? f.value : 1) * 10 + 4}
              strokeLinecap="round"
            />
            <path
              d={run}
              fill="none"
              stroke={water}
              strokeWidth={(i ? f.value : 1) * 10}
              strokeLinecap="round"
            />
            {f.chapter > 0 && (
              <Arrow x={middle - 27} y={lane} dx={54 * flow} color={aqua} weight={3} />
            )}
            {!f.cover && (
              <Label x={middle} y={lane + (i ? 38 : -22)} color={i ? hot : aqua} anchor="middle">
                {(flow * 100).toFixed(1)}%
              </Label>
            )}
          </g>
        );
      })}
      <circle cx={start} cy={y} r={5} fill={gold} />
      <circle cx={end} cy={y} r={5} fill={gold} />
      {!f.cover && f.chapter > 1 && (
        <Label x={middle} y={height - 24} anchor="middle">
          r₂ / r₁ = {f.value.toFixed(2)}
        </Label>
      )}
    </>
  );
};

const pump: Drawing = (f) => {
  const { height, left, right } = dimensions(f);
  const m = pumpOperatingPoint(f.value);
  const xmax = 5.1;
  const bottom = height - 61;
  const x = (q: number) => left + 17 + ((right - left - 25) * q) / xmax;
  const y = (head: number) => bottom - (head * (bottom - 42)) / 8;
  const systemCurve = (resistance: number) =>
    path(
      samples(41)
        .map((t) => t * xmax)
        .filter((q) => 2 + resistance * q * q <= 8)
        .map((q) => [x(q), y(2 + resistance * q * q)]),
    );
  return (
    <>
      {[0, 2, 4, 6, 8].map((v) => (
        <path key={v} d={`M${x(0)},${y(v)}H${x(xmax)}`} stroke={grid} />
      ))}
      <path d={`M${x(0)},${y(8)}V${bottom}H${x(xmax)}`} stroke={ink} fill="none" strokeWidth="2" />
      <path
        d={path(samples(42).map((t) => [x(t * xmax), y(m.pumpHead(t * xmax))]))}
        stroke={aqua}
        strokeWidth="3"
        fill="none"
      />
      {f.chapter > 1 && (
        <path d={systemCurve(0.08)} stroke={muted} strokeDasharray="5 5" fill="none" opacity=".7" />
      )}
      <path d={systemCurve(f.value)} stroke={hot} strokeWidth="3" fill="none" />
      <path
        d={`M${x(0)},${y(m.head)}H${x(m.flow)}V${bottom}`}
        stroke={muted}
        strokeDasharray="3 5"
        fill="none"
      />
      <circle cx={x(m.flow)} cy={y(m.head)} r="6" fill={gold} stroke="#fff" strokeWidth="2" />
      {!f.cover && (
        <>
          <Label x={x(0)} y={31}>
            {title(f, '扬程', 'Head')} · m
          </Label>
          <Label x={x(xmax)} y={height - 22} anchor="end" color={aqua}>
            {m.flow.toFixed(2)} L/s · {m.head.toFixed(2)} m
          </Label>
        </>
      )}
    </>
  );
};

const jetVane: Drawing = (f) => {
  const { height, middle, left } = dimensions(f);
  const m = vaneMomentum(f.value);
  const forceY = Math.abs(m.forceY) < 0.005 ? 0 : m.forceY;
  const cy = height * 0.56;
  const bend = 25;
  const first = middle + bend * Math.sin(m.angle);
  const second = cy - bend * (1 - Math.cos(m.angle));
  const tail = f.narrow ? 66 : 100;
  const jet = `M${left},${cy}H${middle}${m.angle > 0 ? `A${bend},${bend} 0 0 0 ${first},${second}` : ''}L${first + tail * Math.cos(m.angle)},${second - tail * Math.sin(m.angle)}`;
  const radius = bend + 9;
  const guide = m.angle
    ? `M${middle},${cy + 9}A${radius},${radius} 0 0 0 ${middle + radius * Math.sin(m.angle)},${cy - bend + radius * Math.cos(m.angle)}`
    : '';
  return (
    <>
      <path
        d={`M${left},${cy - 12}H${left + 31}L${left + 49},${cy - 6}M${left},${cy + 12}H${left + 31}L${left + 49},${cy + 6}`}
        fill="none"
        stroke={ink}
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path d={jet} stroke={water} strokeWidth="10" fill="none" strokeLinecap="round" />
      <path
        d={jet}
        stroke={aqua}
        strokeWidth="2"
        fill="none"
        strokeDasharray="5 7"
        strokeDashoffset={-12 * 12 * m.speed * f.progress}
      />
      <path d={guide} stroke={ink} strokeWidth="4" fill="none" strokeLinecap="round" />
      {f.chapter > 0 && (
        <Arrow
          x={middle}
          y={cy + 27}
          dx={m.forceX * 31}
          dy={-m.forceY * 31}
          color={hot}
          weight={3.8}
        />
      )}
      {!f.cover && (
        <>
          <Label x={left} y={37}>
            {title(f, '转向角', 'Turn')} · {Math.round(f.value)}°
          </Label>
          <Label x={middle} y={height - 20} anchor="middle" color={hot}>
            Fₓ {m.forceX.toFixed(2)} N · Fᵧ {forceY.toFixed(2)} N
          </Label>
        </>
      )}
    </>
  );
};

const jump: Drawing = (f) => {
  const { height, left, right, middle } = dimensions(f);
  const state = jumpDepth(f.value);
  const bed = height - 68;
  const scale = (bed - 50) / 0.68;
  const y1 = bed - state.upstreamDepth * scale,
    y2 = bed - state.downstreamDepth * scale;
  const transition = f.narrow ? 25 : 43;
  const profile = `M${left},${y1}H${middle - transition}C${middle + 5},${y1} ${middle - 12},${y2} ${middle + transition},${y2}H${right}`;
  return (
    <>
      <path d={`${profile}V${bed}H${left}Z`} fill={water} />
      <path d={profile} stroke={aqua} strokeWidth="2.7" fill="none" />
      <path d={`M${left},${bed}H${right}`} stroke={ink} strokeWidth="4" strokeLinecap="round" />
      <Arrow x={left + 13} y={(bed + y1) / 2} dx={state.upstreamVelocity * 21} />
      <Arrow x={middle + transition + 7} y={(bed + y2) / 2} dx={state.downstreamVelocity * 21} />
      {f.chapter > 0 && (
        <path
          d={`M${middle},${y2 + 20}q30,-25 45,0q7,15 -15,15q-9,0 -12,-7`}
          fill="none"
          stroke={hot}
          opacity={Math.min(1, (f.value - 1) / 0.65)}
          strokeDasharray="4 4"
          strokeWidth="2"
        />
      )}
      {!f.cover && (
        <>
          <Label x={left} y={37}>
            Fr = {f.value.toFixed(2)}
          </Label>
          <Label x={right} y={height - 23} anchor="end" color={aqua}>
            {state.upstreamDepth.toFixed(2)} → {state.downstreamDepth.toFixed(2)} m
          </Label>
        </>
      )}
    </>
  );
};

const flume: Drawing = (f) => {
  const { width, height, middle, left, right } = dimensions(f);
  const model = criticalFlow(f.value);
  if (f.chapter === 0) {
    const center = height / 2,
      gap = f.value * 62;
    const bank = `M${left},${center - 82}Q${middle - 112},${center - 82} ${middle - 54},${center - gap}H${middle + 54}Q${middle + 112},${center - 82} ${right},${center - 82}`;
    return (
      <>
        <path
          d={`${bank}V${center + 82}Q${middle + 112},${center + 82} ${middle + 54},${center + gap}H${middle - 54}Q${middle - 112},${center + 82} ${left},${center + 82}Z`}
          fill={water}
          stroke={ink}
          strokeWidth="2.5"
        />
        {[-1, 0, 1].map((i) => (
          <path
            key={i}
            d={`M${left + 9},${center + i * 45}Q${middle - 115},${center + i * 45} ${middle - 48},${center + i * gap * 0.64}H${middle + 48}Q${middle + 115},${center + i * 45} ${right - 9},${center + i * 45}`}
            fill="none"
            stroke={aqua}
            strokeWidth="2"
          />
        ))}
        {!f.cover && (
          <Label x={middle} y={height - 21} anchor="middle">
            {title(f, '喉宽', 'Throat width')} · {f.value.toFixed(2)} m
          </Label>
        )}
      </>
    );
  }
  const top = 48,
    bottom = height - 62;
  const mapx = (v: number) => left + ((right - left) * (v - 0.07)) / 0.81;
  const mapy = (v: number) => bottom - ((bottom - top) * v) / 1.03;
  return (
    <>
      <path d={`M${left},${top}V${bottom}H${right}`} fill="none" stroke={ink} strokeWidth="2" />
      {[0.25, 0.5, 0.75, 1].map((y) => (
        <path key={y} d={`M${left},${mapy(y)}H${right}`} stroke={grid} />
      ))}
      <path
        d={path(
          samples(90)
            .map((i) => 0.07 + i * 0.81)
            .filter((depth) => model.energy(depth) < 1.03)
            .map((depth) => [mapx(depth), mapy(model.energy(depth))]),
        )}
        stroke={aqua}
        strokeWidth="3"
        fill="none"
      />
      <path
        d={`M${mapx(model.criticalDepth)},${mapy(model.energy(model.criticalDepth))}V${bottom}`}
        stroke={hot}
        fill="none"
        strokeDasharray="4 5"
      />
      <circle
        cx={mapx(model.criticalDepth)}
        cy={mapy(model.energy(model.criticalDepth))}
        r="6"
        fill={hot}
      />
      {!f.cover && (
        <>
          <Label x={left} y={32}>
            {title(f, '比能', 'Specific energy')}
          </Label>
          <Label x={width - right + left} y={height - 22} color={aqua}>
            {title(f, '临界水深', 'Critical depth')} · {model.criticalDepth.toFixed(3)} m
          </Label>
        </>
      )}
    </>
  );
};

export const hydraulicDrawings: Record<string, Drawing> = {
  'torricelli-drain': drain,
  'poiseuille-radius': poiseuille,
  'pipe-piezometers': piezometers,
  'parallel-pipe-flow': branchFlow,
  'pump-operating-point': pump,
  'jet-vane-momentum': jetVane,
  'hydraulic-jump': jump,
  'critical-flume': flume,
};
