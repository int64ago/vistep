import { t } from '../../i18n';
import { createPortal } from 'react-dom';
import { useCallback, useMemo, useEffect, useRef, useState, type ReactNode } from 'react';
import '../../styles/player.css';
import { FilmCaption, FilmTimeline, FilmChapters, PlayIcon } from './FilmControls';
import { useSimulation } from './useSimulation';
import { useNarration } from './useNarration';
import {
  filmWindow,
  filmRunningTime,
  type Film,
  type FilmSelection,
  type Soundtrack,
} from '../../lib/film';
import { FilmContext } from './FilmContext';
import { useFilmLinks } from './useFilmLinks';
import { useVisibility } from './useVisibility';
export { FilmContext, useShowcase, ramp, ease } from './FilmContext';

export default function Showcase({
  slug,
  film,
  track,
  children,
  selection,
}: {
  slug: string;
  film: Film;
  track?: Soundtrack;
  children: ReactNode;
  selection?: FilmSelection;
}) {
  const playbackWindow = useMemo(() => filmWindow(film, selection), [film, selection]);
  const start = playbackWindow.start,
    end = playbackWindow.end;
  const [watch, setWatch] = useState(true),
    [playing, setPlaying] = useState(false),
    [time, setTime] = useState(start),
    [run, setRun] = useState(0),
    [switching, setSwitching] = useState(false),
    [promptDismissed, setPromptDismissed] = useState(false);
  // A second transport at the top of long lessons never obscures a model
  // or caption. Without hydration the server-rendered duration remains.
  const [timeSlot] = useState(() =>
    typeof document === 'undefined' ? null : document.querySelector?.('[data-film-duration]'),
  );
  const resumeAfterExplore = useRef(false);
  const clock = useRef(start),
    refresh = useRef(0),
    switchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { host, visible, reducedMotion } = useVisibility();
  const voice = useNarration(
    slug,
    watch && playing,
    visible,
    run,
    () => {
      clock.current = end;
      setTime(end);
      setPlaying(false);
    },
    track,
    start,
    () => setPlaying(false),
  );
  const advancing = watch && playing && visible && (!voice.enabled || !voice.waiting);
  useSimulation((dt) => {
    clock.current = Math.min(
      end,
      Math.max(start, voice.enabled ? voice.currentTime() : clock.current + dt),
    );
    refresh.current += dt;
    if (refresh.current >= 1 / 30 || clock.current === end) {
      setTime(clock.current);
      refresh.current = 0;
    }
    if (clock.current >= end) setPlaying(false);
  }, advancing);
  useEffect(() => {
    setPlaying(!matchMedia('(prefers-reduced-motion: reduce)').matches);
    return () => {
      if (switchTimer.current) clearTimeout(switchTimer.current);
    };
  }, []);
  useEffect(() => {
    if (reducedMotion) {
      resumeAfterExplore.current = false;
      setPlaying(false);
    }
  }, [reducedMotion]);
  const replay = () => {
    if (switchTimer.current) clearTimeout(switchTimer.current);
    setSwitching(false);
    clock.current = start;
    refresh.current = 0;
    setTime(start);
    setRun((n) => n + 1);
    setWatch(true);
    setPlaying(true);
  };
  const { seek: seekAudio } = voice;
  const seek = useCallback(
    (value: number, play = false) => {
      if (switchTimer.current) clearTimeout(switchTimer.current);
      setSwitching(false);
      const next = Math.max(start, Math.min(end, value));
      clock.current = next;
      refresh.current = 0;
      setTime(next);
      setWatch(true);
      seekAudio(next);
      setPlaying(play && next < end);
    },
    [start, end, seekAudio],
  );
  const togglePlayback = () => {
    if (time >= end) replay();
    else if (!watch || switching) seek(time, true);
    else setPlaying(!playing);
  };
  const changeMode = () => {
    if (switching) return;
    if (watch) resumeAfterExplore.current = playing;
    setPlaying(false);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const change = () => {
      switchTimer.current = null;
      if (watch) {
        setWatch(false);
        setSwitching(false);
      } else seek(time, resumeAfterExplore.current && !reduced);
    };
    if (reduced) change();
    else {
      setSwitching(true);
      switchTimer.current = setTimeout(change, 180);
    }
  };
  // Start audio inside the tap, even when leaving exploration.
  const startVoice = () => {
    if (time >= end) replay();
    else if (!watch || switching) seek(time, true);
    else setPlaying(true);
    voice.enable(time >= end ? start : time);
  };
  useFilmLinks({
    slug,
    duration: film.duration,
    selectionStart: selection ? start : undefined,
    clock,
    playing: watch && playing,
    seek,
  });
  const index = Math.max(
    0,
    playbackWindow.chapters.findLastIndex((c) => time >= c.at),
  );
  const chapter = playbackWindow.firstIndex + index;
  const playLabel = playing && watch ? t('暂停演示') : time >= end ? t('重播演示') : t('播放演示');
  const chapterTime = time - film.chapters[chapter].at;
  const chapterProgress = Math.min(
    1,
    chapterTime / ((film.chapters[chapter + 1]?.at ?? film.duration) - film.chapters[chapter].at),
  );
  return (
    <FilmContext.Provider
      value={{
        watch,
        playing: watch ? advancing : playing,
        time,
        chapter,
        run,
        duration: film.duration,
        chapters: film.chapters,
        chapterTime,
        chapterProgress,
        narrating: voice.enabled && advancing,
        variant: selection?.variant,
      }}
    >
      <div
        className="showcase"
        data-mode={watch ? 'watch' : 'explore'}
        data-chapter={chapter}
        data-switching={switching}
        data-playing={watch ? advancing : playing}
        data-slug={slug}
        data-narration={voice.enabled ? (voice.waiting ? 'loading' : 'on') : 'off'}
        ref={host}
      >
        {timeSlot &&
          createPortal(
            <button
              type="button"
              className="film-quick-control"
              aria-label={playLabel + ' · ' + filmRunningTime(end - start)}
              title={playLabel}
              aria-controls="experiment"
              disabled={switching}
              onClick={togglePlayback}
            >
              <PlayIcon playing={watch && playing} ended={time >= end} />
              {filmRunningTime(end - start)}
            </button>,
            timeSlot,
          )}
        <div className="showcase-film">{children}</div>
        <FilmCaption
          segment={playbackWindow}
          index={index}
          watch={watch}
          narrating={voice.enabled && advancing}
        />
        <div className="film-transport">
          <button
            type="button"
            className="film-play"
            aria-disabled={switching}
            aria-label={playLabel}
            title={playLabel}
            onClick={() => {
              if (!switching) togglePlayback();
            }}
          >
            <PlayIcon playing={playing && watch} ended={time >= end} />
          </button>
          <FilmTimeline
            segment={playbackWindow}
            index={index}
            time={time}
            seek={seek}
            toggle={togglePlayback}
          />
          <button
            type="button"
            title={t('从头重播')}
            className="film-replay"
            aria-label={t('从头重播')}
            onClick={replay}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 8a8 8 0 1 1-1 7M5 3v6h6" />
            </svg>
          </button>
          {watch && voice.blocked && !promptDismissed ? (
            <div className="voice-prompt">
              <div className="sr-only" role="alert">
                <b>{t('浏览器拦下了自动播放的语音讲解。')}</b>
                <p>{t('演示会静音继续；点一下，边看边听。')}</p>
              </div>
              <button
                type="button"
                className="film-voice voice-prompt-start"
                aria-pressed={false}
                title={t('开启语音讲解')}
                onClick={startVoice}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M11 5 6 9H3v6h3l5 4Z" />
                  <path d="M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14" />
                </svg>
                {t('听讲解')}
              </button>
              <button
                type="button"
                className="voice-prompt-skip"
                aria-label={t('先静音看')}
                title={t('先静音看')}
                onClick={() => setPromptDismissed(true)}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="m6 6 12 12m0-12L6 18" />
                </svg>
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="film-voice"
              aria-pressed={voice.enabled}
              aria-label={voice.enabled ? t('关闭语音讲解') : t('开启语音讲解')}
              title={t('AI 语音讲解 · 跟随演示播放')}
              onClick={() => (voice.enabled ? voice.disable() : startVoice())}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M11 5 6 9H3v6h3l5 4Z" />
                {voice.enabled ? (
                  <path d="M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14" />
                ) : (
                  <path d="m16 9 5 6m0-6-5 6" />
                )}
              </svg>
              <span>
                {voice.waiting
                  ? t('准备声音…')
                  : voice.enabled
                    ? advancing
                      ? t('讲解中')
                      : t('讲解已开')
                    : t('听讲解')}
              </span>
            </button>
          )}
          <button
            type="button"
            className="film-mode"
            aria-disabled={switching}
            aria-pressed={!watch}
            onClick={changeMode}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                d={
                  watch
                    ? 'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Zm7 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z'
                    : 'm9 5-6 6 6 6M3 11h12a6 6 0 0 1 6 6v2'
                }
              />
            </svg>
            {watch ? t('自己试试') : t('返回演示')}
          </button>
        </div>
        <FilmChapters
          segment={playbackWindow}
          index={index}
          seek={seek}
          playing={watch && playing}
        />
        {(voice.error || (voice.blocked && promptDismissed)) && (
          <p className="voice-status" role="status">
            {voice.blocked
              ? t('点一下声音按钮，继续听讲解。')
              : t('声音暂时没能加载，点声音按钮重试。')}
          </p>
        )}
      </div>
    </FilmContext.Provider>
  );
}
