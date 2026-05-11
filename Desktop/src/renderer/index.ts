import { tabStore, addTab, removeTab, setActiveTab, updateTab, reorderTabs } from './features/tabs/state/tab-store';
import { resolveInput } from './features/omnibox/logic/url-detection';
import { SEARCH_ENGINE_URLS } from '../domain/settings';
import type { Tab } from '../domain/tab';
import type { Settings, ThemeMode } from '../domain/settings';
import type { HistoryEntry } from '../domain/history';

// ─── DOM References ───
const tabList = document.getElementById('tab-list')!;
const backBtn = document.getElementById('back-btn') as HTMLButtonElement;
const forwardBtn = document.getElementById('forward-btn') as HTMLButtonElement;
const reloadBtn = document.getElementById('reload-btn')!;
const addressInput = document.getElementById('address-input') as HTMLInputElement;
const bookmarkBtn = document.getElementById('bookmark-btn')!;
const historyBtn = document.getElementById('history-btn')!;
const favoritesBtn = document.getElementById('favorites-btn')!;
const downloadsBtn = document.getElementById('downloads-btn')!;
const sidebarBtn = document.getElementById('sidebar-btn')!;
const sidebar = document.getElementById('sidebar')!;
const sidebarTitle = document.getElementById('sidebar-title')!;
const sidebarCloseBtn = document.getElementById('sidebar-close-btn')!;
const sidebarContent = document.getElementById('sidebar-content')!;
const webviewArea = document.getElementById('webview-area')!;
const newTabPage = document.getElementById('new-tab-page')!;
const findBar = document.getElementById('find-bar')!;
const findInput = document.getElementById('find-input') as HTMLInputElement;
const findCloseBtn = document.getElementById('find-close-btn')!;
const suggestionsDropdown = document.getElementById('suggestions-dropdown')!;
const ntpGreeting = document.getElementById('ntp-greeting')!;
const ntpShortcuts = document.getElementById('ntp-shortcuts')!;
const ntpSearchInput = document.getElementById('ntp-search-input') as HTMLInputElement;
const settingsOverlay = document.getElementById('settings-overlay')!;
const settingsCloseBtn = document.getElementById('settings-close-btn')!;
const settingsBtn = document.getElementById('settings-btn')!;
const settingTheme = document.getElementById('setting-theme') as HTMLSelectElement;
const settingShowShortcuts = document.getElementById('setting-show-shortcuts')!;
const settingSearchEngine = document.getElementById('setting-search-engine') as HTMLSelectElement;
const settingHomepage = document.getElementById('setting-homepage') as HTMLInputElement;
const settingRestoreSession = document.getElementById('setting-restore-session')!;
const settingZoom = document.getElementById('setting-zoom') as HTMLSelectElement;
const settingClearData = document.getElementById('setting-clear-data')!;
const settingAdBlocker = document.getElementById('setting-adblocker')!;
const settingAddUserscript = document.getElementById('setting-add-userscript')!;
const userscriptList = document.getElementById('userscript-list')!;
const userscriptModalBackdrop = document.getElementById('userscript-modal-backdrop')!;
const userscriptCodeInput = document.getElementById('userscript-code-input') as HTMLTextAreaElement;
const userscriptCancelBtn = document.getElementById('userscript-cancel')!;
const userscriptInstallBtn = document.getElementById('userscript-install')!;
const zoomIndicator = document.getElementById('zoom-indicator')!;
const zoomLevelEl = document.getElementById('zoom-level')!;
const zoomResetBtn = document.getElementById('zoom-reset')!;
const downloadToast = document.getElementById('download-toast')!;
const downloadToastText = document.getElementById('download-toast-text')!;
const downloadToastAction = document.getElementById('download-toast-action')!;
const downloadToastProgress = document.getElementById('download-toast-progress')!;
const downloadToastBar = document.getElementById('download-toast-bar')!;
const downloadToastClose = document.getElementById('download-toast-close')!;
const modalBackdrop = document.getElementById('modal-backdrop')!;
const modalIcon = document.getElementById('modal-icon')!;
const modalTitle = document.getElementById('modal-title')!;
const modalMessage = document.getElementById('modal-message')!;
const modalCancel = document.getElementById('modal-cancel')!;
const modalConfirm = document.getElementById('modal-confirm')!;

// ─── State ───
const webviews = new Map<string, HTMLElement>();
const readyWebviews = new Set<string>();
const pendingNavs = new Map<string, string>();
let suggestions: HistoryEntry[] = [];
let selectedSuggestion = -1;
let activeSidebarPanel: 'history' | 'bookmarks' | 'downloads' = 'history';
let bookmarkedUrls: Set<string> = new Set();
let bookmarkIdByUrl: Map<string, string> = new Map();
let currentSearchUrl: string = SEARCH_ENGINE_URLS['duckduckgo'];
let defaultZoom = 1;
let showShortcuts = true;
const tabZoomLevels: Map<string, number> = new Map();
let zoomIndicatorTimer: ReturnType<typeof setTimeout> | null = null;

// ─── Init ───
async function init(): Promise<void> {
  const settingsResult = await window.lumen.invoke('settings:get');
  if (settingsResult.ok) {
    applyTheme(settingsResult.value.theme);
    currentSearchUrl = SEARCH_ENGINE_URLS[settingsResult.value.searchEngine] || SEARCH_ENGINE_URLS['duckduckgo'];
    defaultZoom = settingsResult.value.defaultZoom || 1;
    showShortcuts = settingsResult.value.showShortcuts !== false;
    if (settingsResult.value.restoreSession) {
      const session = await window.lumen.invoke('session:get-tabs');
      if (session.ok && session.value.length > 0) {
        for (const tab of session.value) {
          addTab(tab);
          createWebview(tab);
        }
      }
    }
  }

  if (tabStore.getState().tabs.length === 0) {
    const result = await window.lumen.invoke('tab:create', {});
    if (result.ok) {
      addTab(result.value);
      createWebview(result.value);
    }
  }

  let renderScheduled = false;
  tabStore.subscribe(() => {
    if (!renderScheduled) {
      renderScheduled = true;
      requestAnimationFrame(() => {
        renderScheduled = false;
        renderTabs();
        syncWebviews();
        syncAddressBar();
        syncNavButtons();
        updateBookmarkButton();
        scheduleSaveSession();
      });
    }
  });

  await loadBookmarks();
  initNewTabPage();
  renderTabs();
  setupEvents();
  setupIpcListeners();
}

