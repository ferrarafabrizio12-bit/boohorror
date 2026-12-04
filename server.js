const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const ROOT = path.resolve(__dirname);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
};

const SECURITY_HEADERS = {
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'none'",
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Cache-Control': 'no-store',
};

// Strict allowlist of client-side game assets only (never expose server/config/git/node_modules)
const ALLOWED_REL_RE = /^(index\.html|style\.css|src\/[a-zA-Z0-9_-]+\.js)$/;

function createGameServer({ autoClose = false } = {}) {
  return http.createServer((req, res) => {
    const rawUrl = req.url || '/';
    let urlPath;
    try {
      urlPath = decodeURIComponent(rawUrl.split('?')[0]);
    } catch {
      res.writeHead(400, SECURITY_HEADERS);
      res.end('Bad Request');
      return;
    }

    if (urlPath === '/shutdown' && req.method === 'POST') {
      const host = req.headers.host || '';
      if (!host.startsWith('127.0.0.1:') && !host.startsWith('localhost:')) {
        res.writeHead(403, SECURITY_HEADERS);
        res.end('Forbidden');
        return;
      }
      res.writeHead(200, SECURITY_HEADERS);
      res.end('ok');
      if (autoClose) {
        setTimeout(() => process.exit(0), 150);
      }
      return;
    }

    if (urlPath === '/health' && req.method === 'GET') {
      res.writeHead(200, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('ok');
      return;
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, SECURITY_HEADERS);
      res.end('Method Not Allowed');
      return;
    }

    const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
    if (!ALLOWED_REL_RE.test(rel)) {
      res.writeHead(403, SECURITY_HEADERS);
      res.end('Forbidden');
      return;
    }

    const fullPath = path.resolve(ROOT, rel);
    if (!fullPath.startsWith(ROOT + path.sep)) {
      res.writeHead(403, SECURITY_HEADERS);
      res.end('Forbidden');
      return;
    }

    fs.readFile(fullPath, (err, data) => {
      if (err) {
        res.writeHead(404, SECURITY_HEADERS);
        res.end('Not found');
        return;
      }
      const ext = path.extname(fullPath).toLowerCase();
      res.writeHead(200, {
        ...SECURITY_HEADERS,
        'Content-Type': MIME[ext] || 'application/octet-stream',
      });
      res.end(req.method === 'HEAD' ? undefined : data);
    });
  });
}

function openBrowserWindow(url) {
  if (process.platform === 'win32') {
    const edge = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
    const chrome = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
    const browser = fs.existsSync(edge) ? edge : fs.existsSync(chrome) ? chrome : null;
    if (browser) {
      const profileDir = path.join(process.env.TEMP || ROOT, 'bohorror_app_profile');
      spawn(browser, [`--app=${url}`, '--window-size=1280,800', `--user-data-dir=${profileDir}`], {
        detached: true,
        stdio: 'ignore',
      }).unref();
    }
  } else if (process.platform === 'darwin') {
    const chromeMac = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
    const edgeMac = '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge';
    const appBrowser = fs.existsSync(chromeMac) ? chromeMac : fs.existsSync(edgeMac) ? edgeMac : null;
    if (appBrowser) {
      const profileDir = path.join(process.env.TMPDIR || '/tmp', 'bohorror_app_profile');
      spawn(appBrowser, [`--app=${url}`, '--window-size=1280,800', `--user-data-dir=${profileDir}`], {
        detached: true,
        stdio: 'ignore',
      }).unref();
    } else {
      spawn('open', [url], { detached: true, stdio: 'ignore' }).unref();
    }
  } else {
    spawn('xdg-open', [url], { detached: true, stdio: 'ignore' }).unref();
  }
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const portArg = args.find((a) => a.startsWith('--port='));
  const port = portArg ? parseInt(portArg.split('=')[1], 10) : 4747;
  const autoOpen = args.includes('--open');
  const autoClose = args.includes('--autoclose');
  const lanMode = args.includes('--lan');
  const bindHost = lanMode ? '0.0.0.0' : '127.0.0.1';

  const server = createGameServer({ autoClose });
  server.listen(Number.isFinite(port) ? port : 4747, bindHost, () => {
    const actualPort = server.address().port;
    const url = `http://127.0.0.1:${actualPort}/`;
    console.log(`BOOHORROR_READY ${url}`);
    if (lanMode) {
      console.log(`BOOHORROR_LAN_ENABLED port=${actualPort} (apri http://<IP-DEL-TUO-PC>:${actualPort}/ da smartphone/tablet sulla stessa Wi-Fi)`);
    }
    if (autoOpen) openBrowserWindow(url);
  });
}

module.exports = { createGameServer, SECURITY_HEADERS };
