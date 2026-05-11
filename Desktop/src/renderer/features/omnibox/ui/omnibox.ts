import { icons } from '../../../shared/icons/icons';
import { debounce } from '../../../shared/utils/dom';
import { omniboxStore } from '../state/omnibox-store';
import { resolveInput } from '../logic/url-detection';
import { tabStore, updateTab } from '../../tabs/state/tab-store';
import { SEARCH_ENGINE_URLS } from '../../../../domain/settings';
import type { HistoryEntry } from '../../../../domain/history';

const styles = `
  :host {
    display: flex;
    align-items: center;
    position: relative;
    flex: 1;
    min-width: 0;
  }

  .omnibox-wrapper {
    display: flex;
    align-items: center;
    width: 100%;
    height: 32px;
    padding: 0 var(--space-3);
    background: var(--surface-solid);
    border: 0.5px solid var(--border);
    border-radius: var(--radius-lg);
    gap: var(--space-2);
    box-shadow: var(--shadow-xs);
    transition: border-color var(--duration-fast) var(--easing),
                box-shadow var(--duration-fast) var(--easing);
  }

  .omnibox-wrapper:focus-within {
    border-color: var(--accent);
    box-shadow: 0 0 0 3px var(--accent-subtle);
  }

  .omnibox-icon {
    display: flex;
    align-items: center;
    color: var(--text-tertiary);
    flex-shrink: 0;
  }

  .omnibox-icon svg {
    width: 13px;
    height: 13px;
  }

  .omnibox-input {
    flex: 1;
    height: 100%;
    font-family: var(--font-sans);
    font-size: var(--font-size-body);
    color: var(--text-primary);
    min-width: 0;
    text-align: center;
  }

  .omnibox-input:focus {
    text-align: left;
  }

  .omnibox-input::placeholder {
    color: var(--text-tertiary);
  }

  .suggestions {
    position: absolute;
    top: calc(100% + var(--space-2));
    left: 0;
    right: 0;
    background: var(--surface-solid);
    border: 0.5px solid var(--border);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-lg);
    z-index: var(--z-dropdown);
    max-height: 360px;
    overflow-y: auto;
    display: none;
    padding: var(--space-1);
  }

  .suggestions.open {
    display: block;
  }

  .suggestion-item {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-2) var(--space-3);
    border-radius: var(--radius-md);
    cursor: pointer;
    transition: background var(--duration-fast) var(--easing);
  }

  .suggestion-item:hover,
  .suggestion-item.selected {
    background: var(--surface-hover);
  }

  .suggestion-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    border-radius: var(--radius-md);
    background: var(--surface-hover);
    color: var(--text-tertiary);
    flex-shrink: 0;
  }

  .suggestion-icon svg {
    width: 13px;
    height: 13px;
  }

  .suggestion-text {
    display: flex;
    flex-direction: column;
    min-width: 0;
    flex: 1;
    gap: 1px;
  }

  .suggestion-title {
    font-size: var(--font-size-body);
    font-weight: var(--font-weight-medium);
    color: var(--text-primary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .suggestion-url {
    font-size: var(--font-size-caption2);
    color: var(--text-tertiary);
    font-family: var(--font-mono);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
`;

export class Omnibox extends HTMLElement {
  private shadow: ShadowRoot;
  private inputEl!: HTMLInputElement;
  private suggestionsEl!: HTMLElement;
  private unsubscribeOmnibox: (() => void) | null = null;
  private unsubscribeTabs: (() => void) | null = null;

  constructor() {
    super();
    this.shadow = this.attachShadow({ mode: 'open' });
  }

  connectedCallback(): void {
    const style = document.createElement('style');
    style.textContent = styles;
    this.shadow.appendChild(style);

    const wrapper = document.createElement('div');
    wrapper.className = 'omnibox-wrapper';

    const icon = document.createElement('span');
    icon.className = 'omnibox-icon';
    icon.innerHTML = icons.lock;

    this.inputEl = document.createElement('input');
    this.inputEl.className = 'omnibox-input';
    this.inputEl.type = 'text';
    this.inputEl.placeholder = 'Search or enter website';
    this.inputEl.setAttribute('aria-label', 'Address and search bar');
    this.inputEl.setAttribute('aria-autocomplete', 'list');
    this.inputEl.setAttribute('role', 'combobox');

    wrapper.appendChild(icon);
    wrapper.appendChild(this.inputEl);

    this.suggestionsEl = document.createElement('div');
    this.suggestionsEl.className = 'suggestions';
    this.suggestionsEl.setAttribute('role', 'listbox');

    this.shadow.appendChild(wrapper);
    this.shadow.appendChild(this.suggestionsEl);

    this.setupEvents();

    this.unsubscribeTabs = tabStore.subscribe(() => this.syncUrlFromActiveTab());
    this.unsubscribeOmnibox = omniboxStore.subscribe(() => this.renderSuggestions());
  }