// ─── Tab Rendering ───
function renderTabs(): void {
  const state = tabStore.getState();
  tabList.innerHTML = '';

  state.tabs.forEach((tab, index) => {
    const el = document.createElement('div');
    el.className = `tab-item${tab.id === state.activeTabId ? ' active' : ''}`;
    el.setAttribute('role', 'tab');
    el.setAttribute('draggable', 'true');
    el.dataset['index'] = String(index);
    el.dataset['tabId'] = tab.id;

    const faviconHtml = tab.isLoading
      ? `<span class="tab-spinner"></span>`
      : tab.favicon
        ? `<img src="${escapeAttr(tab.favicon)}" alt="">`
        : `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`;

    el.innerHTML = `
      <span class="tab-favicon">${faviconHtml}</span>
      <span class="tab-title">${escapeHtml(tab.title || 'New Tab')}</span>
      <button class="tab-close" aria-label="Close tab">
        <svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
      </button>
    `;

    el.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).closest('.tab-close')) {
        void window.lumen.invoke('tab:close', tab.id);
        removeTab(tab.id);
        const wv = webviews.get(tab.id);
        if (wv) { wv.remove(); webviews.delete(tab.id); readyWebviews.delete(tab.id); }
        // If no tabs left, create a new one
        if (tabStore.getState().tabs.length === 0) {
          void createNewTab();
        }
        return;
      }
      setActiveTab(tab.id);
    });

    // Drag
    el.addEventListener('dragstart', (e) => {
      el.style.opacity = '0.4';
      e.dataTransfer!.effectAllowed = 'move';
      e.dataTransfer!.setData('text/plain', String(index));
    });
    el.addEventListener('dragend', () => { el.style.opacity = ''; });
    el.addEventListener('dragover', (e) => { e.preventDefault(); el.style.borderLeft = '2px solid var(--accent)'; });
    el.addEventListener('dragleave', () => { el.style.borderLeft = ''; });
    el.addEventListener('drop', (e) => {
      e.preventDefault();
      el.style.borderLeft = '';
      const from = parseInt(e.dataTransfer!.getData('text/plain'), 10);
      if (!isNaN(from) && from !== index) reorderTabs(from, index);
    });

    tabList.appendChild(el);
  });

  // Add the + button at the end, always right after the last tab
  const newBtn = document.createElement('button');
  newBtn.className = 'tab-new-btn';
  newBtn.setAttribute('aria-label', 'New tab');
  newBtn.setAttribute('title', 'New Tab');
  newBtn.innerHTML = `<svg viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`;
  newBtn.addEventListener('click', () => {
    void createNewTab();
  });
  tabList.appendChild(newBtn);
}

// ─── Webview Management ───
function createWebview(tab: Tab): void {
  const wv = document.createElement('webview');
  wv.setAttribute('partition', 'persist:lumen');
  wv.setAttribute('allowpopups', '');
  wv.setAttribute('webpreferences', 'contextIsolation=yes, nodeIntegration=no, backgroundThrottling=yes, spellcheck=no');
  if (tab.url && tab.url !== 'about:blank') {
    wv.setAttribute('src', tab.url);
  }

  wv.addEventListener('dom-ready', () => {
    readyWebviews.add(tab.id);
    const pending = pendingNavs.get(tab.id);
    if (pending) {
      pendingNavs.delete(tab.id);
      (wv as unknown as Electron.WebviewTag).loadURL(pending);
    }
    // Apply zoom level
    const zoom = tabZoomLevels.get(tab.id) ?? defaultZoom;
    (wv as unknown as Electron.WebviewTag).setZoomFactor(zoom);

    // Inject userscripts (document-idle)
    void injectUserScripts(wv as unknown as Electron.WebviewTag, 'document-idle');
  });

  // Inject userscripts on navigation (document-end)
  wv.addEventListener('did-navigate', () => {
    void injectUserScripts(wv as unknown as Electron.WebviewTag, 'document-end');
  });

  wv.addEventListener('did-navigate-in-page', () => {
    void injectUserScripts(wv as unknown as Electron.WebviewTag, 'document-end');
  });

  wv.addEventListener('did-start-loading', () => {
    const current = tabStore.getState().tabs.find(t => t.id === tab.id);
    if (current) updateTab({ ...current, isLoading: true });
  });

  wv.addEventListener('did-stop-loading', () => {
    const wvTag = wv as unknown as Electron.WebviewTag;
    const current = tabStore.getState().tabs.find(t => t.id === tab.id);
    if (current) {
      const pageUrl = wvTag.getURL();
      const pageTitle = wvTag.getTitle() || current.title;
      updateTab({
        ...current,
        url: pageUrl,
        title: pageTitle,
        isLoading: false,
        canGoBack: wvTag.canGoBack(),
        canGoForward: wvTag.canGoForward(),
      });
      // Update history title for this URL
      if (pageUrl && pageUrl !== 'about:blank' && pageTitle) {
        void window.lumen.invoke('history:update-title', pageUrl, pageTitle);
      }
    }
  });

  wv.addEventListener('page-title-updated', (e: Event) => {
    const evt = e as Event & { title: string };
    const current = tabStore.getState().tabs.find(t => t.id === tab.id);
    if (current) {
      updateTab({ ...current, title: evt.title || current.title });
      // Also update history
      if (current.url && current.url !== 'about:blank' && evt.title) {
        void window.lumen.invoke('history:update-title', current.url, evt.title);
      }
    }
  });

  wv.addEventListener('page-favicon-updated', (e: Event) => {
    const evt = e as Event & { favicons: string[] };
    const current = tabStore.getState().tabs.find(t => t.id === tab.id);
    if (current && evt.favicons?.[0]) updateTab({ ...current, favicon: evt.favicons[0] });
  });

  // Context menu
  wv.addEventListener('context-menu', (e: Event) => {
    const evt = e as Event & {
      params: {
        x: number; y: number;
        linkURL: string; linkText: string;
        mediaURL: string; mediaType: string;
        hasImageContents: boolean;
        selectionText: string;
        isEditable: boolean;
        pageURL: string; frameURL: string;
      };
    };
    const p = evt.params;
    void window.lumen.invoke('context-menu:show', {
      x: p.x,
      y: p.y,
      linkURL: p.linkURL || '',
      linkText: p.linkText || '',
      mediaURL: p.mediaURL || '',
      mediaType: p.hasImageContents ? 'image' : (p.mediaType || ''),
      hasSelection: !!p.selectionText,
      selectionText: p.selectionText || '',
      isEditable: p.isEditable,
      pageURL: p.pageURL || '',
      frameURL: p.frameURL || '',
    });
  });

  webviewArea.appendChild(wv);
  webviews.set(tab.id, wv);
}

function syncWebviews(): void {
  const state = tabStore.getState();
  for (const [id, wv] of webviews) {
    wv.classList.toggle('active', id === state.activeTabId);
  }
  const activeTab = state.tabs.find(t => t.id === state.activeTabId);
  // Hide new tab page if the active tab has a real URL or is loading
  if (activeTab && activeTab.url !== 'about:blank') {
    newTabPage.classList.add('hidden');
  } else if (!activeTab || activeTab.url === 'about:blank') {
    // Only show new tab page if there's no active webview with content
    const activeWv = activeTab ? webviews.get(activeTab.id) : undefined;
    const hasSrc = activeWv?.getAttribute('src');
    if (!hasSrc) {
      newTabPage.classList.remove('hidden');
      for (const wv of webviews.values()) wv.classList.remove('active');
    } else {
      newTabPage.classList.add('hidden');
    }
  }
}

