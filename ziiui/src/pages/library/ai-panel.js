/* The floating AI panel + the code/preview modal on the library page. */
import { $, esc, say, report, guard, exportFile } from '../../lib/dom.js';
import { copyText } from '../../lib/clipboard.js';
import { setFrameHTML, emptyPreviewDoc } from '../../lib/preview.js';
import {
  getComponent, getOrCreateComponentState, saveActiveComponentId, persistAIState, flushPersist,
  addMessage, addVersion, setCurrentCode, describeContext,
  getAISettings, setAutoPreview, startNewSession,
  getMessages
} from '../../ai/state.js';
import { askAI, generateCode } from '../../ai/client.js';
import { getUserFacingAIMessage } from '../../ai/prompt.js';
import { beginRequest, endRequest, isBusy, isCurrent, isActiveRequest, cancelActiveRequest, isDuplicateRequest } from '../../ai/request.js';
import { createChatView } from '../../ai/chat-view.js';
import { store, hooks } from './store.js';
import { setNavigationLocked } from './nav.js';
import { refreshCodeView } from './viewer.js';

let el = {};      // resolved DOM elements
let chat = null;  // chat view
let autoTimer = null;
let modalReturnFocus = null;
let modalPreviousOverflow = '';
let generalAskHistory = [];

export function updateDraftIndicators() {
  const isDraft = !!(store.editActive && store.edited && store.edited !== store.html);
  const badge = $('aiDraftBadge');
  const restoreBtn = $('restoreOriginalBtn');
  const codeTag = $('aiCodeDraftTag');
  if (badge) {badge.hidden = !isDraft;}
  if (restoreBtn) {restoreBtn.hidden = !isDraft;}
  if (codeTag) {codeTag.hidden = !isDraft;}
}

/* ---------- state sync with the viewer ---------- */
function syncAfterBuild(html) {
  const cur = store.cur;
  const compState = getOrCreateComponentState(cur.id, cur.name, cur.cat, html);
  const saved = typeof compState.currentCode === 'string' ? compState.currentCode : '';
  if (saved && saved !== html) {
    store.edited = saved;
    store.editActive = true;
  } else {
    store.edited = html;
    store.editActive = false;
    compState.currentCode = '';
  }
  compState.lastUpdated = Date.now();
  store.compState = compState;
  persistAIState();
  if (el.code) {el.code.value = store.edited;}
  updateDraftIndicators();
}

function onComponentChange() {
  const cur = store.cur;
  if (!cur) {
    store.compState = null;
    renderChat();
    updateContextIndicator();
    return;
  }
  store.compState = getOrCreateComponentState(cur.id, cur.name, cur.cat, store.html);
  saveActiveComponentId(cur.id);
  renderSelected();
  renderChat();
  updateContextIndicator();
  if (el.code) {el.code.value = store.editActive ? store.edited : store.html;}
  updateStatus();
  updateDraftIndicators();
  flushPersist();
}

/* ---------- panel ---------- */
function togglePanel(force) {
  if (!el.panel || !el.fab) {return;}
  const open = typeof force === 'boolean' ? force : el.panel.hidden;
  if (!store.cur && open) {
    el.panel.hidden = false;
    el.fab.classList.add('is-open');
    el.fab.setAttribute('aria-expanded', 'true');
    if (el.headSub) {el.headSub.textContent = 'Ask AI or choose a component to edit';}
    renderSelected();
    renderChat();
    updateContextIndicator();
    syncAIInputState();
    return;
  }
  el.panel.hidden = !open;
  el.fab.classList.toggle('is-open', open);
  el.fab.setAttribute('aria-expanded', String(open));
  if (open) {
    onComponentChange();
    setTimeout(() => { try { el.prompt.focus(); } catch (_) { /* ignore */ } }, 40);
  }
}

const CATEGORY_ICONS = {
  All: 'ri-apps-2-line',
  Web: 'ri-layout-4-line',
  Menus: 'ri-menu-line',
  Interactive: 'ri-cursor-line',
  Footer: 'ri-layout-bottom-line',
  Text: 'ri-font-size-2',
  Scroll: 'ri-scroll-to-bottom-line',
  Shader: 'ri-contrast-2-line'
};

