/* Entry point for docs.html — collapsible sidebar, mobile drawer, theme toggle, scroll-spy, auto TOC, search, prev/next. */
import { copyText } from '../lib/clipboard.js';
import { applyThemeIcon, toggleTheme } from '../lib/theme.js';
import { EFFECTS } from '../effects/registry.js';
import { initAuthUI } from '../lib/auth.js';

try { initAuthUI(); } catch (error) { console.error('Could not initialize account controls.', error); }

/* ---------- Reduced motion ---------- */
const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function scrollBehavior() {
  return prefersReducedMotion ? 'auto' : 'smooth';
}

/* ---------- Year ---------- */
const yearEl = document.getElementById('year');
if (yearEl) {
  yearEl.textContent = new Date().getFullYear();
}

/* ---------- Theme toggle ---------- */
applyThemeIcon();
const themeBtn = document.getElementById('themeToggle');
if (themeBtn) {
  themeBtn.addEventListener('click', toggleTheme);
}

/* ---------- Mobile drawer ---------- */
const docsMenuToggle = document.getElementById('docsMenuToggle');
const sidePanel = document.getElementById('sidePanel');
const sideOverlay = document.getElementById('sideOverlay');
const sideClose = document.getElementById('sideClose');

function openDrawer() {
  if (sidePanel) { sidePanel.classList.add('open'); }
  if (sideOverlay) { sideOverlay.classList.add('open'); }
  if (docsMenuToggle) { docsMenuToggle.setAttribute('aria-expanded', 'true'); }
  document.body.style.overflow = 'hidden';
}

function closeDrawer() {
  if (sidePanel) { sidePanel.classList.remove('open'); }
  if (sideOverlay) { sideOverlay.classList.remove('open'); }
  if (docsMenuToggle) { docsMenuToggle.setAttribute('aria-expanded', 'false'); }
  document.body.style.overflow = '';
}

if (docsMenuToggle) { docsMenuToggle.addEventListener('click', openDrawer); }
if (sideClose) { sideClose.addEventListener('click', closeDrawer); }
if (sideOverlay) { sideOverlay.addEventListener('click', closeDrawer); }

/* Escape key to close mobile drawer */
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape' && sidePanel && sidePanel.classList.contains('open')) {
    closeDrawer();
  }
});

/* ---------- Sidebar collapsible categories ---------- */
document.querySelectorAll('[data-toggle]').forEach(function (btn) {
  btn.addEventListener('click', function () {
    const expanded = btn.getAttribute('aria-expanded') === 'true';
    const targetId = btn.getAttribute('aria-controls');
    const target = document.getElementById(targetId);
    btn.setAttribute('aria-expanded', String(!expanded));
    if (target) { target.hidden = expanded; }
    const icon = btn.querySelector('i');
    if (icon) { icon.style.transform = !expanded ? 'rotate(0deg)' : 'rotate(-90deg)'; }
  });
});

/* ---------- FAQ accordion ---------- */
document.querySelectorAll('.faq-btn').forEach(function (btn) {
  btn.addEventListener('click', function () {
    const isOpen = btn.getAttribute('aria-expanded') === 'true';
    const panelId = btn.getAttribute('aria-controls');
    const panel = document.getElementById(panelId);
    const item = btn.closest('.faq-item');
    const chevron = btn.querySelector('.chevron');

    btn.setAttribute('aria-expanded', String(!isOpen));
    if (panel) { panel.style.display = isOpen ? 'none' : 'block'; }
    if (item) { item.classList.toggle('is-open', !isOpen); }
    if (chevron) { chevron.style.transform = isOpen ? 'rotate(0deg)' : 'rotate(180deg)'; }
  });
});

/* ---------- Helper escape ---------- */
function escText(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/* ---------- Active link highlighting (scroll spy) ---------- */
(function () {
  const links = Array.from(document.querySelectorAll('.sidebar__link'));
  const targets = links
    .map(function (link) {
      const href = link.getAttribute('href') || '';
      if (!href.startsWith('#') || href === '#top') { return null; }
      const id = href.slice(1);
      return document.getElementById(id);
    })
    .filter(Boolean);

  if (!('IntersectionObserver' in window) || !targets.length) { return; }

  const observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        const id = entry.target.id;
        links.forEach(function (link) {
          const href = link.getAttribute('href') || '';
          link.classList.toggle('is-active', href === `#${id}`);
        });
      }
    });
  }, { rootMargin: '-10% 0px -75% 0px', threshold: 0 });

  targets.forEach(function (target) { observer.observe(target); });
})();