async function injectUserScripts(wvTag: Electron.WebviewTag, runAt: string): Promise<void> {
  try {
    const url = wvTag.getURL();
    if (!url || url === 'about:blank') return;

    const result = await window.lumen.invoke('userscript:get-for-url', url);
    if (!result.ok) return;

    for (const script of result.value) {
      if (script.runAt !== runAt) continue;
      try {
        await wvTag.executeJavaScript(script.code);
      } catch {
        // Script execution error — silently ignore
      }
    }
  } catch {
    // IPC error — ignore
  }
}

function navigateTab(tabId: string, url: string): void {
  if (!url || url === 'about:blank') return;
  const wv = webviews.get(tabId);
  if (!wv) return;

  if (!wv.getAttribute('src')) {
    wv.setAttribute('src', url);
    newTabPage.classList.add('hidden');
    wv.classList.add('active');
    return;
  }

  if (!readyWebviews.has(tabId)) {
    pendingNavs.set(tabId, url);
    newTabPage.classList.add('hidden');
    wv.classList.add('active');
    return;
  }

  const wvTag = wv as unknown as Electron.WebviewTag;
  try {
    if (wvTag.getURL() !== url) wvTag.loadURL(url);
  } catch {
    wv.setAttribute('src', url);
  }
  newTabPage.classList.add('hidden');
  wv.classList.add('active');
}

// ─── Address Bar ───
function syncAddressBar(): void {
  if (document.activeElement === addressInput) return;
  const state = tabStore.getState();
  const active = state.tabs.find(t => t.id === state.activeTabId);
  addressInput.value = active && active.url !== 'about:blank' ? active.url : '';
}

function syncNavButtons(): void {
  const state = tabStore.getState();
  const active = state.tabs.find(t => t.id === state.activeTabId);
  backBtn.disabled = !active?.canGoBack;
  forwardBtn.disabled = !active?.canGoForward;
}

// ─── Events ───
function setupEvents(): void {
  backBtn.addEventListener('click', () => {
    const id = tabStore.getState().activeTabId;
    if (id && readyWebviews.has(id)) (webviews.get(id) as unknown as Electron.WebviewTag)?.goBack();
  });

  forwardBtn.addEventListener('click', () => {
    const id = tabStore.getState().activeTabId;
    if (id && readyWebviews.has(id)) (webviews.get(id) as unknown as Electron.WebviewTag)?.goForward();
  });

  reloadBtn.addEventListener('click', () => {
    const id = tabStore.getState().activeTabId;
    if (id && readyWebviews.has(id)) (webviews.get(id) as unknown as Electron.WebviewTag)?.reload();
  });

  bookmarkBtn.addEventListener('click', () => {
    void toggleBookmark();
  });

  // Address bar
  addressInput.addEventListener('focus', () => { addressInput.select(); });
  addressInput.addEventListener('keydown', handleAddressKeydown);
  addressInput.addEventListener('input', handleAddressInput);
  addressInput.addEventListener('blur', () => {
    setTimeout(() => { suggestionsDropdown.classList.remove('open'); }, 150);
  });
  addressInput.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    void window.lumen.invoke('input-context:show');
  });

  // Sidebar panel buttons (toggle: click once opens, click again closes)
  historyBtn.addEventListener('click', () => toggleSidebarPanel('history'));
  favoritesBtn.addEventListener('click', () => toggleSidebarPanel('bookmarks'));
  downloadsBtn.addEventListener('click', () => toggleSidebarPanel('downloads'));

  sidebarBtn.addEventListener('click', () => {
    const isOpening = !sidebar.classList.contains('open');
    sidebar.classList.toggle('open');
    if (isOpening) renderSidebarContent();
  });
  sidebarCloseBtn.addEventListener('click', () => sidebar.classList.remove('open'));
  sidebar.querySelectorAll('.sidebar-nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      activeSidebarPanel = btn.getAttribute('data-panel') as typeof activeSidebarPanel;
      sidebar.querySelectorAll('.sidebar-nav-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      sidebarTitle.textContent = btn.textContent?.trim() ?? '';
      renderSidebarContent();
    });
  });

  // Find bar
  findCloseBtn.addEventListener('click', closeFindBar);
  findInput.addEventListener('input', () => {
    const id = tabStore.getState().activeTabId;
    if (id && readyWebviews.has(id)) {
      const wv = webviews.get(id) as unknown as Electron.WebviewTag;
      if (findInput.value) wv.findInPage(findInput.value);
      else wv.stopFindInPage('clearSelection');
    }
  });
  findInput.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeFindBar(); });

  // Settings
  setupSettings();

  // Zoom with Ctrl/Cmd + mouse wheel
  webviewArea.addEventListener('wheel', (e) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.1 : 0.1;
      zoomActiveTab(delta);
    }
  }, { passive: false });

  // Zoom indicator reset button
  zoomResetBtn.addEventListener('click', () => {
    resetZoomActiveTab();
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', handleShortcuts);
}

function handleAddressKeydown(e: KeyboardEvent): void {
  if (e.key === 'Enter') {
    e.preventDefault();
    const value = addressInput.value.trim();
    if (!value) return;
    const url = resolveInput(value, currentSearchUrl);
    const state = tabStore.getState();
    if (state.activeTabId) {
      const tab = state.tabs.find(t => t.id === state.activeTabId);
      if (tab) updateTab({ ...tab, url, isLoading: true });
      navigateTab(state.activeTabId, url);
      void window.lumen.invoke('tab:navigate', state.activeTabId, url);
    }
    addressInput.blur();
    suggestionsDropdown.classList.remove('open');
  } else if (e.key === 'ArrowDown') {
    e.preventDefault();
    selectedSuggestion = Math.min(selectedSuggestion + 1, suggestions.length - 1);
    renderSuggestions();
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    selectedSuggestion = Math.max(selectedSuggestion - 1, -1);
    renderSuggestions();
  } else if (e.key === 'Escape') {
    suggestionsDropdown.classList.remove('open');
    addressInput.blur();
  }
}

let searchTimeout: ReturnType<typeof setTimeout> | null = null;
function handleAddressInput(): void {
  if (searchTimeout) clearTimeout(searchTimeout);
  searchTimeout = setTimeout(async () => {
    const q = addressInput.value.trim();
    if (q.length < 2) { suggestionsDropdown.classList.remove('open'); suggestions = []; return; }
    const result = await window.lumen.invoke('history:search', { query: q, limit: 8 });
    if (result.ok && result.value.length > 0) {
      suggestions = result.value;
      selectedSuggestion = -1;
      suggestionsDropdown.classList.add('open');
      renderSuggestions();
    } else {
      suggestionsDropdown.classList.remove('open');
    }
  }, 80);
}

function renderSuggestions(): void {
  suggestionsDropdown.innerHTML = suggestions.map((s, i) => `
    <div class="suggestion-item${i === selectedSuggestion ? ' selected' : ''}" data-url="${escapeAttr(s.url)}">
      <span class="suggestion-item-icon"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg></span>
      <div class="suggestion-item-text">
        <div class="suggestion-item-title">${escapeHtml(s.title || s.url)}</div>
        <div class="suggestion-item-url">${escapeHtml(s.url)}</div>
      </div>
    </div>
  `).join('');

  suggestionsDropdown.querySelectorAll('.suggestion-item').forEach(el => {
    el.addEventListener('click', () => {
      const url = el.getAttribute('data-url') ?? '';
      const state = tabStore.getState();
      if (state.activeTabId && url) {
        const tab = state.tabs.find(t => t.id === state.activeTabId);
        if (tab) updateTab({ ...tab, url, isLoading: true });
        navigateTab(state.activeTabId, url);
        void window.lumen.invoke('tab:navigate', state.activeTabId, url);
      }
      suggestionsDropdown.classList.remove('open');
      addressInput.blur();
    });
  });
}

// ─── Sidebar Content ───
function toggleSidebarPanel(panel: 'history' | 'bookmarks' | 'downloads'): void {
  // If sidebar is open and already showing this panel, close it
  if (sidebar.classList.contains('open') && activeSidebarPanel === panel) {
    sidebar.classList.remove('open');
    return;
  }
  // Otherwise open/switch to the panel
  activeSidebarPanel = panel;
  const labels: Record<string, string> = { history: 'History', bookmarks: 'Bookmarks', downloads: 'Downloads' };
  sidebarTitle.textContent = labels[panel] ?? '';
  sidebar.querySelectorAll('.sidebar-nav-btn').forEach(b => b.classList.remove('active'));
  sidebar.querySelector(`[data-panel="${panel}"]`)?.classList.add('active');
  sidebar.classList.add('open');
  renderSidebarContent();
}

function renderSidebarContent(): void {
  sidebarContent.innerHTML = '';
  if (activeSidebarPanel === 'history') renderHistory();
  else if (activeSidebarPanel === 'bookmarks') renderBookmarks();
  else renderDownloads();
}

function renderHistory(): void {
  // Search input
  sidebarContent.innerHTML = `<input type="text" class="sidebar-search" id="sidebar-history-search" placeholder="Search history…" aria-label="Search history">`;
  const listContainer = document.createElement('div');
  sidebarContent.appendChild(listContainer);

  const searchInput = document.getElementById('sidebar-history-search') as HTMLInputElement;

  const loadHistory = (query = ''): void => {
    const promise = query
      ? window.lumen.invoke('history:search', { query, limit: 50 })
      : window.lumen.invoke('history:get-all', 50, 0);

    void promise.then(result => {
      if (!result.ok || result.value.length === 0) {
        listContainer.innerHTML = '<div class="sidebar-empty"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>No results</div>';
        return;
      }
      const entries = result.value.filter(e => e.url && e.url !== 'about:blank' && !e.url.startsWith('about:'));
      if (entries.length === 0) {
        listContainer.innerHTML = '<div class="sidebar-empty"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>No results</div>';
        return;
      }
      let html = '';
      let lastDate = '';
      for (const entry of entries) {
        const date = new Date(entry.visitedAt).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
        if (date !== lastDate) { lastDate = date; html += `<div class="sidebar-date-group">${date}</div>`; }
        const displayTitle = entry.title || extractDomain(entry.url);
        const faviconUrl = getFaviconUrl(entry.url);
        html += `<div class="sidebar-list-item" data-url="${escapeAttr(entry.url)}">
          <span class="sidebar-list-item-icon"><img src="${escapeAttr(faviconUrl)}" alt="" class="sidebar-favicon"></span>
          <div class="sidebar-list-item-text">
            <div class="sidebar-list-item-title">${escapeHtml(displayTitle)}</div>
            <div class="sidebar-list-item-url">${escapeHtml(entry.url)}</div>
          </div>
        </div>`;
      }
      listContainer.innerHTML = html;
      listContainer.querySelectorAll('.sidebar-list-item').forEach(el => {
        el.addEventListener('click', () => {
          const url = el.getAttribute('data-url') ?? '';
          const state = tabStore.getState();
          if (state.activeTabId && url) {
            navigateTab(state.activeTabId, url);
            void window.lumen.invoke('tab:navigate', state.activeTabId, url);
          }
        });
      });
    });
  };

  loadHistory();

  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  searchInput.addEventListener('input', () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      loadHistory(searchInput.value.trim());
    }, 150);
  });
}

