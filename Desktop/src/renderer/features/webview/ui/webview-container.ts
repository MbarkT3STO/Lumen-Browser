import { tabStore, updateTab } from '../../tabs/state/tab-store';
import type { Tab } from '../../../../domain/tab';

const styles = `
  :host {
    display: flex;
    flex: 1;
    position: relative;
    overflow: hidden;
  }

  .webview-stack {
    position: relative;
    width: 100%;
    height: 100%;
  }

  webview {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    border: none;
    display: none;
  }

  webview.active {
    display: flex;
  }

  .new-tab-page {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--space-4);
    background: var(--bg);
  }

  .new-tab-page.hidden {
    display: none;
  }

  .brand {
    font-size: 42px;
    font-weight: var(--font-weight-semibold);
    color: var(--text-primary);
    letter-spacing: -1.5px;
  }

  .brand-accent {
    background: linear-gradient(135deg, var(--accent), #5AC8FA);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }
`;

export class WebviewContainer extends HTMLElement {
  private shadow: ShadowRoot;
  private stackEl!: HTMLElement;
  private newTabPage!: HTMLElement;
  private webviews: Map<string, HTMLElement> = new Map();
  private readyWebviews: Set<string> = new Set();
  private pendingNavigations: Map<string, string> = new Map();
  private unsubscribe: (() => void) | null = null;

  constructor() {
    super();
    this.shadow = this.attachShadow({ mode: 'open' });
  }

  connectedCallback(): void {
    const style = document.createElement('style');
    style.textContent = styles;
    this.shadow.appendChild(style);

    this.stackEl = document.createElement('div');
    this.stackEl.className = 'webview-stack';

    this.newTabPage = document.createElement('div');
    this.newTabPage.className = 'new-tab-page';
    this.newTabPage.innerHTML = `<span class="brand">Lu<span class="brand-accent">men</span></span>`;

    this.stackEl.appendChild(this.newTabPage);
    this.shadow.appendChild(this.stackEl);

    this.unsubscribe = tabStore.subscribe(() => this.sync());

    // Listen for direct navigation requests from the renderer
    document.addEventListener('lumen:navigate-webview', ((e: CustomEvent<{ tabId: string; url: string }>) => {
      this.navigateWebview(e.detail.tabId, e.detail.url);
    }) as EventListener);

    // Listen for go-back/forward/reload/stop
    document.addEventListener('lumen:webview-go-back', ((e: CustomEvent<{ tabId: string }>) => {
      this.goBack(e.detail.tabId);
    }) as EventListener);

    document.addEventListener('lumen:webview-go-forward', ((e: CustomEvent<{ tabId: string }>) => {
      this.goForward(e.detail.tabId);
    }) as EventListener);

    document.addEventListener('lumen:webview-reload', ((e: CustomEvent<{ tabId: string }>) => {
      this.reload(e.detail.tabId);
    }) as EventListener);

    document.addEventListener('lumen:webview-stop', ((e: CustomEvent<{ tabId: string }>) => {
      this.stop(e.detail.tabId);
    }) as EventListener);

    this.sync();
  }

  disconnectedCallback(): void {
    this.unsubscribe?.();
  }

  private sync(): void {
    const state = tabStore.getState();

    // Create webviews for new tabs
    for (const tab of state.tabs) {
      if (!this.webviews.has(tab.id)) {
        this.createWebview(tab);
      }
    }

    // Remove webviews for closed tabs
    for (const [id, el] of this.webviews) {
      if (!state.tabs.find((t) => t.id === id)) {
        el.remove();
        this.webviews.delete(id);
        this.readyWebviews.delete(id);
        this.pendingNavigations.delete(id);
      }
    }

    // Show/hide webviews based on active tab
    for (const [id, el] of this.webviews) {
      if (id === state.activeTabId) {
        el.classList.add('active');
      } else {
        el.classList.remove('active');
      }
    }

    // Show new tab page if active tab is about:blank or no tabs
    const activeTab = state.tabs.find((t) => t.id === state.activeTabId);
    if (!activeTab || activeTab.url === 'about:blank') {
      this.newTabPage.classList.remove('hidden');
      for (const el of this.webviews.values()) {
        el.classList.remove('active');
      }
    } else {
      this.newTabPage.classList.add('hidden');
    }
  }

