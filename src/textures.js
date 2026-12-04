// Procedural 64x64 Retro Horror Textures & Sprites (ABGR Uint32 buffers for fast software raycasting)

export const TEX_SIZE = 64;

function makeBuffer() {
  return new Uint32Array(TEX_SIZE * TEX_SIZE);
}

// Pack RGBA (0-255) into little-endian Uint32 (ABGR)
export function rgba(r, g, b, a = 255) {
  return ((a & 0xff) << 24) | ((b & 0xff) << 16) | ((g & 0xff) << 8) | (r & 0xff);
}

function hash2d(x, y, seed = 1337) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function setPx(buf, x, y, col) {
  if (x >= 0 && x < TEX_SIZE && y >= 0 && y < TEX_SIZE) {
    buf[y * TEX_SIZE + x] = col;
  }
}

function fillRect(buf, x0, y0, w, h, col) {
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      setPx(buf, x, y, col);
    }
  }
}

function drawCircle(buf, cx, cy, r, col) {
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
      if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r) {
        setPx(buf, x, y, col);
      }
    }
  }
}

function createWallTextures() {
  const walls = {};

  // 1: Peeling Moldy Victorian Wallpaper
  {
    const b = makeBuffer();
    for (let y = 0; y < 64; y++) {
      for (let x = 0; x < 64; x++) {
        const n = hash2d(x, y, 11);
        const stripe = (x % 8 < 3) ? 10 : 0;
        let r = 68 + stripe + Math.floor(n * 18);
        let g = 34 + Math.floor(stripe * 0.4) + Math.floor(n * 12);
        let bl = 34 + Math.floor(n * 10);
        // Mold patches
        const mold = Math.sin(x * 0.16) * Math.cos(y * 0.14) + hash2d(x >> 2, y >> 2, 22) * 0.7;
        if (mold > 0.95) { r -= 25; g += 18; bl -= 10; }
        // Baseboard & crown trim
        if (y < 5 || y > 57) { r = 34; g = 22; bl = 18; }
        if (y === 5 || y === 57) { r = 20; g = 12; bl = 10; }
        // Scratch marks
        if (y > 22 && y < 44 && (Math.abs(x - (18 + (y - 22) * 0.4)) < 0.8 || Math.abs(x - (23 + (y - 22) * 0.4)) < 0.8)) {
          r = 115; g = 18; bl = 18;
        }
        setPx(b, x, y, rgba(r, g, bl));
      }
    }
    walls[1] = b;
  }

  // 2: Dark Oak Wood Paneling + Bloody Handprint/Splatter
  {
    const b = makeBuffer();
    for (let y = 0; y < 64; y++) {
      for (let x = 0; x < 64; x++) {
        const plank = x % 16 === 0;
        const grain = Math.sin(y * 0.3 + hash2d(x >> 1, y >> 3, 44) * 3) * 8;
        let r = plank ? 24 : 58 + Math.floor(grain);
        let g = plank ? 14 : 36 + Math.floor(grain * 0.6);
        let bl = plank ? 10 : 22 + Math.floor(grain * 0.4);
        if (y === 32 || y === 33) { r -= 16; g -= 10; bl -= 8; }
        // Blood splatter
        const dx = x - 36, dy = y - 24;
        if (dx * dx + dy * dy < 38 && hash2d(x, y, 77) > 0.25) {
          r = 135; g = 12; bl = 14;
        }
        if (x >= 33 && x <= 39 && y > 26 && y < 48 && hash2d(x, 0, 99) > 0.45) {
          r = 120; g = 10; bl = 12;
        }
        setPx(b, x, y, rgba(Math.max(0, r), Math.max(0, g), Math.max(0, bl)));
      }
    }
    walls[2] = b;
  }

  // 3: Damp Cellar Brick / Mossy Stone
  {
    const b = makeBuffer();
    for (let y = 0; y < 64; y++) {
      for (let x = 0; x < 64; x++) {
        const row = Math.floor(y / 8);
        const offset = (row % 2) * 8;
        const mortar = (y % 8 === 0) || ((x + offset) % 16 === 0);
        const n = hash2d(x, y, 303);
        const brickNoise = hash2d((x + offset) >> 4, row, 305) * 18;
        let r = mortar ? 22 : 58 + brickNoise + n * 14;
        let g = mortar ? 24 : 54 + brickNoise + n * 14;
        let bl = mortar ? 22 : 50 + brickNoise + n * 12;
        if (y > 42 && hash2d(x >> 1, y >> 1, 309) > 0.55) {
          g += 22; r -= 8;
        }
        setPx(b, x, y, rgba(r, g, bl));
      }
    }
    walls[3] = b;
  }

  // 4: Creepy Victorian Portrait Wall
  {
    const b = new Uint32Array(walls[1]); // Start from wallpaper
    // Ornate frame
    fillRect(b, 14, 10, 36, 40, rgba(92, 68, 28));
    fillRect(b, 17, 13, 30, 34, rgba(16, 12, 16));
    // Pale distorted Victorian face inside portrait
    drawCircle(b, 32, 27, 9, rgba(165, 152, 140));
    fillRect(b, 26, 35, 12, 12, rgba(28, 22, 28)); // Coat
    // Hollow dark eyes + glowing red pinpoints
    fillRect(b, 27, 24, 3, 3, rgba(8, 0, 0));
    fillRect(b, 34, 24, 3, 3, rgba(8, 0, 0));
    setPx(b, 28, 25, rgba(255, 25, 25));
    setPx(b, 35, 25, rgba(255, 25, 25));
    // Creepy stretched mouth
    fillRect(b, 29, 30, 6, 4, rgba(12, 0, 0));
    setPx(b, 30, 31, rgba(185, 175, 165));
    setPx(b, 33, 31, rgba(185, 175, 165));
    walls[4] = b;
  }

  // 5: Occult Bookshelf
  {
    const b = makeBuffer();
    fillRect(b, 0, 0, 64, 64, rgba(42, 26, 18));
    for (let shelf = 0; shelf < 4; shelf++) {
      const sy = shelf * 16;
      fillRect(b, 2, sy + 13, 60, 3, rgba(64, 40, 24));
      let bx = 3;
      while (bx < 58) {
        const bw = 3 + Math.floor(hash2d(bx, shelf, 501) * 4);
        const bh = 9 + Math.floor(hash2d(bx, shelf, 502) * 4);
        const colIdx = Math.floor(hash2d(bx, shelf, 503) * 4);
        const cols = [
          rgba(110, 32, 32),
          rgba(36, 74, 48),
          rgba(78, 56, 34),
          rgba(62, 38, 76),
        ];
        fillRect(b, bx, sy + 13 - bh, bw, bh, cols[colIdx]);
        // Spine band
        fillRect(b, bx, sy + 13 - bh + 2, bw, 1, rgba(180, 145, 70));
        bx += bw + 1;
      }
    }
    // Skull sitting on shelf 2
    drawCircle(b, 48, 23, 4, rgba(205, 195, 175));
    setPx(b, 46, 23, rgba(10, 10, 10));
    setPx(b, 50, 23, rgba(10, 10, 10));
    walls[5] = b;
  }

  // 6: Haunted Wooden Door
  {
    const b = makeBuffer();
    for (let y = 0; y < 64; y++) {
      for (let x = 0; x < 64; x++) {
        const n = hash2d(x, y, 606);
        let r = 68 + n * 16;
        let g = 42 + n * 10;
        let bl = 24 + n * 8;
        if (x < 4 || x > 59 || y < 4) { r = 32; g = 20; bl = 14; }
        else if ((x > 10 && x < 28 && ((y > 8 && y < 28) || (y > 34 && y < 56))) ||
                 (x > 36 && x < 54 && ((y > 8 && y < 28) || (y > 34 && y < 56)))) {
          r -= 16; g -= 10; bl -= 6;
        }
        setPx(b, x, y, rgba(r, g, bl));
      }
    }
    // Iron hinges + brass handle
    fillRect(b, 4, 12, 8, 3, rgba(40, 44, 48));
    fillRect(b, 4, 48, 8, 3, rgba(40, 44, 48));
    fillRect(b, 50, 31, 5, 5, rgba(185, 150, 52));
    setPx(b, 52, 35, rgba(10, 10, 10));
    walls[6] = b;
  }

  // 7: Staircase / Exit Iron Gate (glowing rune)
  {
    const b = makeBuffer();
    fillRect(b, 0, 0, 64, 64, rgba(14, 10, 18));
    for (let x = 4; x < 64; x += 8) {
      fillRect(b, x, 0, 3, 64, rgba(70, 72, 78));
      fillRect(b, x + 1, 0, 1, 64, rgba(110, 115, 125));
    }
    fillRect(b, 0, 14, 64, 3, rgba(55, 58, 64));
    fillRect(b, 0, 46, 64, 3, rgba(55, 58, 64));
    // Eerie green/gold exit sigil in center
    drawCircle(b, 32, 32, 10, rgba(35, 110, 55));
    drawCircle(b, 32, 32, 7, rgba(18, 22, 18));
    fillRect(b, 31, 20, 2, 24, rgba(95, 255, 120));
    fillRect(b, 20, 31, 24, 2, rgba(95, 255, 120));
    walls[7] = b;
  }

  // 8: Attic Ritual Planks (chalk pentagram)
  {
    const b = new Uint32Array(walls[2]);
    // White-red occult circle
    for (let a = 0; a < 64; a++) {
      const ang = (a / 64) * Math.PI * 2;
      const px = Math.round(32 + Math.cos(ang) * 18);
      const py = Math.round(32 + Math.sin(ang) * 18);
      setPx(b, px, py, rgba(210, 50, 50));
    }
    for (let i = -12; i <= 12; i++) {
      setPx(b, 32 + i, 26, rgba(210, 50, 50));
      setPx(b, 32 + Math.round(i * 0.6), 32 + i, rgba(210, 50, 50));
      setPx(b, 32 - Math.round(i * 0.6), 32 + i, rgba(210, 50, 50));
    }
    walls[8] = b;
  }

  // 9: Secret Push/Crack Wall (subtle cracks + faint gold eye sigil)
  {
    const b = new Uint32Array(walls[3]);
    for (let i = 0; i < 24; i++) {
      const cx = 24 + Math.round(Math.sin(i * 0.7) * 5);
      const cy = 14 + i * 2;
      setPx(b, cx, cy, rgba(16, 12, 14));
      setPx(b, cx + 1, cy, rgba(125, 105, 55));
    }
    setPx(b, 31, 31, rgba(245, 200, 75));
    setPx(b, 32, 31, rgba(245, 200, 75));
    walls[9] = b;
  }

  return walls;
}