function renderBookmarks(): void {
  sidebarContent.innerHTML = `<input type="text" class="sidebar-search" id="sidebar-bookmarks-search" placeholder="Search bookmarks…" aria-label="Search bookmarks">`;
  const listContainer = document.createElement('div');
  sidebarContent.appendChild(listContainer);

  const searchInput = document.getElementById('sidebar-bookmarks-search') as HTMLInputElement;

  const loadBookmarks = (query = ''): void => {
    void window.lumen.invoke('bookmark:get-all').then(result => {
      if (!result.ok || result.value.length === 0) {
        listContainer.innerHTML = '<div class="sidebar-empty"><svg viewBox="0 0 24 24"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>No bookmarks yet</div>';
        return;
      }
      let bookmarks = result.value;
      if (query) {
        const q = query.toLowerCase();
        bookmarks = bookmarks.filter(bm =>
          bm.title.toLowerCase().includes(q) || bm.url.toLowerCase().includes(q)
        );
      }
      if (bookmarks.length === 0) {
        listContainer.innerHTML = '<div class="sidebar-empty"><svg viewBox="0 0 24 24"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>No results</div>';
        return;
      }
      let html = '';
      for (const bm of bookmarks) {
        const faviconUrl = getFaviconUrl(bm.url);
        const displayTitle = bm.title || extractDomain(bm.url);
        html += `<div class="sidebar-list-item" data-url="${escapeAttr(bm.url)}">
          <span class="sidebar-list-item-icon"><img src="${escapeAttr(faviconUrl)}" alt="" class="sidebar-favicon"></span>
          <div class="sidebar-list-item-text">
            <div class="sidebar-list-item-title">${escapeHtml(displayTitle)}</div>
            <div class="sidebar-list-item-url">${escapeHtml(bm.url)}</div>
          </div>
        </div>`;
      }
      listContainer.innerHTML = html;
      listContainer.querySelectorAll('.sidebar-list-item').forEach(el => {
        el.addEventListener('click', () => {
          const url = el.getAttribute('data-url') ?? '';
          const state = tabStore.getState();
          if (state.activeTabId && url) {
            navigateTab(state.activeTabId, url);
            void window.lumen.invoke('tab:navigate', state.activeTabId, url);
          }
        });
      });
    });
  };

  loadBookmarks();

  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  searchInput.addEventListener('input', () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      loadBookmarks(searchInput.value.trim());
    }, 150);
  });
}

