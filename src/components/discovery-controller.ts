import {
  createSceneSearch,
  emptyFilters,
  readFilters,
  writeFilters,
  type DiscoveryFilters,
  type SearchableScene,
} from '../lib/discovery';
import { filmRunningTime } from '../lib/film';

type Entry = SearchableScene & { link: HTMLAnchorElement; subject: string; order: number };

/** Read only the lightweight directory, not hundreds of image cards. */
function readDirectory(root: HTMLElement) {
  const entries: Entry[] = [];
  for (const group of root.querySelectorAll<HTMLElement>('[data-group]')) {
    const subject = group.querySelector('h3')!.textContent!;
    for (const link of group.querySelectorAll('a')) {
      const { age, alt, duration, order } = link.dataset;
      entries.push({
        link,
        subject,
        order: Number(order),
        slug: link.pathname.split('/').at(-2)!,
        category: group.dataset.group!,
        minAge: Number(age),
        duration: Number(duration),
        name: link.textContent + ' ' + alt,
        keywords: subject,
        text: link.title,
      });
    }
  }
  return entries.sort((a, b) => a.order - b.order);
}

function mount(root: HTMLElement, signal: AbortSignal, template: HTMLAnchorElement, batch: number) {
  const get = <T extends HTMLElement = HTMLElement>(selector: string) =>
    root.querySelector<T>(selector)!;
  const search = get<HTMLInputElement>('#scene-search');
  const age = get<HTMLSelectElement>('[name="age"]');
  const length = get<HTMLSelectElement>('[name="length"]');
  const category = get<HTMLSelectElement>('[name="category"]');
  const subjects = [...root.querySelectorAll<HTMLButtonElement>('button[data-category]')];
  const categories = subjects.map((button) => button.dataset.category!);
  const grid = get('.discovery-grid');
  const clear = get<HTMLButtonElement>('.discovery-clear');
  const reset = get<HTMLButtonElement>('.discovery-reset');
  const more = get<HTMLButtonElement>('.discovery-pagination button');
  const status = get('.discovery-result-count');
  const empty = get('.discovery-empty');
  const fallback = get('.discovery-fallback');
  const ageNote = get<HTMLDetailsElement>('.discovery-age-note');
  const language = document.querySelector<HTMLAnchorElement>('.language-switch');
  const entries = readDirectory(root);
  const makeCard = (entry: Entry) => {
    const card = template.cloneNode(true) as HTMLAnchorElement;
    card.href = entry.link.getAttribute('href')!;
    card.dataset.slug = entry.slug;
    card.querySelector('img')!.src = '/covers/' + entry.slug + '.png';
    card.querySelector('h3')!.textContent = entry.link.textContent;
    card.querySelector('.discovery-question')!.textContent = entry.link.title;
    card.querySelector('.discovery-card-category')!.textContent = entry.subject;
    card.querySelector('.discovery-card-time')!.textContent = filmRunningTime(entry.duration);
    const threshold = card.querySelector<HTMLElement>('.discovery-card-age')!;
    threshold.title = root.dataset.ageLabel!.replace('{age}', String(entry.minAge));
    threshold.textContent = entry.minAge + '+';
    return card;
  };
  // Keep the title, question and dimensions usable if an image fails.
  const failedCover = (img: HTMLImageElement) => {
    img.hidden = true;
    img.parentElement!.classList.add('cover-unavailable');
  };
  grid.addEventListener(
    'error',
    (event) => {
      if (event.target instanceof HTMLImageElement) failedCover(event.target);
    },
    { capture: true, signal },
  );
  grid.querySelectorAll('img').forEach((img) => {
    if (img.complete && !img.naturalWidth) failedCover(img);
  });

  let filters = readFilters(location.search, categories);
  let find = createSceneSearch(entries);
  let hits = entries;
  let indexState: 'idle' | 'loading' | 'ready' | 'failed' = 'idle';
  const restoredCount = () => {
    const saved = history.state?.vistepDiscovery;
    return saved?.search === location.search && Number.isInteger(saved?.shown)
      ? Math.max(batch, Math.min(entries.length, saved.shown))
      : batch;
  };
  let shown = restoredCount();
  let inputTimer: number | undefined;
  let composing = false;

  const updateURL = (mode: 'push' | 'replace') => {
    const next = writeFilters(new URL(location.href), filters);
    const state = { ...history.state, vistepDiscovery: { shown, search: next.search } };
    history[mode === 'push' && next.href !== location.href ? 'pushState' : 'replaceState'](
      state,
      '',
      next,
    );
    if (language) language.href = writeFilters(new URL(language.href), filters).href;
  };
  const display = () => {
    const visible = hits.slice(0, shown);
    // Patch only the suffix that changed. No grid mutations for the first
    // unfiltered render and no replacement of existing links on "more".
    let keep = 0;
    while (
      keep < visible.length &&
      grid.children[keep]?.getAttribute('data-slug') === visible[keep].slug
    )
      keep++;
    while (grid.childElementCount > keep) grid.lastElementChild!.remove();
    if (visible.length > keep) grid.append(...visible.slice(keep).map(makeCard));
    const pending = Boolean(filters.query && indexState === 'loading');
    grid.setAttribute('aria-busy', String(pending));
    fallback.hidden = !filters.query || indexState !== 'failed';
    empty.hidden = hits.length !== 0 || pending;
    more.hidden = hits.length <= shown;
    const label =
      hits.length === 1
        ? root.dataset.singleLabel!
        : hits.length > shown
          ? root.dataset.showingLabel!
          : root.dataset.countLabel!;
    const message = pending
      ? root.dataset.pendingLabel!
      : label.replace('{shown}', String(visible.length)).replace('{count}', String(hits.length));
    if (status.textContent !== message) status.textContent = message;
  };
  const render = (restore = false) => {
    if (restore) {
      search.value = filters.query;
      age.value = filters.age === null ? '' : String(filters.age);
      length.value = filters.length;
    }
    category.value = filters.category;
    clear.hidden = !search.value;
    reset.hidden = !(
      filters.query ||
      filters.category !== 'all' ||
      filters.age !== null ||
      filters.length !== 'any'
    );
    const broad = find({ ...filters, category: 'all' });
    const counts = new Map<string, number>();
    for (const entry of broad) counts.set(entry.category, (counts.get(entry.category) ?? 0) + 1);
    subjects.forEach((button, i) => {
      const key = categories[i];
      button.setAttribute('aria-pressed', String(key === filters.category));
      const count = String(key === 'all' ? broad.length : (counts.get(key) ?? 0));
      const total = button.querySelector('[data-category-count]')!;
      if (total.textContent !== count) total.textContent = count;
    });
    hits =
      filters.category === 'all'
        ? broad
        : broad.filter((entry) => entry.category === filters.category);
    display();
  };

  // The extra bilingual terms are requested only on search intent. A failed
  // request never disables category, age, duration or local name search.
  const loadSearch = async () => {
    if (indexState !== 'idle') return;
    indexState = 'loading';
    const request = new AbortController();
    const abort = () => request.abort();
    signal.addEventListener('abort', abort, { once: true });
    const timeout = window.setTimeout(abort, 10000);
    try {
      const response = await fetch('/catalog.json', { signal: request.signal });
      if (!response.ok) throw new Error('Unavailable index');
      const extra = await response.json();
      const expanded = entries.map((entry) => {
        const fields = extra[entry.slug];
        if (
          !Array.isArray(fields) ||
          typeof fields[0] !== 'string' ||
          typeof fields[1] !== 'string'
        )
          throw new Error('Incomplete index');
        return { ...entry, keywords: fields[0], text: fields[1] };
      });
      if (signal.aborted) return;
      find = createSceneSearch(expanded);
      indexState = 'ready';
    } catch {
      if (signal.aborted) return;
      indexState = 'failed';
    } finally {
      clearTimeout(timeout);
      signal.removeEventListener('abort', abort);
    }
    if (filters.query) render();
  };
  get('.discovery-fallback button').addEventListener(
    'click',
    () => {
      indexState = 'idle';
      search.focus();
      void loadSearch();
      display();
    },
    { signal },
  );
  const apply = (mode: 'push' | 'replace' = 'push') => {
    clearTimeout(inputTimer);
    filters = {
      query: search.value.trim().slice(0, 160),
      category: category.value,
      age: age.value ? Number(age.value) : null,
      length: length.value as DiscoveryFilters['length'],
    };
    if (filters.query) void loadSearch();
    shown = batch;
    render();
    updateURL(mode);
  };
  const clearSearch = () => {
    search.value = '';
    apply();
    search.focus();
  };
  const resetAll = () => {
    clearTimeout(inputTimer);
    filters = emptyFilters();
    shown = batch;
    render(true);
    updateURL('push');
    search.focus();
  };
  search.addEventListener(
    'compositionstart',
    () => {
      composing = true;
      clearTimeout(inputTimer);
    },
    { signal },
  );
  search.addEventListener(
    'compositionend',
    () => {
      composing = false;
      apply('replace');
    },
    { signal },
  );
  search.addEventListener(
    'input',
    () => {
      clear.hidden = !search.value;
      if (search.value) void loadSearch();
      clearTimeout(inputTimer);
      if (!composing) inputTimer = window.setTimeout(() => apply('replace'), 90);
    },
    { signal },
  );
  search.addEventListener(
    'keydown',
    (event) => {
      if (event.isComposing || composing) return;
      if (event.key === 'Escape' && search.value) {
        event.preventDefault();
        clearSearch();
      }
      if (
        event.key === 'ArrowDown' &&
        grid.firstElementChild &&
        search.value.trim() === filters.query
      ) {
        event.preventDefault();
        grid.querySelector('a')?.focus();
      }
    },
    { signal },
  );
  get('form').addEventListener(
    'submit',
    (event) => {
      event.preventDefault();
      if (!composing) apply();
    },
    { signal },
  );
  clear.addEventListener('click', clearSearch, { signal });
  subjects.forEach((button, index) => {
    button.addEventListener(
      'click',
      () => {
        category.value = button.dataset.category!;
        apply();
      },
      { signal },
    );
    button.addEventListener(
      'keydown',
      (event) => {
        const next = {
          ArrowUp: index - 1,
          ArrowDown: index + 1,
          Home: 0,
          End: subjects.length - 1,
        }[event.key];
        if (typeof next === 'number') {
          event.preventDefault();
          subjects[(next + subjects.length) % subjects.length].focus();
        }
      },
      { signal },
    );
  });
  language?.addEventListener(
    'click',
    () => {
      if (!composing && search.value.trim() !== filters.query) apply('replace');
    },
    { capture: true, signal },
  );
  for (const select of [age, length, category])
    select.addEventListener('change', () => apply(), { signal });
  reset.addEventListener('click', resetAll, { signal });
  get('[data-empty-reset]').addEventListener('click', resetAll, { signal });
  more.addEventListener(
    'click',
    () => {
      const first = shown;
      shown += batch;
      display();
      updateURL('replace');
      grid.querySelectorAll('a')[first]?.focus({ preventScroll: true });
    },
    { signal },
  );
  document.addEventListener(
    'click',
    (event) => {
      if (ageNote.open && !ageNote.contains(event.target as Node)) ageNote.open = false;
    },
    { signal },
  );
  root.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Escape' && ageNote.open) {
        ageNote.open = false;
        ageNote.querySelector('summary')!.focus();
      }
    },
    { signal },
  );
  const restore = () => {
    clearTimeout(inputTimer);
    filters = readFilters(location.search, categories);
    shown = restoredCount();
    if (filters.query) void loadSearch();
    render(true);
    updateURL('replace');
  };
  window.addEventListener('popstate', restore, { signal });
  window.addEventListener(
    'pageshow',
    (event) => {
      if (event.persisted) restore();
    },
    { signal },
  );
  signal.addEventListener('abort', () => clearTimeout(inputTimer), { once: true });
  restore();
}

class VistepDiscovery extends HTMLElement {
  private controller?: AbortController;
  private card?: HTMLAnchorElement;
  private batch?: number;
  connectedCallback() {
    if (this.controller) return;
    // Reconnection can happen with an empty or paginated result set.
    const grid = this.querySelector('.discovery-grid')!;
    this.batch ??= grid.childElementCount;
    this.card ??= grid.firstElementChild!.cloneNode(true) as HTMLAnchorElement;
    this.controller = new AbortController();
    mount(this, this.controller.signal, this.card, this.batch);
  }
  disconnectedCallback() {
    this.controller?.abort();
    this.controller = undefined;
  }
}
if (!customElements.get('vistep-discovery'))
  customElements.define('vistep-discovery', VistepDiscovery);
