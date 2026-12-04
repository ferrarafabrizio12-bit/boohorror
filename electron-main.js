const { app, BrowserWindow, Menu } = require('electron');
const { createGameServer } = require('./server.js');

const IS_SMOKE = process.argv.includes('--smoke');
const IS_MAC = process.platform === 'darwin';

let server = null;
let serverUrl = null;

function startLocalServer() {
  if (serverUrl) return Promise.resolve(serverUrl);
  return new Promise((resolve, reject) => {
    server = createGameServer({ autoClose: false });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      serverUrl = `http://127.0.0.1:${port}/`;
      resolve(serverUrl);
    });
  });
}

function setupMenu() {
  if (!IS_MAC) {
    Menu.setApplicationMenu(null);
    return;
  }
  const template = [
    {
      label: 'BOOHORROR',
      submenu: [
        { role: 'about', label: 'Informazioni su BOOHORROR' },
        { type: 'separator' },
        { role: 'togglefullscreen', label: 'Schermo Intero' },
        { type: 'separator' },
        { role: 'quit', label: 'Esci da BOOHORROR' },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

async function createWindow() {
  setupMenu();
  const url = await startLocalServer();
  const allowedOrigin = new URL(url).origin;

  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 800,
    minHeight: 540,
    show: !IS_SMOKE,
    backgroundColor: '#050307',
    title: 'BOOHORROR — Roguelike Ubriaco nella Casa Infestata',
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
    },
  });

  // Block external popups, webviews, and off-origin navigation
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (event, targetUrl) => {
    try {
      if (new URL(targetUrl).origin !== allowedOrigin) {
        event.preventDefault();
      }
    } catch {
      event.preventDefault();
    }
  });

  if (IS_SMOKE) {
    const errors = [];
    win.webContents.on('console-message', (e) => {
      if (e && e.level >= 3) errors.push(e.message);
    });
    win.webContents.on('render-process-gone', (_e, details) => {
      errors.push('renderer gone: ' + details.reason);
    });
    await win.loadURL(url);
    const res = await win.webContents.executeJavaScript(`
      (async () => {
        const title = document.getElementById('overlay-title')?.textContent;
        document.getElementById('start-btn').click();
        await new Promise(r => setTimeout(r, 150));
        const hudDisplay = getComputedStyle(document.getElementById('hud')).display;
        window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF' }));
        await new Promise(r => setTimeout(r, 120));
        const bac = document.getElementById('bac-text')?.textContent;
        const buffs = document.getElementById('buffs-row')?.textContent;
        window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' }));
        await new Promise(r => setTimeout(r, 80));
        const pauseDisplay = getComputedStyle(document.getElementById('pause-overlay')).display;
        document.getElementById('restart-btn').click();
        await new Promise(r => setTimeout(r, 100));
        const bacAfterRestart = document.getElementById('bac-text')?.textContent;
        window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' }));
        await new Promise(r => setTimeout(r, 60));
        document.getElementById('home-btn').click();
        await new Promise(r => setTimeout(r, 60));
        const homeDisplay = getComputedStyle(document.getElementById('overlay')).display;
        const px = document.getElementById('game-canvas').getContext('2d').getImageData(180, 110, 1, 1).data;
        return { title, hudDisplay, bac, buffs, pauseDisplay, bacAfterRestart, homeDisplay, centerPixelAlpha: px[3] };
      })()
    `);
    console.log('SMOKE_RESULT', JSON.stringify({ ...res, errors }));
    if (
      errors.length > 0 ||
      res.hudDisplay !== 'flex' ||
      res.pauseDisplay !== 'flex' ||
      res.bacAfterRestart !== '0%' ||
      res.homeDisplay !== 'flex' ||
      res.centerPixelAlpha === 0
    ) {
      process.exit(1);
    }
    app.quit();
    return;
  }

  await win.loadURL(url);
}

app.on('web-contents-created', (_event, contents) => {
  contents.on('will-attach-webview', (event) => {
    event.preventDefault();
  });
});

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (server) {
    try { server.close(); } catch {}
    server = null;
    serverUrl = null;
  }
  app.quit();
});