function syncAIInputState() {
  const hasSelection = !!store.cur;
  const askMode = el.mode?.value === 'ask';
  if (el.prompt) {
    el.prompt.disabled = (!hasSelection && !askMode) || isBusy();
    el.prompt.placeholder = askMode
      ? (hasSelection ? `Ask about ${store.cur.name}, animations, or usage…` : 'Ask about components, animations, or usage…')
      : (hasSelection ? 'Describe the change you want to make…' : 'Select a component first to edit');
  }
  if (el.send) {
    el.send.disabled = (!hasSelection && !askMode) || isBusy();
    const label = el.send.querySelector('span');
    if (label) {label.textContent = askMode ? 'Send' : 'Edit with AI';}
  }
  const suggestions = $('aiSuggestions');
  if (suggestions) {suggestions.hidden = askMode;}
  const clearBtn = $('aiPromptClear');
  if (clearBtn) {
    clearBtn.hidden = !el.prompt || !el.prompt.value.trim();
  }
}

function renderSelected() {
  const cur = store.cur;
  if (!el.sel) {return;}
  if (!cur) {
    if (el.headSub) {el.headSub.textContent = 'No component selected';}
    el.sel.innerHTML = `
      <div class="ai-sel-empty-wrap">
        <i class="ri-compass-3-line" aria-hidden="true"></i>
        <span>Select a component from the library to start editing.</span>
      </div>`;
    syncAIInputState();
    return;
  }
  if (el.headSub) {el.headSub.textContent = `Selected: ${cur.name}`;}
  const catIcon = CATEGORY_ICONS[cur.cat] || 'ri-shapes-line';
  const desc = cur.note ? esc(cur.note) : 'Interactive animation component';

  el.sel.innerHTML = `
    <div class="ai-sel-card-inner">
      <div class="ai-sel-thumb" aria-hidden="true">
        <i class="${catIcon}" aria-hidden="true"></i>
      </div>
      <div class="ai-sel-main">
        <div class="ai-sel-header-row">
          <strong class="ai-sel-title">${esc(cur.name)}</strong>
          <span class="ai-sel-badge">${esc(cur.cat)}</span>
        </div>
        <p class="ai-sel-description">${desc}</p>
      </div>
      <button class="ai-btn ghost ai-sel-view-btn" type="button" id="aiViewCode" aria-label="View component code">
        <i class="ri-code-s-slash-line" aria-hidden="true"></i>
        <span>View Code</span>
      </button>
    </div>`;

  const v = $('aiViewCode');
  if (v) {
    v.addEventListener('click', () => {
      if (el.code) {el.code.value = store.editActive ? store.edited : store.html;}
      openModal();
    });
  }
  syncAIInputState();
}

function renderChat() {
  if (!chat) {return;}
  const askMode = el.mode?.value === 'ask';
  if (!store.cur) {
    chat.render(generalAskHistory.map((message) => ({ role: message.role, text: message.content })), askMode
      ? 'Hi! I’m ZiiUI AI. Ask me about the component library, its effects, or how to use them.'
      : 'Choose a component to edit, or switch to Ask for a general question.');
    syncAIInputState();
    return;
  }
  const session = store.compState;
  chat.render(
    session ? getMessages(session.id) : [],
    askMode
      ? `Hi! Ask me about ${store.cur.name}, its animation, or the library. Switch to Edit when you want to change it.`
      : `I’m ready to edit ${store.cur.name}. Describe the change and I’ll preserve its current behavior.`
  );
  syncAIInputState();
}

function updateContextIndicator() {
  if (!el.context) {return;}
  const session = store.compState;
  el.context.textContent = store.cur && session
    ? describeContext(session.id, store.cur.name)
    : 'New AI session';
}

