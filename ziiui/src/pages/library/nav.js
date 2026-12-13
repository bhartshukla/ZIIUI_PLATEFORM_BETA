/* Category navigation, searchable component list, and mobile drawer. */
import { $ } from '../../lib/dom.js';
import { EFFECTS, CATEGORIES } from '../../effects/registry.js';
import {
  getComponentVideoSource, getComponentVideoStatus, markComponentVideoError
} from '../../effects/videos.js';

const CATEGORY_ICONS = {
  All: 'ri-apps-2-line',
  Web: 'ri-layout-4-line',
  'Hero Section': 'ri-layout-2-line',
  Menus: 'ri-menu-line',
  Interactive: 'ri-cursor-line',
  Footer: 'ri-layout-bottom-line',
  Text: 'ri-font-size-2',
  Scroll: 'ri-scroll-to-bottom-line',
  Shader: 'ri-contrast-2-line'
};

let onSelectEffect = null;
let onShowCategory = () => {};
let activeCategory = 'All';
let activeEffectId = null;
let navigationLocked = false;
const displayEffects = [...EFFECTS];
let visibleCardCount = 12;
const CARD_INCREMENT = 12;
const collapsedCategories = new Set();
let viewMode = 'grid';
let sortMode = 'featured';

function searchQuery() {
  const input = $('searchInput');
  return input ? input.value.trim().toLowerCase() : '';
}

function setActiveCategory(category) {
  activeCategory = category;
  visibleCardCount = CARD_INCREMENT;
  document.querySelectorAll('[data-category].category-filter, .category-nav-filter, #allComponentsFilter')
    .forEach((filter) => {
      filter.setAttribute('aria-pressed', String(filter.dataset.category === activeCategory));
    });
  renderList();
}

function matchesSearch(effect, query) {
  if (!query) {return true;}
  const terms = query.split(/\s+/).filter(Boolean);
  const searchable = [
    effect.name,
    effect.id,
    effect.note,
    effect.cat,
    ...(effect.categories || [])
  ].filter(Boolean).join(' ').toLowerCase();

  return terms.every((term) => searchable.includes(term));
}

function belongsToCategory(effect, category) {
  return (effect.categories || [effect.cat]).includes(category);
}

const SORT_MODES = ['featured', 'recent', 'alpha-asc', 'alpha-desc'];

function applySort(effects) {
  const sorted = [...effects];
  switch (sortMode) {
  case 'recent':
    return sorted.reverse();
  case 'alpha-asc':
    return sorted.sort((a, b) => a.name.localeCompare(b.name));
  case 'alpha-desc':
    return sorted.sort((a, b) => b.name.localeCompare(a.name));
  default:
    return sorted;
  }
}

export function getViewMode() {
  return viewMode;
}

export function setViewMode(mode) {
  if (!['grid', 'list'].includes(mode)) {return;}
  viewMode = mode;
  renderList();
}

export function getSortMode() {
  return sortMode;
}

export function setSortMode(mode) {
  if (!SORT_MODES.includes(mode)) {return;}
  sortMode = mode;
  visibleCardCount = CARD_INCREMENT;
  renderList();
}

function renderCategories() {
  const filters = $('categoryFilters');
  if (!filters) {return;}
  filters.replaceChildren();

  ['All', ...CATEGORIES].forEach((category) => {
    const count = category === 'All'
      ? EFFECTS.length
      : EFFECTS.filter((effect) => belongsToCategory(effect, category)).length;
    if (!count) {return;}

    const button = document.createElement('button');
    const icon = document.createElement('i');
    const label = document.createElement('span');
    button.type = 'button';
    button.className = 'category-filter';
    button.dataset.category = category;
    button.setAttribute('aria-pressed', String(category === activeCategory));
    icon.className = CATEGORY_ICONS[category] || 'ri-shapes-line';
    icon.setAttribute('aria-hidden', 'true');
    label.textContent = category;
    button.append(icon, label);
    button.addEventListener('click', () => setActiveCategory(category));
    filters.append(button);
  });
}

