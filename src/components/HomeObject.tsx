import { browserLocale, t } from '../i18n';
import { lazy, Suspense, useState, useEffect, useRef, useCallback } from 'react';
import { useSimulation } from './lab/useSimulation';
import { FilmContext } from './lab/FilmContext';
import {
  printPreview,
  printSteps,
  previewDuration,
  printStepTime,
  printSelection,
  printPattern,
} from '../lib/print-preview';
import PrinterFlat from './three/PrinterFlat';

function OfflinePrinter({
  preview,
  ...printer
}: React.ComponentProps<typeof import('./three/PrinterStudio').default>) {
  const onFailure = preview?.onFailure;
  useEffect(() => {
    onFailure?.();
  }, [onFailure]);
  return (
    <div className="print-slice">
      <PrinterFlat {...printer} />
    </div>
  );
}
const PrinterStudio = lazy(() =>
  import('./three/PrinterStudio').catch(() => ({ default: OfflinePrinter })),
);

export default function HomeObject() {
  if (document.documentElement.hasAttribute('data-unsupported'))
    return (
      <div className="opening-object browser-support-inline">
        {t('首页演示需要受支持的浏览器。')}
      </div>
    );
  return <PrinterPreview />;
}

function PrinterPreview() {
  const en = browserLocale() === 'en';
  const lang = en ? 1 : 0;
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [flat, setFlat] = useState(false);
  const [noWebGL, setNoWebGL] = useState(false);
  const [ready, setReady] = useState(false);
  const [inRange, setInRange] = useState(false);
  const clock = useRef(0);
  const guide = useRef<SVGPathElement>(null);
  const { step, progress, fraction } = printPreview(time);
  const ended = time >= previewDuration;
  const frame = printSteps[step];
  const seek = (target: number, play = false) => {
    clock.current = target;
    setTime(target);
    setPlaying(play);
  };
  const fallback = useCallback(() => {
    setNoWebGL(true);
    setReady(true);
  }, []);
  const mark = useCallback((x: number, y: number) => {
    const el = guide.current;
    if (el) el.setAttribute('d', `M 7 7 V ${Math.max(8, y - 6)} Q 7 ${y} 13 ${y} H ${x}`);
  }, []);
  const host = useSimulation(
    (dt) => {
      clock.current = Math.min(previewDuration, clock.current + dt);
      if (clock.current - time >= 1 / 30 || clock.current >= previewDuration)
        setTime(clock.current);
      if (clock.current === previewDuration) setPlaying(false);
    },
    playing && (ready || flat),
    // Each stage lasts four seconds. Never skip a whole contact even on
    // software WebGL, but let low frame rates follow the preview clock.
    0.5,
  );
  useEffect(() => {
    // Direct links to the catalogue should not initialize an offscreen renderer.
    const observer = new IntersectionObserver((entries) => {
      if (entries.at(-1)?.isIntersecting) {
        setInRange(true);
        observer.disconnect();
      }
    });
    const figure = host.current?.querySelector('.print-figure');
    if (figure) observer.observe(figure);
    return () => observer.disconnect();
  }, [host]);
  useEffect(() => {
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    setPlaying(!mq.matches);
    const change = () => {
      if (mq.matches) setPlaying(false);
    };
    mq.addEventListener('change', change);
    return () => mq.removeEventListener('change', change);
  }, []);
  const printer = {
    progress,
    exploded: true,
    pattern: printPattern,
    selected: printSelection,
    charges: step < 2,
    view: 'perspective' as const,
  };
  const section = flat || noWebGL;
  const label = playing
    ? t('暂停首页演示')
    : ended
      ? en
        ? 'Replay preview'
        : '重播首页演示'
      : t('播放首页演示');
  return (
    <div
      className="home-object"
      ref={host}
      data-step={step}
      data-view={section ? 'section' : 'perspective'}
    >
      <div className="print-figure">
        <div className="print-key">
          <span aria-hidden="true" className="print-sample" />
          {en ? 'Follow one dot' : '追踪一个像素'}
        </div>
        {!noWebGL && (
          <button className="print-view" type="button" onClick={() => setFlat(!flat)}>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.45"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m3 7 9-4 9 4-9 4zM3 7v10l9 4 9-4V7m-9 4v10" />
              {!flat && <path d="m2 12 10 4.4L22 12" />}
            </svg>
            {flat ? (en ? '3D view' : '看立体') : en ? 'Section' : '看剖面'}
          </button>
        )}
        <FilmContext.Provider
          value={{
            watch: true,
            playing,
            time,
            chapter: step,
            run: 0,
            duration: previewDuration,
            chapters: [],
            chapterTime: fraction * printStepTime,
            chapterProgress: fraction,
          }}
        >
          {section || !inRange ? (
            <div className="print-slice">
              <PrinterFlat {...printer} />
            </div>
          ) : (
            <Suspense
              fallback={
                <div className="print-slice">
                  <PrinterFlat {...printer} />
                </div>
              }
            >
              <PrinterStudio
                {...printer}
                preview={{ mark, onFailure: fallback, onReady: () => setReady(true) }}
              />
            </Suspense>
          )}
        </FilmContext.Provider>
        {!section && (
          <svg
            className="print-guide"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              ref={guide}
              fill="none"
              stroke="currentColor"
              vectorEffect="non-scaling-stroke"
              strokeDasharray="2 4"
              strokeLinecap="round"
            />
          </svg>
        )}
      </div>
      <div className="print-controls">
        <div className="print-caption">
          <button
            className="object-toggle"
            type="button"
            onClick={() => seek(ended ? 0 : clock.current, !playing)}
            aria-label={label}
            title={label}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path
                d={
                  playing
                    ? 'M9 6v12M15 6v12'
                    : ended
                      ? 'M4 10a8 8 0 1 1 1.1 6M4 4v6h6'
                      : 'M8 5l11 7-11 7Z'
                }
              />
            </svg>
          </button>
          <p key={step} aria-live={playing ? 'off' : 'polite'}>
            {frame.caption[lang]}
          </p>
          <span className="print-counter" aria-hidden="true">
            0{step + 1} / 06
          </span>
        </div>
        <div className="print-steps" role="group" aria-label={en ? 'Printing stages' : '打印步骤'}>
          {printSteps.map(({ name }, i) => (
            <button
              key={i}
              type="button"
              aria-pressed={i === step}
              className={i < step ? 'is-past' : undefined}
              onClick={() => seek(i * printStepTime)}
            >
              <span className="print-rule">
                <span
                  style={{ transform: `scaleX(${step === i ? fraction : i < step ? 1 : 0})` }}
                />
              </span>
              {name[lang]}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
