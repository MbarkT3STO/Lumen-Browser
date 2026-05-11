import { icons } from '../../../shared/icons/icons';

const styles = `
  :host {
    display: block;
    position: absolute;
    top: 0;
    left: 0;
    bottom: 0;
    width: 300px;
    background: var(--sidebar-bg);
    backdrop-filter: saturate(180%) blur(20px);
    -webkit-backdrop-filter: saturate(180%) blur(20px);
    border-right: 0.5px solid var(--border);
    z-index: var(--z-sidebar);
    transform: translateX(-100%);
    transition: transform var(--duration-normal) var(--easing);
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }

  :host(.open) {
    transform: translateX(0);
  }

  .sidebar-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: var(--space-4);
    flex-shrink: 0;
  }

  .sidebar-title {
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
    transition: background var(--duration-fast) var(--easing),
                color var(--duration-fast) var(--easing);
  }

  .close-btn:hover {
    background: var(--surface-active);
    color: var(--text-primary);
  }

  .close-btn svg {
    width: 11px;
    height: 11px;
  }

  .sidebar-nav {
    display: flex;
    gap: var(--space-1);
    padding: 0 var(--space-3) var(--space-3);
    flex-shrink: 0;
  }

  .sidebar-nav-btn {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-2) var(--space-3);
    border-radius: var(--radius-md);
    font-size: var(--font-size-caption1);
    font-weight: var(--font-weight-medium);
    color: var(--text-secondary);
    transition: background var(--duration-fast) var(--easing),
                color var(--duration-fast) var(--easing);
    flex: 1;
    justify-content: center;
  }

  .sidebar-nav-btn:hover {
    background: var(--surface-hover);
  }

  .sidebar-nav-btn.active {
    background: var(--surface-solid);
    color: var(--text-primary);
    box-shadow: var(--shadow-sm);
  }

  .sidebar-nav-btn svg {
    width: 13px;
    height: 13px;
  }

  .sidebar-content {
    flex: 1;
    overflow-y: auto;
    padding: 0 var(--space-3) var(--space-3);
  }

  .list-item {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-2) var(--space-3);
    border-radius: var(--radius-md);
    cursor: pointer;
    transition: background var(--duration-fast) var(--easing);
  }

  .list-item:hover {
    background: var(--surface-hover);
  }

  .list-item-icon {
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

  .list-item-icon svg {
    width: 13px;
    height: 13px;
  }

  .list-item-text {
    flex: 1;
    min-width: 0;
  }

  .list-item-title {
    font-size: var(--font-size-body);
    font-weight: var(--font-weight-regular);
    color: var(--text-primary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .list-item-subtitle {
    font-size: var(--font-size-caption2);
    color: var(--text-tertiary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    margin-top: 1px;
  }

  .list-item-action {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 22px;
    height: 22px;
    border-radius: var(--radius-full);
    color: var(--text-tertiary);
    opacity: 0;
    transition: opacity var(--duration-fast) var(--easing),
                background var(--duration-fast) var(--easing);
    flex-shrink: 0;
  }

  .list-item:hover .list-item-action {
    opacity: 1;
  }

  .list-item-action:hover {
    background: var(--danger-subtle);
    color: var(--danger);
  }

  .list-item-action svg {
    width: 11px;
    height: 11px;
  }

  .empty-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: var(--space-9) var(--space-4);
    color: var(--text-tertiary);
    font-size: var(--font-size-body);
    text-align: center;
    gap: var(--space-3);
  }

  .empty-state svg {
    width: 36px;
    height: 36px;
    opacity: 0.4;
  }

  .date-group {
    font-size: var(--font-size-caption2);
    color: var(--text-tertiary);
    font-weight: var(--font-weight-semibold);
    padding: var(--space-3) var(--space-3) var(--space-1);
    text-transform: uppercase;
    letter-spacing: 0.3px;
  }

  .search-input {
    width: 100%;
    padding: var(--space-2) var(--space-3);
    background: var(--surface-solid);
    border: 0.5px solid var(--border);
    border-radius: var(--radius-md);
    font-size: var(--font-size-body);
    color: var(--text-primary);
    margin-bottom: var(--space-3);
  }

  .search-input::placeholder {
    color: var(--text-tertiary);
  }

  .clear-btn {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-2) var(--space-3);
    border-radius: var(--radius-md);
    font-size: var(--font-size-caption1);
    color: var(--danger);
    margin-bottom: var(--space-2);
    transition: background var(--duration-fast) var(--easing);
  }

  .clear-btn:hover {
    background: var(--danger-subtle);
  }

  .clear-btn svg {
    width: 12px;
    height: 12px;
  }

  .download-progress {
    width: 100%;
    height: 3px;
    background: var(--border);
    border-radius: 2px;
    margin-top: var(--space-1);
    overflow: hidden;
  }

  .download-progress-bar {
    height: 100%;
    background: var(--accent);
    border-radius: 2px;
    transition: width var(--duration-fast) linear;
  }
`;