function makeBottleSprite(bodyCol, hiCol, labelCol, glowCol, shape = 'tall') {
  const b = makeBuffer();
  // Subtle aura outline for visibility in dark rooms
  const drawBody = (dx, dy, w, h, col) => fillRect(b, dx, dy, w, h, col);

  if (shape === 'jug') {
    // Moonshine Grappa jug
    drawBody(22, 24, 20, 26, glowCol);
    drawBody(23, 25, 18, 24, bodyCol);
    drawBody(27, 16, 10, 9, bodyCol);
    drawBody(28, 12, 8, 4, rgba(170, 120, 70)); // cork
    drawBody(41, 22, 4, 10, bodyCol); // handle
    drawBody(25, 30, 14, 10, labelCol);
    drawBody(25, 26, 3, 18, hiCol);
  } else if (shape === 'square') {
    // Whisky square bottle
    drawBody(21, 24, 22, 26, glowCol);
    drawBody(22, 25, 20, 24, bodyCol);
    drawBody(28, 14, 8, 11, bodyCol);
    drawBody(27, 11, 10, 4, rgba(35, 25, 20)); // cap
    drawBody(24, 30, 16, 11, labelCol);
    drawBody(24, 27, 3, 18, hiCol);
  } else {
    // Tall slender bottle (Vodka / Absinthe / Wine / Rum)
    drawBody(23, 25, 18, 25, glowCol);
    drawBody(24, 26, 16, 23, bodyCol);
    drawBody(28, 12, 8, 14, bodyCol);
    drawBody(28, 9, 8, 4, rgba(210, 45, 45));
    drawBody(25, 31, 14, 10, labelCol);
    drawBody(26, 27, 2, 18, hiCol);
  }
  return b;
}