/* ---------- generate ---------- */
async function generate() {
  if (isBusy()) {return;}
  const request = (el.prompt.value || '').trim();
  if (!request) { chat.add('err', 'Enter a message first.'); return; }
  if (el.mode?.value === 'ask') {
    await askQuestion(request);
    return;
  }
  const cur = store.cur;
  if (!cur) { chat.add('err', 'Select a component first.'); return; }
  const session = store.compState;
  if (!session) { chat.add('err', 'No component selected.'); return; }
  if (!request) { chat.add('err', 'Please describe what you want to change.'); return; }
  if (!store.html) { chat.add('err', 'No component code available yet.'); return; }

  const component = getComponent(cur.id);
  if (!component || !component.originalCode) {
    chat.add('err', 'This component has no saved original code. Open it in the library first.');
    return;
  }

  const sessionId = session.id;
  if (isDuplicateRequest(sessionId, request, Number(session.revision || 0), 'library')) {
    chat.add('err', 'The same AI request is already in progress.');
    return;
  }

  const req = beginRequest(sessionId, request, Number(session.revision || 0), 'library');
  if (!req) {
    chat.add('err', 'Unable to start the AI request.');
    return;
  }

  session.lastUpdated = Date.now();
  persistAIState();

  el.prompt.value = '';
  if (el.send) {el.send.disabled = true;}
  if (el.fab) {el.fab.classList.add('is-processing');}
  if (el.banner) {el.banner.hidden = false;}
  syncAIInputState();
  setNavigationLocked(true);
  addMessage(sessionId, 'user', request);
  chat.add('user', request);
  chat.showLoading(`Updating ${cur.name}…`, 'Applying your requested change while preserving the component behavior');
  say('AI is editing your component…');

  try {
    const code = await generateCode({
      component: {
        id: component.id,
        name: cur.name,
        category: cur.cat,
        original: component.originalCode
      },
      session,
      request,
      signal: req.signal
    });
    if (!isCurrent(req) || cur.id !== store.cur.id) {return;}
    if ((session.revision || 0) !== Number(req.baseRevision || 0)) {
      el.prompt.value = request;
      chat.add('err', 'This AI result was generated from an older version and was ignored.');
      return;
    }
    chat.hideLoading();
    if (el.banner) {el.banner.hidden = true;}
    // Commit version + baseline + revision together.
    addVersion(sessionId, code, request);
    addMessage(sessionId, 'assistant', `Applied: ${  request}`);
    store.edited = code;
    store.editActive = true;
    chat.add('ai', 'Updated the component. Opening the AI editor…');
    if (el.code) {el.code.value = code;}
    refreshCodeView();
    updateContextIndicator();
    updateDraftIndicators();
    openModal();
    runPreview();
    updateStatus();
    say('AI version generated — original component preserved.');
  } catch (err) {
    if (!isActiveRequest(req)) {return;}
    chat.hideLoading();
    if (el.banner) {el.banner.hidden = true;}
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
    if (el.fab) {el.fab.classList.remove('is-processing');}
    if (el.banner) {el.banner.hidden = true;}
    const wasActive = isActiveRequest(req);
    endRequest(req);
    if (wasActive) {
      syncAIInputState();
      setNavigationLocked(false);
    }
  }
}

async function askQuestion(request) {
  const session = store.compState;
  const sessionId = session?.id || 'ziiui-general-ask';
  const revision = Number(session?.revision || 0);
  const history = session
    ? getMessages(sessionId).slice(-10).map((message) => ({
      role: message.role === 'assistant' ? 'assistant' : 'user', content: message.text
    }))
    : generalAskHistory.slice(-10);
  const req = beginRequest(sessionId, request, revision, 'library-ask');
  if (!req) {chat.add('err', 'Unable to start the AI request.'); return;}
  el.prompt.value = '';
  syncAIInputState();
  chat.add('user', request);
  if (session) {addMessage(sessionId, 'user', request);}
  else {generalAskHistory.push({ role: 'user', content: request });}
  chat.showLoading('Thinking…', 'Using your conversation to prepare a helpful answer');
  try {
    const answer = await askAI({
      question: request,
      component: store.cur ? { id: store.cur.id, name: store.cur.name, category: store.cur.cat, note: store.cur.note } : null,
      history,
      signal: req.signal
    });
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
    syncAIInputState();
  }
}

/* ---------- modal ---------- */
function openModal() {
  if (!el.modal) {return;}
  if (el.modal.hidden) {
    modalReturnFocus = document.activeElement;
    modalPreviousOverflow = document.body.style.overflow;
  }
  const target = store.editActive ? store.edited : store.html;
  if (el.code && el.code.value !== target) {el.code.value = target || '';}
  if (el.modalTitle) {el.modalTitle.textContent = store.cur ? store.cur.name : 'Component';}
  el.modal.hidden = false;
  document.body.style.overflow = 'hidden';
  updateStatus();
  runPreview();
  setTimeout(() => {
    if (!el.modal.hidden) {$('aiModalClose').focus();}
  }, 30);
}

function closeModal() {
  if (!el.modal || el.modal.hidden) {return;}
  el.modal.hidden = true;
  document.body.style.overflow = modalPreviousOverflow;
  if (modalReturnFocus && modalReturnFocus.isConnected) {modalReturnFocus.focus();}
  modalReturnFocus = null;
}

