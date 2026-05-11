import { Menu, MenuItem, BrowserWindow } from 'electron';

export function showInputContextMenu(mainWindow: BrowserWindow): void {
  const menu = new Menu();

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
    label: 'Paste and Go',
    accelerator: 'CmdOrCtrl+Shift+V',
    click: () => {
      mainWindow.webContents.send('input-context:paste-and-go');
    },
  }));
  menu.append(new MenuItem({ type: 'separator' }));
  menu.append(new MenuItem({
    label: 'Select All',
    accelerator: 'CmdOrCtrl+A',
    role: 'selectAll',
  }));

  menu.popup({ window: mainWindow });
}