function makeEffectButton(effect) {
  const button = document.createElement('button');
  const name = document.createElement('span');
  button.type = 'button';
  button.className = 'component-link';
  button.dataset.id = effect.id;
  button.setAttribute('aria-current', 'false');
  name.className = 'component-link-name';
  name.textContent = effect.name;
  button.title = `${effect.name  } — ${  effect.note}`;
  button.append(name);
  button.addEventListener('click', (e) => {
    e.stopPropagation();
    if (onSelectEffect) {onSelectEffect(effect, true);}
  });
  return button;
}


function renderList() {
  const nav = $('nav');
  const empty = $('catalogEmpty');
  const count = $('catalogCount');

  const query = searchQuery();
  const searched = displayEffects.filter((effect) => matchesSearch(effect, query));
  const visible = searched.filter((effect) =>
    activeCategory === 'All' || belongsToCategory(effect, activeCategory)
  );

  if (nav) {
    nav.replaceChildren();

    CATEGORIES.forEach((category) => {
      const effects = searched.filter((effect) => belongsToCategory(effect, category));
      if (!effects.length) {return;}

      const group = document.createElement('section');
      const heading = document.createElement('button');
      const icon = document.createElement('i');
      const label = document.createElement('span');
      const toggle = document.createElement('button');
      const toggleIcon = document.createElement('i');
      const list = document.createElement('div');
      const listId = `component-group-${category.toLowerCase()}`;
      group.className = 'component-group';
      group.dataset.category = category;
      heading.type = 'button';
      heading.className = 'component-group-heading category-nav-filter';
      heading.dataset.category = category;
      heading.setAttribute('aria-pressed', String(category === activeCategory));
      heading.disabled = navigationLocked;
      icon.className = CATEGORY_ICONS[category] || 'ri-shapes-line';
      icon.setAttribute('aria-hidden', 'true');
      label.textContent = category;
      heading.append(icon, label);
      toggle.type = 'button';
      toggle.className = 'component-group-toggle';
      toggle.setAttribute('aria-label', `${collapsedCategories.has(category) ? 'Expand' : 'Collapse'} ${category} components`);
      toggle.setAttribute('aria-expanded', String(!collapsedCategories.has(category)));
      toggle.setAttribute('aria-controls', listId);
      toggle.disabled = navigationLocked;
      toggleIcon.className = 'ri-arrow-down-s-line';
      toggleIcon.setAttribute('aria-hidden', 'true');
      toggle.append(toggleIcon);
      heading.append(toggle);

      const toggleThisCategory = (e, { isHeadingClick = false } = {}) => {
        if (e) {
          e.stopPropagation();
          e.preventDefault();
        }
        const willCollapse = !list.hidden;
        list.hidden = willCollapse;
        toggle.setAttribute('aria-expanded', String(!willCollapse));
        toggle.setAttribute('aria-label', `${willCollapse ? 'Expand' : 'Collapse'} ${category} components`);
        if (willCollapse) {
          collapsedCategories.add(category);
        } else {
          collapsedCategories.delete(category);
        }

        // If no component is currently active in detail view, clicking the category row
        // sets that category as the active filter in discovery view
        if (isHeadingClick && !activeEffectId) {
          onShowCategory(category);
        }
      };

      heading.addEventListener('click', (e) => toggleThisCategory(e, { isHeadingClick: true }));
      toggle.addEventListener('click', (e) => toggleThisCategory(e, { isHeadingClick: false }));
      list.className = 'component-group-list';
      list.id = listId;
      list.hidden = collapsedCategories.has(category);
      effects.forEach((effect) => {
        list.append(makeEffectButton(effect));
      });
      group.append(heading, list);
      nav.append(group);
    });
  }

  if (empty) {empty.hidden = visible.length !== 0;}
  const galleryEmpty = $('galleryEmpty');
  if (galleryEmpty) {
    galleryEmpty.hidden = visible.length !== 0;
    const emptyText = $('galleryEmptyText');
    if (emptyText) {
      emptyText.textContent = query
        ? `No components found matching "${query}".`
        : 'No components found.';
    }
  }
  if (count) {
    count.textContent = '';
  }
  const allFilter = $('allComponentsFilter');
  if (allFilter) {
    allFilter.setAttribute('aria-pressed', String(activeCategory === 'All' && !activeEffectId));
    allFilter.disabled = navigationLocked;
  }
  syncSearchClearButton();
  const sorted = applySort(visible);
  renderCards(sorted);
}

let cardObserver = null;
let userInteracted = false;
let pageLoaded = false;