function renderDownloads(): void {
  void window.lumen.invoke('download:get-all').then(result => {
    if (!result.ok || result.value.length === 0) {
      sidebarContent.innerHTML = '<div class="sidebar-empty"><svg viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>No downloads</div>';
      return;
    }
    renderDownloadList(result.value);
  });
}

function renderDownloadList(downloads: Array<{ id: string; filename: string; totalBytes: number; receivedBytes: number; state: string }>): void {
  let html = '';
  for (const dl of downloads) {
    const pct = dl.totalBytes > 0 ? Math.round((dl.receivedBytes / dl.totalBytes) * 100) : 0;
    const sizeMB = (dl.receivedBytes / 1048576).toFixed(1);
    const totalMB = dl.totalBytes > 0 ? (dl.totalBytes / 1048576).toFixed(1) : '?';

    let statusText = '';
    let actionHtml = '';

    if (dl.state === 'completed') {
      statusText = 'Done';
      actionHtml = `<button class="sidebar-dl-action sidebar-dl-show" data-id="${escapeAttr(dl.id)}" title="Show in Folder"><svg viewBox="0 0 24 24"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg></button>`;
    } else if (dl.state === 'progressing') {
      statusText = `${sizeMB} / ${totalMB} MB · ${pct}%`;
      actionHtml = `<button class="sidebar-dl-action sidebar-dl-cancel" data-id="${escapeAttr(dl.id)}" title="Cancel"><svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>`;
    } else {
      statusText = dl.state === 'cancelled' ? 'Cancelled' : 'Failed';
    }

    html += `<div class="sidebar-list-item sidebar-dl-item">
      <span class="sidebar-list-item-icon"><svg viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg></span>
      <div class="sidebar-list-item-text">
        <div class="sidebar-list-item-title">${escapeHtml(dl.filename)}</div>
        <div class="sidebar-list-item-url">${statusText}</div>
        ${dl.state === 'progressing' ? `<div class="sidebar-dl-progress"><div class="sidebar-dl-progress-bar" style="width:${pct}%"></div></div>` : ''}
      </div>
      ${actionHtml}
    </div>`;
  }
  sidebarContent.innerHTML = html;

  // Wire up action buttons
  sidebarContent.querySelectorAll('.sidebar-dl-show').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.getAttribute('data-id') ?? '';
      void window.lumen.invoke('download:open-folder', id);
    });
  });
  sidebarContent.querySelectorAll('.sidebar-dl-cancel').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.getAttribute('data-id') ?? '';
      void window.lumen.invoke('download:cancel', id);
    });
  });
}

// ─── Find Bar ───
function closeFindBar(): void {
  findBar.classList.remove('open');
  findInput.value = '';
  const id = tabStore.getState().activeTabId;
  if (id && readyWebviews.has(id)) {
    (webviews.get(id) as unknown as Electron.WebviewTag).stopFindInPage('clearSelection');
  }
}

// ─── Settings ───
function setupSettings(): void {
  settingsCloseBtn.addEventListener('click', closeSettings);
  settingsBtn.addEventListener('click', () => void openSettings());

  // Open settings via Cmd+,
  document.addEventListener('lumen:open-settings', () => void openSettings());

  settingTheme.addEventListener('change', () => {
    const theme = settingTheme.value as 'system' | 'light' | 'dark';
    void window.lumen.invoke('settings:update', { theme });
    applyTheme(theme);
  });

  settingShowShortcuts.addEventListener('click', () => {
    const current = settingShowShortcuts.getAttribute('aria-checked') === 'true';
    const newVal = !current;
    settingShowShortcuts.setAttribute('aria-checked', String(newVal));
    showShortcuts = newVal;
    void window.lumen.invoke('settings:update', { showShortcuts: newVal });
    void loadNtpShortcuts();
  });

  settingSearchEngine.addEventListener('change', () => {
    const engine = settingSearchEngine.value as 'duckduckgo' | 'google' | 'bing' | 'startpage';
    currentSearchUrl = SEARCH_ENGINE_URLS[engine] || SEARCH_ENGINE_URLS['duckduckgo'];
    void window.lumen.invoke('settings:update', { searchEngine: engine });
  });

  settingHomepage.addEventListener('change', () => {
    void window.lumen.invoke('settings:update', { homepage: settingHomepage.value });
  });

  settingRestoreSession.addEventListener('click', () => {
    const current = settingRestoreSession.getAttribute('aria-checked') === 'true';
    const newVal = !current;
    settingRestoreSession.setAttribute('aria-checked', String(newVal));
    void window.lumen.invoke('settings:update', { restoreSession: newVal });
  });

  settingZoom.addEventListener('change', () => {
    const zoom = parseFloat(settingZoom.value);
    defaultZoom = zoom;
    void window.lumen.invoke('settings:update', { defaultZoom: zoom });
    // Apply to current active tab immediately
    const id = tabStore.getState().activeTabId;
    if (id && readyWebviews.has(id)) {
      const wv = webviews.get(id) as unknown as Electron.WebviewTag;
      tabZoomLevels.set(id, zoom);
      wv.setZoomFactor(zoom);
    }
  });

  settingAdBlocker.addEventListener('click', () => {
    const current = settingAdBlocker.getAttribute('aria-checked') === 'true';
    const newVal = !current;
    settingAdBlocker.setAttribute('aria-checked', String(newVal));
    void window.lumen.invoke('settings:update', { adBlocker: newVal });
  });

  settingClearData.addEventListener('click', () => {
    showConfirmModal({
      icon: 'danger',
      title: 'Clear Browsing Data',
      message: 'This will permanently delete your browsing history, bookmarks, and all saved data. This action cannot be undone.',
      confirmLabel: 'Clear All Data',
      onConfirm: async () => {
        await window.lumen.invoke('settings:clear-data');
        const bms = await window.lumen.invoke('bookmark:get-all');
        if (bms.ok) {
          for (const bm of bms.value) {
            await window.lumen.invoke('bookmark:remove', bm.id);
          }
        }
        bookmarkedUrls.clear();
        bookmarkIdByUrl.clear();
        updateBookmarkButton();
        settingClearData.textContent = '✓ Cleared';
        setTimeout(() => { settingClearData.textContent = 'Clear Data'; }, 2000);
      },
    });
  });

  // Userscripts
  settingAddUserscript.addEventListener('click', () => {
    userscriptCodeInput.value = '';
    userscriptModalBackdrop.classList.add('open');
    userscriptCodeInput.focus();
  });

  userscriptCancelBtn.addEventListener('click', () => {
    userscriptModalBackdrop.classList.remove('open');
  });

  userscriptModalBackdrop.addEventListener('click', (e) => {
    if (e.target === userscriptModalBackdrop) userscriptModalBackdrop.classList.remove('open');
  });

  userscriptInstallBtn.addEventListener('click', async () => {
    const code = userscriptCodeInput.value.trim();
    if (!code) return;
    const result = await window.lumen.invoke('userscript:install', code);
    if (result.ok) {
      userscriptModalBackdrop.classList.remove('open');
      void renderUserscriptList();
    }
  });
}