function keepModalFocus(event) {
  if (event.key !== 'Tab' || !el.modal || el.modal.hidden) {return;}
  const focusable = [...el.modal.querySelectorAll(
    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
  )].filter((node) => node.getClientRects().length > 0);
  if (!focusable.length) {
    event.preventDefault();
    return;
  }
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && (document.activeElement === first || !el.modal.contains(document.activeElement))) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (document.activeElement === last || !el.modal.contains(document.activeElement))) {
    event.preventDefault();
    first.focus();
  }
}

function runPreview() {
  if (!el.previewFrame) {return;}
  const code = el.code ? el.code.value : '';
  setFrameHTML(el.previewFrame, code && code.trim() ? code : emptyPreviewDoc());
}

function updateStatus() {
  if (!el.modalStatus) {return;}
  const edited = store.editActive && store.edited && store.edited !== store.html;
  el.modalStatus.textContent = edited
    ? 'AI version generated — original component preserved.'
    : 'Original component is unchanged.';
  el.modalStatus.classList.toggle('is-edited', !!edited);
}

function showTab(which) {
  if (!el.code) {return;}
  el.code.value = which === 'original' ? (store.html || '') : (store.editActive ? store.edited : (store.html || ''));
  document.querySelectorAll('.ai-tab').forEach((t) => {
    const on = t.dataset.tab === which;
    t.classList.toggle('is-active', on);
    t.setAttribute('aria-pressed', String(on));
  });
  updateStatus();
  runPreview();
}

function applyEdited() {
  if (!store.cur || !el.code) {return;}
  const val = el.code.value;
  store.edited = val;
  store.editActive = val !== store.html;
  setCurrentCode(store.compState.id, val);
  refreshCodeView();
  setFrameHTML($('frame'), val);
  updateStatus();
  updateDraftIndicators();
  chat.add('sys', 'Applied AI version to the preview.');
  say('AI version applied to the preview.');
}

export function resetToOriginal() {
  if (!store.compState) {return;}
  store.edited = store.html;
  store.editActive = false;
  setCurrentCode(store.compState.id, '');
  if (el.code) {el.code.value = store.html || '';}
  refreshCodeView();
  if (store.html) {setFrameHTML($('frame'), store.html);}
  updateStatus();
  updateDraftIndicators();
  runPreview();
  if (chat) {chat.add('sys', 'Reset to original canonical component.');}
  say('Reset to original canonical component.');
}

export function exportDraftFile() {
  const cur = store.cur;
  const id = cur ? cur.id : 'component';
  const isDraft = !!(store.editActive && store.edited && store.edited !== store.html);
  const filename = `${id}${isDraft ? '-ai-draft' : ''}.html`;
  const code = isDraft ? store.edited : (store.html || '');
  if (!code) {
    say('No component code to export.');
    return false;
  }
  const ok = exportFile(filename, code);
  if (ok) {
    say(`Exported ${filename}`);
    if (chat) {chat.add('sys', `Exported ${filename}`);}
  }
  return ok;
}

async function copyEdited() {
  const ok = await copyText(el.code ? el.code.value : '');
  const btn = $('aiCopyBtn');
  if (btn) {
    btn.innerHTML = ok
      ? '<i class="ri-check-line" aria-hidden="true"></i> Copied'
      : '<i class="ri-close-line" aria-hidden="true"></i> Copy failed';
    setTimeout(() => {
      if (btn) {btn.innerHTML = '<i class="ri-file-copy-line" aria-hidden="true"></i> Copy Code';}
    }, 1800);
  }
  chat.add('sys', ok ? 'Edited code copied to clipboard.' : 'Copy failed.');
  say(ok ? 'Edited code copied to clipboard' : 'Copy failed.');
}

