import { useCallback, useEffect, useRef, useState } from 'react';
import type { Soundtrack } from '../../lib/film';
import { narrationPreference, rememberNarration } from './narration-preference';
import { narrationSource, NARRATION_WAIT_TIMEOUT_MS } from './narration-source';

/** One authored soundtrack per film. The audio media clock drives the visual timeline. */
export function useNarration(
  slug: string,
  playing: boolean,
  visible: boolean,
  run: number,
  onEnded: () => void,
  track?: Soundtrack,
  startTime = 0,
  onInterrupted?: () => void,
) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const source = useRef<ReturnType<typeof narrationSource> | null>(null);
  const [sourceReady, setSourceReady] = useState(0);
  const ended = useRef(onEnded);
  ended.current = onEnded;
  const [enabled, setEnabled] = useState(!!track);
  const [waiting, setWaiting] = useState(false);
  const [error, setError] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const playbackRequested = useRef(false);
  playbackRequested.current = enabled && playing && visible;
  const interrupted = useRef(onInterrupted);
  interrupted.current = onInterrupted;
  const alive = useRef(true);
  const desired = useRef(false);
  const targetTime = useRef(startTime);
  const makeAudio = () => {
    if (audio.current || !track) return audio.current;
    const a = new Audio(track.src);
    a.preload = 'auto';
    a.hidden = true;
    a.dataset.narration = slug;
    a.dataset.narrationSrc = track.src;
    document.body.append(a);
    audio.current = a;
    a.volume = 0.9;
    const current = () => alive.current && audio.current === a;
    a.onplaying = () => {
      if (current() && !source.current?.loading) {
        setWaiting(false);
        setBlocked(false);
        setError(false);
      }
    };
    a.onwaiting = () => {
      if (current() && desired.current) setWaiting(true);
    };
    a.oncanplay = () => {
      if (current() && !source.current?.loading) setWaiting(false);
    };
    a.onloadedmetadata = () => {
      if (current()) source.current?.loadedMetadata();
    };
    a.onended = () => {
      if (current()) ended.current();
    };
    a.onpause = () => {
      // Native media controls or an OS interruption can pause the soundtrack independently.
      // Reflect that pause in the film instead of displaying a running, frozen media clock.
      if (
        current() &&
        a.paused &&
        playbackRequested.current &&
        desired.current &&
        !source.current?.loading &&
        !a.ended &&
        !document.hidden
      )
        interrupted.current?.();
    };
    const failed = () => {
      if (!current()) return;
      desired.current = false;
      setEnabled(false);
      setWaiting(false);
      setError(true);
    };
    a.onerror = () => {
      if (current()) source.current?.mediaError();
    };
    source.current = narrationSource(a, track.src, {
      waiting: () => {
        if (current()) setWaiting(true);
      },
      ready: () => {
        if (!current()) return;
        setWaiting(false);
        setSourceReady((value) => value + 1);
      },
      error: failed,
    });
    source.current.seek(targetTime.current);
    return a;
  };
  const play = (a: HTMLAudioElement) => {
    if (!alive.current || audio.current !== a || !desired.current || source.current?.loading)
      return;
    void a.play().catch((reason) => {
      if (
        !alive.current ||
        audio.current !== a ||
        reason?.name === 'AbortError' ||
        !desired.current
      )
        return;
      desired.current = false;
      setEnabled(false);
      setWaiting(false);
      if (reason?.name === 'NotAllowedError') setBlocked(true);
      else source.current?.mediaError();
    });
  };
  const seek = useCallback(
    (time: number) => {
      targetTime.current = Math.max(0, Math.min(track?.duration ?? 0, time));
      source.current?.seek(targetTime.current);
    },
    [track],
  );
  const enable = (time = 0) => {
    if (!track) {
      setError(true);
      return;
    }
    setError(false);
    setBlocked(false);
    setWaiting(true);
    setEnabled(true);
    desired.current = true;
    rememberNarration(true);
    const a = makeAudio()!;
    seek(time);
    source.current?.retry();
    // The first play call stays inside the user's activation, including on iOS.
    play(a);
  };
  const disable = () => {
    desired.current = false;
    audio.current?.pause();
    setEnabled(false);
    setWaiting(false);
    setError(false);
    setBlocked(false);
    rememberNarration(false);
  };
  useEffect(() => {
    alive.current = true;
    const requested = !!track && narrationPreference();
    desired.current = requested;
    setEnabled(requested);
    setWaiting(requested);
    if (requested) makeAudio();
    const leave = () => audio.current?.pause();
    window.addEventListener('pagehide', leave);
    return () => {
      alive.current = false;
      window.removeEventListener('pagehide', leave);
      const a = audio.current;
      source.current?.dispose();
      source.current = null;
      if (a) {
        a.pause();
        a.onplaying =
          a.onwaiting =
          a.oncanplay =
          a.onended =
          a.onpause =
          a.onerror =
          a.onloadedmetadata =
            null;
        a.removeAttribute('src');
        a.load();
        a.remove();
      }
      audio.current = null;
    };
  }, [slug]);
  useEffect(() => {
    seek(startTime);
  }, [run, startTime]);
  useEffect(() => {
    const a = audio.current;
    if (!a) return;
    if (enabled && playing && visible) play(a);
    else a.pause();
  }, [enabled, playing, visible, run, sourceReady]);
  useEffect(() => {
    if (!waiting || !enabled || !playing || !visible) return;
    // A connection can stall without producing a media error. Resume the silent clock;
    // a retry uses its latest time and never changes the reader's saved preference.
    const timer = setTimeout(() => source.current?.mediaError(), NARRATION_WAIT_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [waiting, enabled, playing, visible]);
  return {
    enabled,
    waiting,
    error,
    blocked,
    enable,
    disable,
    seek,
    currentTime: () =>
      source.current?.loading ? targetTime.current : (audio.current?.currentTime ?? 0),
  };
}
