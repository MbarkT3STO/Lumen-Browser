import { icons } from '../../../shared/icons/icons';

const styles = `
  :host {
    display: flex;
    align-items: center;
    height: 52px;
    background: var(--toolbar-bg);
    backdrop-filter: saturate(180%) blur(20px);
    -webkit-backdrop-filter: saturate(180%) blur(20px);
    border-bottom: 0.5px solid var(--border);
    -webkit-app-region: drag;
    position: relative;
    z-index: var(--z-titlebar);
    flex-shrink: 0;
    padding: 0 var(--space-3);
  }

  .traffic-light-spacer {
    width: 70px;
    flex-shrink: 0;
  }

  lumen-tab-strip {
    flex: 1;
    -webkit-app-region: no-drag;
    min-width: 0;
  }

  .window-controls {
    display: none;
    align-items: center;
    -webkit-app-region: no-drag;
    height: 100%;
    gap: 0;
  }

  .window-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 46px;
    height: 100%;
    color: var(--text-secondary);
    transition: background var(--duration-fast) var(--easing), color var(--duration-fast) var(--easing);
    border-radius: 0;
  }

  .window-btn:hover {
    background: var(--surface-hover);
    color: var(--text-primary);
  }

  .window-btn.close:hover {
    background: var(--danger);
    color: white;
  }

  .window-btn svg {
    width: 12px;
    height: 12px;
  }

  :host-context([data-platform="win32"]) .window-controls,
  :host-context([data-platform="linux"]) .window-controls {
    display: flex;
  }

  :host-context([data-platform="win32"]) .traffic-light-spacer,
  :host-context([data-platform="linux"]) .traffic-light-spacer {
    display: none;
  }
`;

export class Titlebar extends HTMLElement {
  private shadow: ShadowRoot;

  constructor() {
    super();
    this.shadow = this.attachShadow({ mode: 'open' });
  }

  connectedCallback(): void {
    const style = document.createElement('style');
    style.textContent = styles;
    this.shadow.appendChild(style);

    // Spacer for macOS traffic lights
    const spacer = document.createElement('div');
    spacer.className = 'traffic-light-spacer';

    const tabStrip = document.createElement('lumen-tab-strip');

    const controls = document.createElement('div');
    controls.className = 'window-controls';

    const minBtn = this.createButton('minimize', icons.minus, 'Minimize');
    const maxBtn = this.createButton('maximize', icons.maximize, 'Maximize');
    const closeBtn = this.createButton('close', icons.x, 'Close');
    closeBtn.classList.add('close');

    controls.appendChild(minBtn);
    controls.appendChild(maxBtn);
    controls.appendChild(closeBtn);

    this.shadow.appendChild(spacer);
    this.shadow.appendChild(tabStrip);
    this.shadow.appendChild(controls);

    document.documentElement.setAttribute('data-platform', window.lumen.platform || 'darwin');
  }

  private createButton(action: string, icon: string, label: string): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.className = 'window-btn';
    btn.innerHTML = icon;
    btn.setAttribute('aria-label', label);
    btn.addEventListener('click', () => {
      void window.lumen.invoke(`window:${action}` as 'window:minimize');
    });
    return btn;
  }
}

customElements.define('lumen-titlebar', Titlebar);
