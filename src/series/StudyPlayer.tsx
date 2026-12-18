import { useEffect, useId, useRef, useState } from 'react';
import { browserLocale } from '../i18n';
import { ease, useShowcase } from '../components/lab/FilmContext';
import type { Drawing, Frame } from './types';
import './studies.css';

export interface Instrument {
  label: [string, string];
  control: [string, string];
  min: number;
  max: number;
  step: number;
  initial: number;
  unit?: string;
  stops: [number, number][];
  /** Chapter-relative comparison frames. Omit repeated examples with null. */
  samples?: (number | null)[];
}

export function studyFrame(
  scene: Instrument,
  chapter: number,
  progress: number,
  en: boolean,
  narrow: boolean,
): Frame {
  const index = Math.min(Math.max(chapter, 0), scene.stops.length - 1);
  const [from, to] = scene.stops[index];
  // Leave room at each end to observe the reference and the resulting state.
  const ratio = ease(Math.max(0, Math.min(1, (progress - 0.08) / 0.8)));
  return { chapter: index, progress, value: from + (to - from) * ratio, en, narrow };
}

/** Replay a representative chapter state on the instrument's actual input grid. */
export function exampleFrame(scene: Instrument, chapter: number, en: boolean, narrow: boolean) {
  const progress = scene.samples?.[chapter] ?? 1;
  const frame = studyFrame(scene, chapter, progress, en, narrow);
  const tick = Math.round((frame.value - scene.min) / scene.step);
  frame.value = Number((scene.min + tick * scene.step).toPrecision(12));
  return frame;
}

export function createStudy(scene: Instrument, draw: Drawing) {
  function StudyPlayer() {
    const director = useShowcase();
    const figure = useRef<HTMLDivElement>(null);
    const [narrow, setNarrow] = useState(
      () => typeof window !== 'undefined' && window.innerWidth <= 600,
    );
    const [input, setInput] = useState<{ value: number } | { example: number }>({
      value: scene.initial,
    });
    const id = useId();
    const en = browserLocale() === 'en';
    useEffect(() => {
      if (!figure.current) return;
      const resize = new ResizeObserver(([size]) => setNarrow(size.contentRect.width <= 520));
      resize.observe(figure.current);
      return () => resize.disconnect();
    }, []);
    // Manual changes use the complete model. Some early shots deliberately
    // omit the variable being adjusted (e.g. a disconnected electrical load).
    const frame = director.watch
      ? studyFrame(scene, director.chapter, director.chapterProgress, en, narrow)
      : 'example' in input
        ? exampleFrame(scene, input.example, en, narrow)
        : { chapter: scene.stops.length - 1, progress: 1, value: input.value, en, narrow };
    return (
      <div ref={figure} className="principle-study">
        <svg
          className="principle-drawing"
          viewBox={narrow ? '0 0 360 300' : '0 0 600 360'}
          role="img"
          aria-label={scene.label[en ? 1 : 0]}
        >
          {draw(frame)}
        </svg>
        {!director.watch && (
          <div className="principle-settings">
            <div className="principle-input">
              <label htmlFor={id}>{scene.control[en ? 1 : 0]}</label>
              <output htmlFor={id}>
                {frame.value}
                {scene.unit ? ' ' + scene.unit : ''}
              </output>
              <input
                id={id}
                type="range"
                min={scene.min}
                max={scene.max}
                step={scene.step}
                value={frame.value}
                onChange={(event) => setInput({ value: event.currentTarget.valueAsNumber })}
              />
            </div>
            <label className="principle-examples">
              <span>{en ? 'Chapter examples' : '章节示例'}</span>
              <select
                value={'example' in input ? input.example : ''}
                onChange={(event) => setInput({ example: Number(event.currentTarget.value) })}
              >
                <option value="" disabled>
                  {en ? 'Choose an example' : '选取示例进行对照'}
                </option>
                {director.chapters.map((item, i) =>
                  scene.samples?.[i] === null ? null : (
                    <option key={item.id} value={i}>
                      {String(i + 1).padStart(2, '0')} · {en ? item.titleEn : item.title}
                    </option>
                  ),
                )}
              </select>
            </label>
          </div>
        )}
      </div>
    );
  }
  return StudyPlayer;
}