type SidebarPanel = 'history' | 'bookmarks' | 'downloads';

export class Sidebar extends HTMLElement {
  private shadow: ShadowRoot;
  private activePanel: SidebarPanel = 'history';
  private contentEl!: HTMLElement;
  private titleEl!: HTMLElement;

  constructor() {
    super();
    this.shadow = this.attachShadow({ mode: 'open' });
  }

  connectedCallback(): void {
    const style = document.createElement('style');
    style.textContent = styles;
    this.shadow.appendChild(style);

    this.render();

    document.addEventListener('lumen:toggle-sidebar', () => {
      this.classList.toggle('open');
    });

    document.addEventListener('lumen:open-sidebar', ((e: CustomEvent<{ panel: SidebarPanel }>) => {
      this.activePanel = e.detail.panel;
      this.classList.add('open');
      this.updateActiveNav();
      this.renderContent();
    }) as EventListener);
  }

  private render(): void {
    // Header
    const header = document.createElement('div');
    header.className = 'sidebar-header';

    this.titleEl = document.createElement('span');
    this.titleEl.className = 'sidebar-title';
    this.titleEl.textContent = 'History';

    const closeBtn = document.createElement('button');
    closeBtn.className = 'close-btn';
    closeBtn.innerHTML = icons.x;
    closeBtn.setAttribute('aria-label', 'Close sidebar');
    closeBtn.addEventListener('click', () => {
      this.classList.remove('open');
    });

    header.appendChild(this.titleEl);
    header.appendChild(closeBtn);

    // Navigation
    const nav = document.createElement('div');
    nav.className = 'sidebar-nav';

    const panels: Array<{ id: SidebarPanel; icon: string; label: string }> = [
      { id: 'history', icon: icons.clock, label: 'History' },
      { id: 'bookmarks', icon: icons.star, label: 'Bookmarks' },
      { id: 'downloads', icon: icons.download, label: 'Downloads' },
    ];

    for (const panel of panels) {
      const btn = document.createElement('button');
      btn.className = `sidebar-nav-btn${this.activePanel === panel.id ? ' active' : ''}`;
      btn.innerHTML = `${panel.icon}`;
      btn.setAttribute('aria-label', panel.label);
      btn.setAttribute('data-panel', panel.id);
      btn.addEventListener('click', () => {
        this.activePanel = panel.id;
        this.titleEl.textContent = panel.label;
        this.updateActiveNav();
        this.renderContent();
      });
      nav.appendChild(btn);
    }

    // Content
    this.contentEl = document.createElement('div');
    this.contentEl.className = 'sidebar-content';

    this.shadow.appendChild(header);
    this.shadow.appendChild(nav);
    this.shadow.appendChild(this.contentEl);

    this.renderContent();
  }

  private updateActiveNav(): void {
    this.shadow.querySelectorAll('.sidebar-nav-btn').forEach((btn) => {
      const panel = btn.getAttribute('data-panel');
      btn.classList.toggle('active', panel === this.activePanel);
    });
    const labels: Record<SidebarPanel, string> = {
      history: 'History',
      bookmarks: 'Bookmarks',
      downloads: 'Downloads',
    };
    this.titleEl.textContent = labels[this.activePanel];
  }

  private renderContent(): void {
    this.contentEl.innerHTML = '';
    switch (this.activePanel) {
      case 'history':
        this.renderHistory();
        break;
      case 'bookmarks':
        this.renderBookmarks();
        break;
      case 'downloads':
        this.renderDownloads();
        break;
    }
  }

