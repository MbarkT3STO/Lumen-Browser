import { app } from 'electron';
import { createMainWindow } from './app/window';
import { registerIpcHandlers } from './ipc/handlers';
import { initPersistence, getStore } from './persistence/database';
import { enableAdBlocker } from './services/adblocker';

// ─── Performance: App-level optimizations ───
// Disable GPU compositing for the chrome UI (not web content) to reduce GPU usage
app.commandLine.appendSwitch('disable-gpu-compositing');
// Limit renderer process priority when backgrounded
app.commandLine.appendSwitch('renderer-process-limit', '4');
// Reduce memory pressure from V8
app.commandLine.appendSwitch('js-flags', '--max-old-space-size=256');
// Disable unnecessary features
app.commandLine.appendSwitch('disable-features', 'TranslateUI,SpareRendererForSitePerProcess');

app.whenReady().then(async () => {
  initPersistence();
  const mainWindow = createMainWindow();
  registerIpcHandlers(mainWindow);

  // Enable ad blocker if setting is on
  const store = getStore();
  if (store.settings['adBlocker'] === 'true') {
    await enableAdBlocker();
  }

  app.on('activate', () => {
    if (!mainWindow.isDestroyed()) {
      mainWindow.show();
    }
  });
});

app.on('window-all-closed', () => {
  app.quit();
});