  private createWebview(tab: Tab): void {
    const tabId = tab.id;
    const webview = document.createElement('webview');
    webview.setAttribute('partition', 'persist:lumen');
    webview.setAttribute('allowpopups', '');
    webview.setAttribute('webpreferences', 'contextIsolation=yes, nodeIntegration=no');

    // If the tab already has a real URL, set it as src so the webview initializes
    if (tab.url && tab.url !== 'about:blank') {
      webview.setAttribute('src', tab.url);
    }

    webview.addEventListener('dom-ready', () => {
      this.readyWebviews.add(tabId);

      // Flush any pending navigation
      const pendingUrl = this.pendingNavigations.get(tabId);
      if (pendingUrl) {
        this.pendingNavigations.delete(tabId);
        const wv = webview as unknown as Electron.WebviewTag;
        wv.loadURL(pendingUrl);
      }
    });

    webview.addEventListener('did-start-loading', () => {
      const state = tabStore.getState();
      const currentTab = state.tabs.find((t) => t.id === tabId);
      if (currentTab) {
        updateTab({ ...currentTab, isLoading: true });
      }
    });

    webview.addEventListener('did-stop-loading', () => {
      const wv = webview as unknown as Electron.WebviewTag;
      const currentUrl = wv.getURL();
      const title = wv.getTitle();
      const state = tabStore.getState();
      const currentTab = state.tabs.find((t) => t.id === tabId);
      if (currentTab) {
        updateTab({
          ...currentTab,
          url: currentUrl,
          title: title || currentTab.title,
          isLoading: false,
          canGoBack: wv.canGoBack(),
          canGoForward: wv.canGoForward(),
        });
      }
    });

    webview.addEventListener('page-title-updated', (e: Event) => {
      const evt = e as Event & { title: string };
      const state = tabStore.getState();
      const currentTab = state.tabs.find((t) => t.id === tabId);
      if (currentTab) {
        updateTab({ ...currentTab, title: evt.title || currentTab.title });
      }
    });

    webview.addEventListener('page-favicon-updated', (e: Event) => {
      const evt = e as Event & { favicons: string[] };
      const state = tabStore.getState();
      const currentTab = state.tabs.find((t) => t.id === tabId);
      if (currentTab && evt.favicons?.[0]) {
        updateTab({ ...currentTab, favicon: evt.favicons[0] });
      }
    });

    this.stackEl.appendChild(webview);
    this.webviews.set(tabId, webview);
  }

  private navigateWebview(tabId: string, url: string): void {
    if (!url || url === 'about:blank') return;

    const webview = this.webviews.get(tabId);

    if (!webview) {
      // No webview yet — create one with this URL by updating the tab
      // sync() will pick it up on next render
      return;
    }

    // If webview has no src yet, it never initialized. Set src to kick it off.
    if (!webview.getAttribute('src')) {
      webview.setAttribute('src', url);
      // Hide new tab page since we're navigating
      this.newTabPage.classList.add('hidden');
      webview.classList.add('active');
      return;
    }

    if (!this.readyWebviews.has(tabId)) {
      // Webview exists but isn't ready — queue navigation
      this.pendingNavigations.set(tabId, url);
      // Hide new tab page
      this.newTabPage.classList.add('hidden');
      webview.classList.add('active');
      return;
    }

    const wv = webview as unknown as Electron.WebviewTag;
    try {
      const currentUrl = wv.getURL();
      if (currentUrl !== url) {
        wv.loadURL(url);
      }
    } catch {
      // Fallback: set src attribute
      webview.setAttribute('src', url);
    }

    // Ensure visibility
    this.newTabPage.classList.add('hidden');
    webview.classList.add('active');
  }

  public findInPage(text: string): void {
    const state = tabStore.getState();
    const tabId = state.activeTabId ?? '';
    const webview = this.webviews.get(tabId);
    if (webview && this.readyWebviews.has(tabId)) {
      const wv = webview as unknown as Electron.WebviewTag;
      if (text) {
        wv.findInPage(text);
      } else {
        wv.stopFindInPage('clearSelection');
      }
    }
  }

  public stopFindInPage(): void {
    const state = tabStore.getState();
    const tabId = state.activeTabId ?? '';
    const webview = this.webviews.get(tabId);
    if (webview && this.readyWebviews.has(tabId)) {
      const wv = webview as unknown as Electron.WebviewTag;
      wv.stopFindInPage('clearSelection');
    }
  }

  private goBack(tabId: string): void {
    const webview = this.webviews.get(tabId);
    if (webview && this.readyWebviews.has(tabId)) {
      const wv = webview as unknown as Electron.WebviewTag;
      wv.goBack();
    }
  }

  private goForward(tabId: string): void {
    const webview = this.webviews.get(tabId);
    if (webview && this.readyWebviews.has(tabId)) {
      const wv = webview as unknown as Electron.WebviewTag;
      wv.goForward();
    }
  }

  private reload(tabId: string): void {
    const webview = this.webviews.get(tabId);
    if (webview && this.readyWebviews.has(tabId)) {
      const wv = webview as unknown as Electron.WebviewTag;
      wv.reload();
    }
  }

  private stop(tabId: string): void {
    const webview = this.webviews.get(tabId);
    if (webview && this.readyWebviews.has(tabId)) {
      const wv = webview as unknown as Electron.WebviewTag;
      wv.stop();
    }
  }
}

customElements.define('lumen-webview-container', WebviewContainer);
