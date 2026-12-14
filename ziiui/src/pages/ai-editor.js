/* Entry point for ai.html — full-page AI editor for one saved component. */
import { $, say, report, guard, installGlobalErrorHandlers, exportFile } from '../lib/dom.js';
import { copyText } from '../lib/clipboard.js';
import { setFrameHTML, emptyPreviewDoc, installPreviewMessageHandler } from '../lib/preview.js';
import {
  loadAIState, loadAISettings, getAIState, getAISettings, setAutoPreview,
  getComponent, getActiveComponentId, saveActiveComponentId, persistAIState,
  addMessage, addVersion, setCurrentCode, describeContext,
  getOrCreateComponentState, getMessages
} from '../ai/state.js';
import { EFFECTS, BY_ID, searchEffects } from '../effects/registry.js';
import { askAI, generateCode } from '../ai/client.js';
import { getUserFacingAIMessage } from '../ai/prompt.js';
import { beginRequest, endRequest, isBusy, isCurrent, isActiveRequest, cancelActiveRequest, isDuplicateRequest } from '../ai/request.js';
import { createChatView } from '../ai/chat-view.js';
import '../styles/style.css';

let activeId = null;
let compState = null;   // the active editing session (editing baseline)
let activeComponent = null; // the immutable source component
let autoTimer = null;
let chat = null;
let el = {};
const generalAskHistory = [];

const displayName = () => (activeComponent && (activeComponent.name || activeId)) || '';

/* ---------- rendering ---------- */
function runPreview() {
  const code = el.code.value;
  setFrameHTML(el.preview, code && code.trim() ? code : emptyPreviewDoc());
}

function renderChat() {
  if (!compState) {
    chat.render(generalAskHistory.map((message) => ({ role: message.role, text: message.content })),
      el.mode?.value === 'ask'
        ? 'Hi! I’m ZiiUI AI. Ask about the component library, its effects, or how to use them.'
        : 'Choose a component in the library, or switch to Ask for a general question.');
    return;
  }
  chat.render(getMessages(compState.id), el.mode?.value === 'ask'
    ? `Ask me about ${displayName()}, its animation, or the component library.`
    : `No messages yet for "${  displayName()  }". Describe an edit below.`);
}

function updateIndicator() {
  el.context.textContent = compState ? describeContext(compState.id, displayName()) : 'No component';
}

function setLocked(locked) {
  el.banner.hidden = !locked;
  if (el.mode) {el.mode.disabled = !!locked;}
  updateModeState(!!locked);
  if (el.select) {el.select.disabled = !!locked;}
}

function updateModeState(locked = false) {
  if (!el.send) {return;}
  const askMode = el.mode?.value === 'ask';
  el.send.disabled = locked || isBusy() || (!askMode && !activeComponent);
  const label = el.send.querySelector('span');
  if (label) {label.textContent = askMode ? 'Send' : 'Edit with AI';}
  if (el.prompt) {
    el.prompt.disabled = locked || (!askMode && !activeComponent);
    el.prompt.placeholder = askMode ? 'Ask about components, animations, or usage…' : 'Describe the change you want to make…';
  }
}

function populatePicker() {
  if (!el.select) {return;}
  const comps = Object.values(getAIState().components)
    .sort((a, b) => (b.lastUpdated || 0) - (a.lastUpdated || 0));
  el.select.innerHTML = '';
  comps.forEach((c) => {
    const o = document.createElement('option');
    o.value = c.id;
    o.textContent = c.name || c.id;
    el.select.append(o);
  });
  el.select.hidden = comps.length < 2;
  if (activeId) { el.select.value = activeId; }
}

/* ---------- component selection ---------- */
function setActive(id) {
  activeId = id;
  activeComponent = id ? getComponent(id) : null;
  compState = null;
  if (!activeComponent) {
    el.headSub.textContent = 'No component selected — open index.html first.';
    el.code.value = '';
    updateModeState();
    runPreview();
    renderChat();
    updateIndicator();
    return;
  }
  saveActiveComponentId(id);
  // Ensure a default workspace + editing session exists for this component.
  compState = getOrCreateComponentState(id, activeComponent.name, activeComponent.category, activeComponent.originalCode);
  updateModeState();
  el.headSub.textContent = `Editing: ${  displayName()}`;
  el.code.value = compState.currentCode || activeComponent.originalCode || '';
  runPreview();
  renderChat();
  updateIndicator();
}