async function renderUserscriptList(): Promise<void> {
  const result = await window.lumen.invoke('userscript:get-all-meta');
  if (!result.ok || result.value.length === 0) {
    userscriptList.innerHTML = '<div class="userscript-empty">No userscripts installed</div>';
    return;
  }

  userscriptList.innerHTML = result.value.map(script => `
    <div class="userscript-item" data-id="${escapeAttr(script.id)}">
      <div class="userscript-item-info">
        <div class="userscript-item-name">${escapeHtml(script.name)}</div>
        <div class="userscript-item-meta">${escapeHtml(script.version)}${script.author ? ` · ${escapeHtml(script.author)}` : ''}</div>
        <div class="userscript-item-match">${escapeHtml(script.match.join(', '))}</div>
      </div>
      <div class="userscript-item-actions">
        <button class="userscript-toggle" role="switch" aria-checked="${script.enabled}" data-id="${escapeAttr(script.id)}"></button>
        <button class="userscript-remove-btn" data-id="${escapeAttr(script.id)}" aria-label="Remove script">
          <svg viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
        </button>
      </div>
    </div>
  `).join('');

  // Toggle handlers
  userscriptList.querySelectorAll('.userscript-toggle').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-id') ?? '';
      const result = await window.lumen.invoke('userscript:toggle', id);
      if (result.ok) {
        btn.setAttribute('aria-checked', String(result.value.enabled));
      }
    });
  });

  // Remove handlers
  userscriptList.querySelectorAll('.userscript-remove-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-id') ?? '';
      showConfirmModal({
        icon: 'danger',
        title: 'Remove Userscript',
        message: 'This script will be permanently deleted.',
        confirmLabel: 'Remove',
        onConfirm: async () => {
          await window.lumen.invoke('userscript:remove', id);
          void renderUserscriptList();
        },
      });
    });
  });
}

async function openSettings(): Promise<void> {
  const result = await window.lumen.invoke('settings:get');
  if (result.ok) {
    const s = result.value;
    settingTheme.value = s.theme;
    settingShowShortcuts.setAttribute('aria-checked', String(s.showShortcuts !== false));
    settingSearchEngine.value = s.searchEngine;
    settingHomepage.value = s.homepage;
    settingZoom.value = String(s.defaultZoom || 1);
    settingRestoreSession.setAttribute('aria-checked', String(s.restoreSession));
    settingAdBlocker.setAttribute('aria-checked', String(s.adBlocker || false));
  }
  void renderUserscriptList();
  settingsOverlay.classList.add('open');
}

function closeSettings(): void {
  settingsOverlay.classList.remove('open');
}

// Handle Escape to close settings
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && settingsOverlay.classList.contains('open')) {
    closeSettings();
  }
});

// ─── Keyboard Shortcuts ───
function handleShortcuts(e: KeyboardEvent): void {
  const mod = e.metaKey || e.ctrlKey;
  if (mod && e.key === 't') { e.preventDefault(); void createNewTab(); }
  if (mod && e.key === 'w') {
    e.preventDefault();
    const id = tabStore.getState().activeTabId;
    if (id) {
      void window.lumen.invoke('tab:close', id);
      removeTab(id);
      const wv = webviews.get(id);
      if (wv) { wv.remove(); webviews.delete(id); readyWebviews.delete(id); }
      if (tabStore.getState().tabs.length === 0) {
        void createNewTab();
      }
    }
  }
  if (mod && e.key === 'l') { e.preventDefault(); addressInput.focus(); addressInput.select(); }
  if (mod && e.key === 'r') { e.preventDefault(); reloadBtn.click(); }
  if (mod && e.key === 'f') { e.preventDefault(); findBar.classList.add('open'); findInput.focus(); }
  if (e.ctrlKey && e.key === 'Tab') { e.preventDefault(); cycleTab(e.shiftKey ? -1 : 1); }
  if (mod && e.key === ',') { e.preventDefault(); document.dispatchEvent(new CustomEvent('lumen:open-settings')); }

  // Zoom: Ctrl/Cmd + = / + / -  / 0
  if (mod && (e.key === '=' || e.key === '+')) { e.preventDefault(); zoomActiveTab(0.1); }
  if (mod && e.key === '-') { e.preventDefault(); zoomActiveTab(-0.1); }
  if (mod && e.key === '0') { e.preventDefault(); resetZoomActiveTab(); }
}

async function createNewTab(): Promise<void> {
  const result = await window.lumen.invoke('tab:create', {});
  if (result.ok) { addTab(result.value); createWebview(result.value); }
  addressInput.focus();
  addressInput.select();
}

function zoomActiveTab(delta: number): void {
  const id = tabStore.getState().activeTabId;
  if (!id || !readyWebviews.has(id)) return;
  const wv = webviews.get(id) as unknown as Electron.WebviewTag;
  const current = tabZoomLevels.get(id) ?? defaultZoom;
  const newZoom = Math.min(3, Math.max(0.3, Math.round((current + delta) * 10) / 10));
  tabZoomLevels.set(id, newZoom);
  wv.setZoomFactor(newZoom);
  showZoomIndicator(newZoom);
}

function resetZoomActiveTab(): void {
  const id = tabStore.getState().activeTabId;
  if (!id || !readyWebviews.has(id)) return;
  const wv = webviews.get(id) as unknown as Electron.WebviewTag;
  tabZoomLevels.set(id, defaultZoom);
  wv.setZoomFactor(defaultZoom);
  showZoomIndicator(defaultZoom);
}

function showZoomIndicator(zoom: number): void {
  zoomLevelEl.textContent = `${Math.round(zoom * 100)}%`;
  zoomIndicator.classList.add('visible');
  if (zoomIndicatorTimer) clearTimeout(zoomIndicatorTimer);
  zoomIndicatorTimer = setTimeout(() => {
    zoomIndicator.classList.remove('visible');
  }, 1500);
}

let downloadToastTimer: ReturnType<typeof setTimeout> | null = null;
let activeDownloadId: string | null = null;

function showDownloadToast(text: string, dlId: string, progress?: number): void {
  activeDownloadId = dlId;
  downloadToastText.textContent = text;
  downloadToast.classList.add('visible');

  if (progress !== undefined && progress >= 0) {
    downloadToastProgress.classList.remove('hidden');
    downloadToastBar.style.width = `${progress}%`;
  } else {
    downloadToastProgress.classList.add('hidden');
  }

  // Show button opens folder
  downloadToastAction.onclick = () => {
    void window.lumen.invoke('download:open-folder', dlId);
  };
  downloadToastAction.textContent = 'Show';

  // Close button dismisses
  downloadToastClose.onclick = () => {
    // If download is still in progress, cancel it
    void window.lumen.invoke('download:cancel', dlId);
    downloadToast.classList.remove('visible');
    activeDownloadId = null;
    if (downloadToastTimer) { clearTimeout(downloadToastTimer); downloadToastTimer = null; }
  };

  // Clear any existing auto-dismiss timer
  if (downloadToastTimer) { clearTimeout(downloadToastTimer); downloadToastTimer = null; }
}