  private renderHistory(): void {
    const searchInput = document.createElement('input');
    searchInput.className = 'search-input';
    searchInput.placeholder = 'Search history...';
    searchInput.setAttribute('aria-label', 'Search history');
    this.contentEl.appendChild(searchInput);

    const clearBtn = document.createElement('button');
    clearBtn.className = 'clear-btn';
    clearBtn.innerHTML = `${icons.trash}<span>Clear All</span>`;
    clearBtn.addEventListener('click', () => {
      void window.lumen.invoke('history:clear').then(() => this.renderContent());
    });
    this.contentEl.appendChild(clearBtn);

    const listEl = document.createElement('div');
    this.contentEl.appendChild(listEl);

    const loadHistory = (query = ''): void => {
      const promise = query
        ? window.lumen.invoke('history:search', { query, limit: 50 })
        : window.lumen.invoke('history:get-all', 50, 0);

      void promise.then((result) => {
        listEl.innerHTML = '';
        if (!result.ok || result.value.length === 0) {
          listEl.innerHTML = `<div class="empty-state">${icons.clock}<span>No history yet</span></div>`;
          return;
        }

        let lastDate = '';
        for (const entry of result.value) {
          const date = new Date(entry.visitedAt).toLocaleDateString(undefined, {
            weekday: 'long',
            month: 'short',
            day: 'numeric',
          });
          if (date !== lastDate) {
            lastDate = date;
            const group = document.createElement('div');
            group.className = 'date-group';
            group.textContent = date;
            listEl.appendChild(group);
          }

          const item = this.createListItem(
            entry.title || entry.url,
            entry.url,
            icons.globe,
            () => {
              document.dispatchEvent(
                new CustomEvent('lumen:navigate', { detail: { url: entry.url } }),
              );
            },
          );
          listEl.appendChild(item);
        }
      });
    };

    loadHistory();

    let debounceTimer: ReturnType<typeof setTimeout> | null = null;
    searchInput.addEventListener('input', () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        loadHistory(searchInput.value);
      }, 150);
    });
  }

  private renderBookmarks(): void {
    const listEl = document.createElement('div');
    this.contentEl.appendChild(listEl);

    void window.lumen.invoke('bookmark:get-all').then((result) => {
      if (!result.ok || result.value.length === 0) {
        listEl.innerHTML = `<div class="empty-state">${icons.star}<span>No bookmarks yet</span></div>`;
        return;
      }

      for (const bookmark of result.value) {
        const item = this.createListItem(
          bookmark.title,
          bookmark.url,
          icons.star,
          () => {
            document.dispatchEvent(
              new CustomEvent('lumen:navigate', { detail: { url: bookmark.url } }),
            );
          },
          () => {
            void window.lumen.invoke('bookmark:remove', bookmark.id).then(() => {
              this.renderContent();
            });
          },
        );
        listEl.appendChild(item);
      }
    });
  }

  private renderDownloads(): void {
    const listEl = document.createElement('div');
    this.contentEl.appendChild(listEl);

    void window.lumen.invoke('download:get-all').then((result) => {
      if (!result.ok || result.value.length === 0) {
        listEl.innerHTML = `<div class="empty-state">${icons.download}<span>No downloads</span></div>`;
        return;
      }

      for (const dl of result.value) {
        const progress =
          dl.totalBytes > 0 ? Math.round((dl.receivedBytes / dl.totalBytes) * 100) : 0;
        const status = dl.state === 'completed' ? 'Done' : dl.state === 'progressing' ? `${progress}%` : dl.state;

        const item = document.createElement('div');
        item.className = 'list-item';
        item.innerHTML = `
          <span class="list-item-icon">${icons.download}</span>
          <div class="list-item-text">
            <div class="list-item-title">${this.escapeHtml(dl.filename)}</div>
            <div class="list-item-subtitle">${status}</div>
            ${dl.state === 'progressing' ? `<div class="download-progress"><div class="download-progress-bar" style="width: ${progress}%"></div></div>` : ''}
          </div>
        `;

        if (dl.state === 'completed') {
          const openBtn = document.createElement('button');
          openBtn.className = 'list-item-action';
          openBtn.innerHTML = icons.folder;
          openBtn.setAttribute('aria-label', 'Show in Finder');
          openBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            void window.lumen.invoke('download:open-folder', dl.id);
          });
          item.appendChild(openBtn);
        } else if (dl.state === 'progressing') {
          const cancelBtn = document.createElement('button');
          cancelBtn.className = 'list-item-action';
          cancelBtn.innerHTML = icons.x;
          cancelBtn.setAttribute('aria-label', 'Cancel');
          cancelBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            void window.lumen.invoke('download:cancel', dl.id);
          });
          item.appendChild(cancelBtn);
        }

        listEl.appendChild(item);
      }
    });

    window.lumen.on('download:updated', () => {
      if (this.activePanel === 'downloads') this.renderContent();
    });
    window.lumen.on('download:started', () => {
      if (this.activePanel === 'downloads') this.renderContent();
    });
  }

  private createListItem(
    title: string,
    subtitle: string,
    icon: string,
    onClick: () => void,
    onDelete?: () => void,
  ): HTMLElement {
    const item = document.createElement('div');
    item.className = 'list-item';

    item.innerHTML = `
      <span class="list-item-icon">${icon}</span>
      <div class="list-item-text">
        <div class="list-item-title">${this.escapeHtml(title)}</div>
        <div class="list-item-subtitle">${this.escapeHtml(subtitle)}</div>
      </div>
    `;

    if (onDelete) {
      const deleteBtn = document.createElement('button');
      deleteBtn.className = 'list-item-action';
      deleteBtn.innerHTML = icons.x;
      deleteBtn.setAttribute('aria-label', 'Remove');
      deleteBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        onDelete();
      });
      item.appendChild(deleteBtn);
    }

    item.addEventListener('click', onClick);
    return item;
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
}

customElements.define('lumen-sidebar', Sidebar);