function makeGhostSprite(type, frame = 0) {
  const b = makeBuffer();
  const yOff = frame === 1 ? -3 : 0;

  if (type === 'shadow') {
    // Shadow Lurker: jagged dark mist + glowing eerie white eyes
    for (let y = 10; y < 56; y++) {
      for (let x = 14; x < 50; x++) {
        const dx = (x - 32) / 14;
        const dy = (y - 30) / 22;
        const n = hash2d(x, y + frame * 7, 901);
        const dist = dx * dx + dy * dy + (n - 0.5) * 0.45;
        if (dist < 0.95) {
          const alpha = y > 44 ? Math.max(0, 220 - (y - 44) * 18) : 230;
          const v = dist < 0.45 ? 10 : 28;
          setPx(b, x, y + yOff, rgba(v, v, v + 8, alpha));
        }
      }
    }
    // Pinprick glowing eyes
    fillRect(b, 25, 22 + yOff, 4, 4, rgba(245, 250, 255));
    fillRect(b, 35, 22 + yOff, 4, 4, rgba(245, 250, 255));
    if (frame === 1) {
      // Wide jagged grin
      fillRect(b, 25, 31 + yOff, 14, 5, rgba(235, 240, 255));
      for (let x = 26; x < 39; x += 2) setPx(b, x, 33 + yOff, rgba(8, 8, 12));
    }
  } else if (type === 'banshee') {
    // Analog-horror Screaming Banshee
    for (let y = 12; y < 58; y++) {
      for (let x = 16; x < 48; x++) {
        const dx = (x - 32) / (11 + (y > 32 ? (y - 32) * 0.25 : 0));
        const dy = (y - 34) / 24;
        if (dx * dx + dy * dy + hash2d(x, y, 912) * 0.25 < 1.0) {
          const alpha = y > 48 ? Math.max(0, 230 - (y - 48) * 22) : 235;
          const shade = y < 28 ? 205 : 155;
          setPx(b, x, y + yOff, rgba(shade, shade + 10, shade + 18, alpha));
        }
      }
    }
    // Dark weeping eye sockets
    drawCircle(b, 26, 22 + yOff, 3, rgba(12, 8, 16));
    drawCircle(b, 38, 22 + yOff, 3, rgba(12, 8, 16));
    fillRect(b, 25, 25 + yOff, 2, 6, rgba(20, 12, 24));
    fillRect(b, 37, 25 + yOff, 2, 6, rgba(20, 12, 24));
    // Red glints in sockets
    setPx(b, 26, 22 + yOff, rgba(255, 60, 60));
    setPx(b, 38, 22 + yOff, rgba(255, 60, 60));
    // Stretched screaming mouth!
    const mh = frame === 1 ? 12 : 7;
    fillRect(b, 28, 28 + yOff, 8, mh, rgba(14, 4, 8));
  } else if (type === 'poltergeist') {
    // Hooded Crimson/Violet Monk Phantom
    for (let y = 8; y < 58; y++) {
      for (let x = 14; x < 50; x++) {
        const halfW = y < 22 ? (y - 6) * 0.75 : 14 + (y - 22) * 0.16;
        if (Math.abs(x - 32) < halfW) {
          const edge = Math.abs(x - 32) > halfW - 2;
          const alpha = y > 50 ? Math.max(0, 240 - (y - 50) * 26) : 245;
          const r = edge ? 140 : 68;
          const g = edge ? 30 : 18;
          const bl = edge ? 160 : 88;
          setPx(b, x, y + yOff, rgba(r, g, bl, alpha));
        }
      }
    }
    // Hood shadow face
    drawCircle(b, 32, 21 + yOff, 6, rgba(10, 4, 14));
    fillRect(b, 28, 20 + yOff, 3, 2, rgba(255, 70, 210));
    fillRect(b, 34, 20 + yOff, 3, 2, rgba(255, 70, 210));
    // Floating ectoplasm hands
    const armX = frame === 1 ? 12 : 16;
    drawCircle(b, armX, 34 + yOff, 4, rgba(195, 70, 255));
    drawCircle(b, 64 - armX, 34 + yOff, 4, rgba(195, 70, 255));
  } else if (type === 'boss') {
    // Giant Skull-Crowned Victorian Wraith ("Il Padrone")
    for (let y = 6; y < 62; y++) {
      for (let x = 8; x < 56; x++) {
        const halfW = y < 20 ? 12 : 20 + Math.sin(y * 0.2 + frame) * 3;
        if (Math.abs(x - 32) < halfW) {
          const n = hash2d(x, y, 999);
          if (y < 52 || n > 0.35) {
            setPx(b, x, y + yOff, rgba(28 + n * 25, 12, 16, 248));
          }
        }
      }
    }
    // Crown horns
    fillRect(b, 22, 5 + yOff, 3, 8, rgba(200, 155, 45));
    fillRect(b, 30, 3 + yOff, 4, 10, rgba(220, 175, 55));
    fillRect(b, 39, 5 + yOff, 3, 8, rgba(200, 155, 45));
    // Huge Skull
    drawCircle(b, 32, 22 + yOff, 10, rgba(225, 210, 195));
    fillRect(b, 26, 29 + yOff, 12, 7, rgba(205, 190, 175));
    // Burning red eyes
    drawCircle(b, 27, 21 + yOff, 3, rgba(15, 0, 0));
    drawCircle(b, 37, 21 + yOff, 3, rgba(15, 0, 0));
    fillRect(b, 26, 20 + yOff, 2, 2, rgba(255, 30, 30));
    fillRect(b, 36, 20 + yOff, 2, 2, rgba(255, 30, 30));
    // Teeth
    fillRect(b, 27, 30 + yOff, 10, 4, rgba(18, 0, 0));
    for (let tx = 28; tx <= 36; tx += 2) {
      fillRect(b, tx, 30 + yOff, 1, 4, rgba(230, 220, 205));
    }
    // Claws
    const clawY = frame === 1 ? 30 : 38;
    drawCircle(b, 12, clawY + yOff, 5, rgba(200, 30, 45));
    drawCircle(b, 52, clawY + yOff, 5, rgba(200, 30, 45));
  }
  return b;
}