/* ---------- generate ---------- */
async function generate() {
  if (isBusy()) { return; }
  const request = (el.prompt.value || '').trim();
  if (!request) { chat.add('err', 'Please describe what you want to change.'); return; }
  if (el.mode?.value === 'ask') {
    await askQuestion(request);
    return;
  }
  if (!activeComponent) { chat.add('err', 'Select a component or switch to Ask mode.'); return; }
  if (!activeComponent.originalCode) {
    chat.add('err', 'This component has no saved original code. Open it in the library first.');
    return;
  }

  const session = compState;
  const sessionId = session.id;
  if (isDuplicateRequest(sessionId, request, Number(session.revision || 0), 'editor')) {
    chat.add('err', 'The same AI request is already in progress.');
    return;
  }

  const req = beginRequest(sessionId, request, Number(session.revision || 0), 'editor');
  persistAIState();

  el.prompt.value = '';
  setLocked(true);
  addMessage(sessionId, 'user', request);
  chat.add('user', request);
  chat.showLoading(`Updating ${displayName()}…`, 'Preserving the component while applying your requested change');
  say('AI is editing…');

  try {
    const code = await generateCode({
      component: {
        id: activeComponent.id,
        name: activeComponent.name,
        category: activeComponent.category,
        original: activeComponent.originalCode
      },
      session,
      request,
      signal: req.signal
    });
    if (!isCurrent(req)) { return; }
    // Optimistic concurrency: the session must not have been revised while generating.
    if ((session.revision || 0) !== Number(req.baseRevision || 0)) {
      el.prompt.value = request;
      chat.add('err', 'This AI result was generated from an older version and was ignored.');
      return;
    }
    chat.hideLoading();
    // Commit the new version + baseline + revision together.
    addVersion(sessionId, code, request);
    addMessage(sessionId, 'assistant', `Applied: ${  request}`);
    chat.add('ai', 'Updated. The new version is in the editor and preview.');
    el.code.value = code;
    runPreview();
    updateIndicator();
    say('AI version generated.');
  } catch (err) {
    if (!isActiveRequest(req)) { return; }
    chat.hideLoading();
    el.prompt.value = request;
    const isCancelled = Boolean(req && req.isUserCancelled);
    const msg = getUserFacingAIMessage(err, isCancelled);
    chat.add('err', msg);
    if (isCancelled) {
      addMessage(sessionId, 'assistant', 'Request cancelled. Your component was preserved.');
      chat.add('ai', 'Request cancelled. Your component was preserved.');
    }
    say(isCancelled ? 'AI request cancelled.' : 'AI edit failed.');
  } finally {
    const wasActive = isActiveRequest(req);
    endRequest(req);
    if (wasActive) { setLocked(false); }
  }
}

async function askQuestion(request) {
  const session = compState;
  const sessionId = session?.id || 'ziiui-editor-general-ask';
  const revision = Number(session?.revision || 0);
  const history = session ? getMessages(sessionId).slice(-10).map((message) => ({
    role: message.role === 'assistant' ? 'assistant' : 'user', content: message.text
  })) : generalAskHistory.slice(-10);
  const req = beginRequest(sessionId, request, revision, 'editor-ask');
  if (!req) {chat.add('err', 'Unable to start the AI request.'); return;}
  el.prompt.value = '';
  updateModeState(true);
  chat.add('user', request);
  if (session) {addMessage(sessionId, 'user', request);}
  else {generalAskHistory.push({ role: 'user', content: request });}
  chat.showLoading('Thinking…', 'Using your conversation to prepare a helpful answer');
  try {
    const answer = await askAI({ question: request, component: activeComponent, history, signal: req.signal });
    if (!isCurrent(req)) {return;}
    chat.hideLoading();
    chat.add('ai', answer);
    if (session) {addMessage(sessionId, 'assistant', answer);}
    else {generalAskHistory.push({ role: 'assistant', content: answer });}
    say('AI answered your question.');
  } catch (err) {
    if (!isActiveRequest(req)) {return;}
    chat.hideLoading();
    el.prompt.value = request;
    chat.add('err', getUserFacingAIMessage(err, Boolean(req.isUserCancelled)));
  } finally {
    endRequest(req);
    updateModeState();
  }
}

/* ---------- actions ---------- */
function resetToOriginal() {
  if (!compState) { return; }
  setCurrentCode(compState.id, '');
  el.code.value = activeComponent.originalCode || '';
  runPreview();
  chat.add('sys', 'Reset to the original component.');
  say('Reset to original component.');
}

