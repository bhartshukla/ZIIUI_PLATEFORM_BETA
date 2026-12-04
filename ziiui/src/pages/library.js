/* Entry point for index.html — the effects library. */
import { $, guard, report, installGlobalErrorHandlers } from '../lib/dom.js';
import { installPreviewMessageHandler } from '../lib/preview.js';
import { applyThemeIcon, toggleTheme } from '../lib/theme.js';
import { BY_ID } from '../effects/registry.js';
import { loadAIState, loadAISettings } from '../ai/state.js';
import { buildNav, applySearch, openSidebar, closeSidebar } from './library/nav.js';
import {
  selectEffect, showDiscovery, showMissingComponent, rebuild, replay,
  onInput, onCopy, handleCodeTabEvent, onCopyTab, setView, openInNewWindow
} from './library/viewer.js';
import {
  setViewMode, setSortMode, getViewMode, getSortMode
} from './library/nav.js';
import { initAIPanel, resetToOriginal, exportDraftFile } from './library/ai-panel.js';
import { initAIMascot } from './library/ai-mascot.js';

function wire() {
  const on = (id, evt, fn) => { const n = $(id); if (n) {n.addEventListener(evt, fn);} };

  const searchBox = $('componentSearch');
  const placeSearch = () => {
    const target = window.matchMedia('(max-width: 700px)').matches
      ? $('searchDrawerSlot')
      : $('searchNavbarSlot');
    if (!searchBox || !target) {return;}
    target.append(searchBox);
    searchBox.classList.toggle('sidebar-search', target.id === 'searchDrawerSlot');
  };

  placeSearch();
  on('menuToggle', 'click', guard(openSidebar, 'openSidebar'));
  on('sideClose', 'click', guard(closeSidebar, 'closeSidebar'));
  on('sideOverlay', 'click', guard(closeSidebar, 'closeSidebar'));
  on('themeToggle', 'click', guard(toggleTheme, 'theme'));
  on('per', 'change', guard(rebuild, 'per'));
  on('preset', 'change', guard(rebuild, 'preset'));
  on('text', 'input', guard(onInput, 'input'));
  on('replay', 'click', guard(replay, 'replay'));
  on('previewReset', 'click', guard(replay, 'previewReset'));
  on('restoreOriginalBtn', 'click', guard(resetToOriginal, 'restoreOriginal'));
  on('viewTabPreview', 'click', () => setView('preview'));
  on('viewTabCode', 'click', () => setView('code'));
  on('previewOpenWindow', 'click', guard(openInNewWindow, 'openInNewWindow'));
  on('exportComponent', 'click', guard(exportDraftFile, 'exportComponent'));
  on('copy', 'click', guard(onCopy, 'copy'));
  on('copyTab', 'click', guard(onCopyTab, 'copyTab'));
  const codeTabs = $('codeTabs');
  if (codeTabs) {
    codeTabs.addEventListener('click', handleCodeTabEvent);
    codeTabs.addEventListener('keydown', handleCodeTabEvent);
  }
  on('backToComponents', 'click', () => showDiscovery('All', { updateURL: true }));
  on('routeErrorBack', 'click', () => showDiscovery('All', { updateURL: true }));

  const search = $('searchInput');
  const searchKbd = $('searchKbd');

  const clearAndResetSearch = (resetCategory = false) => {
    if (!search) {return;}
    search.value = '';
    applySearch({ currentTarget: search });
    if (resetCategory) {
      showDiscovery('All', { updateURL: true, scroll: false });
    }
    search.focus();
  };

  on('sidebarAllComponents', 'click', () => {
    if (search) {
      search.value = '';
      applySearch({ currentTarget: search });
    }
    showDiscovery('All', { updateURL: true });
  });

  if (search) {
    search.addEventListener('input', guard(applySearch, 'search'));
    search.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        search.value = '';
        applySearch({ currentTarget: search });
        search.blur();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        const firstCard = document.querySelector(
          `#${getViewMode() === 'list' ? 'componentList' : 'componentGrid'} .component-list-item:not(:disabled), #componentGrid .component-card:not(:disabled)`
        );
        const firstLink = document.querySelector('#nav .component-link:not(:disabled)');
        const catalog = $('catalogSection');
        if (firstCard && (!catalog || !catalog.hidden)) {
          firstCard.focus();
        } else if (firstLink) {
          firstLink.focus();
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const firstCard = document.querySelector(
          `#${getViewMode() === 'list' ? 'componentList' : 'componentGrid'} .component-list-item:not(:disabled), #componentGrid .component-card:not(:disabled)`
        );
        const firstLink = document.querySelector('#nav .component-link:not(:disabled)');
        const catalog = $('catalogSection');
        if (firstCard && (!catalog || !catalog.hidden)) {
          firstCard.click();
        } else if (firstLink) {
          firstLink.click();
        }
      }
    });
  }

  on('clearSearch', 'click', () => clearAndResetSearch(true));
  on('searchClearBtn', 'click', () => clearAndResetSearch(false));
  if (searchKbd) {
    searchKbd.addEventListener('click', () => {
      if (search && !search.disabled) {
        search.focus();
        search.select();
      }
    });
  }

  // Featured filter dropdown
  const featuredTrigger = $('featuredTrigger');
  const featuredDropdown = $('featuredDropdown');
  const featuredLabel = $('featuredLabel');
  const sortLabelMap = {
    featured: 'Featured',
    recent: 'Recently Added',
    'alpha-asc': 'Alphabetical: A–Z',
    'alpha-desc': 'Alphabetical: Z–A'
  };

  function updateFeaturedLabel() {
    if (featuredLabel) {featuredLabel.textContent = sortLabelMap[getSortMode()] || 'Featured';}
  }

  if (featuredTrigger && featuredDropdown) {
    featuredTrigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const expanded = featuredTrigger.getAttribute('aria-expanded') === 'true';
      featuredTrigger.setAttribute('aria-expanded', String(!expanded));
      featuredDropdown.hidden = expanded;
    });

    featuredDropdown.addEventListener('click', (e) => {
      const option = e.target.closest('[data-sort]');
      if (!option) {return;}
      e.stopPropagation();
      const mode = option.dataset.sort;
      setSortMode(mode);
      featuredTrigger.setAttribute('aria-expanded', 'false');
      featuredDropdown.hidden = true;
      updateFeaturedLabel();
    });

    // Close dropdown on escape or outside click
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !featuredDropdown.hidden) {
        featuredTrigger.setAttribute('aria-expanded', 'false');
        featuredDropdown.hidden = true;
      }
    });
    document.addEventListener('click', (e) => {
      if (!featuredDropdown.hidden && !featuredTrigger.contains(e.target) && !featuredDropdown.contains(e.target)) {
        featuredTrigger.setAttribute('aria-expanded', 'false');
        featuredDropdown.hidden = true;
      }
    });
  }

  // Grid / List view toggle
  const viewToggleBar = $('viewModeToggle');
  if (viewToggleBar) {
    viewToggleBar.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-view]');
      if (!btn) {return;}
      e.stopPropagation();
      const mode = btn.dataset.view;
      if (mode === getViewMode()) {return;}
      viewToggleBar.querySelectorAll('[data-view]').forEach((b) => {
        const active = b.dataset.view === mode;
        b.setAttribute('aria-pressed', String(active));
        b.classList.toggle('is-active', active);
      });
      setViewMode(mode);
    });
  }

  document.querySelectorAll('.topnav a[href="#"], .logo[href="#"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      showDiscovery('All', { updateURL: true });
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const side = $('sidePanel');
      if (side && side.classList.contains('open')) {closeSidebar();}
    }
    if ((e.metaKey || e.ctrlKey) && String(e.key).toLowerCase() === 'k') {
      e.preventDefault();
      if (search && !search.disabled) {
        if (window.matchMedia('(max-width: 700px)').matches) {openSidebar();}
        const catalog = $('catalogSection');
        if (catalog && catalog.hidden) {
          showDiscovery('All', { updateURL: true, scroll: false });
        }
        search.focus();
        search.select();
      }
    }
  });
  let resizeFrame = null;
  window.addEventListener('resize', () => {
    if (resizeFrame) {return;}
    resizeFrame = requestAnimationFrame(() => {
      resizeFrame = null;
      placeSearch();
      if (window.innerWidth > 900) {closeSidebar();}
    });
  });
  window.addEventListener('popstate', () => openCurrentRoute());
  closeSidebar();
}

function openCurrentRoute() {
  const componentId = new URLSearchParams(window.location.search).get('component');
  if (!componentId) {
    showDiscovery('All', { scroll: false });
    return;
  }
  const effect = BY_ID[componentId];
  if (!effect) {
    showMissingComponent();
    return;
  }
  selectEffect(effect, false, { updateURL: false });
}

function boot() {
  installGlobalErrorHandlers();
  installPreviewMessageHandler();
  loadAISettings();
  loadAIState();

  try {
    buildNav(
      selectEffect,
      (category) => showDiscovery(category, { updateURL: true })
    );
  } catch (err) { report(err, 'buildNav'); }
  try { initAIPanel(); } catch (err) { report(err, 'initAIPanel'); }
  try { initAIMascot(); } catch (err) { report(err, 'initAIMascot'); }
  try { wire(); } catch (err) { report(err, 'wire'); }
  try { applyThemeIcon(); } catch (err) { report(err, 'theme'); }

  try { openCurrentRoute(); } catch (err) { report(err, 'boot'); }
}

if (document.readyState === 'loading') {document.addEventListener('DOMContentLoaded', boot);}
else {boot();}