function makePropSprite(type) {
  const b = makeBuffer();
  if (type === 'candelabra') {
    fillRect(b, 30, 28, 4, 32, rgba(165, 130, 50));
    fillRect(b, 24, 58, 16, 4, rgba(135, 105, 40));
    fillRect(b, 20, 34, 24, 3, rgba(165, 130, 50));
    // 3 candles + flames
    [21, 31, 41].forEach((cx, i) => {
      const cy = i === 1 ? 20 : 25;
      fillRect(b, cx, cy, 3, 10, rgba(235, 225, 195));
      fillRect(b, cx + 1, cy - 4, 2, 4, rgba(255, 185, 50));
      setPx(b, cx + 1, cy - 5, rgba(255, 245, 160));
    });
  } else if (type === 'orb') {
    drawCircle(b, 32, 32, 10, rgba(180, 35, 220, 190));
    drawCircle(b, 32, 32, 6, rgba(255, 110, 240, 240));
    drawCircle(b, 32, 32, 3, rgba(255, 240, 255, 255));
  }
  return b;
}

function makeWeaponSprite(type) {
  const b = makeBuffer();
  if (type === 'blade') {
    // Silver Ritual Machete / Blade
    fillRect(b, 14, 34, 12, 6, rgba(120, 65, 30)); // grip
    fillRect(b, 25, 30, 3, 14, rgba(205, 165, 55)); // guard
    fillRect(b, 28, 32, 24, 6, rgba(200, 215, 230)); // blade
    fillRect(b, 28, 32, 22, 2, rgba(245, 252, 255)); // edge
    fillRect(b, 48, 30, 6, 4, rgba(210, 40, 45)); // blood tip
  } else if (type === 'pistol') {
    // Silver .38 Revolver / Pistol
    fillRect(b, 18, 28, 28, 7, rgba(185, 195, 205)); // barrel
    fillRect(b, 18, 28, 28, 2, rgba(235, 240, 245));
    fillRect(b, 20, 35, 9, 15, rgba(115, 65, 35)); // grip
    fillRect(b, 28, 35, 6, 5, rgba(140, 145, 155)); // trigger guard
  } else if (type === 'smg') {
    // Tommy SMG
    fillRect(b, 10, 34, 10, 10, rgba(105, 55, 28)); // stock
    fillRect(b, 20, 28, 28, 8, rgba(55, 60, 68)); // body
    fillRect(b, 48, 30, 10, 4, rgba(85, 90, 98)); // barrel
    fillRect(b, 31, 36, 6, 16, rgba(40, 44, 52)); // vertical mag
    fillRect(b, 22, 36, 5, 11, rgba(105, 55, 28)); // grip
  } else if (type === 'shotgun') {
    // Double-barrel / Pump Shotgun
    fillRect(b, 8, 34, 14, 9, rgba(125, 68, 32)); // stock
    fillRect(b, 22, 29, 34, 6, rgba(78, 82, 90)); // twin barrels
    fillRect(b, 22, 29, 34, 2, rgba(145, 150, 160));
    fillRect(b, 30, 35, 14, 4, rgba(115, 60, 28)); // pump
  } else if (type === 'sniper') {
    // Blessed Long Sniper Rifle
    fillRect(b, 6, 33, 14, 8, rgba(85, 52, 34)); // stock
    fillRect(b, 20, 30, 38, 5, rgba(45, 62, 52)); // long barrel
    fillRect(b, 24, 24, 16, 4, rgba(30, 32, 36)); // scope
    fillRect(b, 26, 25, 3, 2, rgba(95, 235, 255)); // scope lens
    fillRect(b, 29, 35, 5, 10, rgba(55, 42, 32)); // mag
  }
  return b;
}

