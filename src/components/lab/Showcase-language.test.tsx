import { act, StrictMode } from 'react';
import { create, type ReactTestRenderer } from 'react-test-renderer';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Showcase, { useShowcase } from './Showcase';
import { manualLanguageClick } from '../../lib/film-language';
import { films } from '../../data/films';
import tracks from '../../data/audio-tracks.json';
import { t } from '../../i18n';
import type { FilmSelection } from '../../lib/film';
import { NARRATION_WAIT_TIMEOUT_MS } from './narration-source';

function store() {
  const values = new Map<string, string>();
  return {
    getItem: vi.fn((key: string) => values.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => values.set(key, value)),
    removeItem: vi.fn((key: string) => values.delete(key)),
  };
}
function environment() {
  const local = store(),
    session = store(),
    windowEvents = new EventTarget();
  const doc = Object.assign(new EventTarget(), {
    hidden: false,
    documentElement: { lang: 'zh-CN' },
    body: { append: vi.fn() },
  });
  let reduced = false,
    visible = true,
    blocked = false,
    serial = 0;
  const frames = new Map<number, FrameRequestCallback>(),
    observers = new Set<Observer>(),
    audios: AudioDouble[] = [];
  class Observer {
    constructor(private callback: (entries: { isIntersecting: boolean }[]) => void) {
      observers.add(this);
    }
    observe() {
      this.update();
    }
    update() {
      this.callback([{ isIntersecting: visible }]);
    }
    disconnect() {
      observers.delete(this);
    }
  }
  class AudioDouble {
    currentTime = 0;
    duration = 400;
    readyState = 4;
    paused = true;
    ended = false;
    volume = 1;
    preload = '';
    hidden = false;
    dataset: Record<string, string> = {};
    seekable = { length: 1, start: () => 0, end: () => 400 };
    onplaying: (() => void) | null = null;
    onwaiting = null;
    oncanplay = null;
    onloadedmetadata: (() => void) | null = null;
    onended: (() => void) | null = null;
    onpause: (() => void) | null = null;
    onerror: (() => void) | null = null;
    error: { code: number } | null = null;
    play = vi.fn(() => {
      this.playTimes.push(this.currentTime);
      if (blocked) return Promise.reject(new DOMException('No activation', 'NotAllowedError'));
      this.paused = false;
      this.onplaying?.();
      return Promise.resolve();
    });
    playTimes: number[] = [];
    pause = vi.fn(() => {
      this.paused = true;
    });
    load = vi.fn();
    remove = vi.fn();
    removeAttribute = vi.fn();
    constructor(public src: string) {
      audios.push(this);
    }
  }
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('window', windowEvents);
  vi.stubGlobal('document', doc);
  vi.stubGlobal('localStorage', local);
  vi.stubGlobal('sessionStorage', session);
  vi.stubGlobal('Audio', AudioDouble);
  vi.stubGlobal('IntersectionObserver', Observer);
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    frames.set(++serial, callback);
    return serial;
  });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id));
  vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: reduced }));
  vi.stubGlobal('history', {
    state: { intact: true },
    pushState: vi.fn((_state, _unused, hash) => {
      location.hash = hash;
    }),
    replaceState: vi.fn((_state, _unused, href) => vi.stubGlobal('location', new URL(href))),
  });
  const navigate = (url: string) => {
    const parsed = new URL(url);
    vi.stubGlobal('location', parsed);
    doc.documentElement.lang = parsed.pathname.startsWith('/en/') ? 'en' : 'zh-CN';
  };
  navigate('https://vistep.ai/explore/rainbow/#t=121.75');
  return {
    local,
    session,
    audios,
    windowEvents,
    navigate,
    reduced: (value: boolean) => {
      reduced = value;
    },
    blocked: (value: boolean) => {
      blocked = value;
    },
    visibility: (value: boolean) => {
      visible = value;
      [...observers].forEach((observer) => observer.update());
    },
    tick: (now: number) => {
      const pending = [...frames.values()];
      frames.clear();
      pending.forEach((callback) => callback(now));
    },
    pendingFrames: () => frames.size,
  };
}
function Probe() {
  const state = useShowcase();
  return (
    <output
      data-probe={true}
      data-time={state.time}
      data-chapter={state.chapter}
      data-playing={state.playing}
    />
  );
}
async function mount(slug = 'rainbow', strict = false, selection?: FilmSelection) {
  let tree!: ReactTestRenderer;
  await act(async () => {
    const child = (
      <Showcase
        slug={slug}
        film={films[slug]}
        selection={selection}
        track={
          tracks[slug as keyof typeof tracks][
            document.documentElement.lang.startsWith('en') ? 'en' : 'zh'
          ]
        }
      >
        <Probe />
      </Showcase>
    );
    tree = create(strict ? <StrictMode>{child}</StrictMode> : child, {
      createNodeMock: () => ({}),
    });
  });
  return tree;
}
const probe = (tree: ReactTestRenderer) => tree.root.findByProps({ 'data-probe': true }).props;
const button = (tree: ReactTestRenderer, name: string) =>
  tree.root.findByProps({ className: `film-${name}` });
