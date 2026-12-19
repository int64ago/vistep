import { useMemo } from 'react';
import { t } from '../../i18n';
import { distance, locate } from '../../models/gps';
const target = [150, 110];
const configurations = [
  [
    [30, 30],
    [265, 30],
    [265, 195],
    [30, 195],
  ],
  [
    [35, 25],
    [65, 20],
    [100, 25],
    [140, 20],
  ],
];
export default function GpsGeometry({ progress }: { progress: number }) {
  const solutions = useMemo(
    () =>
      configurations.map((sats) =>
        Array.from({ length: 36 }, (_, j) => {
          const ranges = sats.map(
            (s, i) => distance(s, target) + Math.sin((j + 1) * (i + 1) * 2.399) * 0.8,
          );
          return locate(sats, ranges, 2, false, [151, 111])?.position ?? target;
        }),
      ),
    [],
  );
  const visible = Math.min(36, 1 + Math.floor(progress * 36));
  return (
    <div
      className="gps-geometry"
      role="img"
      aria-label={t('同等测距误差下，分散与集中信号源的定位结果')}
    >
      {configurations.map((sats, k) => {
        const sample = solutions[k].slice(0, visible);
        const rms = Math.sqrt(
          sample.reduce((n, p) => n + distance(p, target) ** 2, 0) / sample.length,
        );
        return (
          <div key={k} className="gps-spread">
            <b>
              {k === 0 ? t('分散分布') : t('集中分布')} <span>RMS = {rms.toFixed(2)}</span>
            </b>
            <svg viewBox="0 0 300 220" aria-hidden="true">
              {sats.map((s, i) => (
                <g key={i}>
                  <line
                    x1={s[0]}
                    y1={s[1]}
                    x2={target[0]}
                    y2={target[1]}
                    stroke="#89a5bd"
                    strokeWidth="1.6"
                    opacity=".64"
                  />
                  <path d={`M${s[0] - 11} ${s[1]}h22`} stroke="#99c4df" strokeWidth="6" />
                  <rect x={s[0] - 4} y={s[1] - 6} width="8" height="12" rx="2" fill="#d5e6ef" />
                </g>
              ))}
              <circle cx={target[0]} cy={target[1]} r="8" fill="#6cb5ff" />
              {sample.map((p, i) => (
                <circle
                  key={i}
                  cx={target[0] + (p[0] - target[0]) * 12}
                  cy={target[1] + (p[1] - target[1]) * 12}
                  r="4"
                  fill="#f5b974"
                  opacity=".82"
                />
              ))}
            </svg>
          </div>
        );
      })}
      <div className="gps-magnification">{t('相同误差样本 · 位置偏差放大 12 倍')}</div>
    </div>
  );
}