function makeAmmoSprite(colMain, colAccent) {
  const b = makeBuffer();
  fillRect(b, 20, 28, 24, 22, rgba(35, 38, 42));
  fillRect(b, 22, 30, 20, 18, colMain);
  fillRect(b, 22, 35, 20, 6, colAccent);
  fillRect(b, 26, 25, 12, 3, rgba(220, 210, 175));
  return b;
}

function makeRelicSprite(rarity) {
  const b = makeBuffer();
  if (rarity === 'common') {
    // Silver Candle / Pocket Watch
    drawCircle(b, 32, 36, 12, rgba(175, 185, 200));
    drawCircle(b, 32, 36, 8, rgba(32, 36, 44));
    fillRect(b, 31, 30, 2, 7, rgba(230, 235, 245));
    fillRect(b, 32, 35, 5, 2, rgba(230, 235, 245));
    fillRect(b, 29, 20, 6, 5, rgba(175, 185, 200));
  } else if (rarity === 'rare') {
    // Haunted Sapphire Chalice
    fillRect(b, 23, 20, 18, 16, rgba(65, 195, 255));
    fillRect(b, 25, 22, 14, 10, rgba(165, 235, 255));
    fillRect(b, 30, 36, 4, 12, rgba(65, 195, 255));
    fillRect(b, 24, 48, 16, 4, rgba(45, 145, 220));
    fillRect(b, 30, 25, 4, 4, rgba(255, 70, 120));
  } else if (rarity === 'epic') {
    // Crystal Skull
    drawCircle(b, 32, 30, 12, rgba(200, 95, 255));
    drawCircle(b, 32, 30, 9, rgba(235, 170, 255));
    fillRect(b, 26, 38, 12, 8, rgba(200, 95, 255));
    fillRect(b, 26, 27, 4, 4, rgba(25, 8, 35));
    fillRect(b, 34, 27, 4, 4, rgba(25, 8, 35));
    setPx(b, 28, 29, rgba(255, 230, 90));
    setPx(b, 36, 29, rgba(255, 230, 90));
  } else {
    // Legendary Golden Crown
    fillRect(b, 18, 34, 28, 14, rgba(255, 205, 40));
    fillRect(b, 18, 22, 5, 12, rgba(255, 220, 75));
    fillRect(b, 29, 18, 6, 16, rgba(255, 235, 110));
    fillRect(b, 41, 22, 5, 12, rgba(255, 220, 75));
    fillRect(b, 23, 38, 4, 4, rgba(255, 45, 65));
    fillRect(b, 30, 38, 4, 4, rgba(65, 235, 255));
    fillRect(b, 37, 38, 4, 4, rgba(95, 255, 115));
  }
  return b;
}

