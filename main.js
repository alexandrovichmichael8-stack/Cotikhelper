const { app, BrowserWindow, screen, shell } = require('electron');

function createWindow() {
  const { width, height } = screen.getPrimaryDisplay().workAreaSize;
  const win = new BrowserWindow({
    width: 360,
    height: 560,
    x: width - 380,
    y: height - 580,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    alwaysOnTop: true,
    resizable: false,
    hasShadow: false,
  });
  win.setMenuBarVisibility(false);
  // ссылки (Википедия, поиск) открываются в обычном браузере
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
  win.loadFile('index.html', { query: { desktop: '1' } });
}

app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());
