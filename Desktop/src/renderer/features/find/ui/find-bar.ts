import { icons } from '../../../shared/icons/icons';
import { debounce } from '../../../shared/utils/dom';

const styles = `
  :host {
    display: none;
    position: fixed;
    top: 104px;
    right: var(--space-4);
    z-index: var(--z-modal);
  }

  :host(.open) {
    display: flex;
  }

  .find-bar {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-2) var(--space-3);
    background: var(--surface-solid);
    border: 0.5px solid var(--border);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-lg);
  }

  .find-input {
    width: 200px;
    height: 26px;
    padding: 0 var(--space-2);
    background: var(--surface-hover);
    border: 0.5px solid var(--border);
    border-radius: var(--radius-md);
    font-size: var(--font-size-body);
    color: var(--text-primary);
  }

  .find-input::placeholder {
    color: var(--text-tertiary);
  }

  .find-input:focus {
    border-color: var(--accent);
    background: var(--surface-solid);
    box-shadow: 0 0 0 3px var(--accent-subtle);
  }

  .find-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    border-radius: var(--radius-full);
    color: var(--text-tertiary);
    transition: background var(--duration-fast) var(--easing),
                color var(--duration-fast) var(--easing);
  }

  .find-btn:hover {
    background: var(--surface-hover);
    color: var(--text-primary);
  }

  .find-btn svg {
    width: 12px;
    height: 12px;
  }
`;

export class FindBar extends HTMLElement {
  private shadow: ShadowRoot;
  private inputEl!: HTMLInputElement;

  constructor() {
    super();
    this.shadow = this.attachShadow({ mode: 'open' });
  }

  connectedCallback(): void {
    const style = document.createElement('style');
    style.textContent = styles;
    this.shadow.appendChild(style);

    const bar = document.createElement('div');
    bar.className = 'find-bar';

    this.inputEl = document.createElement('input');
    this.inputEl.className = 'find-input';
    this.inputEl.type = 'text';
    this.inputEl.placeholder = 'Find in page…';
    this.inputEl.setAttribute('aria-label', 'Find in page');

    const closeBtn = document.createElement('button');
    closeBtn.className = 'find-btn';
    closeBtn.innerHTML = icons.x;
    closeBtn.setAttribute('aria-label', 'Close');
    closeBtn.addEventListener('click', () => this.close());

    bar.appendChild(this.inputEl);
    bar.appendChild(closeBtn);
    this.shadow.appendChild(bar);

    const debouncedFind = debounce((text: string) => {
      const container = document.querySelector('lumen-webview-container') as HTMLElement & {
        findInPage: (text: string) => void;
      } | null;
      if (container) {
        container.findInPage(text);
      }
    }, 100);

    this.inputEl.addEventListener('input', () => {
      debouncedFind(this.inputEl.value);
    });

    this.inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.close();
      } else if (e.key === 'Enter') {
        debouncedFind(this.inputEl.value);
      }
    });

    document.addEventListener('lumen:open-find', () => this.open());
  }

  open(): void {
    this.classList.add('open');
    this.inputEl.focus();
    this.inputEl.select();
  }

  close(): void {
    this.classList.remove('open');
    this.inputEl.value = '';
    const container = document.querySelector('lumen-webview-container') as HTMLElement & {
      stopFindInPage: () => void;
    } | null;
    if (container) {
      container.stopFindInPage();
    }
  }
}

customElements.define('lumen-find-bar', FindBar);
