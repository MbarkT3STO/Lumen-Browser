import { icons } from '../../../shared/icons/icons';
import type { Settings, ThemeMode } from '../../../../domain/settings';

const styles = `
  :host {
    display: none;
    position: fixed;
    inset: 0;
    z-index: var(--z-modal);
    align-items: center;
    justify-content: center;
    background: rgba(0, 0, 0, 0.3);
    backdrop-filter: blur(4px);
    -webkit-backdrop-filter: blur(4px);
  }

  :host(.open) {
    display: flex;
  }

  .settings-dialog {
    width: 440px;
    max-height: 75vh;
    background: var(--surface-solid);
    border: 0.5px solid var(--border);
    border-radius: var(--radius-xl);
    box-shadow: var(--shadow-lg);
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }

  .settings-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: var(--space-5) var(--space-6);
    border-bottom: 0.5px solid var(--separator);
  }

  .settings-title {
    font-size: var(--font-size-headline);
    font-weight: var(--font-weight-semibold);
    color: var(--text-primary);
    letter-spacing: -0.3px;
  }

  .close-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 26px;
    height: 26px;
    border-radius: var(--radius-full);
    color: var(--text-tertiary);
    background: var(--surface-hover);
    transition: background var(--duration-fast) var(--easing);
  }

  .close-btn:hover {
    background: var(--surface-active);
    color: var(--text-primary);
  }

  .close-btn svg {
    width: 11px;
    height: 11px;
  }

  .settings-body {
    padding: var(--space-5) var(--space-6);
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: var(--space-6);
  }

  .setting-group {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .setting-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-4);
  }

  .setting-label {
    font-size: var(--font-size-body);
    font-weight: var(--font-weight-medium);
    color: var(--text-primary);
  }

  .setting-description {
    font-size: var(--font-size-caption1);
    color: var(--text-tertiary);
  }

  .setting-select {
    padding: var(--space-2) var(--space-3);
    padding-right: 28px;
    background: var(--surface-solid);
    border: 0.5px solid var(--border);
    border-radius: var(--radius-md);
    font-size: var(--font-size-body);
    color: var(--text-primary);
    cursor: pointer;
    appearance: none;
    background-image: url("data:image/svg+xml,%3Csvg width='10' height='10' viewBox='0 0 24 24' fill='none' stroke='%23999' stroke-width='2.5'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
    background-repeat: no-repeat;
    background-position: right 8px center;
    min-width: 140px;
  }

  .setting-select:focus {
    border-color: var(--accent);
    outline: none;
    box-shadow: 0 0 0 3px var(--accent-subtle);
  }

  .setting-input {
    padding: var(--space-2) var(--space-3);
    background: var(--surface-solid);
    border: 0.5px solid var(--border);
    border-radius: var(--radius-md);
    font-size: var(--font-size-body);
    color: var(--text-primary);
    flex: 1;
    min-width: 0;
  }

  .setting-input:focus {
    border-color: var(--accent);
    outline: none;
    box-shadow: 0 0 0 3px var(--accent-subtle);
  }

  .toggle-switch {
    position: relative;
    width: 38px;
    height: 22px;
    background: var(--border-strong);
    border-radius: 11px;
    cursor: pointer;
    transition: background var(--duration-fast) var(--easing);
    flex-shrink: 0;
  }

  .toggle-switch.active {
    background: var(--accent);
  }

  .toggle-switch::after {
    content: '';
    position: absolute;
    top: 2px;
    left: 2px;
    width: 18px;
    height: 18px;
    background: white;
    border-radius: 50%;
    box-shadow: var(--shadow-sm);
    transition: transform var(--duration-fast) var(--easing);
  }

  .toggle-switch.active::after {
    transform: translateX(16px);
  }

  .divider {
    height: 0.5px;
    background: var(--separator);
    margin: 0 calc(-1 * var(--space-6));
  }

  .danger-btn {
    padding: var(--space-2) var(--space-4);
    background: transparent;
    border: 0.5px solid var(--danger);
    border-radius: var(--radius-md);
    font-size: var(--font-size-body);
    font-weight: var(--font-weight-medium);
    color: var(--danger);
    cursor: pointer;
    transition: background var(--duration-fast) var(--easing);
    align-self: flex-start;
  }

  .danger-btn:hover {
    background: var(--danger-subtle);
  }
`;

export class SettingsPanel extends HTMLElement {
  private shadow: ShadowRoot;
  private settings: Settings | null = null;

  constructor() {
    super();
    this.shadow = this.attachShadow({ mode: 'open' });
  }

  connectedCallback(): void {
    const style = document.createElement('style');
    style.textContent = styles;
    this.shadow.appendChild(style);

    document.addEventListener('lumen:open-settings', () => void this.open());
  }

  async open(): Promise<void> {
    const result = await window.lumen.invoke('settings:get');
    if (result.ok) {
      this.settings = result.value;
    }
    this.render();
    this.classList.add('open');
  }

  close(): void {
    this.classList.remove('open');
  }