  disconnectedCallback(): void {
    this.unsubscribeOmnibox?.();
    this.unsubscribeTabs?.();
  }

  private setupEvents(): void {
    const debouncedSearch = debounce((query: string) => {
      if (query.length < 2) {
        omniboxStore.setState({ suggestions: [], isOpen: false });
        return;
      }
      void window.lumen.invoke('history:search', { query, limit: 8 }).then((result) => {
        if (result.ok) {
          omniboxStore.setState({
            suggestions: result.value,
            isOpen: result.value.length > 0,
            selectedIndex: -1,
          });
        }
      });
    }, 80);

    this.inputEl.addEventListener('input', () => {
      const value = this.inputEl.value;
      omniboxStore.setState({ value });
      debouncedSearch(value);
    });

    this.inputEl.addEventListener('focus', () => {
      this.inputEl.select();
      const state = omniboxStore.getState();
      if (state.suggestions.length > 0) {
        omniboxStore.setState({ isOpen: true });
      }
    });

    this.inputEl.addEventListener('blur', () => {
      setTimeout(() => {
        omniboxStore.setState({ isOpen: false });
      }, 150);
    });

    this.inputEl.addEventListener('keydown', (e) => {
      const state = omniboxStore.getState();

      if (e.key === 'Enter') {
        e.preventDefault();
        const selected = state.selectedIndex >= 0 ? state.suggestions[state.selectedIndex] : undefined;
        if (selected) {
          this.navigateTo(selected.url);
        } else {
          this.navigateFromInput();
        }
        omniboxStore.setState({ isOpen: false });
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        const next = Math.min(state.selectedIndex + 1, state.suggestions.length - 1);
        omniboxStore.setState({ selectedIndex: next });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        const prev = Math.max(state.selectedIndex - 1, -1);
        omniboxStore.setState({ selectedIndex: prev });
      } else if (e.key === 'Escape') {
        omniboxStore.setState({ isOpen: false });
        this.inputEl.blur();
      }
    });
  }

  private navigateFromInput(): void {
    const value = this.inputEl.value.trim();
    if (!value) return;
    const searchUrl = SEARCH_ENGINE_URLS['duckduckgo'];
    const url = resolveInput(value, searchUrl);
    this.navigateTo(url);
  }

  private navigateTo(url: string): void {
    const state = tabStore.getState();
    if (state.activeTabId) {
      document.dispatchEvent(
        new CustomEvent('lumen:navigate-webview', {
          detail: { tabId: state.activeTabId, url },
        }),
      );
      const tab = state.tabs.find((t) => t.id === state.activeTabId);
      if (tab) {
        updateTab({ ...tab, url, isLoading: true });
      }
      void window.lumen.invoke('tab:navigate', state.activeTabId, url);
    }
    this.inputEl.blur();
  }

  private syncUrlFromActiveTab(): void {
    if (this.shadow.activeElement === this.inputEl) return;
    const state = tabStore.getState();
    const activeTab = state.tabs.find((t) => t.id === state.activeTabId);
    if (activeTab && activeTab.url !== 'about:blank') {
      this.inputEl.value = activeTab.url;
    } else {
      this.inputEl.value = '';
    }
  }

  private renderSuggestions(): void {
    const state = omniboxStore.getState();
    this.suggestionsEl.innerHTML = '';

    if (state.isOpen) {
      this.suggestionsEl.classList.add('open');
    } else {
      this.suggestionsEl.classList.remove('open');
      return;
    }

    state.suggestions.forEach((entry: HistoryEntry, index: number) => {
      const item = document.createElement('div');
      item.className = `suggestion-item${index === state.selectedIndex ? ' selected' : ''}`;
      item.setAttribute('role', 'option');
      item.setAttribute('aria-selected', String(index === state.selectedIndex));

      item.innerHTML = `
        <span class="suggestion-icon">${icons.clock}</span>
        <div class="suggestion-text">
          <span class="suggestion-title">${this.escapeHtml(entry.title || entry.url)}</span>
          <span class="suggestion-url">${this.escapeHtml(entry.url)}</span>
        </div>
      `;

      item.addEventListener('click', () => {
        this.navigateTo(entry.url);
        omniboxStore.setState({ isOpen: false });
      });

      this.suggestionsEl.appendChild(item);
    });
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  public focus(): void {
    this.inputEl.focus();
    this.inputEl.select();
  }
}

customElements.define('lumen-omnibox', Omnibox);