if (typeof window !== 'undefined') {
  const markPageLoaded = () => {
    pageLoaded = true;
    // Backfill playback for cards already visible when initial resources settle.
    document.querySelectorAll('.component-card-video').forEach((video) => {
      const card = video.closest('.component-card');
      if (card && isCardInViewport(card) && video.dataset.loaded !== 'true' && video.dataset.failed !== 'true') {
        playCardVideo(card, video);
      }
    });
  };
  window.addEventListener('load', markPageLoaded, { once: true, passive: true });
  if (document.readyState === 'complete') { markPageLoaded(); }
}

function isCardInViewport(card) {
  if (!card || typeof window === 'undefined') {return false;}
  const rect = card.getBoundingClientRect();
  return rect.bottom > 0 && rect.right > 0 && rect.left < window.innerWidth && rect.top < window.innerHeight;
}

function prefersReducedMotion() {
  return !!(typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

function unlockAutoplayOnUserGesture() {
  if (userInteracted || typeof window === 'undefined') {return;}
  userInteracted = true;
  window.removeEventListener('pointerdown', unlockAutoplayOnUserGesture);
  window.removeEventListener('keydown', unlockAutoplayOnUserGesture);
  window.removeEventListener('scroll', unlockAutoplayOnUserGesture);

  const grid = $('componentGrid');
  if (!grid || prefersReducedMotion()) {return;}
  grid.querySelectorAll('.component-card-video').forEach((video) => {
    const card = video.closest('.component-card');
    if (!card || card.dataset.videoState === 'playing' || video.dataset.failed === 'true') {return;}
    // Only start videos that are actually visible; offscreen cards stay unloaded.
    if (!isCardInViewport(card)) {return;}
    playCardVideo(card, video);
  });
}

if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', unlockAutoplayOnUserGesture, { passive: true, once: true });
  window.addEventListener('keydown', unlockAutoplayOnUserGesture, { passive: true, once: true });
  window.addEventListener('scroll', unlockAutoplayOnUserGesture, { passive: true, once: true });
}

const isJsdom = typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent || '');

function loadCardVideo(video) {
  if (!video || video.dataset.loaded === 'true') {return;}
  const src = video.dataset.src;
  if (!src) {return;}
  video.src = src;
  video.dataset.loaded = 'true';
  if (!isJsdom && typeof video.load === 'function') {
    // Intentionally empty: video.load() may throw in restricted media environments
    // (jsdom, sandboxed iframes, autoplay-restricted contexts). The catch exists
    // solely to swallow expected environmental failures; loadCardVideo already
    // marks the card as loaded and the failure path is a no-op by design.
    // eslint-disable-next-line no-empty
    try { video.load(); } catch (_) {}
  }
}

function playCardVideo(card, video) {
  if (!card || !video || video.dataset.failed === 'true') {return;}
  if (prefersReducedMotion()) {
    pauseCardVideo(card, video);
    return;
  }

  loadCardVideo(video);

  if (isJsdom) {
    card.dataset.videoState = 'playing';
    video.dataset.videoState = 'playing';
    return;
  }

  try {
    const playPromise = typeof video.play === 'function' ? video.play() : null;
    if (playPromise !== undefined && playPromise !== null) {
      playPromise
        .then(() => {
          card.dataset.videoState = 'playing';
          video.dataset.videoState = 'playing';
        })
        .catch(() => {
          card.dataset.videoState = 'paused';
          video.dataset.videoState = 'paused';
        });
    }
  } catch (_) {
    card.dataset.videoState = 'paused';
    video.dataset.videoState = 'paused';
  }
}

function pauseCardVideo(card, video) {
  if (!card || !video) {return;}
  if (!isJsdom && typeof video.pause === 'function') {
    // Intentionally empty: video.pause() may throw in restricted media environments
    // (jsdom, sandboxed iframes, autoplay-restricted contexts). The catch exists
    // solely to swallow expected environmental failures; pauseCardVideo proceeds
    // to mark the card state as 'paused' regardless, which is the correct fallback.
    try {
      video.pause();
    // eslint-disable-next-line no-empty -- expected media-environment failure; state already set below
    } catch (_) {}
  }
  card.dataset.videoState = 'paused';
  video.dataset.videoState = 'paused';
}

