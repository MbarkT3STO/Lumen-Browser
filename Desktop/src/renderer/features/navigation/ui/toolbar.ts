import { icons } from '../../../shared/icons/icons';
import { tabStore } from '../../tabs/state/tab-store';

const styles = `
  :host {
    display: flex;
    align-items: center;
    height: 44px;
    padding: 0 var(--space-4);
    gap: var(--space-2);
    background: var(--toolbar-bg);
    backdrop-filter: saturate(180%) blur(20px);
    -webkit-backdrop-filter: saturate(180%) blur(20px);
    border-bottom: 0.5px solid var(--border);
    flex-shrink: 0;
    width: 100%;
  }

  .nav-group {
    display: flex;
    align-items: center;
    gap: var(--space-1);
  }

  .nav-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 30px;
    height: 30px;
    border-radius: var(--radius-md);
    color: var(--text-secondary);
    transition: background var(--duration-fast) var(--easing),
                color var(--duration-fast) var(--easing),
                transform var(--duration-fast) var(--easing);
  }

  .nav-btn:hover:not(:disabled) {
    background: var(--surface-hover);
    color: var(--text-primary);
  }

  .nav-btn:active:not(:disabled) {
    transform: scale(0.92);
    background: var(--surface-active);
  }

  .nav-btn:disabled {
    opacity: 0.3;
    cursor: default;
  }

  .nav-btn svg {
    width: 15px;
    height: 15px;
  }

  lumen-omnibox {
    flex: 1;
    display: flex;
    min-width: 0;
  }

  .action-group {
    display: flex;
    align-items: center;
    gap: var(--space-1);
  }
`;

export class Toolbar extends HTMLElement {
  private shadow: ShadowRoot;
  private backBtn!: HTMLButtonElement;
  private forwardBtn!: HTMLButtonElement;
  private unsubscribe: (() => void) | null = null;

  constructor() {
    super();
    this.shadow = this.attachShadow({ mode: 'open' });
  }

  connectedCallback(): void {
    const style = document.createElement('style');
    style.textContent = styles;
    this.shadow.appendChild(style);

    // Navigation group
    const navGroup = document.createElement('div');
    navGroup.className = 'nav-group';

    this.backBtn = this.createNavButton(icons.arrowLeft, 'Back', () => {
      const state = tabStore.getState();
      if (state.activeTabId) {
        document.dispatchEvent(
          new CustomEvent('lumen:webview-go-back', { detail: { tabId: state.activeTabId } }),
        );
      }
    });

    this.forwardBtn = this.createNavButton(icons.arrowRight, 'Forward', () => {
      const state = tabStore.getState();
      if (state.activeTabId) {
        document.dispatchEvent(
          new CustomEvent('lumen:webview-go-forward', { detail: { tabId: state.activeTabId } }),
        );
      }
    });

    navGroup.appendChild(this.backBtn);
    navGroup.appendChild(this.forwardBtn);

    // Omnibox
    const omnibox = document.createElement('lumen-omnibox');

    // Action group
    const actionGroup = document.createElement('div');
    actionGroup.className = 'action-group';

    const reloadBtn = this.createNavButton(icons.refresh, 'Reload', () => {
      const state = tabStore.getState();
      if (state.activeTabId) {
        document.dispatchEvent(
          new CustomEvent('lumen:webview-reload', { detail: { tabId: state.activeTabId } }),
        );
      }
    });

    const bookmarkBtn = this.createNavButton(icons.star, 'Bookmark', () => {
      const state = tabStore.getState();
      const activeTab = state.tabs.find((t) => t.id === state.activeTabId);
      if (activeTab && activeTab.url !== 'about:blank') {
        void window.lumen.invoke('bookmark:add', {
          url: activeTab.url,
          title: activeTab.title,
        });
      }
    });

    const sidebarBtn = this.createNavButton(icons.panelLeft, 'Sidebar', () => {
      document.dispatchEvent(new CustomEvent('lumen:toggle-sidebar'));
    });

    actionGroup.appendChild(reloadBtn);
    actionGroup.appendChild(bookmarkBtn);
    actionGroup.appendChild(sidebarBtn);

    this.shadow.appendChild(navGroup);
    this.shadow.appendChild(omnibox);
    this.shadow.appendChild(actionGroup);

    this.unsubscribe = tabStore.subscribe(() => this.updateNavState());
    this.updateNavState();
  }

  disconnectedCallback(): void {
    this.unsubscribe?.();
  }

  private createNavButton(icon: string, label: string, handler: () => void): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.className = 'nav-btn';
    btn.innerHTML = icon;
    btn.setAttribute('aria-label', label);
    btn.setAttribute('title', label);
    btn.addEventListener('click', handler);
    return btn;
  }

  private updateNavState(): void {
    const state = tabStore.getState();
    const activeTab = state.tabs.find((t) => t.id === state.activeTabId);
    this.backBtn.disabled = !activeTab?.canGoBack;
    this.forwardBtn.disabled = !activeTab?.canGoForward;
  }
}

customElements.define('lumen-toolbar', Toolbar);