function makeHealSprite(large = false) {
  const b = makeBuffer();
  if (large) {
    // Large Medkit Box with glowing green border and bold red cross
    fillRect(b, 15, 21, 34, 28, rgba(90, 255, 140, 120));
    fillRect(b, 17, 23, 30, 24, rgba(235, 240, 245));
    fillRect(b, 26, 18, 12, 5, rgba(160, 170, 180)); // handle
    fillRect(b, 29, 27, 6, 16, rgba(225, 35, 45)); // cross vertical
    fillRect(b, 24, 32, 16, 6, rgba(225, 35, 45)); // cross horizontal
  } else {
    // Small Bandages / Painkillers Pack
    fillRect(b, 20, 26, 24, 20, rgba(90, 255, 140, 100));
    fillRect(b, 22, 28, 20, 16, rgba(225, 230, 235));
    fillRect(b, 30, 31, 4, 10, rgba(225, 40, 50));
    fillRect(b, 27, 34, 10, 4, rgba(225, 40, 50));
  }
  return b;
}

export function createAssets() {
  return {
    walls: createWallTextures(),
    sprites: {
      whisky: makeBottleSprite(rgba(195, 105, 20), rgba(255, 205, 110), rgba(230, 220, 190), rgba(255, 120, 20, 90), 'square'),
      vodka: makeBottleSprite(rgba(145, 220, 255), rgba(235, 250, 255), rgba(30, 90, 180), rgba(80, 195, 255, 90), 'tall'),
      absinthe: makeBottleSprite(rgba(35, 205, 85), rgba(155, 255, 170), rgba(15, 65, 25), rgba(65, 255, 105, 105), 'tall'),
      rum: makeBottleSprite(rgba(95, 32, 24), rgba(185, 85, 65), rgba(215, 195, 145), rgba(220, 60, 45, 90), 'tall'),
      grappa: makeBottleSprite(rgba(235, 180, 35), rgba(255, 245, 165), rgba(165, 25, 145), rgba(255, 210, 45, 125), 'jug'),
      wine: makeBottleSprite(rgba(120, 18, 38), rgba(210, 75, 95), rgba(225, 205, 175), rgba(175, 35, 65, 80), 'tall'),
      weapon_blade: makeWeaponSprite('blade'),
      weapon_pistol: makeWeaponSprite('pistol'),
      weapon_smg: makeWeaponSprite('smg'),
      weapon_shotgun: makeWeaponSprite('shotgun'),
      weapon_sniper: makeWeaponSprite('sniper'),
      ammo_blade: makeAmmoSprite(rgba(165, 185, 205), rgba(220, 235, 255)),
      ammo_pistol: makeAmmoSprite(rgba(185, 145, 65), rgba(245, 215, 110)),
      ammo_smg: makeAmmoSprite(rgba(75, 145, 205), rgba(165, 220, 255)),
      ammo_shotgun: makeAmmoSprite(rgba(195, 45, 45), rgba(245, 195, 70)),
      ammo_sniper: makeAmmoSprite(rgba(65, 175, 115), rgba(220, 255, 165)),
      heal_small: makeHealSprite(false),
      heal_large: makeHealSprite(true),
      relic_common: makeRelicSprite('common'),
      relic_rare: makeRelicSprite('rare'),
      relic_epic: makeRelicSprite('epic'),
      relic_legendary: makeRelicSprite('legendary'),
      shadow_0: makeGhostSprite('shadow', 0),
      shadow_1: makeGhostSprite('shadow', 1),
      banshee_0: makeGhostSprite('banshee', 0),
      banshee_1: makeGhostSprite('banshee', 1),
      poltergeist_0: makeGhostSprite('poltergeist', 0),
      poltergeist_1: makeGhostSprite('poltergeist', 1),
      boss_0: makeGhostSprite('boss', 0),
      boss_1: makeGhostSprite('boss', 1),
      candelabra: makePropSprite('candelabra'),
      orb: makePropSprite('orb'),
    }
  };
}