function bindCardVideo(card, video) {
  if (!card || !video) {return;}

  // Video autoplay is driven by viewport visibility, remaining independent of hover.
  // If video is missing or fails to load, remove it cleanly without fake/default video.
  video.addEventListener('error', () => {
    video.dataset.failed = 'true';
    const componentId = card.dataset.id;
    card.dataset.videoStatus = 'ERROR';
    markComponentVideoError(componentId);
    pauseCardVideo(card, video);
    video.remove();
  });
}

export function pauseAllCardVideos() {
  const grid = $('componentGrid');
  const list = $('componentList');
  [grid, list].filter(Boolean).forEach((container) => {
    container.querySelectorAll('.component-card-video').forEach((video) => {
      const card = video.closest('.component-card, .component-list-item');
      pauseCardVideo(card, video);
    });
  });
}

function renderCards(effects) {
  const grid = $('componentGrid');
  const list = $('componentList');
  if (!grid) {return;}

  const isList = viewMode === 'list' && list;
  const container = isList ? list : grid;
  const other = isList ? grid : list;

  if (other) {other.hidden = true;}
  container.hidden = false;
  container.replaceChildren();

  // Reset any active observer
  if (cardObserver) {
    cardObserver.disconnect();
    cardObserver = null;
  }

  const observer = ('IntersectionObserver' in window && !prefersReducedMotion() && !isList)
    ? new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const card = entry.target;
        const video = card.querySelector('.component-card-video');
        if (!video || video.dataset.failed === 'true') {return;}

        if (entry.isIntersecting && entry.intersectionRatio >= 0.1) {
          if (!pageLoaded) {return;}
          playCardVideo(card, video);
        } else if (!entry.isIntersecting) {
          pauseCardVideo(card, video);
        }
      });
    }, {
      root: null,
      threshold: [0, 0.1, 0.5],
      rootMargin: '100px 0px 100px 0px'
    })
    : null;

  cardObserver = observer;

  const renderBatch = effects.slice(0, visibleCardCount);

  renderBatch.forEach((effect) => {
    const card = document.createElement('div');
    card.dataset.id = effect.id;
    card.dataset.videoStatus = getComponentVideoStatus(effect.id);
    card.tabIndex = 0;
    card.setAttribute('role', 'region');
    card.setAttribute('aria-label', `${effect.name} component card`);
    card.setAttribute('aria-current', String(effect.id === activeEffectId));
    card.title = effect.name;

    let _cardDisabled = navigationLocked;
    Object.defineProperty(card, 'disabled', {
      get: () => _cardDisabled,
      set: (val) => {
        _cardDisabled = !!val;
        if (_cardDisabled) {
          card.setAttribute('aria-disabled', 'true');
          card.removeAttribute('tabindex');
        } else {
          card.setAttribute('aria-disabled', 'false');
          card.setAttribute('tabindex', '0');
        }
      },
      configurable: true,
      enumerable: true
    });
    card.disabled = navigationLocked;

    if (isList) {
      buildListCard(card, effect);
    } else {
      buildGridCard(card, effect, observer);
    }

    container.append(card);
  });

  const more = $('seeMore');
  if (more) {
    const remaining = Math.max(0, effects.length - visibleCardCount);
    more.hidden = remaining === 0;
    more.innerHTML = `<i class="ri-arrow-down-line" aria-hidden="true"></i> See more components (${remaining} remaining)`;
    more.disabled = navigationLocked;
  }
}

