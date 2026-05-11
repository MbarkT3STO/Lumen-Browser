import { Menu, MenuItem, clipboard, shell, BrowserWindow } from 'electron';
import type { ContextMenuParams } from '../../types/ipc';

export function showContextMenu(mainWindow: BrowserWindow, params: ContextMenuParams): void {
  const menu = new Menu();

  // ─── Link context ───
  if (params.linkURL) {
    menu.append(new MenuItem({
      label: 'Open Link in New Tab',
      click: () => {
        mainWindow.webContents.send('context-menu:open-link-new-tab', params.linkURL);
      },
    }));
    menu.append(new MenuItem({
      label: 'Open Link in Background Tab',
      click: () => {
        mainWindow.webContents.send('context-menu:open-link-background', params.linkURL);
      },
    }));
    menu.append(new MenuItem({ type: 'separator' }));
    menu.append(new MenuItem({
      label: 'Copy Link Address',
      click: () => { clipboard.writeText(params.linkURL); },
    }));
    if (params.linkText) {
      menu.append(new MenuItem({
        label: 'Copy Link Text',
        click: () => { clipboard.writeText(params.linkText); },
      }));
    }
    menu.append(new MenuItem({ type: 'separator' }));
    menu.append(new MenuItem({
      label: 'Save Link As…',
      click: () => {
        mainWindow.webContents.send('context-menu:download-url', params.linkURL);
      },
    }));
    menu.append(new MenuItem({
      label: 'Open Link in System Browser',
      click: () => { void shell.openExternal(params.linkURL); },
    }));
    menu.append(new MenuItem({ type: 'separator' }));
  }

  // ─── Image/media context ───
  if (params.mediaType === 'image' && params.mediaURL) {
    menu.append(new MenuItem({
      label: 'Open Image in New Tab',
      click: () => {
        mainWindow.webContents.send('context-menu:open-link-new-tab', params.mediaURL);
      },
    }));
    menu.append(new MenuItem({
      label: 'Copy Image Address',
      click: () => { clipboard.writeText(params.mediaURL); },
    }));
    menu.append(new MenuItem({
      label: 'Copy Image',
      click: () => {
        mainWindow.webContents.send('context-menu:copy');
      },
    }));
    menu.append(new MenuItem({
      label: 'Save Image As…',
      click: () => {
        mainWindow.webContents.send('context-menu:download-url', params.mediaURL);
      },
    }));
    menu.append(new MenuItem({ type: 'separator' }));
  }

  // ─── Selection context ───
  if (params.hasSelection && params.selectionText) {
    menu.append(new MenuItem({
      label: 'Copy',
      accelerator: 'CmdOrCtrl+C',
      click: () => {
        mainWindow.webContents.send('context-menu:copy');
      },
    }));
    menu.append(new MenuItem({
      label: `Search for "${truncate(params.selectionText, 30)}"`,
      click: () => {
        const query = encodeURIComponent(params.selectionText);
        const url = `https://duckduckgo.com/?q=${query}`;
        mainWindow.webContents.send('context-menu:open-link-new-tab', url);
      },
    }));
    menu.append(new MenuItem({ type: 'separator' }));
  }

  // ─── Editable field context ───
  if (params.isEditable) {
    menu.append(new MenuItem({
      label: 'Undo',
      accelerator: 'CmdOrCtrl+Z',
      role: 'undo',
    }));
    menu.append(new MenuItem({
      label: 'Redo',
      accelerator: 'CmdOrCtrl+Shift+Z',
      role: 'redo',
    }));
    menu.append(new MenuItem({ type: 'separator' }));
    menu.append(new MenuItem({
      label: 'Cut',
      accelerator: 'CmdOrCtrl+X',
      role: 'cut',
    }));
    menu.append(new MenuItem({
      label: 'Copy',
      accelerator: 'CmdOrCtrl+C',
      role: 'copy',
    }));
    menu.append(new MenuItem({
      label: 'Paste',
      accelerator: 'CmdOrCtrl+V',
      role: 'paste',
    }));
    menu.append(new MenuItem({
      label: 'Select All',
      accelerator: 'CmdOrCtrl+A',
      role: 'selectAll',
    }));
    menu.append(new MenuItem({ type: 'separator' }));
  }

  // ─── General page context (no link, no selection, no editable, no image) ───
  if (!params.linkURL && !params.hasSelection && !params.isEditable && params.mediaType !== 'image') {
    menu.append(new MenuItem({
      label: 'Back',
      click: () => { mainWindow.webContents.send('context-menu:go-back'); },
    }));
    menu.append(new MenuItem({
      label: 'Forward',
      click: () => { mainWindow.webContents.send('context-menu:go-forward'); },
    }));
    menu.append(new MenuItem({
      label: 'Reload',
      accelerator: 'CmdOrCtrl+R',
      click: () => { mainWindow.webContents.send('context-menu:reload'); },
    }));
    menu.append(new MenuItem({ type: 'separator' }));
    menu.append(new MenuItem({
      label: 'Bookmark This Page',
      click: () => { mainWindow.webContents.send('context-menu:bookmark-page'); },
    }));
    menu.append(new MenuItem({ type: 'separator' }));
  }

  // ─── Always available ───
  menu.append(new MenuItem({
    label: 'Copy Page URL',
    click: () => { clipboard.writeText(params.pageURL || params.frameURL); },
  }));
  menu.append(new MenuItem({
    label: 'Open in System Browser',
    click: () => {
      const url = params.pageURL || params.frameURL;
      if (url) void shell.openExternal(url);
    },
  }));
  menu.append(new MenuItem({ type: 'separator' }));
  menu.append(new MenuItem({
    label: 'Inspect Element',
    click: () => {
      mainWindow.webContents.send('context-menu:inspect', { x: params.x, y: params.y });
    },
  }));

  menu.popup({ window: mainWindow });
}

function truncate(str: string, max: number): string {
  const clean = str.replace(/\n/g, ' ').trim();
  return clean.length > max ? clean.slice(0, max) + '…' : clean;
}
