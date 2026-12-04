import assert from 'node:assert/strict';
import http from 'node:http';
import { createRequire } from 'node:module';

import { generateLevel, BOTTLES, DIFFICULTIES, WEAPONS, AMMO_PACKS, HEAL_ITEMS, RELICS } from '../src/maps.js';
import { createAssets } from '../src/textures.js';
import { DEFAULT_SETTINGS, formatKeyCode, formatPadButton } from '../src/settings.js';

const require = createRequire(import.meta.url);
const { createGameServer } = require('../server.js');

function request(port, method, path, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, method, path, headers }, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body }));
    });
    req.on('error', reject);
    req.end();
  });
}

// 1. Assets verification
const assets = createAssets();
for (let w = 1; w <= 9; w++) {
  assert.ok(assets.walls[w] instanceof Uint32Array, `Wall texture ${w} missing`);
}
for (const b of Object.keys(BOTTLES)) assert.ok(assets.sprites[b], `Bottle sprite ${b} missing`);
for (const w of Object.keys(WEAPONS)) {
  if (w !== 'fists') assert.ok(assets.sprites[`weapon_${w}`], `Weapon sprite ${w} missing`);
}
for (const a of Object.keys(AMMO_PACKS)) assert.ok(assets.sprites[a], `Ammo sprite ${a} missing`);
for (const h of Object.keys(HEAL_ITEMS)) assert.ok(assets.sprites[h], `Heal sprite ${h} missing`);
for (const r of Object.values(RELICS)) assert.ok(assets.sprites[r.sprite], `Relic sprite ${r.sprite} missing`);

// 2. Roguelike procedural map reachability across difficulties & floors
for (const diffId of Object.keys(DIFFICULTIES)) {
  assert.ok(DIFFICULTIES[diffId].scoreMult > 0);
}
assert.equal(DIFFICULTIES.hardcore.regenRate, 0);
assert.equal(DEFAULT_SETTINGS.touchControls, 'auto');
assert.equal(DEFAULT_SETTINGS.touchSens, 1.0);
assert.equal(formatKeyCode(DEFAULT_SETTINGS.keyBinds.moveFwd), 'W');
assert.equal(formatPadButton(DEFAULT_SETTINGS.padBinds.attack), 'RT / R2');

for (let f = 1; f <= 8; f++) {
  for (const diffId of ['easy', 'normal', 'hard', 'hardcore']) {
    const lv = generateLevel(f, diffId);
    const sx = Math.floor(lv.playerStart.x);
    const sy = Math.floor(lv.playerStart.y);
    const visNorm = new Set([`${sx},${sy}`]);
    const q1 = [[sx, sy]];
    let exitOk = false;

    while (q1.length) {
      const [x, y] = q1.shift();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || nx >= lv.cols || ny < 0 || ny >= lv.rows) continue;
        const c = lv.map[ny][nx];
        if (c === 7) {
          exitOk = true;
          continue;
        }
        if (c !== 0 && c !== 6) continue;
        const k = `${nx},${ny}`;
        if (!visNorm.has(k)) {
          visNorm.add(k);
          q1.push([nx, ny]);
        }
      }
    }

    const visAll = new Set(visNorm);
    const q2 = [...visNorm].map((s) => s.split(',').map(Number));
    while (q2.length) {
      const [x, y] = q2.shift();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || nx >= lv.cols || ny < 0 || ny >= lv.rows) continue;
        const c = lv.map[ny][nx];
        if (c !== 0 && c !== 6 && c !== 9) continue;
        const k = `${nx},${ny}`;
        if (!visAll.has(k)) {
          visAll.add(k);
          q2.push([nx, ny]);
        }
      }
    }

    assert.ok(exitOk, `Floor ${f} missing reachable exit`);
    for (const g of lv.ghosts) {
      assert.ok(visNorm.has(`${Math.floor(g.x)},${Math.floor(g.y)}`), `Unreachable ghost on floor ${f}`);
    }
    for (const it of lv.items) {
      assert.ok(visAll.has(`${Math.floor(it.x)},${Math.floor(it.y)}`), `Unreachable item on floor ${f}`);
    }
  }
}

// 3. HTTP server security verification (allowlist, traversal, headers, methods)
const server = createGameServer({ autoClose: false });
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();

try {
  const home = await request(port, 'GET', '/');
  assert.equal(home.status, 200);
  assert.ok(home.headers['content-security-policy']?.includes("script-src 'self'"));
  assert.equal(home.headers['x-content-type-options'], 'nosniff');
  assert.equal(home.headers['x-frame-options'], 'DENY');

  const jsMod = await request(port, 'GET', '/src/game.js');
  assert.equal(jsMod.status, 200);

  for (const blocked of ['/server.js', '/electron-main.js', '/package.json', '/.git/config', '/../server.js', '/%2e%2e/package.json']) {
    const res = await request(port, 'GET', blocked);
    assert.equal(res.status, 403, `Expected 403 for ${blocked}, got ${res.status}`);
  }

  const badUri = await request(port, 'GET', '/%ZZ');
  assert.equal(badUri.status, 400);

  const badMethod = await request(port, 'DELETE', '/index.html');
  assert.equal(badMethod.status, 405);

  const badHostShutdown = await request(port, 'POST', '/shutdown', { Host: 'evil.example.com' });
  assert.equal(badHostShutdown.status, 403);
} finally {
  await new Promise((resolve) => server.close(resolve));
}

console.log('ALL_SECURITY_AND_ROGUELIKE_TESTS_PASSED');