function buildGridCard(card, effect, observer) {
  card.className = 'component-card';
  const media = document.createElement('div');
  const footer = document.createElement('div');
  const actionGroup = document.createElement('div');
  const previewBtn = document.createElement('button');
  const codeBtn = document.createElement('button');
  const freeBadge = document.createElement('span');

  media.className = 'component-card-art';
  media.dataset.category = effect.cat.toLowerCase();
  media.dataset.component = effect.id;
  media.setAttribute('aria-hidden', 'true');

  const videoSrc = getComponentVideoSource(effect);
  if (videoSrc) {
    const video = document.createElement('video');
    video.className = 'component-card-video';
    video.dataset.src = videoSrc;
    video.dataset.loaded = 'false';
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.loop = true;
    video.autoplay = true;
    video.controls = false;
    video.preload = 'none';
    video.setAttribute('playsinline', '');
    video.setAttribute('webkit-playsinline', '');
    video.setAttribute('muted', '');
    video.setAttribute('autoplay', '');
    video.setAttribute('loop', '');
    video.removeAttribute('controls');
    video.setAttribute('aria-hidden', 'true');

    media.append(video);
    bindCardVideo(card, video);
    card.addEventListener('mouseenter', () => {
      if (window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        playCardVideo(card, video);
      }
    });
    if (observer) {
      observer.observe(card);
    } else if (!prefersReducedMotion() && !(typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent || ''))) {
      playCardVideo(card, video);
    }
  }

  footer.className = 'component-card-footer';
  actionGroup.className = 'card-action-group';

  previewBtn.type = 'button';
  previewBtn.className = 'card-action-btn preview-btn';
  previewBtn.innerHTML = '<i class="ri-play-circle-line" aria-hidden="true"></i> Preview';
  previewBtn.setAttribute('aria-label', `Preview ${effect.name}`);
  previewBtn.disabled = navigationLocked;

  codeBtn.type = 'button';
  codeBtn.className = 'card-action-btn code-btn';
  codeBtn.innerHTML = '<i class="ri-code-s-slash-line" aria-hidden="true"></i> View Code';
  codeBtn.setAttribute('aria-label', `View code for ${effect.name}`);
  codeBtn.disabled = navigationLocked;

  freeBadge.className = 'card-free-badge';
  if (effect.free) {
    freeBadge.textContent = 'FREE';
  } else {
    freeBadge.hidden = true;
  }

  actionGroup.append(previewBtn, codeBtn);
  footer.append(actionGroup, freeBadge);

  card.append(media, footer);

  attachCardInteractions(card, effect, previewBtn, codeBtn);
}

function buildListCard(card, effect) {
  card.className = 'component-list-item';
  const thumbnail = document.createElement('div');
  const body = document.createElement('div');
  const actions = document.createElement('div');
  const previewBtn = document.createElement('button');
  const codeBtn = document.createElement('button');
  const freeBadge = document.createElement('span');
  const nameEl = document.createElement('span');
  const noteEl = document.createElement('p');

  thumbnail.className = 'list-item-thumbnail';
  body.className = 'list-item-body';
  actions.className = 'list-item-actions';
  nameEl.className = 'list-item-name';
  noteEl.className = 'list-item-note';

  nameEl.textContent = effect.name;
  noteEl.textContent = effect.note;

  const videoSrc = getComponentVideoSource(effect);
  if (videoSrc) {
    const video = document.createElement('video');
    video.className = 'component-card-video';
    video.dataset.src = videoSrc;
    video.dataset.loaded = 'false';
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.loop = true;
    video.autoplay = true;
    video.controls = false;
    video.preload = 'none';
    video.setAttribute('playsinline', '');
    video.setAttribute('webkit-playsinline', '');
    video.setAttribute('muted', '');
    video.setAttribute('autoplay', '');
    video.setAttribute('loop', '');
    video.removeAttribute('controls');
    video.setAttribute('aria-hidden', 'true');
    thumbnail.append(video);
    bindCardVideo(card, video);
    card.addEventListener('mouseenter', () => {
      if (window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        playCardVideo(card, video);
      }
    });
    if (!prefersReducedMotion() && !(typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent || ''))) {
      playCardVideo(card, video);
    }
  }

  previewBtn.type = 'button';
  previewBtn.className = 'list-item-btn preview-btn';
  previewBtn.innerHTML = '<i class="ri-play-circle-line" aria-hidden="true"></i> Preview';
  previewBtn.setAttribute('aria-label', `Preview ${effect.name}`);
  previewBtn.disabled = navigationLocked;

  codeBtn.type = 'button';
  codeBtn.className = 'list-item-btn code-btn';
  codeBtn.innerHTML = '<i class="ri-code-s-slash-line" aria-hidden="true"></i> View Code';
  codeBtn.setAttribute('aria-label', `View code for ${effect.name}`);
  codeBtn.disabled = navigationLocked;

  freeBadge.className = 'card-free-badge';
  if (effect.free) {
    freeBadge.textContent = 'FREE';
  } else {
    freeBadge.hidden = true;
  }

  actions.append(previewBtn, codeBtn, freeBadge);

  const header = document.createElement('div');
  header.className = 'list-item-header';
  header.append(nameEl);

  body.append(header, noteEl);
  card.append(thumbnail, body, actions);

  attachCardInteractions(card, effect, previewBtn, codeBtn);
}