/* ---------- Code copy buttons ---------- */
document.querySelectorAll('[data-copy]').forEach(function (btn) {
  btn.addEventListener('click', async function () {
    const target = document.querySelector(btn.dataset.copy);
    if (!target) { return; }
    const original = btn.innerHTML;
    try {
      const copied = await copyText(target.innerText || target.textContent);
      btn.innerHTML = copied
        ? '<i class="ri-check-line" aria-hidden="true"></i> Copied'
        : '<i class="ri-error-warning-line" aria-hidden="true"></i> Failed';
    } catch (err) {
      console.error('[ziiui:docs-copy]', err);
      btn.innerHTML = '<i class="ri-error-warning-line" aria-hidden="true"></i> Failed';
    }
    setTimeout(function () { btn.innerHTML = original; }, 1600);
  });
});

/* ---------- Sidebar search ---------- */
(function () {
  const docsSearch = document.getElementById('docsSearch');
  const clearBtn = document.getElementById('docsSearchClear');
  if (!docsSearch) { return; }

  const groups = Array.from(document.querySelectorAll('.sidebar__group'));
  const allLinks = Array.from(document.querySelectorAll('.sidebar__link'));

  const index = allLinks.map(function (link) {
    return { el: link, href: link.getAttribute('href'), text: link.textContent.trim() };
  });

  Array.from(document.querySelectorAll('#main h1[id], #main h2[id], #main h3[id]')).forEach(function (h) {
    index.push({ el: h, href: `#${h.id}`, text: h.textContent.trim() });
  });

  function setClearVisibility() {
    if (clearBtn) { clearBtn.hidden = !(docsSearch.value.trim().length > 0); }
  }

  docsSearch.addEventListener('input', function () {
    setClearVisibility();
    const q = docsSearch.value.trim().toLowerCase();
    allLinks.forEach(function (link) {
      const text = link.textContent.toLowerCase();
      const li = link.closest('li');
      const show = !q || text.indexOf(q) !== -1;
      if (li) { li.style.display = show ? '' : 'none'; }
    });

    groups.forEach(function (group) {
      const linksInGroup = group.querySelectorAll('.sidebar__link');
      if (!linksInGroup.length) { return; }
      const visible = Array.from(linksInGroup).some(l => {
        const li = l.closest('li');
        return li && li.style.display !== 'none';
      });
      group.style.display = visible || !q ? '' : 'none';
    });
  });

  if (clearBtn) {
    clearBtn.addEventListener('click', function () {
      docsSearch.value = '';
      docsSearch.dispatchEvent(new Event('input', { bubbles: true }));
      docsSearch.focus();
    });
  }

  docsSearch.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      const q = docsSearch.value.trim().toLowerCase();
      if (!q) { return; }
      const match = index.find(function (item) {
        const li = item.el.closest && item.el.closest('li');
        const visible = li ? li.style.display !== 'none' : true;
        return visible && item.text.toLowerCase().indexOf(q) !== -1;
      });
      if (!match) { return; }
      const id = match.href.slice(1);
      const target = document.getElementById(id);
      if (target) {
        const top = target.getBoundingClientRect().top + window.scrollY - 72;
        window.scrollTo({ top, behavior: scrollBehavior() });
        history.replaceState(null, '', `#${id}`);
      }
      closeDrawer();
    }
  });
})();

/* ---------- Topbar search (mirrors sidebar search input) ---------- */
(function () {
  const topbarSearch = document.getElementById('topbarDocsSearch');
  const sidebarSearch = document.getElementById('docsSearch');
  if (!topbarSearch || !sidebarSearch) { return; }

  function syncTopbarToSidebar() {
    sidebarSearch.value = topbarSearch.value;
    sidebarSearch.dispatchEvent(new Event('input', { bubbles: true }));
  }

  topbarSearch.addEventListener('input', syncTopbarToSidebar);

  topbarSearch.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      const q = topbarSearch.value.trim().toLowerCase();
      if (!q) { return; }
      const match = Array.from(document.querySelectorAll('.sidebar__link')).find(function (link) {
        const li = link.closest('li');
        const visible = li ? li.style.display !== 'none' : true;
        return visible && link.textContent.toLowerCase().indexOf(q) !== -1;
      });
      if (!match) { return; }
      const id = match.getAttribute('href').slice(1);
      const target = document.getElementById(id);
      if (target) {
        const top = target.getBoundingClientRect().top + window.scrollY - 72;
        window.scrollTo({ top, behavior: scrollBehavior() });
        history.replaceState(null, '', `#${id}`);
        closeDrawer();
      }
    }
  });
})();