  private render(): void {
    const existingDialog = this.shadow.querySelector('.settings-dialog');
    if (existingDialog) existingDialog.remove();

    if (!this.settings) return;

    const dialog = document.createElement('div');
    dialog.className = 'settings-dialog';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-label', 'Settings');

    // Header
    const header = document.createElement('div');
    header.className = 'settings-header';
    const title = document.createElement('span');
    title.className = 'settings-title';
    title.textContent = 'Settings';
    const closeBtn = document.createElement('button');
    closeBtn.className = 'close-btn';
    closeBtn.innerHTML = icons.x;
    closeBtn.setAttribute('aria-label', 'Close');
    closeBtn.addEventListener('click', () => this.close());
    header.appendChild(title);
    header.appendChild(closeBtn);

    // Body
    const body = document.createElement('div');
    body.className = 'settings-body';

    body.appendChild(this.createSelectRow('Appearance', 'theme', this.settings.theme, [
      { value: 'system', label: 'System' },
      { value: 'light', label: 'Light' },
      { value: 'dark', label: 'Dark' },
    ]));

    body.appendChild(this.createSelectRow('Search Engine', 'searchEngine', this.settings.searchEngine, [
      { value: 'duckduckgo', label: 'DuckDuckGo' },
      { value: 'google', label: 'Google' },
      { value: 'bing', label: 'Bing' },
      { value: 'startpage', label: 'Startpage' },
    ]));

    body.appendChild(this.createInputRow('Homepage', 'homepage', this.settings.homepage));

    const divider = document.createElement('div');
    divider.className = 'divider';
    body.appendChild(divider);

    body.appendChild(this.createToggleRow('Restore Previous Session', 'restoreSession', this.settings.restoreSession));

    const divider2 = document.createElement('div');
    divider2.className = 'divider';
    body.appendChild(divider2);

    const clearGroup = document.createElement('div');
    clearGroup.className = 'setting-group';
    const clearBtn = document.createElement('button');
    clearBtn.className = 'danger-btn';
    clearBtn.textContent = 'Clear Browsing Data…';
    clearBtn.addEventListener('click', () => {
      void window.lumen.invoke('settings:clear-data');
    });
    clearGroup.appendChild(clearBtn);
    body.appendChild(clearGroup);

    dialog.appendChild(header);
    dialog.appendChild(body);
    this.shadow.appendChild(dialog);

    this.addEventListener('click', (e) => {
      if (e.target === this) this.close();
    });
  }

  private createSelectRow(
    label: string,
    key: string,
    value: string,
    options: Array<{ value: string; label: string }>,
  ): HTMLElement {
    const row = document.createElement('div');
    row.className = 'setting-row';

    const labelEl = document.createElement('span');
    labelEl.className = 'setting-label';
    labelEl.textContent = label;

    const select = document.createElement('select');
    select.className = 'setting-select';
    for (const opt of options) {
      const option = document.createElement('option');
      option.value = opt.value;
      option.textContent = opt.label;
      option.selected = opt.value === value;
      select.appendChild(option);
    }

    select.addEventListener('change', () => {
      void window.lumen.invoke('settings:update', { [key]: select.value } as Partial<Settings>);
      if (key === 'theme') {
        this.applyTheme(select.value as ThemeMode);
      }
    });

    row.appendChild(labelEl);
    row.appendChild(select);
    return row;
  }

  private createInputRow(label: string, key: string, value: string): HTMLElement {
    const row = document.createElement('div');
    row.className = 'setting-row';

    const labelEl = document.createElement('span');
    labelEl.className = 'setting-label';
    labelEl.textContent = label;

    const input = document.createElement('input');
    input.className = 'setting-input';
    input.type = 'text';
    input.value = value;

    input.addEventListener('change', () => {
      void window.lumen.invoke('settings:update', { [key]: input.value } as Partial<Settings>);
    });

    row.appendChild(labelEl);
    row.appendChild(input);
    return row;
  }

  private createToggleRow(label: string, key: string, value: boolean): HTMLElement {
    const row = document.createElement('div');
    row.className = 'setting-row';

    const labelEl = document.createElement('span');
    labelEl.className = 'setting-label';
    labelEl.textContent = label;

    const toggle = document.createElement('div');
    toggle.className = `toggle-switch${value ? ' active' : ''}`;
    toggle.setAttribute('role', 'switch');
    toggle.setAttribute('aria-checked', String(value));
    toggle.setAttribute('tabindex', '0');

    toggle.addEventListener('click', () => {
      const newValue = !toggle.classList.contains('active');
      toggle.classList.toggle('active');
      toggle.setAttribute('aria-checked', String(newValue));
      void window.lumen.invoke('settings:update', { [key]: newValue } as Partial<Settings>);
    });

    toggle.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggle.click();
      }
    });

    row.appendChild(labelEl);
    row.appendChild(toggle);
    return row;
  }

  private applyTheme(theme: ThemeMode): void {
    if (theme === 'system') {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      document.documentElement.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
    } else {
      document.documentElement.setAttribute('data-theme', theme);
    }
  }
}

customElements.define('lumen-settings-panel', SettingsPanel);