function attachCardInteractions(card, effect, previewBtn, codeBtn) {
  const triggerPreview = () => {
    if (card.disabled) {return;}
    if (onSelectEffect) {onSelectEffect(effect, true);}
  };

  const triggerViewCode = () => {
    if (card.disabled) {return;}
    if (onSelectEffect) {
      onSelectEffect(effect, true, { view: 'code' });
      setTimeout(() => {
        const codePanel = $('codePanel');
        if (codePanel) {codePanel.focus({ preventScroll: true });}
      }, 60);
    }
  };

  card.addEventListener('click', (event) => {
    if (event.target.closest('.card-action-btn, .list-item-btn')) {return;}
    const touchPreview = window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches;
    if (touchPreview && event.target.closest('.component-card-art')) {
      const video = card.querySelector('.component-card-video');
      if (video) {
        playCardVideo(card, video);
        return;
      }
    }
    triggerPreview();
  });

  card.addEventListener('keydown', (event) => {
    if (event.target === card && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      triggerPreview();
    }
  });

  previewBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    triggerPreview();
  });

  codeBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    triggerViewCode();
  });
}

export function showSidebarSkeleton() {
  const side = $('sidePanel');
  if (side) {side.classList.add('is-skeleton-loading');}
  const skeleton = $('sidebarSkeleton');
  if (skeleton) {
    skeleton.hidden = false;
    skeleton.setAttribute('aria-hidden', 'false');
    skeleton.setAttribute('aria-busy', 'true');
  }
}

export function hideSidebarSkeleton() {
  const side = $('sidePanel');
  if (side) {side.classList.remove('is-skeleton-loading');}
  const skeleton = $('sidebarSkeleton');
  if (skeleton) {
    skeleton.hidden = true;
    skeleton.setAttribute('aria-hidden', 'true');
    skeleton.setAttribute('aria-busy', 'false');
  }
}

export function showMainSkeleton() {
  const catalog = $('catalogSection');
  if (catalog) {catalog.classList.add('is-skeleton-loading');}
  const skeleton = $('catalogSkeleton');
  if (skeleton) {
    skeleton.hidden = false;
    skeleton.setAttribute('aria-hidden', 'false');
    skeleton.setAttribute('aria-busy', 'true');
  }
}

export function hideMainSkeleton() {
  const catalog = $('catalogSection');
  if (catalog) {catalog.classList.remove('is-skeleton-loading');}
  const skeleton = $('catalogSkeleton');
  if (skeleton) {
    skeleton.hidden = true;
    skeleton.setAttribute('aria-hidden', 'true');
    skeleton.setAttribute('aria-busy', 'false');
  }
}

