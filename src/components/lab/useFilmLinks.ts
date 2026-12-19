import { useEffect, useRef, type RefObject } from 'react';
import {
  consumeFilmLanguageState,
  registerFilmLanguageState,
  type FilmLanguageState,
} from '../../lib/film-language';

function linkedTime(hash: string) {
  const raw = new URLSearchParams(hash.slice(1)).get('t');
  return raw !== null && Number.isFinite(Number(raw)) ? Number(raw) : null;
}

/** Register the live clock for language changes and restore it after narration initializes.
 * Transcript links and ordinary shared URLs always select a paused frame. */
export function useFilmLinks({
  slug,
  duration,
  selectionStart,
  clock,
  playing,
  seek,
}: {
  slug: string;
  duration: number;
  selectionStart?: number;
  clock: RefObject<number>;
  playing: boolean;
  seek: (time: number, play?: boolean) => void;
}) {
  const intent = useRef(playing);
  intent.current = playing;
  const handoff = useRef<FilmLanguageState | null | undefined>(undefined);
  useEffect(
    () =>
      registerFilmLanguageState(slug, () => ({
        time: clock.current,
        playing: intent.current,
      })),
    [slug, clock],
  );
  useEffect(() => {
    // Consume once, including StrictMode's effect replay. Each page mounts one film.
    if (handoff.current === undefined) handoff.current = consumeFilmLanguageState(slug, duration);
    const restored = handoff.current;
    const canPlay = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const linked = linkedTime(location.hash);
    if (restored) seek(restored.time, restored.playing && canPlay);
    else if (linked !== null) seek(linked);
    else if (selectionStart !== undefined) seek(selectionStart, canPlay);
  }, []);

  useEffect(() => {
    const followChapterLink = () => {
      const requested = linkedTime(location.hash);
      if (requested !== null) seek(requested);
    };
    const returnToFilm = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('[data-film-seek]');
      if (
        !link ||
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const requested = linkedTime(link.hash);
      if (requested === null) return;
      // One seek per selection, even when selecting the same timestamp twice.
      // Keep back/forward navigation working without a second hashchange seek.
      event.preventDefault();
      if (location.hash !== link.hash) history.pushState(history.state, '', link.hash);
      seek(requested);
      const experiment = document.getElementById('experiment');
      experiment?.focus({ preventScroll: true });
      experiment?.scrollIntoView({
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        block: 'start',
      });
    };
    window.addEventListener('hashchange', followChapterLink);
    document.addEventListener('click', returnToFilm);
    return () => {
      window.removeEventListener('hashchange', followChapterLink);
      document.removeEventListener('click', returnToFilm);
    };
  }, [seek]);
}