async function copyCode() {
  const ok = await copyText(el.code.value);
  const btn = $('aiCopyBtn');
  if (btn) {
    btn.innerHTML = ok
      ? '<i class="ri-check-line" aria-hidden="true"></i> Copied'
      : '<i class="ri-close-line" aria-hidden="true"></i> Copy failed';
    setTimeout(() => {
      if (btn) { btn.innerHTML = '<i class="ri-file-copy-line" aria-hidden="true"></i> Copy'; }
    }, 1800);
  }
  say(ok ? 'Code copied to clipboard' : 'Copy failed.');
  chat.add('sys', ok ? 'Code copied to clipboard.' : 'Copy failed.');
}

function exportCode() {
  const name = activeId || 'component';
  const isDraft = !!(compState && compState.currentCode && compState.currentCode !== activeComponent.originalCode);
  const filename = `${name}${isDraft ? '-ai-draft' : ''}.html`;
  const code = el.code ? el.code.value : '';
  if (!code) {
    say('No code to export.');
    return;
  }
  const ok = exportFile(filename, code);
  if (ok) {
    say(`Exported ${filename}`);
    chat.add('sys', `Exported ${filename}`);
  }
}

/* ---------- boot ---------- */
async function boot() {
  installGlobalErrorHandlers();
  installPreviewMessageHandler();
  el = {
    headSub: $('aiContextText'), prompt: $('aiPrompt'), send: $('aiSend'), mode: $('aiMode'), code: $('aiCodeEditor'),
    preview: $('aiPreviewFrame'), auto: $('aiAutoPreview'), banner: $('aiLockBanner'),
    context: $('aiContextText'), select: $('aiComponentSelect')
  };
  chat = createChatView($('aiMsgs'));

  loadAISettings();
  loadAIState();
  el.auto.checked = !!getAISettings().autoPreview;

  const urlParams = new URLSearchParams(window.location.search);
  const paramId = urlParams.get('component') || urlParams.get('id');
  const saved = paramId || getActiveComponentId();
  let startId = saved && getComponent(saved) ? saved : null;

  if (startId && !getComponent(startId).originalCode && BY_ID[startId]) {
    const found = BY_ID[startId];
    try {
      const initialCode = await found.codeAsync();
      getOrCreateComponentState(found.id, found.name, found.cat, initialCode);
    } catch (err) { report(err, 'initialCodeRecovery'); }
  }

  if (!startId && paramId) {
    const found = BY_ID[paramId] || EFFECTS.find((e) => e.name.toLowerCase() === paramId.toLowerCase());
    if (found) {
      let initialCode = '';
      try {
        if (typeof found.codeAsync === 'function') {
          initialCode = await found.codeAsync();
        } else {
          throw new Error('No async code generator available');
        }
      } catch (err) { report(err, 'initialCode'); }
      getOrCreateComponentState(found.id, found.name, found.cat, initialCode);
      startId = found.id;
    }
  }

  const ids = Object.keys(getAIState().components);
  if (!startId) { startId = ids[0] || null; }

  populatePicker();
  setActive(startId);
  if (startId && el.select) { el.select.value = startId; }

  $('aiSend').addEventListener('click', guard(generate, 'generate'));
  if (el.mode) {el.mode.addEventListener('change', () => { renderChat(); updateModeState(); });}
  $('aiCancelRequest').addEventListener('click', cancelActiveRequest);
  $('aiResetBtn').addEventListener('click', guard(resetToOriginal, 'reset'));
  $('aiCopyBtn').addEventListener('click', guard(copyCode, 'copy'));
  const exportBtn = $('aiExportBtn');
  if (exportBtn) { exportBtn.addEventListener('click', guard(exportCode, 'export')); }
  if (el.select) {el.select.addEventListener('change', () => setActive(el.select.value));}
  el.prompt.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if (!isBusy()) { generate(); } }
  });
  el.code.addEventListener('input', () => {
    if (!compState) { return; }
    setCurrentCode(compState.id, el.code.value);
    if (el.auto.checked) {
      clearTimeout(autoTimer);
      autoTimer = setTimeout(() => { try { runPreview(); } catch (err) { report(err, 'preview'); } }, 500);
    }
  });
  el.auto.addEventListener('change', () => {
    setAutoPreview(el.auto.checked);
    if (el.auto.checked) { runPreview(); }
  });

  /* ================================================================
     COMPONENT SEARCH AUTOCOMPLETE (AI Editor page)
     ================================================================ */
  const aiAutocomplete = $('searchAutocomplete');
  const aiAutocompleteResults = $('searchAutocompleteResults');
  const aiAutocompleteEmpty = $('searchAutocompleteEmpty');
  let aiAutocompleteItems = [];
  let aiAutocompleteHighlighted = -1;

  function aiEscapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  function aiGetCategoryIcon(cat) {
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

  function aiRenderAutocomplete(query, preserveHighlight = false) {
    if (!aiAutocomplete || !aiAutocompleteResults || !aiAutocompleteEmpty) {return;}
    const q = query.trim().toLowerCase();
    let results = [];
    if (q) {
      results = searchEffects(q).slice(0, 10);
    }
    aiAutocompleteItems = results;
    if (!preserveHighlight) {aiAutocompleteHighlighted = -1;}
    if (results.length === 0) {
      aiAutocompleteResults.innerHTML = '';
      aiAutocompleteEmpty.hidden = q ? false : true;
      aiAutocomplete.classList.toggle('open', Boolean(q));
      aiAutocomplete.hidden = !q;
      return;
    }
    aiAutocompleteEmpty.hidden = true;
    aiAutocompleteResults.innerHTML = results.map((effect, idx) => {
      const highlighted = idx === aiAutocompleteHighlighted ? 'is-highlighted' : '';
      const icon = aiGetCategoryIcon(effect.cat);
      return `
        <div class="search-autocomplete__item ${highlighted}" data-idx="${idx}" role="option" aria-selected="${idx === aiAutocompleteHighlighted}">
          <i class="${icon}" aria-hidden="true"></i>
          <div class="search-autocomplete__item-content">
            <div class="search-autocomplete__item-name">${aiEscapeHtml(effect.name)}</div>
            <div class="search-autocomplete__item-category">${aiEscapeHtml(effect.cat)}</div>
          </div>
        </div>
      `;
    }).join('');
    aiAutocomplete.classList.add('open');
    aiAutocomplete.hidden = false;
  }

  function aiSelectAutocompleteItem(idx) {
    if (idx < 0 || idx >= aiAutocompleteItems.length) {return;}
    const effect = aiAutocompleteItems[idx];
    aiCloseAutocomplete();
    window.location.href = `index.html?component=${encodeURIComponent(effect.id)}`;
  }

  function aiCloseAutocomplete() {
    if (aiAutocomplete) {aiAutocomplete.classList.remove('open'); aiAutocomplete.hidden = true;}
    aiAutocompleteHighlighted = -1;
  }

  function aiPositionAutocomplete() {
    if (!aiAutocomplete || !$('searchInput')) {return;}
    const rect = $('searchInput').getBoundingClientRect();
    aiAutocomplete.style.left = `${Math.max(8, Math.min(rect.left, window.innerWidth - Math.min(rect.width, window.innerWidth - 16) - 8))}px`;
    aiAutocomplete.style.width = `${Math.min(rect.width, window.innerWidth - 16)}px`;
    aiAutocomplete.style.top = `${rect.bottom + 6}px`;
  }

  const aiSearch = $('searchInput');
  if (aiSearch && aiAutocomplete) {
    aiSearch.addEventListener('focus', () => {
      aiPositionAutocomplete();
      aiRenderAutocomplete(aiSearch.value);
    });
    aiSearch.addEventListener('input', () => {
      aiRenderAutocomplete(aiSearch.value);
    });
    aiSearch.addEventListener('blur', () => {
      setTimeout(aiCloseAutocomplete, 150);
    });
    aiSearch.addEventListener('keydown', (e) => {
      if (!aiAutocomplete.classList.contains('open')) {return;}
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        aiAutocompleteHighlighted = Math.min(aiAutocompleteHighlighted + 1, aiAutocompleteItems.length - 1);
        aiRenderAutocomplete(aiSearch.value, true);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        aiAutocompleteHighlighted = Math.max(aiAutocompleteHighlighted - 1, -1);
        aiRenderAutocomplete(aiSearch.value, true);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        aiRenderAutocomplete(aiSearch.value, true);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        aiCloseAutocomplete();
      }
    });
    aiAutocomplete.addEventListener('click', (e) => {
      const item = e.target.closest('.search-autocomplete__item');
      if (!item) {return;}
      const idx = parseInt(item.dataset.idx, 10);
      aiSelectAutocompleteItem(idx);
    });
  }

  document.addEventListener('click', (e) => {
    if (aiAutocomplete && !aiAutocomplete.classList.contains('open')) {return;}
    if (aiSearch && !aiSearch.contains(e.target) && aiAutocomplete && !aiAutocomplete.contains(e.target)) {
      aiCloseAutocomplete();
    }
  });

  window.addEventListener('scroll', () => {
    if (aiAutocomplete && aiAutocomplete.classList.contains('open')) {
      aiPositionAutocomplete();
    }
  }, { passive: true });
  window.addEventListener('resize', () => {
    if (aiAutocomplete && aiAutocomplete.classList.contains('open')) {aiPositionAutocomplete();}
  }, { passive: true });
}

if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', boot); }
else { boot(); }
