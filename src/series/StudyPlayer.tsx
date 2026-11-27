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

export function createStudy(scene: Instrument, draw: Drawing) {
  function StudyPlayer() {
    const director = useShowcase();
    const figure = useRef<HTMLDivElement>(null);
    const [narrow, setNarrow] = useState(
      () => typeof window !== 'undefined' && window.innerWidth <= 600,
    );
    const [value, setValue] = useState(scene.initial);
    const [chapter, setChapter] = useState<number | null>(null);
    const id = useId();
    const en = browserLocale() === 'en';
    useEffect(() => {
      if (!figure.current) return;
      const resize = new ResizeObserver(([size]) => setNarrow(size.contentRect.width <= 520));
      resize.observe(figure.current);
      return () => resize.disconnect();
    }, []);
    const frame = studyFrame(scene, director.chapter, director.chapterProgress, en, narrow);
    if (!director.watch) {
      frame.value = value;
      frame.chapter = chapter ?? scene.stops.length - 1;
      frame.progress = 1;
    }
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
            <label htmlFor={id}>
              {scene.control[en ? 1 : 0]}{' '}
              <output>
                {value}
                {scene.unit ? ' ' + scene.unit : ''}
              </output>
            </label>
            <input
              id={id}
              type="range"
              min={scene.min}
              max={scene.max}
              step={scene.step}
              value={value}
              onChange={(event) => setValue(event.currentTarget.valueAsNumber)}
            />
            <select
              aria-label={en ? 'View' : '观察视角'}
              value={frame.chapter}
              onChange={(event) => setChapter(Number(event.currentTarget.value))}
            >
              {director.chapters.map((item, i) => (
                <option key={item.id} value={i}>
                  {en ? item.titleEn : item.title}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
    );
  }
  return StudyPlayer;
}