function dismissDownloadToast(): void {
  // Auto-dismiss after 4 seconds
  if (downloadToastTimer) clearTimeout(downloadToastTimer);
  downloadToastTimer = setTimeout(() => {
    downloadToast.classList.remove('visible');
    activeDownloadId = null;
  }, 4000);
}

function initNewTabPage(): void {
  // Greeting based on time of day
  const hour = new Date().getHours();
  let greeting = 'Good evening';
  if (hour < 12) greeting = 'Good morning';
  else if (hour < 18) greeting = 'Good afternoon';
  ntpGreeting.textContent = greeting;

  // Search input behavior
  ntpSearchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const value = ntpSearchInput.value.trim();
      if (!value) return;
      const url = resolveInput(value, currentSearchUrl);
      const state = tabStore.getState();
      if (state.activeTabId) {
        const tab = state.tabs.find(t => t.id === state.activeTabId);
        if (tab) updateTab({ ...tab, url, isLoading: true });
        navigateTab(state.activeTabId, url);
        void window.lumen.invoke('tab:navigate', state.activeTabId, url);
        addressInput.value = url;
      }
    }
  });

  ntpSearchInput.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    void window.lumen.invoke('input-context:show');
  });

  // Load shortcuts from bookmarks + top history
  void loadNtpShortcuts();
}

async function loadNtpShortcuts(): Promise<void> {
  if (!showShortcuts) {
    ntpShortcuts.innerHTML = '';
    ntpShortcuts.style.display = 'none';
    return;
  }
  ntpShortcuts.style.display = '';
  const shortcuts: Array<{ url: string; title: string }> = [];

  // First add bookmarks
  const bmResult = await window.lumen.invoke('bookmark:get-all');
  if (bmResult.ok) {
    for (const bm of bmResult.value.slice(0, 8)) {
      shortcuts.push({ url: bm.url, title: bm.title || extractDomain(bm.url) });
    }
  }

  // Fill remaining slots from history (up to 8 total)
  if (shortcuts.length < 8) {
    const histResult = await window.lumen.invoke('history:get-all', 20, 0);
    if (histResult.ok) {
      const existing = new Set(shortcuts.map(s => s.url));
      for (const entry of histResult.value) {
        if (shortcuts.length >= 8) break;
        if (existing.has(entry.url)) continue;
        if (!entry.url || entry.url === 'about:blank') continue;
        existing.add(entry.url);
        shortcuts.push({ url: entry.url, title: entry.title || extractDomain(entry.url) });
      }
    }
  }

  ntpShortcuts.innerHTML = shortcuts.map(s => `
    <a class="ntp-shortcut" data-url="${escapeAttr(s.url)}" title="${escapeAttr(s.title)}">
      <span class="ntp-shortcut-icon">
        <img src="${escapeAttr(getFaviconUrl(s.url))}" alt="">
      </span>
      <span class="ntp-shortcut-label">${escapeHtml(s.title)}</span>
    </a>
  `).join('');

  ntpShortcuts.querySelectorAll('.ntp-shortcut').forEach(el => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      const url = el.getAttribute('data-url') ?? '';
      const state = tabStore.getState();
      if (state.activeTabId && url) {
        const tab = state.tabs.find(t => t.id === state.activeTabId);
        if (tab) updateTab({ ...tab, url, isLoading: true });
        navigateTab(state.activeTabId, url);
        void window.lumen.invoke('tab:navigate', state.activeTabId, url);
      }
    });
  });
}

async function loadBookmarks(): Promise<void> {
  const result = await window.lumen.invoke('bookmark:get-all');
  if (result.ok) {
    bookmarkedUrls.clear();
    bookmarkIdByUrl.clear();
    for (const bm of result.value) {
      bookmarkedUrls.add(bm.url);
      bookmarkIdByUrl.set(bm.url, bm.id);
    }
  }
  updateBookmarkButton();
}

function updateBookmarkButton(): void {
  const state = tabStore.getState();
  const active = state.tabs.find(t => t.id === state.activeTabId);
  if (active && active.url && active.url !== 'about:blank' && bookmarkedUrls.has(active.url)) {
    bookmarkBtn.classList.add('bookmarked');
  } else {
    bookmarkBtn.classList.remove('bookmarked');
  }
}

async function toggleBookmark(): Promise<void> {
  const state = tabStore.getState();
  const active = state.tabs.find(t => t.id === state.activeTabId);
  if (!active || !active.url || active.url === 'about:blank') return;

  if (bookmarkedUrls.has(active.url)) {
    // Remove bookmark
    const id = bookmarkIdByUrl.get(active.url);
    if (id) {
      await window.lumen.invoke('bookmark:remove', id);
    }
  } else {
    // Add bookmark
    await window.lumen.invoke('bookmark:add', { url: active.url, title: active.title });
  }
  await loadBookmarks();
}

function cycleTab(dir: number): void {
  const state = tabStore.getState();
  if (state.tabs.length <= 1) return;
  const idx = state.tabs.findIndex(t => t.id === state.activeTabId);
  const next = (idx + dir + state.tabs.length) % state.tabs.length;
  const tab = state.tabs[next];
  if (tab) setActiveTab(tab.id);
}