/* ---------- Previous / Next section navigation ---------- */
(function () {
  const container = document.getElementById('main');
  if (!container) { return; }
  const h2s = Array.from(container.querySelectorAll('h2[id]'));
  if (h2s.length < 2) { return; }

  const nav = document.createElement('nav');
  nav.className = 'prev-next';
  nav.setAttribute('aria-label', 'Documentation section navigation');
  nav.innerHTML =
    '<div class="prev-next__inner">' +
    '  <a class="prev-next__link prev-next__link--prev" href="#" style="display:none"></a>' +
    '  <a class="prev-next__link prev-next__link--next" href="#" style="display:none"></a>' +
    '</div>';
  container.appendChild(nav);

  const prevLink = nav.querySelector('.prev-next__link--prev');
  const nextLink = nav.querySelector('.prev-next__link--next');

  function update() {
    const scrollY = window.scrollY + 72 + 60;
    let index = -1;
    h2s.forEach(function (h, i) {
      const top = h.getBoundingClientRect().top + window.scrollY;
      if (top <= scrollY) { index = i; }
    });
    prevLink.style.display = index > 0 ? '' : 'none';
    nextLink.style.display = index >= 0 && index < h2s.length - 1 ? '' : 'none';
    if (index > 0) {
      const p = h2s[index - 1];
      prevLink.href = `#${p.id}`;
      prevLink.innerHTML = `<span class="prev-next__arrow">&#8592;</span><span class="prev-next__title"><span class="prev-next__dir">Previous</span><span class="prev-next__text">${escText(p.textContent)}</span></span>`;
    }
    if (index >= 0 && index < h2s.length - 1) {
      const n = h2s[index + 1];
      nextLink.href = `#${n.id}`;
      nextLink.innerHTML = `<span class="prev-next__title"><span class="prev-next__dir">Next</span><span class="prev-next__text">${escText(n.textContent)}</span></span><span class="prev-next__arrow">&#8594;</span>`;
    }
  }

  update();
  window.addEventListener('scroll', update);
  prevLink.addEventListener('click', function (e) { e.preventDefault(); jump(prevLink.href); });
  nextLink.addEventListener('click', function (e) { e.preventDefault(); jump(nextLink.href); });
})();

function jump(href) {
  const id = href.split('#')[1];
  if (!id) { return; }
  const target = document.getElementById(id);
  if (!target) { return; }
  const top = target.getBoundingClientRect().top + window.scrollY - 72;
  window.scrollTo({ top, behavior: scrollBehavior() });
  history.replaceState(null, '', `#${id}`);
  closeDrawer();
}

/* ---------- Back to top button ---------- */
const backToTop = document.getElementById('backToTop');
if (backToTop) {
  window.addEventListener('scroll', function () {
    backToTop.classList.toggle('visible', window.scrollY > 400);
  });
  backToTop.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: scrollBehavior() });
  });
}

/* Smooth anchor clicks offset */
document.querySelectorAll('a[href^="#"]').forEach(function (a) {
  a.addEventListener('click', function (e) {
    const id = a.getAttribute('href').slice(1);
    if (!id || id === 'top') {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: scrollBehavior() });
      history.replaceState(null, '', '#top');
      closeDrawer();
      return;
    }
    const target = document.getElementById(id);
    if (!target) { return; }
    e.preventDefault();
    const top = target.getBoundingClientRect().top + window.scrollY - 72;
    window.scrollTo({ top, behavior: scrollBehavior() });
    history.replaceState(null, '', `#${id}`);
    closeDrawer();
  });
});

/* ================================================================
   COMPONENT SEARCH AUTOCOMPLETE (Docs page)
   ================================================================ */