export function buildNav(onSelect, showCategory) {
  onSelectEffect = onSelect;
  onShowCategory = typeof showCategory === 'function' ? showCategory : setActiveCategory;
  const total = $('catalogTotal');
  if (total) {total.textContent = '';}
  const allFilter = $('allComponentsFilter');
  if (allFilter) {allFilter.addEventListener('click', () => onShowCategory('All'));}
  renderCategories();
  renderList();
  hideSidebarSkeleton();
  hideMainSkeleton();

  const nav = $('nav');
  if (nav) {
    nav.addEventListener('keydown', (event) => {
      const keys = ['ArrowDown', 'ArrowUp', 'Home', 'End'];
      if (!keys.includes(event.key)) {return;}
      const buttons = [...nav.querySelectorAll('.component-link:not(:disabled)')];
      const current = buttons.indexOf(document.activeElement);
      if (current < 0 || !buttons.length) {return;}
      event.preventDefault();
      let next = current;
      if (event.key === 'Home') {next = 0;}
      else if (event.key === 'End') {next = buttons.length - 1;}
      else if (event.key === 'ArrowDown') {next = Math.min(buttons.length - 1, current + 1);}
      else if (event.key === 'ArrowUp') {next = Math.max(0, current - 1);}
      buttons[next].focus();
    });
  }

  const grid = $('componentGrid');
  if (grid && !grid.__wiredGridKeys) {
    grid.__wiredGridKeys = true;
    grid.addEventListener('keydown', (event) => {
      const keys = ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'Escape'];
      if (!keys.includes(event.key)) {return;}
      const cards = [...grid.querySelectorAll('.component-card')].filter((c) => !c.disabled && c.getAttribute('aria-disabled') !== 'true');
      const current = cards.indexOf(document.activeElement.closest('.component-card') || document.activeElement);
      if (current < 0 || !cards.length) {return;}

      if (event.key === 'Escape') {
        const search = $('searchInput');
        if (search) {search.focus();}
        return;
      }

      event.preventDefault();
      let next = current;
      const columns = typeof window !== 'undefined' && window.innerWidth > 768 ? 2 : 1;

      if (event.key === 'Home') {next = 0;}
      else if (event.key === 'End') {next = cards.length - 1;}
      else if (event.key === 'ArrowRight') {next = Math.min(cards.length - 1, current + 1);}
      else if (event.key === 'ArrowLeft') {next = Math.max(0, current - 1);}
      else if (event.key === 'ArrowDown') {next = Math.min(cards.length - 1, current + columns);}
      else if (event.key === 'ArrowUp') {next = Math.max(0, current - columns);}

      if (cards[next]) {cards[next].focus();}
    });
  }

  const filterChips = $('categoryFilters');
  if (filterChips && !filterChips.__wiredFilterKeys) {
    filterChips.__wiredFilterKeys = true;
    filterChips.addEventListener('keydown', (event) => {
      const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End'];
      if (!keys.includes(event.key)) {return;}
      const buttons = [...filterChips.querySelectorAll('.category-filter:not(:disabled)')];
      const current = buttons.indexOf(document.activeElement);
      if (current < 0 || !buttons.length) {return;}
      event.preventDefault();
      let next = current;
      if (event.key === 'Home') {next = 0;}
      else if (event.key === 'End') {next = buttons.length - 1;}
      else if (event.key === 'ArrowRight') {next = (current + 1) % buttons.length;}
      else if (event.key === 'ArrowLeft') {next = (current - 1 + buttons.length) % buttons.length;}
      if (buttons[next]) {
        buttons[next].focus();
        buttons[next].click();
      }
    });
  }

  const more = $('seeMore');
  if (more) {more.addEventListener('click', showMoreComponents);}
}

export function markCurrent(effect, scrollIntoView) {
  activeEffectId = effect ? effect.id : null;
  if (effect) {
    pauseAllCardVideos();
    const parentCat = effect.cat || (effect.categories && effect.categories[0]);
    if (parentCat) {
      // Synchronize filter chips without highlighting sidebar category heading
      activeCategory = parentCat;
      document.querySelectorAll('.category-nav-filter').forEach((btn) => {
        btn.setAttribute('aria-pressed', 'false');
      });
      document.querySelectorAll('#categoryFilters .category-filter').forEach((btn) => {
        btn.setAttribute('aria-pressed', String(btn.dataset.category === parentCat));
      });
      const allFilter = $('allComponentsFilter');
      if (allFilter) {allFilter.setAttribute('aria-pressed', 'false');}

      // Auto-expand parent category if collapsed
      collapsedCategories.delete(parentCat);
      const group = document.querySelector(`.component-group[data-category="${parentCat}"]`);
      if (group) {
        const list = group.querySelector('.component-group-list');
        const toggle = group.querySelector('.component-group-toggle');
        if (list) {list.hidden = false;}
        if (toggle) {
          toggle.setAttribute('aria-expanded', 'true');
          toggle.setAttribute('aria-label', `Collapse ${parentCat} components`);
        }
      }
    }
  } else {
    const allFilter = $('allComponentsFilter');
    if (allFilter) {allFilter.setAttribute('aria-pressed', String(activeCategory === 'All'));}
    document.querySelectorAll('.category-nav-filter').forEach((btn) => {
      btn.setAttribute('aria-pressed', 'false');
    });
    document.querySelectorAll('#categoryFilters .category-filter').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.category === activeCategory));
    });
  }

  const nav = $('nav');
  [nav, $('componentGrid')].filter(Boolean).forEach((container) => {
    container.querySelectorAll('[data-id]').forEach((button) => {
      const selected = !!effect && button.dataset.id === effect.id;
      button.setAttribute('aria-current', String(selected));
      if (selected && scrollIntoView && container === nav && button.scrollIntoView) {
        button.scrollIntoView({ block: 'nearest' });
      }
    });
  });
}

