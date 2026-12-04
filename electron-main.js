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
    // Clear any stale storage in smoke test so we verify clean first-launch flow
    await win.webContents.executeJavaScript(`localStorage.clear();`);
    await win.loadURL(url);

    const firstLaunch = await win.webContents.executeJavaScript(`
      (async () => {
        await new Promise(r => setTimeout(r, 120));
        const nickOpen = getComputedStyle(document.getElementById('nick-overlay')).display;
        document.getElementById('nick-input').value = 'ZioGrappa';
        document.getElementById('nick-confirm-btn').click();
        await new Promise(r => setTimeout(r, 160));
        const cutsceneOpen = getComputedStyle(document.getElementById('cutscene-overlay')).display;
        const cutPx = document.getElementById('cutscene-canvas').getContext('2d').getImageData(160, 75, 1, 1).data;
        document.getElementById('cutscene-skip-btn').click();
        await new Promise(r => setTimeout(r, 100));
        const homeOpen = getComputedStyle(document.getElementById('overlay')).display;
        const badge = document.getElementById('home-player-badge')?.textContent;
        return { nickOpen, cutsceneOpen, cutAlpha: cutPx[3], homeOpen, badge };
      })()
    `);

    // Simulate second launch (reload page) -> nickname & cutscene must NOT reappear!
    await win.loadURL(url);
    const res = await win.webContents.executeJavaScript(`
      (async () => {
        await new Promise(r => setTimeout(r, 120));
        const nickOnReload = getComputedStyle(document.getElementById('nick-overlay')).display;
        const cutOnReload = getComputedStyle(document.getElementById('cutscene-overlay')).display;
        const badgeOnReload = document.getElementById('home-player-badge')?.textContent;
        const title = document.getElementById('overlay-title')?.textContent;
        // Test Settings panel + Keybind rebind + Volume/Brightness save
        document.getElementById('home-settings-btn').click();
        await new Promise(r => setTimeout(r, 80));
        const settingsOpen = getComputedStyle(document.getElementById('settings-overlay')).display;
        const brightInput = document.getElementById('set-bright');
        brightInput.value = '130';
        brightInput.dispatchEvent(new Event('input'));
        const touchSel = document.getElementById('set-touch-mode');
        touchSel.value = 'on';
        touchSel.dispatchEvent(new Event('change'));
        const touchForcedDisplay = getComputedStyle(document.getElementById('touch-controls')).display;
        document.querySelector('#key-binds-list .bind-btn').click();
        window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyI' }));
        await new Promise(r => setTimeout(r, 60));
        const firstBindText = document.querySelector('#key-binds-list .bind-btn')?.textContent;
        document.getElementById('settings-reset-btn').click();
        await new Promise(r => setTimeout(r, 60));
        const resetBindText = document.querySelector('#key-binds-list .bind-btn')?.textContent;
        document.getElementById('settings-close-btn').click();
        await new Promise(r => setTimeout(r, 60));
        const hcLocked = document.querySelector('.diff-btn[data-diff="hardcore"]')?.classList.contains('locked');
        document.querySelector('.diff-btn[data-diff="hardcore"]').click();
        const stillNotHc = !document.querySelector('.diff-btn[data-diff="hardcore"]').classList.contains('active');
        document.querySelector('.diff-btn[data-diff="hard"]').click();
        document.getElementById('start-btn').click();
        await new Promise(r => setTimeout(r, 150));
        const hudDisplay = getComputedStyle(document.getElementById('hud')).display;
        const hpStart = document.getElementById('hp-text')?.textContent;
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
        return {
          ...${JSON.stringify({ firstLaunch })}.firstLaunch,
          nickOnReload,
          cutOnReload,
          badgeOnReload,
          settingsOpen,
          touchForcedDisplay,
          firstBindText,
          resetBindText,
          title,
          hcLocked,
          stillNotHc,
          hpStart,
          hudDisplay,
          bac,
          buffs,
          pauseDisplay,
          bacAfterRestart,
          homeDisplay,
          centerPixelAlpha: px[3],
        };
      })()
    `);
    console.log('SMOKE_RESULT', JSON.stringify({ ...res, errors }));
    if (
      errors.length > 0 ||
      res.nickOpen !== 'flex' ||
      res.cutsceneOpen !== 'flex' ||
      res.cutAlpha === 0 ||
      res.nickOnReload !== 'none' ||
      res.cutOnReload !== 'none' ||
      res.badgeOnReload !== 'UBRIACONE: ZioGrappa' ||
      res.settingsOpen !== 'flex' ||
      res.touchForcedDisplay !== 'block' ||
      res.firstBindText !== 'I' ||
      res.resetBindText !== 'W' ||
      !res.hcLocked ||
      !res.stillNotHc ||
      res.hpStart !== '90/90' ||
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
