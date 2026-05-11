import { app } from 'electron';
import { createMainWindow } from './app/window';
import { registerIpcHandlers } from './ipc/handlers';
import { initPersistence } from './persistence/database';

app.whenReady().then(() => {
  initPersistence();
  const mainWindow = createMainWindow();
  registerIpcHandlers(mainWindow);

  app.on('activate', () => {
    if (!mainWindow.isDestroyed()) {
      mainWindow.show();
    }
  });
});

app.on('window-all-closed', () => {
  app.quit();
});
