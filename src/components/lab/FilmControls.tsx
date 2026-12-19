import { memo, useId, useRef, useState } from 'react';
import { t } from '../../i18n';
import { filmDuration, filmRunningTime, type filmWindow } from '../../lib/film';

type Selection = ReturnType<typeof filmWindow>;
type View = { segment: Selection; index: number };
type Seek = (time: number, play?: boolean) => void;

// Only the active caption changes between shots. The invisible copies reserve the
// longest translation so that a reader's finger stays over the same controls.
export const FilmCaption = memo(function FilmCaption({
  segment,
  index,
  watch,
  narrating,
}: View & { watch: boolean; narrating: boolean }) {
  return (
    <div className="film-caption">
      <span className="film-chapter">
        {String(index + 1).padStart(2, '0')}
        <i> / {String(segment.chapters.length).padStart(2, '0')}</i>
      </span>
      <div className="film-caption-copy" aria-live={narrating ? 'off' : 'polite'}>
        <p key={watch ? index : 'explore'}>
          {watch ? t(segment.chapters[index].caption) : t('自由探索，按自己的节奏观察。')}
        </p>
        {segment.chapters.map((item) => (
          <p key={item.id} className="film-caption-measure" aria-hidden="true">
            {t(item.caption)}
          </p>
        ))}
      </div>
    </div>
  );
});

const ChapterMarks = memo(function ChapterMarks({ segment }: { segment: Selection }) {
  const { chapters, start, end } = segment;
  return (
    <>
      {chapters.slice(1).map((c) => (
        <i key={c.id} style={{ left: ((c.at - start) / (end - start)) * 100 + '%' }} />
      ))}
    </>
  );
});

export function FilmTimeline({
  segment,
  index,
  time,
  seek,
  toggle,
}: View & {
  time: number;
  seek: Seek;
  toggle: () => void;
}) {
  const { chapters, start, end } = segment;
  const [preview, setPreview] = useState<number | null>(null);
  const hint = useId();
  const duration = end - start;
  const ratio = (time - start) / duration;
  const total = filmRunningTime(duration);
  const progress = (time >= end ? total : filmDuration(time - start)) + ' / ' + total;
  const hoverTime = start + (preview ?? 0) * duration;
  const track = useRef<HTMLDivElement>(null);

  return (
    <>
      <div className="film-timeline">
        <div className="film-track" ref={track} aria-hidden="true">
          <span style={{ transform: 'scaleX(' + ratio + ')' }} />
          <ChapterMarks segment={segment} />
          {preview !== null && (
            <div
              className="film-preview"
              style={{
                left: preview * 100 + '%',
                transform: 'translateX(-' + preview * 100 + '%)',
              }}
            >
              {filmDuration(hoverTime - start)} ·{' '}
              {t(chapters.findLast((c) => c.at <= hoverTime)!.title)}
            </div>
          )}
        </div>
        <span className="sr-only" id={hint}>
          {t('方向键微调，翻页键切换章节，空格键播放或暂停。')}
        </span>
        <input
          type="range"
          min={start}
          max={end}
          step={0.1}
          value={time}
          aria-label={t('自动演示进度')}
          aria-valuetext={progress + ' · ' + t(chapters[index].title)}
          aria-describedby={hint}
          aria-keyshortcuts="Space PageUp PageDown Home End"
          onPointerMove={(e) => {
            if (e.pointerType !== 'mouse' || !track.current) return;
            const { x, width } = track.current.getBoundingClientRect();
            if (width) setPreview(Math.max(0, Math.min(1, (e.clientX - x) / width)));
          }}
          onPointerLeave={() => setPreview(null)}
          onPointerCancel={() => setPreview(null)}
          onChange={(e) => seek(Number(e.target.value))}
          onKeyDown={(e) => {
            setPreview(null);
            if (e.altKey || e.ctrlKey || e.metaKey) return;
            switch (e.key) {
              case ' ':
                if (!e.repeat) toggle();
                break;
              case 'Home':
                seek(start);
                break;
              case 'End':
                seek(end);
                break;
              case 'PageUp':
                seek(chapters[Math.max(0, index - 1)].at);
                break;
              case 'PageDown':
                seek(chapters[index + 1]?.at ?? end);
                break;
              default:
                return;
            }
            e.preventDefault();
          }}
        />
      </div>
      <span className="film-time">{progress}</span>
    </>
  );
}

export const FilmChapters = memo(function FilmChapters({
  segment,
  index,
  seek,
  playing,
}: View & {
  seek: Seek;
  playing: boolean;
}) {
  const { chapters, start } = segment;
  const details = useRef<HTMLDetailsElement>(null);
  const close = () => {
    const panel = details.current;
    if (!panel?.open) return;
    panel.open = false;
    panel.querySelector('summary')?.focus({ preventScroll: true });
  };
  const jump = (offset: -1 | 1) => {
    const target = chapters[index + offset];
    const label = offset === -1 ? t('上一章') : t('下一章');
    const title = target ? label + ' · ' + t(target.title) : label;
    return (
      <button
        type="button"
        aria-label={title}
        title={title}
        aria-disabled={!target}
        onClick={() => {
          if (target) seek(target.at, playing);
        }}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d={offset === -1 ? 'M6 6v12m12-12-8 6 8 6Z' : 'M18 6v12M6 6l8 6-8 6Z'} />
        </svg>
      </button>
    );
  };

  return (
    <div className="film-index">
      <details
        ref={details}
        className="film-chapters"
        onKeyDown={(e) => {
          if (e.key === 'Escape') close();
        }}
      >
        <summary>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M8 6h12M8 12h12M8 18h12M4 6h.25M4 12h.25M4 18h.25" />
          </svg>
          <b>{t('章节')}</b>
          <span>{t(chapters[index].title)}</span>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m7 10 5 5 5-5" />
          </svg>
        </summary>
        <ol>
          {chapters.map((item, i) => (
            <li key={item.id}>
              <button
                type="button"
                aria-current={i === index ? 'step' : undefined}
                onClick={() => {
                  seek(item.at, true);
                  close();
                  const stage = details.current?.closest('.showcase');
                  if (stage && stage.getBoundingClientRect().top < 0)
                    stage.scrollIntoView({
                      block: 'start',
                      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
                        ? 'instant'
                        : 'smooth',
                    });
                }}
              >
                <time>{filmDuration(item.at - start)}</time>
                <span>{t(item.title)}</span>
              </button>
            </li>
          ))}
        </ol>
      </details>
      {chapters.length > 1 && (
        <div className="film-jumps">
          {jump(-1)}
          {jump(1)}
        </div>
      )}
    </div>
  );
});

export function PlayIcon({ playing, ended }: { playing: boolean; ended: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {ended ? (
        <path d="M5 8a8 8 0 1 1-1 7M5 3v6h6" />
      ) : (
        <path fill="currentColor" d={playing ? 'M7 5h3v14H7ZM14 5h3v14h-3Z' : 'M7 5l11 7-11 7Z'} />
      )}
    </svg>
  );
}
