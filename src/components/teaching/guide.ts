import { guideQuery, normalizeText } from './guide-search';

export function setupGuide(main: HTMLElement) {
  const zh = main.dataset.locale === 'zh';
  const find = <T extends HTMLElement = HTMLElement>(selector: string) =>
    main.querySelector<T>(selector)!;
  const all = <T extends HTMLElement = HTMLElement>(selector: string, root = main) =>
    Array.from(root.querySelectorAll<T>(selector));
  const picker = find<HTMLDetailsElement>('.teaching-book-switch');
  const directory = find<HTMLDetailsElement>('.teaching-directory details');
  const contents = find('.teaching-directory-content');
  const progress = find('[data-progress]');
  const search = find<HTMLInputElement>('#teaching-search');
  const clear = find<HTMLButtonElement>('.teaching-search button');
  const empty = find('.teaching-empty');
  const result = find('.teaching-search-result');
  const resume = find<HTMLAnchorElement>('.teaching-resume');
  const firstBook = find('[data-book]').dataset.book!;
  const media = matchMedia('(max-width: 820px)');

  // Build the index once from visible labels and the extra textbook terms.
  // Each subtree has a corresponding index link, including the unnumbered forewords.
  const links = new Map(
    all<HTMLAnchorElement>('.teaching-directory-content a').map((a) => [a.hash.slice(1), a]),
  );
  const books = all('[data-book]').map((book) => {
    const key = book.dataset.book!;
    const choice = find<HTMLAnchorElement>(`[data-book-choice="${key}"]`);
    const outline = find(`[data-directory-book="${key}"]`);
    const groups = all('[data-directory-chapter]', outline);
    const chapters = all('.teaching-chapter-section', book).map((chapter, i) => {
      const sections = all('.teaching-section', chapter).map((section) => {
        const link = links.get(section.id)!;
        const count = link.querySelector<HTMLElement>('.teaching-directory-count')!;
        const terms = [
          book.getAttribute('aria-label'),
          chapter.querySelector('h3')?.textContent,
          section.querySelector('h4')?.textContent,
        ].join(' ');
        const entries = all('[data-page]', section).map((entry) => ({
          entry,
          page: Number(entry.dataset.page),
          text: normalizeText([terms, entry.textContent, entry.dataset.searchable].join(' ')),
        }));
        return { section, link, count, entries };
      });
      return { chapter, outline: groups[i], sections };
    });
    return { key, book, choice, outline, chapters };
  });

  let selected = firstBook;
  let visible: { section: HTMLElement; link: HTMLAnchorElement }[] = [];
  let active: HTMLAnchorElement | undefined;
  let last: HTMLElement | null = null;
  function readLast() {
    try {
      const id = localStorage.getItem(`vistep:last-lesson:${main.dataset.curriculum}`);
      last = id ? document.getElementById('entry-' + id) : null;
    } catch {
      /* Storage may be blocked. The complete guide stays available. */
    }
    if (last) {
      resume.href = '#' + last.id;
      resume.querySelector('strong')!.textContent = last.querySelector('h5')!.textContent;
    }

    resume.hidden = !last || !!search.value.trim();
  }
  window.addEventListener('storage', (e) => {
    if (!e.key || e.key === `vistep:last-lesson:${main.dataset.curriculum}`) readLast();
  });
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) readLast();
  });
  const revealActive = () => {
    if (!active || !directory.open) return;
    const row = active.getBoundingClientRect();
    const box = contents.getBoundingClientRect();
    if (row.top < box.top || row.bottom > box.bottom)
      contents.scrollTop += row.top - box.top - (box.height - row.height) / 2;
  };
  // Only query logarithmically many positions per frame, even on broad searches.
  function updateProgress() {
    if (!visible.length) return;
    let low = 0,
      high = visible.length;
    const line = Math.min(innerHeight * 0.3, 180);
    while (low < high) {
      const mid = (low + high) >>> 1;
      if (visible[mid].section.getBoundingClientRect().top <= line) low = mid + 1;
      else high = mid;
    }
    const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
    const index = atEnd ? visible.length - 1 : Math.max(0, low - 1);
    const { link } = visible[index];
    if (link === active) return;
    active?.removeAttribute('aria-current');
    active = link;
    link.setAttribute('aria-current', 'location');
    progress.textContent = `${index + 1} / ${visible.length}`;
    progress.setAttribute(
      'aria-label',
      zh
        ? `第 ${index + 1} 节，共 ${visible.length} 节`
        : `Section ${index + 1} of ${visible.length}`,
    );
    if (!contents.contains(document.activeElement)) revealActive();
  }
  let pending = false;
  const schedule = () => {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      updateProgress();
    });
  };

  function apply() {
    const query = guideQuery(search.value);
    const searching = !!query.text;
    main.classList.toggle('is-searching', searching);
    clear.hidden = !search.value;
    resume.hidden = !last || searching;
    active?.removeAttribute('aria-current');
    active = undefined;
    visible = [];
    let total = 0;
    for (const { book, key, choice, outline, chapters } of books) {
      const current = key === selected;
      if (current) find('[data-volume]').textContent = book.getAttribute('aria-label');
      if (!searching && current) choice.setAttribute('aria-current', 'true');
      else choice.removeAttribute('aria-current');
      if (!searching && !current) {
        book.hidden = outline.hidden = true;
        continue;
      }
      let bookCount = 0;
      for (const group of chapters) {
        let chapterCount = 0;
        for (const section of group.sections) {
          let n = 0;
          for (const { entry, page, text } of section.entries) {
            entry.hidden = searching && !query.matches(text, page);
            if (!entry.hidden) n++;
          }
          section.link.hidden = section.section.hidden = !n;
          if (n) {
            section.count.textContent = String(n);
            visible.push(section);
            chapterCount += n;
          }
        }
        group.chapter.hidden = group.outline.hidden = !chapterCount;
        bookCount += chapterCount;
      }
      book.hidden = outline.hidden = !bookCount;
      total += bookCount;
    }
    if (searching) find('[data-volume]').textContent = zh ? '全部册次' : 'All books';
    empty.hidden = !!total;
    find('.teaching-directory').hidden = !total;
    result.textContent = zh
      ? searching
        ? `找到 ${total} 项`
        : `本册 ${total} 项`
      : searching
        ? `${total} ${total === 1 ? 'match' : 'matches'}`
        : `${total} entries`;
    schedule();
  }

  const selectFromLocation = () => {
    const target = document.getElementById(location.hash.slice(1));
    const book = target?.closest<HTMLElement>('[data-book]');
    readLast();
    selected = book?.dataset.book ?? firstBook;
    search.value = new URL(location.href).searchParams.get('q') ?? '';
    apply();
    // Keep the book name and search controls visible when choosing a volume.
    if (book && target === book) {
      picker.scrollIntoView({ block: 'start', behavior: 'instant' });
    } else if (target && book && !target.closest('[hidden]')) {
      target.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  };

  const changeQuery = () => {
    const url = new URL(location.href);
    if (search.value.trim()) url.searchParams.set('q', search.value);
    else url.searchParams.delete('q');
    url.hash = selected === firstBook ? '' : 'book-' + selected;
    history.replaceState(history.state, '', url);
    apply();
  };
  const reset = () => {
    search.value = '';
    changeQuery();
    search.focus();
  };
  search.addEventListener('input', changeQuery);
  search.addEventListener('keydown', (e) => {
    if (e.isComposing) return;
    if (e.key === 'Enter') {
      const first = visible[0]?.section.querySelector<HTMLAnchorElement>('li:not([hidden]) a');
      first?.focus();
    }
  });
  clear.addEventListener('click', reset);
  find('.teaching-empty button').addEventListener('click', reset);
  function close(menu: HTMLDetailsElement) {
    menu.open = false;
    menu.querySelector('summary')?.focus({ preventScroll: true });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (picker.open) close(picker);
    else if (media.matches && directory.open) close(directory);
  });
  document.addEventListener('click', (e) => {
    const target = e.target as Node;
    if (!picker.contains(target)) picker.open = false;
    if (media.matches && !directory.contains(target)) directory.open = false;
  });
  picker.addEventListener('focusout', (e) => {
    if (e.relatedTarget && !picker.contains(e.relatedTarget as Node)) picker.open = false;
  });
  main.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const link = (e.target as Element).closest<HTMLAnchorElement>('a');
    if (!link) return;
    if (link.classList.contains('teaching-return')) {
      e.preventDefault();
      main.scrollIntoView({ block: 'start' });
      picker.querySelector('summary')?.focus({ preventScroll: true });
      return;
    }
    if (link === resume && last) {
      // Native fragment navigation preserves :target and the browser's history.
      // Reveal a different volume before the browser resolves its scroll target.
      selected = last.closest<HTMLElement>('[data-book]')!.dataset.book!;
      apply();
      last.focus({ preventScroll: true });
      return;
    }
    if (link.dataset.bookChoice) {
      e.preventDefault();
      const url = new URL(location.href);
      url.searchParams.delete('q');
      url.hash = link.hash;
      if (location.href !== url.href) history.pushState(null, '', url);
      close(picker);
      selectFromLocation();
    }
    if (media.matches && contents.contains(link)) directory.open = false;
  });
  const adapt = () => {
    directory.open = !media.matches;
    schedule();
  };
  media.addEventListener('change', adapt);
  directory.addEventListener('toggle', revealActive);
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('popstate', selectFromLocation);
  main.classList.add('has-guide');
  find('.teaching-search').hidden = false;
  adapt();
  selectFromLocation();
}
