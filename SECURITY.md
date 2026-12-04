# Security Policy — BOOHORROR

## Architecture & Security Controls

BOOHORROR runs 100% locally with zero external network calls, zero telemetry, and no remote assets:

- **Electron Renderer Isolation**:
  - `contextIsolation: true`
  - `nodeIntegration: false`
  - `sandbox: true`
  - `webSecurity: true` and `allowRunningInsecureContent: false`
  - Popups (`setWindowOpenHandler`), `<webview>` attachments (`will-attach-webview`), and off-origin navigations (`will-navigate`) are strictly denied.
- **Local Loopback HTTP Server (`server.js`)**:
  - Binds exclusively to `127.0.0.1` (loopback only, never `0.0.0.0`).
  - Uses a strict asset allowlist (`index.html`, `style.css`, `src/*.js`) combined with `path.resolve` containment checks so internal repository files (`node_modules`, `.git`, `server.js`, `electron-main.js`, etc.) are never exposed over HTTP.
  - Rejects malformed URI encoding (`400 Bad Request`) and unsupported HTTP methods (`405 Method Not Allowed`).
  - Serves strict HTTP security headers: `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, and `Cross-Origin-Resource-Policy: same-origin`.
- **Content Security Policy (CSP)**:
  - `script-src 'self'` blocks inline and remote scripts.
  - `object-src 'none'`, `frame-ancestors 'none'`, `form-action 'none'`.
- **Persistence**:
  - Only the player's local high score (`bohorror_highscore_v1`) is stored in `localStorage`.

## Reporting a Vulnerability

If you discover a security issue in this repository, please open a private security advisory on GitHub (via the **Security -> Advisories** tab) or contact the repository maintainers before disclosing details publicly.