const pause = (tree: ReactTestRenderer) =>
  expect(button(tree, 'play').props['aria-label']).toBe(t('播放演示'));
async function setTime(tree: ReactTestRenderer, time: number) {
  await act(() =>
    tree.root.findByType('input').props.onChange({ target: { value: String(time) } }),
  );
}
function language(slug = 'rainbow') {
  const url = new URL(
    `https://vistep.ai${location.pathname.startsWith('/en/') ? '' : '/en'}/explore/${slug}/`,
  );
  const anchor = Object.assign(url, {
    dataset: { language: location.pathname.startsWith('/en/') ? 'zh' : 'en' },
    target: '',
    hasAttribute: () => false,
  }) as unknown as HTMLAnchorElement;
  manualLanguageClick.call(anchor, {
    button: 0,
    defaultPrevented: false,
    metaKey: false,
    ctrlKey: false,
    shiftKey: false,
    altKey: false,
  } as MouseEvent);
  return anchor.href;
}
async function unmount(tree: ReactTestRenderer) {
  await act(() => tree.unmount());
}
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('actual Showcase + useNarration + narrationSource language lifecycle (controlled media/events)', () => {
  it('keeps the chosen frame when exploring and restores the previous playback intent', async () => {
    vi.useFakeTimers();
    const env = environment();
    const tree = await mount();
    const switchMode = async () => {
      await act(() => button(tree, 'mode').props.onClick());
      await act(() => vi.advanceTimersByTimeAsync(200));
    };
    try {
      await setTime(tree, 75);
      await switchMode();
      expect(button(tree, 'mode').props['aria-pressed']).toBe(true);
      await switchMode();
      pause(tree);
      expect(probe(tree)['data-time']).toBe(75);
      await act(() => button(tree, 'play').props.onClick());
      await switchMode();
      expect(env.audios.at(-1)!.paused).toBe(true);
      await switchMode();
      expect(env.audios.at(-1)!.playTimes.at(-1)).toBe(75);
      expect(probe(tree)['data-playing']).toBe(true);
      // A seek during the fade is a newer request, so it must cancel the delayed switch.
      await act(() => button(tree, 'mode').props.onClick());
      await setTime(tree, 110);
      await act(() => vi.advanceTimersByTimeAsync(200));
      expect(button(tree, 'mode').props['aria-pressed']).toBe(false);
      expect(probe(tree)['data-time']).toBe(110);
      pause(tree);
    } finally {
      await unmount(tree);
      vi.useRealTimers();
    }
  });
  it('uses chapter shortcuts and adjacent buttons within a textbook selection', async () => {
    const env = environment();
    env.reduced(true);
    env.navigate('https://vistep.ai/teaching/pep-high-school-physics/selected-experiment/');
    const { chapters } = films.rainbow;
    const tree = await mount('rainbow', false, {
      chapterIds: chapters.slice(1, 3).map((c) => c.id),
    });
    const key = async (key: string) => {
      const preventDefault = vi.fn();
      await act(() => tree.root.findByType('input').props.onKeyDown({ key, preventDefault }));
      expect(preventDefault).toHaveBeenCalled();
    };
    const [prev, next] = button(tree, 'jumps').findAllByType('button');
    expect(prev.props['aria-disabled']).toBe(true);
    await act(() => next.props.onClick());
    expect(probe(tree)['data-time']).toBe(chapters[2].at);
    expect(next.props['aria-disabled']).toBe(true);
    pause(tree);
    await key(' ');
    await act(() => prev.props.onClick());
    expect(probe(tree)['data-playing']).toBe(true);
    expect(env.audios.at(-1)!.currentTime).toBe(chapters[1].at);
    await key('PageDown');
    expect(probe(tree)['data-time']).toBe(chapters[2].at);
    pause(tree);
    await key('PageUp');
    expect(probe(tree)['data-time']).toBe(chapters[1].at);
    await key('End');
    expect(probe(tree)['data-time']).toBe(chapters[3].at);
    expect(probe(tree)['data-chapter']).toBe(2);
    await key('Home');
    expect(probe(tree)['data-time']).toBe(chapters[1].at);
    await act(() => button(tree, 'mode').props.onClick());
    expect(button(tree, 'mode').props['aria-pressed']).toBe(true);
    await key(' ');
    expect(button(tree, 'mode').props['aria-pressed']).toBe(false);
    expect(probe(tree)['data-playing']).toBe(true);
    await unmount(tree);
  });
  it('reflects a native audio interruption and resumes from the same place on a reader tap', async () => {
    const env = environment();
    env.navigate('https://vistep.ai/explore/rainbow/');
    const tree = await mount();
    const audio = env.audios.at(-1)!;
    await act(() => {
      audio.currentTime = 31;
      env.tick(20);
      env.tick(60);
    });
    await act(() => {
      audio.paused = true;
      audio.onpause?.();
    });
    pause(tree);
    expect(probe(tree)['data-time']).toBe(31);
    expect(button(tree, 'voice').props['aria-pressed']).toBe(true);
    expect(env.local.getItem('vistep:narration')).toBeNull();
    await act(() => button(tree, 'play').props.onClick());
    expect(audio.paused).toBe(false);
    expect(audio.playTimes.at(-1)).toBe(31);
    await unmount(tree);
  });
  it('does not turn an ordinary offscreen audio pause into a persistent reader pause', async () => {
    const env = environment();
    env.navigate('https://vistep.ai/explore/rainbow/');
    const tree = await mount();
    const audio = env.audios.at(-1)!;
    await act(() => env.visibility(false));
    await act(() => audio.onpause?.());
    await act(() => env.visibility(true));
    expect(probe(tree)['data-playing']).toBe(true);
    expect(audio.paused).toBe(false);
    await unmount(tree);
  });
  it('ignores a queued offscreen pause event after the soundtrack has already resumed', async () => {
    const env = environment();
    env.navigate('https://vistep.ai/explore/rainbow/');
    const tree = await mount();
    const audio = env.audios.at(-1)!;
    await act(() => env.visibility(false));
    expect(audio.paused).toBe(true);
    // pause() sets paused immediately, but dispatches its native event in a later task.
    await act(() => env.visibility(true));
    expect(audio.paused).toBe(false);
    await act(() => audio.onpause?.());
    expect(probe(tree)['data-playing']).toBe(true);
    expect(audio.paused).toBe(false);
    await unmount(tree);
  });
  it('keeps textbook playback, audio, replay and seeking inside the authored chapter selection', async () => {
    const env = environment();
    env.navigate('https://vistep.ai/teaching/pep-high-school-physics/selected-experiment/');
    const film = films.rainbow;
    const selection = {
      chapterIds: film.chapters.slice(1, 3).map((c) => c.id),
      variant: 'selected-experiment',
    };
    const start = film.chapters[1].at,
      end = film.chapters[3].at;
    const tree = await mount('rainbow', false, selection);
    const audio = env.audios.at(-1)!;
    expect(probe(tree)['data-time']).toBe(start);
    expect(audio.playTimes.every((time) => time >= start)).toBe(true);
    expect(tree.root.findByType('input').props.min).toBe(start);
    expect(tree.root.findByType('input').props.max).toBe(end);
    await setTime(tree, 0);
    expect(probe(tree)['data-time']).toBe(start);
    await setTime(tree, film.duration);
    expect(probe(tree)['data-time']).toBe(end);
    expect(probe(tree)['data-chapter']).toBe(2);
    await act(() => button(tree, 'replay').props.onClick());
    expect(audio.currentTime).toBe(start);
    expect(probe(tree)['data-playing']).toBe(true);
    await act(() => {
      audio.currentTime = end + 1;
      env.tick(100);
      env.tick(140);
    });
    expect(probe(tree)['data-time']).toBe(end);
    expect(probe(tree)['data-playing']).toBe(false);
    expect(audio.paused).toBe(true);
    expect(probe(tree)['data-chapter']).toBe(2);
    await unmount(tree);
  });

  it('returns a transcript selection to the film, including the already selected hash', async () => {
    environment();
    const tree = await mount();
    const scroll = vi.fn(),
      focus = vi.fn();
    (document as any).getElementById = vi.fn(() => ({ scrollIntoView: scroll, focus }));
    const select = async () => {
      const event = new Event('click', { cancelable: true });
      Object.defineProperty(event, 'target', {
        value: { closest: () => ({ hash: '#t=165.5' }) },
      });
      Object.assign(event, { button: 0 });
      await act(() => {
        document.dispatchEvent(event);
      });
      expect(event.defaultPrevented).toBe(true);
    };
    await select();
    expect(probe(tree)['data-time']).toBe(165.5);
    expect(probe(tree)['data-playing']).toBe(false);
    await select();
    expect(location.hash).toBe('#t=165.5');
    expect(history.pushState).toHaveBeenCalledTimes(1);
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(scroll).toHaveBeenCalledTimes(2);
    expect(scroll).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
    await unmount(tree);
  });
  it('continues silently after native audio stalls without changing the saved sound choice', async () => {
    vi.useFakeTimers();
    const env = environment();
    const tree = await mount();
    try {
      const audio = env.audios.at(-1)!;
      await act(() => button(tree, 'play').props.onClick());
      await act(() => (audio.onwaiting as (() => void) | null)?.());
      expect(probe(tree)['data-playing']).toBe(false);
      await act(() => vi.advanceTimersByTimeAsync(NARRATION_WAIT_TIMEOUT_MS));
      expect(button(tree, 'voice').props['aria-pressed']).toBe(false);
      expect(tree.root.findAllByProps({ className: 'voice-status' })).toHaveLength(1);
      expect(env.local.getItem('vistep:narration')).toBeNull();
      const before = probe(tree)['data-time'];
      await act(() => env.tick(100));
      await act(() => env.tick(140));
      expect(probe(tree)['data-time']).toBeGreaterThan(before);
    } finally {
      await unmount(tree);
      vi.useRealTimers();
    }
  });
  it('reproduces stale-hash rainbow seek and restores director149.5 and media149.5 paused', async () => {
    const env = environment();
    let tree = await mount();
    pause(tree);
    await setTime(tree, 149.5);
    expect(location.hash).toBe('#t=121.75');
    const href = language();
    await unmount(tree);
    env.navigate(href);
    tree = await mount();
    expect(probe(tree)['data-time']).toBe(149.5);
    expect(probe(tree)['data-chapter']).toBe(
      films.rainbow.chapters.findLastIndex((c) => 149.5 >= c.at),
    );
    pause(tree);
    const audio = env.audios.at(-1)!;
    expect(audio.currentTime).toBe(149.5);
    expect(audio.play).not.toHaveBeenCalled();
    expect(audio.src).toBe(tracks.rainbow.en.src);
    expect(location.hash).toBe('#t=149.5');
    expect(location.search).toBe('');
    await unmount(tree);
  });
  it('restores airfoil after no-hash playback then pause, without restarting from0', async () => {
    const env = environment();
    env.navigate('https://vistep.ai/explore/airfoil/');
    let tree = await mount('airfoil');
    await act(() => {
      env.audios.at(-1)!.currentTime = 82.25;
      env.tick(20);
      env.tick(60);
    });
    expect(probe(tree)['data-time']).toBe(82.25);
    await act(() => button(tree, 'play').props.onClick());
    pause(tree);
    const href = language('airfoil');
    await unmount(tree);
    env.navigate(href);
    tree = await mount('airfoil');
    expect(probe(tree)['data-time']).toBe(82.25);
    expect(env.audios.at(-1)!.currentTime).toBe(82.25);
    pause(tree);
    expect(env.audios.at(-1)!.play).not.toHaveBeenCalled();
    await unmount(tree);
  });
  it('restores playing at the captured media/film time, with no initial play at0, then respects later ordinary hash seeks', async () => {
    const env = environment();
    let tree = await mount();
    await setTime(tree, 149.5);
    await act(() => button(tree, 'play').props.onClick());
    const href = language();
    await unmount(tree);
    env.navigate(href);
    tree = await mount();
    expect(probe(tree)['data-playing']).toBe(true);
    expect(env.audios.at(-1)!.playTimes).toEqual([149.5]);
    env.navigate('https://vistep.ai/en/explore/rainbow/#t=10');
    await act(() => env.windowEvents.dispatchEvent(new Event('hashchange')));
    expect(probe(tree)['data-time']).toBe(10);
    expect(env.audios.at(-1)!.currentTime).toBe(10);
    pause(tree);
    await unmount(tree);
  });
  it('transfers replay as playing0, and a completed film as paused at its final time', async () => {
    const env = environment();
    let tree = await mount();
    await act(() => button(tree, 'replay').props.onClick());
    let href = language();
    await unmount(tree);
    env.navigate(href);
    tree = await mount();
    expect(probe(tree)['data-time']).toBe(0);
    expect(probe(tree)['data-playing']).toBe(true);
    await act(() => env.audios.at(-1)!.onended?.());
    expect(probe(tree)['data-time']).toBe(films.rainbow.duration);
    href = language();
    await unmount(tree);
    env.navigate(href);
    tree = await mount();
    expect(probe(tree)['data-time']).toBe(films.rainbow.duration);
    expect(probe(tree)['data-playing']).toBe(false);
    expect(env.audios.at(-1)!.play).not.toHaveBeenCalled();
    await unmount(tree);
  });
  it('keeps fresh deep links paused and copied transition URLs cannot grant autoplay', async () => {
    const env = environment();
    let tree = await mount();
    expect(probe(tree)['data-time']).toBe(121.75);
    pause(tree);
    await act(() => button(tree, 'play').props.onClick());
    const href = language();
    await unmount(tree);
    env.session.removeItem('vistep:film-language-handoff');
    env.navigate(href);
    tree = await mount();
    expect(probe(tree)['data-time']).toBe(121.75);
    pause(tree);
    expect(env.audios.at(-1)!.play).not.toHaveBeenCalled();
    await unmount(tree);
  });
  it('respects reduced motion on the receiving page even when the source was playing', async () => {
    const env = environment();
    let tree = await mount();
    await setTime(tree, 149.5);
    await act(() => button(tree, 'play').props.onClick());
    const href = language();
    await unmount(tree);
    env.reduced(true);
    env.navigate(href);
    tree = await mount();
    expect(probe(tree)['data-time']).toBe(149.5);
    pause(tree);
    expect(env.audios.at(-1)!.play).not.toHaveBeenCalled();
    await unmount(tree);
  });
  it('preserves narration-off and lets the existing autoplay rejection expose its manual voice entry', async () => {
    const env = environment();
    env.local.setItem('vistep:narration', 'off');
    let tree = await mount();
    await setTime(tree, 75);
    await act(() => button(tree, 'play').props.onClick());
    let href = language();
    await unmount(tree);
    env.navigate(href);
    tree = await mount();
    expect(probe(tree)['data-time']).toBe(75);
    expect(probe(tree)['data-playing']).toBe(true);
    expect(env.audios).toHaveLength(0);
    expect(env.local.getItem('vistep:narration')).toBe('off');
    href = language();
    await unmount(tree);
    env.local.removeItem('vistep:narration');
    env.blocked(true);
    env.navigate(href);
    tree = await mount();
    expect(env.audios.at(-1)!.playTimes).toEqual([75]);
    // The manual offer replaces the ordinary voice button to keep the stage unobstructed.
    const prompt = tree.root.findByProps({ className: 'voice-prompt' });
    const start = prompt.findByProps({ className: 'film-voice voice-prompt-start' });
    expect(start.props['aria-pressed']).toBe(false);
    expect(prompt.findByType('b').children.join('')).toBe(t('浏览器拦下了自动播放的语音讲解。'));
    expect(tree.root.findAllByProps({ className: 'voice-status' })).toHaveLength(0);
    expect(env.local.getItem('vistep:narration')).toBeNull();
    await act(() => start.props.onClick());
    // enable() plays inside the tap and again when the enabled effect settles; both at 75.
    const times = env.audios.at(-1)!.playTimes;
    expect(times.length).toBeGreaterThan(1);
    expect(new Set(times)).toEqual(new Set([75]));
    expect(env.local.getItem('vistep:narration')).toBe('on');
    await act(() => tree.root.findByProps({ className: 'voice-prompt-skip' }).props.onClick());
    expect(tree.root.findAllByProps({ className: 'voice-prompt' })).toHaveLength(0);
    expect(tree.root.findByProps({ className: 'voice-status' }).children.join('')).toBe(
      t('点一下声音按钮，继续听讲解。'),
    );
    await unmount(tree);
  });
  it('keeps playing intent through an offscreen language navigation, and waits for visibility', async () => {
    const env = environment();
    let tree = await mount();
    await setTime(tree, 149.5);
    await act(() => button(tree, 'play').props.onClick());
    await act(() => env.visibility(false));
    expect(probe(tree)['data-playing']).toBe(false);
    const href = language();
    await unmount(tree);
    env.navigate(href);
    tree = await mount();
    expect(probe(tree)['data-time']).toBe(149.5);
    expect(env.audios.at(-1)!.play).not.toHaveBeenCalled();
    await act(() => env.visibility(true));
    expect(probe(tree)['data-playing']).toBe(true);
    expect(env.audios.at(-1)!.playTimes).toEqual([149.5]);
    await unmount(tree);
    expect(env.pendingFrames()).toBe(0);
  });
  it('survives StrictMode effect replay without losing playing intent or resetting the audio target', async () => {
    const env = environment();
    let tree = await mount();
    await setTime(tree, 149.5);
    await act(() => button(tree, 'play').props.onClick());
    const href = language();
    await unmount(tree);
    const count = env.audios.length;
    env.navigate(href);
    tree = await mount('rainbow', true);
    expect(probe(tree)['data-time']).toBe(149.5);
    expect(probe(tree)['data-playing']).toBe(true);
    expect(env.audios.at(-1)!.currentTime).toBe(149.5);
    for (const audio of env.audios.slice(count))
      expect(audio.playTimes.every((time) => time === 149.5)).toBe(true);
    await unmount(tree);
  });
  it('retries a failed Blob decode at the latest silent-film position and waits for visibility', async () => {
    const env = environment();
    const fetcher = vi.fn<typeof fetch>(async () => new Response(new Blob(['recording'])));
    vi.stubGlobal('fetch', fetcher);
    const urls = vi
      .spyOn(URL, 'createObjectURL')
      .mockReturnValueOnce('blob:broken')
      .mockReturnValueOnce('blob:recovered');
    const revoke = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const tree = await mount();
    try {
      const audio = env.audios.at(-1)!;
      audio.seekable = { length: 1, start: () => 0, end: () => 0 };
      audio.load.mockImplementation(() => {
        audio.readyState = 0;
        audio.currentTime = 0;
        audio.error = null;
      });
      await setTime(tree, 58);
      await vi.waitFor(() => expect(audio.src).toBe('blob:broken'));
      await act(() => {
        audio.error = { code: 3 };
        audio.onerror?.();
      });
      expect(button(tree, 'voice').props['aria-pressed']).toBe(false);
      expect(tree.root.findByProps({ className: 'voice-status' }).children.join('')).toBe(
        t('声音暂时没能加载，点声音按钮重试。'),
      );
      expect(env.local.getItem('vistep:narration')).toBeNull();
      await setTime(tree, 75);
      expect(fetcher).toHaveBeenCalledOnce();
      await act(() => button(tree, 'voice').props.onClick());
      await vi.waitFor(() => expect(fetcher).toHaveBeenCalledTimes(2));
      expect(fetcher.mock.calls[1][0]).toBe(tracks.rainbow.zh.src);
      expect(fetcher.mock.calls[1][1]?.cache).toBe('reload');
      expect(revoke).toHaveBeenCalledWith('blob:broken');
      await vi.waitFor(() => expect(audio.src).toBe('blob:recovered'));
      await act(() => env.visibility(false));
      const playsWhileWaiting = audio.play.mock.calls.length;
      await act(() => {
        audio.readyState = 4;
        audio.onloadedmetadata?.();
      });
      expect(audio.currentTime).toBe(75);
      expect(audio.play).toHaveBeenCalledTimes(playsWhileWaiting);
      expect(audio.paused).toBe(true);
      await act(() => env.visibility(true));
      expect(audio.playTimes.at(-1)).toBe(75);
      expect(audio.paused).toBe(false);
      expect(button(tree, 'voice').props['aria-pressed']).toBe(true);
      expect(tree.root.findAllByProps({ className: 'voice-status' })).toHaveLength(0);
      expect(urls).toHaveBeenCalledTimes(2);
    } finally {
      await unmount(tree);
    }
    expect(revoke.mock.calls).toEqual([['blob:broken'], ['blob:recovered']]);
  });
  it('cannot revive a disposed narration when its retry response and media events arrive late', async () => {
    const env = environment();
    let complete!: (value: Response) => void;
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(new Blob(['broken recording'])))
      .mockReturnValueOnce(new Promise<Response>((done) => (complete = done)));
    vi.stubGlobal('fetch', fetcher);
    const urls = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:broken');
    const revoke = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    let tree = await mount();
    const audio = env.audios.at(-1)!;
    audio.seekable = { length: 1, start: () => 0, end: () => 0 };
    await setTime(tree, 58);
    await vi.waitFor(() => expect(audio.src).toBe('blob:broken'));
    await act(() => {
      audio.readyState = 0;
      audio.error = { code: 3 };
      audio.onerror?.();
    });
    await act(() => button(tree, 'voice').props.onClick());
    expect(fetcher).toHaveBeenCalledTimes(2);
    const lateMetadata = audio.onloadedmetadata,
      lateError = audio.onerror,
      lateEnded = audio.onended;
    const playedBeforeLeaving = audio.play.mock.calls.length;
    await unmount(tree);
    expect(fetcher.mock.calls[1][1]?.signal?.aborted).toBe(true);
    env.navigate('https://vistep.ai/en/explore/rainbow/#t=90');
    tree = await mount();
    try {
      await act(async () => {
        complete(new Response(new Blob(['late recovered recording'])));
        await new Promise((done) => setTimeout(done, 0));
        lateMetadata?.();
        lateError?.();
        lateEnded?.();
      });
      expect(urls).toHaveBeenCalledOnce();
      expect(revoke).toHaveBeenCalledOnce();
      expect(audio.play).toHaveBeenCalledTimes(playedBeforeLeaving);
      expect(audio.paused).toBe(true);
      expect(audio.onloadedmetadata).toBeNull();
      expect(probe(tree)['data-time']).toBe(90);
      pause(tree);
      expect(env.audios.at(-1)!.play).not.toHaveBeenCalled();
      expect(tree.root.findAllByProps({ className: 'voice-status' })).toHaveLength(0);
    } finally {
      await unmount(tree);
    }
  });
});