(function () {
  const docsAutocomplete = document.getElementById('searchAutocomplete');
  const docsAutocompleteResults = document.getElementById('searchAutocompleteResults');
  const docsAutocompleteEmpty = document.getElementById('searchAutocompleteEmpty');
  const docsSearchInput = document.getElementById('searchInput');
  let docsAutocompleteItems = [];
  let docsAutocompleteHighlighted = -1;

  function docsEscapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  function docsGetCategoryIcon(cat) {
    const iconMap = {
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
    return iconMap[cat] || 'ri-file-line';
  }

  function docsRenderAutocomplete(query, preserveHighlight = false) {
    if (!docsAutocomplete || !docsAutocompleteResults || !docsAutocompleteEmpty) {return;}
    const q = query.trim().toLowerCase();
    let results = [];
    if (q) {
      const terms = q.split(/\s+/).filter(Boolean);
      results = EFFECTS.filter((effect) => {
        const searchable = [
          effect.name,
          effect.id,
          effect.note,
          effect.cat,
          ...(effect.categories || [])
        ].filter(Boolean).join(' ').toLowerCase();
        return terms.every((term) => searchable.includes(term));
      }).slice(0, 10);
    }
    docsAutocompleteItems = results;
    if (!preserveHighlight) {docsAutocompleteHighlighted = -1;}
    if (results.length === 0) {
      docsAutocompleteResults.innerHTML = '';
      docsAutocompleteEmpty.hidden = q ? false : true;
      docsAutocomplete.classList.toggle('open', Boolean(q));
      docsAutocomplete.hidden = !q;
      return;
    }
    docsAutocompleteEmpty.hidden = true;
    docsAutocompleteResults.innerHTML = results.map((effect, idx) => {
      const highlighted = idx === docsAutocompleteHighlighted ? 'is-highlighted' : '';
      const icon = docsGetCategoryIcon(effect.cat);
      return `
        <div class="search-autocomplete__item ${highlighted}" data-idx="${idx}" role="option" aria-selected="${idx === docsAutocompleteHighlighted}">
          <i class="${icon}" aria-hidden="true"></i>
          <div class="search-autocomplete__item-content">
            <div class="search-autocomplete__item-name">${docsEscapeHtml(effect.name)}</div>
            <div class="search-autocomplete__item-category">${docsEscapeHtml(effect.cat)}</div>
          </div>
        </div>
      `;
    }).join('');
    docsAutocomplete.classList.add('open');
    docsAutocomplete.hidden = false;
  }

  function docsSelectAutocompleteItem(idx) {
    if (idx < 0 || idx >= docsAutocompleteItems.length) {return;}
    const effect = docsAutocompleteItems[idx];
    docsCloseAutocomplete();
    window.location.href = `index.html?component=${encodeURIComponent(effect.id)}`;
  }

  function docsCloseAutocomplete() {
    if (docsAutocomplete) {docsAutocomplete.classList.remove('open'); docsAutocomplete.hidden = true;}
    docsAutocompleteHighlighted = -1;
  }

  function docsPositionAutocomplete() {
    if (!docsAutocomplete || !docsSearchInput) {return;}
    const rect = docsSearchInput.getBoundingClientRect();
    docsAutocomplete.style.left = `${rect.left}px`;
    docsAutocomplete.style.width = `${rect.width}px`;
    docsAutocomplete.style.top = `${window.scrollY + rect.bottom + 6}px`;
  }

  if (docsSearchInput && docsAutocomplete) {
    docsSearchInput.addEventListener('focus', () => {
      docsPositionAutocomplete();
      docsRenderAutocomplete(docsSearchInput.value);
    });
    docsSearchInput.addEventListener('input', () => {
      docsRenderAutocomplete(docsSearchInput.value);
    });
    docsSearchInput.addEventListener('blur', () => {
      setTimeout(docsCloseAutocomplete, 150);
    });
    docsSearchInput.addEventListener('keydown', (e) => {
      if (!docsAutocomplete.classList.contains('open')) {return;}
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        docsAutocompleteHighlighted = Math.min(docsAutocompleteHighlighted + 1, docsAutocompleteItems.length - 1);
        docsRenderAutocomplete(docsSearchInput.value, true);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        docsAutocompleteHighlighted = Math.max(docsAutocompleteHighlighted - 1, -1);
        docsRenderAutocomplete(docsSearchInput.value, true);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (docsAutocompleteHighlighted >= 0) {
          docsSelectAutocompleteItem(docsAutocompleteHighlighted);
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        docsCloseAutocomplete();
      }
    });
    docsAutocomplete.addEventListener('click', (e) => {
      const item = e.target.closest('.search-autocomplete__item');
      if (!item) {return;}
      const idx = parseInt(item.dataset.idx, 10);
      docsSelectAutocompleteItem(idx);
    });
  }

  document.addEventListener('click', (e) => {
    if (docsAutocomplete && !docsAutocomplete.classList.contains('open')) {return;}
    if (docsSearchInput && !docsSearchInput.contains(e.target) && docsAutocomplete && !docsAutocomplete.contains(e.target)) {
      docsCloseAutocomplete();
    }
  });

  window.addEventListener('scroll', () => {
    if (docsAutocomplete && docsAutocomplete.classList.contains('open')) {
      docsPositionAutocomplete();
    }
  }, { passive: true });
})();
