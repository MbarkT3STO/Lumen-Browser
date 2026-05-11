import { BrowserWindow, nativeImage } from 'electron';
import * as path from 'path';

export function createMainWindow(): BrowserWindow {
  const iconPath = path.join(__dirname, '..', '..', 'icons', 'macos', 'AppIcon256.png');

  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 800,
    minHeight: 600,
    frame: false,
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 14, y: 18 },
    backgroundColor: '#F5F5F7',
    vibrancy: 'under-window',
    visualEffectState: 'active',
    icon: nativeImage.createFromPath(iconPath),
    show: false,
    webPreferences: {
      preload: path.join(__dirname, '..', 'preload', 'index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false, // Required for webviewTag support; webview content is independently sandboxed
      webviewTag: true,
    },
  });

  const htmlPath = path.join(__dirname, '..', 'renderer', 'index.html');
  win.loadFile(htmlPath);

  win.once('ready-to-show', () => {
    win.show();
  });

  return win;
}
