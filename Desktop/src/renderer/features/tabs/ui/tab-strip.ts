import { icons } from '../../../shared/icons/icons';
import { tabStore, setActiveTab, removeTab, reorderTabs } from '../state/tab-store';
import type { Tab } from '../../../../domain/tab';

const styles = `
  :host {
    display: flex;
    align-items: center;
    gap: var(--space-1);
    padding: 0 var(--space-2);
    height: 100%;
    overflow-x: auto;
    overflow-y: hidden;
    scrollbar-width: none;
  }

  :host::-webkit-scrollbar {
    display: none;
  }

  .tab {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-1) var(--space-3);
    height: 30px;
    min-width: 0;
    max-width: 220px;
    border-radius: var(--radius-md);
    background: transparent;
    cursor: pointer;
    transition: background var(--duration-fast) var(--easing),
                opacity var(--duration-fast) var(--easing);
    position: relative;
    flex-shrink: 0;
  }

  .tab:hover {
    background: var(--surface-hover);
  }

  .tab.active {
    background: var(--surface-solid);
    box-shadow: var(--shadow-sm);
  }

  .tab-favicon {
    width: 14px;
    height: 14px;
    flex-shrink: 0;
    border-radius: 3px;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .tab-favicon img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    border-radius: 2px;
  }

  .tab-favicon svg {
    width: 12px;
    height: 12px;
    color: var(--text-tertiary);
  }

  .tab-title {
    font-size: var(--font-size-caption1);
    font-weight: var(--font-weight-regular);
    color: var(--text-secondary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    flex: 1;
    min-width: 0;
  }

  .tab.active .tab-title {
    color: var(--text-primary);
    font-weight: var(--font-weight-medium);
  }

  .tab-close {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 16px;
    height: 16px;
    border-radius: var(--radius-full);
    opacity: 0;
    transition: opacity var(--duration-fast) var(--easing),
                background var(--duration-fast) var(--easing);
    flex-shrink: 0;
    color: var(--text-tertiary);
  }

  .tab:hover .tab-close,
  .tab.active .tab-close {
    opacity: 1;
  }

  .tab-close:hover {
    background: var(--surface-active);
    color: var(--text-primary);
  }

  .tab-close svg {
    width: 10px;
    height: 10px;
  }

  .new-tab-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 26px;
    height: 26px;
    border-radius: var(--radius-md);
    color: var(--text-tertiary);
    flex-shrink: 0;
    transition: background var(--duration-fast) var(--easing),
                color var(--duration-fast) var(--easing);
  }

  .new-tab-btn:hover {
    background: var(--surface-hover);
    color: var(--text-primary);
  }

  .new-tab-btn svg {
    width: 13px;
    height: 13px;
  }

  .tab.dragging {
    opacity: 0.4;
  }

  .tab.drag-over::before {
    content: '';
    position: absolute;
    left: -2px;
    top: 6px;
    bottom: 6px;
    width: 2px;
    background: var(--accent);
    border-radius: 1px;
  }
`;

export class TabStrip extends HTMLElement {
  private shadow: ShadowRoot;
  private unsubscribe: (() => void) | null = null;
  private dragSourceIndex: number | null = null;

  constructor() {
    super();
    this.shadow = this.attachShadow({ mode: 'open' });
  }

  connectedCallback(): void {
    const style = document.createElement('style');
    style.textContent = styles;
    this.shadow.appendChild(style);

    this.unsubscribe = tabStore.subscribe(() => this.render());
    this.render();
  }

  disconnectedCallback(): void {
    this.unsubscribe?.();
  }

  private render(): void {
    const state = tabStore.getState();
    const existing = this.shadow.querySelectorAll('.tab, .new-tab-btn');
    existing.forEach((el) => el.remove());

    state.tabs.forEach((tab, index) => {
      const tabEl = this.createTabElement(tab, index);
      this.shadow.appendChild(tabEl);
    });

    const newTabBtn = document.createElement('button');
    newTabBtn.className = 'new-tab-btn';
    newTabBtn.innerHTML = icons.plus;
    newTabBtn.setAttribute('aria-label', 'New tab');
    newTabBtn.setAttribute('title', 'New tab (⌘T)');
    newTabBtn.addEventListener('click', () => {
      void window.lumen.invoke('tab:create', {});
    });
    this.shadow.appendChild(newTabBtn);
  }

  private createTabElement(tab: Tab, index: number): HTMLElement {
    const state = tabStore.getState();
    const el = document.createElement('div');
    el.className = `tab${tab.id === state.activeTabId ? ' active' : ''}`;
    el.setAttribute('role', 'tab');
    el.setAttribute('aria-selected', String(tab.id === state.activeTabId));
    el.setAttribute('draggable', 'true');
    el.setAttribute('data-index', String(index));

    const favicon = document.createElement('span');
    favicon.className = 'tab-favicon';
    if (tab.favicon) {
      favicon.innerHTML = `<img src="${tab.favicon}" alt="">`;
    } else {
      favicon.innerHTML = icons.globe;
    }

    const title = document.createElement('span');
    title.className = 'tab-title';
    title.textContent = tab.title || 'New Tab';

    const closeBtn = document.createElement('button');
    closeBtn.className = 'tab-close';
    closeBtn.innerHTML = icons.x;
    closeBtn.setAttribute('aria-label', `Close ${tab.title}`);
    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      void window.lumen.invoke('tab:close', tab.id);
      removeTab(tab.id);
    });

    el.appendChild(favicon);
    el.appendChild(title);
    el.appendChild(closeBtn);

    el.addEventListener('click', () => {
      setActiveTab(tab.id);
    });

    el.addEventListener('dragstart', (e) => {
      this.dragSourceIndex = index;
      el.classList.add('dragging');
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move';
      }
    });

    el.addEventListener('dragend', () => {
      el.classList.remove('dragging');
      this.dragSourceIndex = null;
    });

    el.addEventListener('dragover', (e) => {
      e.preventDefault();
      if (e.dataTransfer) {
        e.dataTransfer.dropEffect = 'move';
      }
      el.classList.add('drag-over');
    });

    el.addEventListener('dragleave', () => {
      el.classList.remove('drag-over');
    });

    el.addEventListener('drop', (e) => {
      e.preventDefault();
      el.classList.remove('drag-over');
      if (this.dragSourceIndex !== null && this.dragSourceIndex !== index) {
        reorderTabs(this.dragSourceIndex, index);
      }
    });

    return el;
  }
}

customElements.define('lumen-tab-strip', TabStrip);