export function syncSearchClearButton() {
  const input = $('searchInput');
  const clearBtn = $('searchClearBtn');
  const searchBox = $('componentSearch');
  const hasText = !!(input && input.value.trim().length > 0);
  if (clearBtn) {clearBtn.hidden = !hasText;}
  if (searchBox) {searchBox.classList.toggle('has-query', hasText);}
}

export function applySearch(event) {
  const source = event && event.currentTarget;
  const query = source ? source.value.trim().toLowerCase().replace(/\s+/g, ' ') : searchQuery();
  visibleCardCount = CARD_INCREMENT;
  if (source && source.value.trim().toLowerCase() !== query) {source.value = query;}
  syncSearchClearButton();
  renderList();
}

export function showAllComponents(category = 'All') {
  activeCategory = category;
  visibleCardCount = CARD_INCREMENT;
  document.querySelectorAll('[data-category].category-filter, .category-nav-filter, #allComponentsFilter')
    .forEach((filter) => filter.setAttribute('aria-pressed', String(filter.dataset.category === category)));
  renderList();
  markCurrent(null, false);
}

export function showMoreComponents() {
  visibleCardCount += CARD_INCREMENT;
  renderList();
  const more = $('seeMore');
  if (more && !more.hidden) {more.focus();}
}

export function openSidebar() {
  const side = $('sidePanel');
  const overlay = $('sideOverlay');
  const toggle = $('menuToggle');
  if (!side || !overlay) {return;}
  side.classList.add('open');
  overlay.classList.add('active');
  document.body.style.overflow = 'hidden';
  if (toggle) {toggle.setAttribute('aria-expanded', 'true');}
  if (syncSidebarAccessibility(side, true)) {
    const close = $('sideClose');
    if (close) {close.focus();}
  }
}

export function closeSidebar() {
  const side = $('sidePanel');
  const overlay = $('sideOverlay');
  const toggle = $('menuToggle');
  if (!side || !overlay) {return;}
  const restoreFocus = side.contains(document.activeElement);
  side.classList.remove('open');
  overlay.classList.remove('active');
  document.body.style.overflow = '';
  if (toggle) {toggle.setAttribute('aria-expanded', 'false');}
  const compact = syncSidebarAccessibility(side, false);
  if (restoreFocus) {
    if (compact && toggle) {toggle.focus();}
    else if (!compact) {
      const search = $('searchInput');
      if (search) {search.focus();}
    }
  }
}

function syncSidebarAccessibility(side, opened) {
  const compact = window.matchMedia &&
    window.matchMedia('(max-width: 900px)').matches;
  if (compact) {
    side.inert = !opened;
    side.setAttribute('aria-hidden', String(!opened));
  } else {
    side.inert = false;
    side.removeAttribute('aria-hidden');
  }
  return compact;
}

/** Disable component selection and search while an AI request is running. */
export function setNavigationLocked(locked) {
  navigationLocked = !!locked;
  const nav = $('nav');
  if (nav) {
    nav.classList.toggle('locked', navigationLocked);
    nav.querySelectorAll('.component-link, .component-group-toggle').forEach((button) => { button.disabled = navigationLocked; });
  }
  const grid = $('componentGrid');
  if (grid) {grid.querySelectorAll('.component-card').forEach((button) => { button.disabled = navigationLocked; });}
  const allFilter = $('allComponentsFilter');
  if (allFilter) {allFilter.disabled = navigationLocked;}
  if (nav) {nav.querySelectorAll('.category-nav-filter').forEach((button) => { button.disabled = navigationLocked; });}
  const filters = $('categoryFilters');
  if (filters) {filters.querySelectorAll('button').forEach((button) => { button.disabled = navigationLocked; });}
  const search = $('searchInput');
  if (search) {search.disabled = navigationLocked;}
  const clearBtn = $('searchClearBtn');
  if (clearBtn) {clearBtn.disabled = navigationLocked;}
  const more = $('seeMore');
  if (more) {more.disabled = navigationLocked;}
  const banner = $('aiLockBanner');
  if (banner) {banner.hidden = !navigationLocked;}
}
