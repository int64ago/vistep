import { browserLocale, t } from '../../i18n';
import {
  printerDrive as drive,
  printerMotion,
  involuteOutline,
  meshedAngle,
} from '../../models/mechanisms';
import type { PrinterVisualState } from './printerModel';

const gears = [drive.drum, drive.charge, drive.developer];
const outline = gears.map(
  (wheel) =>
    involuteOutline(drive.module, wheel.teeth)
      .map((p, j) => `${j ? 'L' : 'M'}${p.x.toFixed(4)} ${p.y.toFixed(4)}`)
      .join('') + 'Z',
);
const ink = '#203e40';
const copper = '#ae5728';
const paper = '#fffdf8';

/** Side elevation of the same roller train, in the model's x/y plane. */
export default function PrinterFlat(props: PrinterVisualState) {
  const { theta, rotation, paperX, selectedRow } = printerMotion(props.progress, props.selected);
  const onDrum = theta > -Math.PI / 2;
  const px = onDrum ? drive.drum.x + 0.652 * Math.cos(theta) : paperX + (selectedRow - 3.5) * 0.18;
  const py = onDrum ? drive.drum.y + 0.652 * Math.sin(theta) : 0.66;
  const phase = Math.min(5, Math.floor(props.progress));
  const en = browserLocale() === 'en';
  return (
    <svg
      viewBox="0 0 684 444"
      role="img"
      aria-label={t('打印机二维剖面，橙色像素沿鼓面转移到纸上')}
    >
      <g transform="translate(282 332) scale(72 -72)" strokeLinecap="round" strokeLinejoin="round">
        <path d="M-3.5 .59H5.15" stroke="#b0beb4" strokeWidth=".046" />
        <path
          d="M-3.48 .67H4.8l-.15 .1m.15-.1-.15-.1"
          stroke="#a5b6ae"
          fill="none"
          strokeWidth=".022"
          strokeDasharray=".07 .07"
        />
        <rect
          x={paperX - 0.89}
          y=".604"
          width="1.78"
          height=".072"
          rx=".022"
          fill={paper}
          stroke={ink}
          strokeWidth=".022"
        />
        {props.pattern.map((row, i) =>
          row.includes('1') && paperX + (i - 3.5) * 0.18 >= drive.drum.x ? (
            <path
              key={i}
              d={`M${paperX + (i - 3.5) * 0.18 - 0.065} .69h.13`}
              stroke={ink}
              strokeWidth=".044"
            />
          ) : null,
        )}
        <g fill={ink}>
          <path d="M.07 2.67H1.36V2L.56 1.64H.28L.55 2.08H.07Z" />
          <path d="M.18 2.53H1.24V2.1L.75 1.9" stroke="#557671" fill="none" strokeWidth=".05" />
          <rect x="-3.15" y="2.68" width=".82" height=".34" rx=".065" />
          <rect x="-2.69" y="2.76" width=".25" height=".18" fill="#e3a773" />
          <path d="M-.85 2.69l.37.37" fill="none" stroke={ink} strokeWidth=".095" />
          {[-3, -2.35, 0.8, 3.1].map((x) => (
            <circle key={x} cx={x} cy=".78" r=".105" />
          ))}
          <circle cx={drive.drum.x} cy=".441" r=".2" />
          <circle cx={drive.fuser.x} cy=".391" r=".25" />
        </g>
        <path
          d="M-2.34 2.85H-.65V1.93"
          stroke="#e46025"
          strokeWidth=".042"
          fill="none"
          opacity={phase === 1 ? 1 : 0.2}
        />
        <g
          transform={`translate(${drive.fuser.x} ${drive.fuser.y}) rotate(${(((rotation * drive.drum.radius) / drive.fuser.radius) * 180) / Math.PI})`}
        >
          <circle r={drive.fuser.radius} fill={copper} />
          <circle
            r=".183"
            stroke="#f5ca83"
            strokeWidth=".03"
            fill={phase >= 4 ? '#ffb051' : '#e19154'}
          />
          <path d="M0 .12V.21" stroke={paper} strokeWidth=".03" />
        </g>
        {gears.map((w, i) => {
          const angle = i
            ? meshedAngle(
                rotation,
                drive.drum.teeth,
                w.teeth,
                Math.atan2(w.y - drive.drum.y, w.x - drive.drum.x),
              )
            : rotation;
          return (
            <g key={i} transform={`translate(${w.x} ${w.y}) rotate(${(angle * 180) / Math.PI})`}>
              <circle r={w.radius} fill={i ? ink : '#18786f'} />
              <circle
                r={w.radius * 0.84}
                stroke={i ? '#789990' : '#9bddd0'}
                strokeWidth=".016"
                fill="none"
              />
              <path d={outline[i]} fill="#b1d0c9" stroke={ink} strokeWidth=".008" />
              <path d={`M0 .04V${w.radius * 0.75}`} stroke={paper} strokeWidth=".025" />
              <circle r=".044" fill={ink} />
            </g>
          );
        })}
        <g transform={`translate(${px} ${py})`} strokeWidth=".027">
          <circle r=".14" fill={paper} stroke={copper} />
          <circle r=".078" fill="#de6222" />
        </g>
      </g>
      <g fill="none" stroke="#7d968d" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M86 77v28M335 77v49M534 77v97l-80 62M136 357v-47l59-40M344 358v-20l-90-33" />
      </g>
      <g textAnchor="middle" fontSize="36" fill={ink} fontWeight="550">
        <text x="86" y="58" fill={phase === 1 ? copper : ink}>
          {en ? 'Laser' : '激光'}
        </text>
        <text x="335" y="58" fill={phase === 2 ? copper : ink}>
          {en ? 'Toner' : '墨粉'}
        </text>
        <text x="534" y="58" fill={phase === 4 ? copper : ink}>
          {en ? 'Fuser' : '定影辊'}
        </text>
        <text x="136" y="400" fill="#19695e">
          {en ? 'Drum' : '感光鼓'}
        </text>
        <text x="344" y="400" fill={phase === 3 ? copper : ink}>
          {en ? 'Transfer' : '转印辊'}
        </text>
      </g>
    </svg>
  );
}