// ─── IPC Listeners ───
function setupIpcListeners(): void {
  // Don't listen for tab:created — we handle tab creation locally to avoid duplicates.
  window.lumen.on('tab:closed', (id: string) => { removeTab(id); const wv = webviews.get(id); if (wv) { wv.remove(); webviews.delete(id); } });
  window.lumen.on('settings:changed', (s: Settings) => applyTheme(s.theme));

  // Context menu responses
  window.lumen.on('context-menu:open-link-new-tab', (url: string) => {
    void (async () => {
      const result = await window.lumen.invoke('tab:create', { url });
      if (result.ok) { addTab(result.value); createWebview(result.value); }
    })();
  });

  window.lumen.on('context-menu:open-link-background', (url: string) => {
    void (async () => {
      const result = await window.lumen.invoke('tab:create', { url });
      if (result.ok) {
        // Add tab but don't switch to it
        const state = tabStore.getState();
        const currentActive = state.activeTabId;
        addTab(result.value);
        createWebview(result.value);
        if (currentActive) setActiveTab(currentActive);
      }
    })();
  });

  window.lumen.on('context-menu:go-back', () => {
    const id = tabStore.getState().activeTabId;
    if (id && readyWebviews.has(id)) (webviews.get(id) as unknown as Electron.WebviewTag)?.goBack();
  });

  window.lumen.on('context-menu:go-forward', () => {
    const id = tabStore.getState().activeTabId;
    if (id && readyWebviews.has(id)) (webviews.get(id) as unknown as Electron.WebviewTag)?.goForward();
  });

  window.lumen.on('context-menu:reload', () => {
    const id = tabStore.getState().activeTabId;
    if (id && readyWebviews.has(id)) (webviews.get(id) as unknown as Electron.WebviewTag)?.reload();
  });

  window.lumen.on('context-menu:bookmark-page', () => {
    void toggleBookmark();
  });

  window.lumen.on('context-menu:copy', () => {
    const id = tabStore.getState().activeTabId;
    if (id && readyWebviews.has(id)) (webviews.get(id) as unknown as Electron.WebviewTag)?.copy();
  });

  window.lumen.on('context-menu:inspect', (pos: { x: number; y: number }) => {
    const id = tabStore.getState().activeTabId;
    if (id && readyWebviews.has(id)) {
      const wv = webviews.get(id) as unknown as Electron.WebviewTag;
      wv.inspectElement(pos.x, pos.y);
    }
  });

  window.lumen.on('context-menu:download-url', (url: string) => {
    const id = tabStore.getState().activeTabId;
    if (id && readyWebviews.has(id)) {
      const wv = webviews.get(id) as unknown as Electron.WebviewTag;
      wv.downloadURL(url);
    }
  });

  window.lumen.on('input-context:paste-and-go', () => {
    // Read from clipboard via the focused input, then navigate
    void navigator.clipboard.readText().then(text => {
      const value = text.trim();
      if (!value) return;
      const url = resolveInput(value, currentSearchUrl);
      const state = tabStore.getState();
      if (state.activeTabId) {
        const tab = state.tabs.find(t => t.id === state.activeTabId);
        if (tab) updateTab({ ...tab, url, isLoading: true });
        navigateTab(state.activeTabId, url);
        void window.lumen.invoke('tab:navigate', state.activeTabId, url);
        addressInput.value = url;
      }
    });
  });

  // Handle new window/popup requests redirected from main process
  window.lumen.on('open-url-in-new-tab', (url: string) => {
    void (async () => {
      const result = await window.lumen.invoke('tab:create', { url });
      if (result.ok) { addTab(result.value); createWebview(result.value); }
    })();
  });

  // Download notifications
  window.lumen.on('download:started', (dl) => {
    showDownloadToast(`Downloading "${dl.filename}"…`, dl.id, 0);
    // Refresh sidebar if showing downloads
    if (activeSidebarPanel === 'downloads' && sidebar.classList.contains('open')) {
      renderDownloads();
    }
  });

  window.lumen.on('download:updated', (dl) => {
    if (dl.state === 'completed') {
      showDownloadToast(`"${dl.filename}" — Done`, dl.id);
      downloadToastProgress.classList.add('hidden');
      downloadToastAction.textContent = 'Show in Folder';
      dismissDownloadToast();
    } else if (dl.state === 'cancelled' || dl.state === 'interrupted') {
      showDownloadToast(`"${dl.filename}" — ${dl.state === 'cancelled' ? 'Cancelled' : 'Failed'}`, dl.id);
      downloadToastProgress.classList.add('hidden');
      dismissDownloadToast();
    } else if (dl.state === 'progressing' && activeDownloadId === dl.id) {
      const pct = dl.totalBytes > 0 ? Math.round((dl.receivedBytes / dl.totalBytes) * 100) : 0;
      const sizeMB = (dl.receivedBytes / 1048576).toFixed(1);
      const totalMB = dl.totalBytes > 0 ? (dl.totalBytes / 1048576).toFixed(1) : '?';
      downloadToastText.textContent = `"${dl.filename}" — ${sizeMB} / ${totalMB} MB`;
      downloadToastProgress.classList.remove('hidden');
      downloadToastBar.style.width = `${pct}%`;
    }
    // Refresh sidebar if showing downloads
    if (activeSidebarPanel === 'downloads' && sidebar.classList.contains('open')) {
      void window.lumen.invoke('download:get-all').then(result => {
        if (result.ok) renderDownloadList(result.value);
      });
    }
  });
}

// ─── Theme ───
function applyTheme(theme: ThemeMode): void {
  if (theme === 'system') {
    const dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => {
      document.documentElement.setAttribute('data-theme', e.matches ? 'dark' : 'light');
    });
  } else {
    document.documentElement.setAttribute('data-theme', theme);
  }
}

// ─── Modal ───
interface ModalOptions {
  icon: 'danger' | 'info';
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void | Promise<void>;
}

function showConfirmModal(opts: ModalOptions): void {
  modalIcon.className = `modal-icon ${opts.icon}`;
  if (opts.icon === 'danger') {
    modalIcon.innerHTML = '<svg viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>';
  } else {
    modalIcon.innerHTML = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>';
  }
  modalTitle.textContent = opts.title;
  modalMessage.textContent = opts.message;
  modalConfirm.textContent = opts.confirmLabel ?? 'Confirm';
  modalConfirm.className = `modal-btn modal-btn-confirm${opts.icon === 'danger' ? '' : ' primary'}`;
  modalCancel.textContent = opts.cancelLabel ?? 'Cancel';

  modalBackdrop.classList.add('open');

  const cleanup = (): void => {
    modalBackdrop.classList.remove('open');
    modalCancel.removeEventListener('click', handleCancel);
    modalConfirm.removeEventListener('click', handleConfirm);
  };

  const handleCancel = (): void => { cleanup(); };
  const handleConfirm = (): void => {
    cleanup();
    void opts.onConfirm();
  };

  modalCancel.addEventListener('click', handleCancel);
  modalConfirm.addEventListener('click', handleConfirm);

  // Close on backdrop click
  const handleBackdrop = (e: MouseEvent): void => {
    if (e.target === modalBackdrop) {
      cleanup();
      modalBackdrop.removeEventListener('click', handleBackdrop);
    }
  };
  modalBackdrop.addEventListener('click', handleBackdrop);
}

// ─── Helpers ───
function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function escapeAttr(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function getFaviconUrl(url: string): string {
  try {
    const u = new URL(url);
    return `https://www.google.com/s2/favicons?domain=${u.hostname}&sz=32`;
  } catch {
    return '';
  }
}
function extractDomain(url: string): string {
  try {
    const u = new URL(url);
    return u.hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

// Save session before the window closes
window.addEventListener('beforeunload', () => {
  const state = tabStore.getState();
  const tabs = state.tabs.filter(t => t.url && t.url !== 'about:blank');
  // Use invoke — Electron will wait briefly for IPC during beforeunload
  void window.lumen.invoke('session:save-tabs', tabs);
});

// Also save session whenever tabs change (debounced)
let sessionSaveTimer: ReturnType<typeof setTimeout> | null = null;
function scheduleSaveSession(): void {
  if (sessionSaveTimer) clearTimeout(sessionSaveTimer);
  sessionSaveTimer = setTimeout(() => {
    const state = tabStore.getState();
    const tabs = state.tabs.filter(t => t.url && t.url !== 'about:blank');
    void window.lumen.invoke('session:save-tabs', tabs);
  }, 5000); // 5s debounce to avoid frequent disk writes
}

void init();