/* ---------- init ---------- */
export function initAIPanel() {
  el = {
    fab: $('aiFab'), panel: $('aiPanel'), close: $('aiClose'), msgs: $('aiMsgs'),
    prompt: $('aiPrompt'), send: $('aiSend'), mode: $('aiMode'), sel: $('aiSelCard'), headSub: $('aiHeadSub'),
    modal: $('aiModal'), modalTitle: $('aiModalTitle'), modalStatus: $('aiModalStatus'),
    code: $('aiCodeEditor'), previewFrame: $('aiPreviewFrame'), auto: $('aiAutoPreview'),
    context: $('aiContextText'), banner: $('aiLockBanner')
  };
  chat = createChatView(el.msgs);

  hooks.afterBuild = syncAfterBuild;
  hooks.afterSelect = onComponentChange;

  if (el.auto) {el.auto.checked = !!getAISettings().autoPreview;}

  const on = (id, evt, fn) => { const n = $(id); if (n) {n.addEventListener(evt, fn);} };
  on('aiFab', 'click', () => togglePanel());
  on('aiClose', 'click', () => togglePanel(false));
  on('aiSend', 'click', guard(generate, 'aiGenerate'));
  on('aiMode', 'change', () => { renderChat(); syncAIInputState(); });
  on('aiCancelRequest', 'click', guard(cancelActiveRequest, 'aiCancel'));
  on('aiNewSession', 'click', () => {
    if (!store.cur) {
      if (el.mode?.value === 'ask') {
        generalAskHistory = [];
        renderChat();
        say('Started a new chat.');
      } else {say('Select a component first to start an edit session.');}
      return;
    }
    if (window.confirm(`Start a fresh AI session for "${store.cur.name}"?`)) {
      const session = startNewSession(store.cur.id);
      store.compState = session;
      store.edited = store.html;
      store.editActive = false;
      refreshCodeView();
      updateDraftIndicators();
      renderChat();
      updateContextIndicator();
      say(`Started new AI session for ${store.cur.name}.`);
    }
  });
  on('aiPromptClear', 'click', () => {
    if (el.prompt) {
      el.prompt.value = '';
      el.prompt.style.height = '';
      el.prompt.focus();
      syncAIInputState();
    }
  });

  document.querySelectorAll('.ai-pill-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (el.prompt && !el.prompt.disabled) {
        if (el.mode) {el.mode.value = 'edit'; syncAIInputState();}
        el.prompt.value = btn.dataset.prompt || btn.textContent.trim();
        el.prompt.style.height = 'auto';
        el.prompt.style.height = `${Math.min(Math.max(el.prompt.scrollHeight, 48), 140)  }px`;
        el.prompt.focus();
        syncAIInputState();
      }
    });
  });

  on('aiModalClose', 'click', closeModal);
  on('aiModalClose2', 'click', closeModal);
  on('aiRun', 'click', guard(runPreview, 'aiRun'));
  on('aiApply', 'click', guard(applyEdited, 'aiApply'));
  on('aiResetBtn', 'click', guard(resetToOriginal, 'aiReset'));
  on('aiCopyBtn', 'click', guard(copyEdited, 'aiCopy'));
  on('aiExportBtn', 'click', guard(exportDraftFile, 'aiExport'));
  document.querySelectorAll('.ai-tab').forEach((t) => t.addEventListener('click', () => showTab(t.dataset.tab)));
  if (el.modal) {el.modal.addEventListener('click', (e) => { if (e.target === el.modal) {closeModal();} });}

  if (el.prompt) {
    el.prompt.addEventListener('input', () => {
      syncAIInputState();
      el.prompt.style.height = 'auto';
      el.prompt.style.height = `${Math.min(Math.max(el.prompt.scrollHeight, 48), 140)  }px`;
    });
    el.prompt.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if (!isBusy()) {generate();} }
    });
  }
  if (el.code) {
    el.code.addEventListener('input', () => {
      if (!store.compState) {return;}
      const val = el.code.value;
      store.edited = val;
      store.editActive = val !== store.html;
      setCurrentCode(store.compState.id, val);
      updateStatus();
      updateContextIndicator();
      if (el.auto && el.auto.checked) {
        clearTimeout(autoTimer);
        autoTimer = setTimeout(() => { try { runPreview(); } catch (err) { report(err, 'aiRunPreview'); } }, 500);
      }
    });
  }
  if (el.auto) {
    el.auto.addEventListener('change', () => {
      setAutoPreview(el.auto.checked);
      if (el.auto.checked) {runPreview();}
    });
  }

  document.addEventListener('keydown', (e) => {
    keepModalFocus(e);
    if (e.key !== 'Escape') {return;}
    if (el.modal && !el.modal.hidden) { e.preventDefault(); closeModal(); return; }
    if (el.panel && !el.panel.hidden) { e.preventDefault(); togglePanel(false); }
  });
  window.addEventListener('beforeunload', flushPersist);
}
