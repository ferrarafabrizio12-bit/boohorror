// Retro 3D Software Raycaster + Drunk Vision Shader + Pixel Weapon Renderer

import { TEX_SIZE } from './textures.js';
import { BOTTLES, RELICS } from './maps.js';

export const RENDER_W = 360;
export const RENDER_H = 220;

export class RetroEngine {
  constructor(canvas, assets) {
    this.canvas = canvas;
    this.canvas.width = RENDER_W;
    this.canvas.height = RENDER_H;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.ctx.imageSmoothingEnabled = false;

    this.assets = assets;

    // Primary framebuffer + post-process buffer for drunk warp/double vision
    this.imgData = this.ctx.createImageData(RENDER_W, RENDER_H);
    this.buf32 = new Uint32Array(this.imgData.data.buffer);
    this.postData = this.ctx.createImageData(RENDER_W, RENDER_H);
    this.post32 = new Uint32Array(this.postData.data.buffer);
    this.zBuffer = new Float32Array(RENDER_W);

    // Offscreen canvas for weapon / 2D pixel overlays
    this.hudCanvas = document.createElement('canvas');
    this.hudCanvas.width = RENDER_W;
    this.hudCanvas.height = RENDER_H;
    this.hudCtx = this.hudCanvas.getContext('2d');
    this.hudCtx.imageSmoothingEnabled = false;
  }

  render(state) {
    const {
      level,
      player,
      time,
      particles,
      projectiles,
      exitUnlocked,
      drunkVisual,
      visionRange,
      xrayActive,
      isOverpower,
      damageFlash,
      screechGlitch,
      swingProgress,
      drinkAnim,
      activeBottleId,
      activeWeaponId,
      muzzleFlash,
      bobPhase,
      speedRatio,
      brightness = 1.05,
      crtScanlines = true,
    } = state;

    const map = level.map;
    const doors = level.doors;
    const rows = level.rows;
    const cols = level.cols;

    const dirX = Math.cos(player.dir);
    const dirY = Math.sin(player.dir);
    // FOV ~ 68 deg (or slightly wider when drunk/fast)
    const fovScale = 0.66 + drunkVisual * 0.08 + (isOverpower ? 0.06 : 0);
    const planeX = -dirY * fovScale;
    const planeY = dirX * fovScale;

    // Vertical head bob + drunk stumble pitch
    const bobOffset = Math.sin(bobPhase) * (3.5 + speedRatio * 2.5);
    const pitchShift = Math.round(bobOffset + Math.sin(time * 2.3) * drunkVisual * 5);
    const horizon = (RENDER_H >> 1) + pitchShift;

    // Flashlight flicker
    const flicker =
      0.92 +
      Math.sin(time * 13.7) * 0.04 +
      (Math.sin(time * 37.3) > 0.92 ? -0.14 : 0);
    const maxVis = visionRange * flicker;

    // 1. Floor & Ceiling gradient pass (fast fill with distance darkness)
    const [flR, flG, flB] = level.floorColor;
    const [ceR, ceG, ceB] = level.ceilColor;
    const opTintR = isOverpower ? 28 : 0;
    const opTintB = isOverpower ? 36 : 0;
    const absintheTintG = xrayActive ? 14 : 0;

    for (let y = 0; y < RENDER_H; y++) {
      const dy = y - horizon;
      const isCeil = dy < 0;
      const distFactor = Math.min(1, Math.abs(dy) / (RENDER_H * 0.52));
      const visBoost = Math.min(1.15, (maxVis / 7.5));
      const shade = Math.pow(distFactor, 1.35) * visBoost;

      let r = Math.min(255, Math.floor((isCeil ? ceR : flR) * shade + opTintR * 0.35));
      let g = Math.min(255, Math.floor((isCeil ? ceG : flG) * shade + absintheTintG * shade));
      let b = Math.min(255, Math.floor((isCeil ? ceB : flB) * shade + opTintB * 0.35));

      // Subtle checkerboard floor bands
      if (!isCeil && ((y + Math.floor(time * 0)) & 3) === 0) {
        r = (r * 0.9) | 0;
        g = (g * 0.9) | 0;
        b = (b * 0.9) | 0;
      }

      const rowCol = (0xff << 24) | (b << 16) | (g << 8) | r;
      const rowOff = y * RENDER_W;
      this.buf32.fill(rowCol, rowOff, rowOff + RENDER_W);
    }

    // 2. 3D Wall Raycasting (DDA)
    for (let x = 0; x < RENDER_W; x++) {
      const cameraX = (2 * x) / RENDER_W - 1;
      const rayDirX = dirX + planeX * cameraX;
      const rayDirY = dirY + planeY * cameraX;

      let mapX = Math.floor(player.x);
      let mapY = Math.floor(player.y);

      const deltaDistX = rayDirX === 0 ? 1e30 : Math.abs(1 / rayDirX);
      const deltaDistY = rayDirY === 0 ? 1e30 : Math.abs(1 / rayDirY);

      let stepX, stepY, sideDistX, sideDistY;
      if (rayDirX < 0) {
        stepX = -1;
        sideDistX = (player.x - mapX) * deltaDistX;
      } else {
        stepX = 1;
        sideDistX = (mapX + 1.0 - player.x) * deltaDistX;
      }
      if (rayDirY < 0) {
        stepY = -1;
        sideDistY = (player.y - mapY) * deltaDistY;
      } else {
        stepY = 1;
        sideDistY = (mapY + 1.0 - player.y) * deltaDistY;
      }

      let hit = 0;
      let side = 0;
      let steps = 0;
      let doorSlide = 0;

      while (hit === 0 && steps < 48) {
        steps++;
        if (sideDistX < sideDistY) {
          sideDistX += deltaDistX;
          mapX += stepX;
          side = 0;
        } else {
          sideDistY += deltaDistY;
          mapY += stepY;
          side = 1;
        }

        if (mapX < 0 || mapX >= cols || mapY < 0 || mapY >= rows) {
          hit = 1;
          break;
        }

        const cell = map[mapY][mapX];
        if (cell > 0) {
          if (cell === 6 || cell === 9) {
            const d = doors.get(`${mapX},${mapY}`);
            const openAmt = d ? d.open : 0;
            if (openAmt >= 0.95) continue;
            let perp = side === 0 ? sideDistX - deltaDistX : sideDistY - deltaDistY;
            let wx = side === 0 ? player.y + perp * rayDirY : player.x + perp * rayDirX;
            wx -= Math.floor(wx);
            if (wx < openAmt) continue;
            doorSlide = openAmt;
          }
          hit = cell;
        }
      }

      let perpWallDist = side === 0 ? sideDistX - deltaDistX : sideDistY - deltaDistY;
      if (perpWallDist < 0.05) perpWallDist = 0.05;
      this.zBuffer[x] = perpWallDist;

      const lineHeight = Math.floor(RENDER_H / perpWallDist);
      let drawStart = Math.floor(-lineHeight / 2 + horizon);
      let drawEnd = Math.floor(lineHeight / 2 + horizon);
      if (drawStart < 0) drawStart = 0;
      if (drawEnd >= RENDER_H) drawEnd = RENDER_H - 1;

      let wallX = side === 0 ? player.y + perpWallDist * rayDirY : player.x + perpWallDist * rayDirX;
      wallX -= Math.floor(wallX);
      if (hit === 6 || hit === 9) wallX = Math.max(0, wallX - doorSlide);

      let texX = Math.floor(wallX * TEX_SIZE);
      if (side === 0 && rayDirX > 0) texX = TEX_SIZE - texX - 1;
      if (side === 1 && rayDirY < 0) texX = TEX_SIZE - texX - 1;
      texX &= 63;

      const tex = this.assets.walls[hit] || this.assets.walls[1];
      const step = TEX_SIZE / lineHeight;
      let texPos = (drawStart - horizon + lineHeight / 2) * step;

      // Distance fog shading
      let light = Math.max(0.03, Math.min(1.05, 1.0 - perpWallDist / maxVis));
      if (side === 1) light *= 0.76;
      // Exit gate eerie pulse
      const isGate = hit === 7;
      const gatePulse = isGate ? 0.5 + 0.5 * Math.sin(time * 5) : 0;

      for (let y = drawStart; y <= drawEnd; y++) {
        const texY = Math.floor(texPos) & 63;
        texPos += step;
        const c = tex[texY * TEX_SIZE + texX];
        let r = c & 0xff;
        let g = (c >> 8) & 0xff;
        let b = (c >> 16) & 0xff;

        r = Math.floor(r * light);
        g = Math.floor(g * light);
        b = Math.floor(b * light);

        if (isGate) {
          if (exitUnlocked) {
            g = Math.min(255, g + Math.floor(65 * gatePulse));
          } else {
            r = Math.min(255, r + Math.floor(75 * gatePulse));
          }
        } else if (isOverpower) {
          r = Math.min(255, r + 14);
          b = Math.min(255, b + 18);
        } else if (xrayActive) {
          g = Math.min(255, g + 12);
        }

        this.buf32[y * RENDER_W + x] = (0xff << 24) | (b << 16) | (g << 8) | r;
      }
    }

    // 3. Collect & Sort Sprites (Items, Props, Projectiles, Ghosts, 3D Particles)
    const spriteList = [];

    for (const item of level.items) {
      if (item.collected) continue;
      const bob = Math.sin(time * 3.4 + item.bobOffset) * 0.07;
      let tex = this.assets.sprites[item.type];
      let scale = 0.52;
      let zOffset = 0.28 + bob;
      if (item.kind === 'weapon') {
        tex = this.assets.sprites[`weapon_${item.type}`];
        scale = 0.62;
        zOffset = 0.25 + bob;
      } else if (item.kind === 'ammo') {
        tex = this.assets.sprites[item.type];
        scale = 0.44;
        zOffset = 0.34 + bob * 0.6;
      } else if (item.kind === 'heal') {
        tex = this.assets.sprites[item.type];
        scale = item.type === 'heal_large' ? 0.58 : 0.48;
        zOffset = 0.28 + bob;
      } else if (item.kind === 'relic') {
        tex = this.assets.sprites[RELICS[item.type].sprite];
        scale = 0.52;
        zOffset = 0.24 + bob;
      }
      spriteList.push({
        x: item.x,
        y: item.y,
        tex,
        scale,
        zOffset,
        kind: item.kind === 'relic' ? 'relic' : item.kind === 'weapon' ? 'weapon' : 'item',
        glow: true,
      });
    }

    for (const prop of level.props) {
      spriteList.push({
        x: prop.x,
        y: prop.y,
        tex: this.assets.sprites[prop.type],
        scale: 0.85,
        zOffset: 0.1,
        kind: 'prop',
        glow: true,
      });
    }

    for (const proj of projectiles) {
      spriteList.push({
        x: proj.x,
        y: proj.y,
        tex: this.assets.sprites.orb,
        scale: 0.36,
        zOffset: 0.05,
        kind: 'orb',
        glow: true,
      });
    }

    for (const g of level.ghosts) {
      if (g.dead) continue;
      const frame = (g.state === 'attack' || g.hurtTimer > 0 || Math.sin(time * 6 + g.bobOffset) > 0.55) ? 1 : 0;
      const texKey = `${g.type}_${frame}`;
      const hover = Math.sin(time * 4.2 + g.bobOffset) * 0.09;
      spriteList.push({
        x: g.x,
        y: g.y,
        tex: this.assets.sprites[texKey],
        scale: g.isBoss ? 1.25 : 0.92,
        zOffset: g.isBoss ? -0.08 + hover : 0.02 + hover,
        kind: 'ghost',
        ghost: g,
      });
    }

    // Distance sort (far to near)
    for (const sp of spriteList) {
      const dx = sp.x - player.x;
      const dy = sp.y - player.y;
      sp.distSq = dx * dx + dy * dy;
    }
    spriteList.sort((a, b) => b.distSq - a.distSq);

    const invDet = 1.0 / (planeX * dirY - dirX * planeY);

    for (const sp of spriteList) {
      const relX = sp.x - player.x;
      const relY = sp.y - player.y;
      const transformX = invDet * (dirY * relX - dirX * relY);
      const transformY = invDet * (-planeY * relX + planeX * relY);
      if (transformY <= 0.15) continue;

      const spriteScreenX = Math.floor((RENDER_W / 2) * (1 + transformX / transformY));
      const vMove = Math.floor((sp.zOffset * RENDER_H) / transformY);
      const spriteSize = Math.abs(Math.floor((RENDER_H / transformY) * sp.scale));

      let drawStartY = Math.floor(-spriteSize / 2 + horizon + vMove);
      let drawEndY = Math.floor(spriteSize / 2 + horizon + vMove);
      let drawStartX = Math.floor(-spriteSize / 2 + spriteScreenX);
      let drawEndX = Math.floor(spriteSize / 2 + spriteScreenX);

      if (drawEndX < 0 || drawStartX >= RENDER_W || drawEndY < 0 || drawStartY >= RENDER_H) continue;

      const sStartY = Math.max(0, drawStartY);
      const sEndY = Math.min(RENDER_H - 1, drawEndY);
      const sStartX = Math.max(0, drawStartX);
      const sEndX = Math.min(RENDER_W - 1, drawEndX);

      let light = sp.glow
        ? Math.max(0.28, Math.min(1.1, 1.15 - transformY / (maxVis * 1.15)))
        : Math.max(0.05, Math.min(1.05, 1.0 - transformY / maxVis));

      const isGhost = sp.kind === 'ghost';
      const gRef = sp.ghost;
      const isHurt = isGhost && gRef.hurtTimer > 0;
      const shadowCloak = isGhost && gRef.semiInvisible && !xrayActive;

      // X-Ray vision through walls when Assenzio is active!
      const xrayVisible = xrayActive && (isGhost || sp.kind === 'item' || sp.kind === 'relic' || sp.kind === 'weapon');

      for (let stripe = sStartX; stripe <= sEndX; stripe++) {
        const texX = Math.floor(((stripe - drawStartX) * TEX_SIZE) / spriteSize);
        if (texX < 0 || texX >= TEX_SIZE) continue;

        const occluded = transformY >= this.zBuffer[stripe];
        if (occluded && !xrayVisible) continue;

        for (let y = sStartY; y <= sEndY; y++) {
          const texY = Math.floor(((y - drawStartY) * TEX_SIZE) / spriteSize);
          if (texY < 0 || texY >= TEX_SIZE) continue;
          const col = sp.tex[texY * TEX_SIZE + texX];
          const a = (col >>> 24) & 0xff;
          if (a < 25) continue;

          // X-Ray silhouette if behind wall
          if (occluded && xrayVisible) {
            if (((stripe + y) & 1) === 0) {
              const xr = isGhost ? 255 : sp.kind === 'relic' ? 255 : 90;
              const xg = isGhost ? 85 : sp.kind === 'relic' ? 215 : 255;
              const xb = isGhost ? 110 : sp.kind === 'relic' ? 60 : 120;
              this.buf32[y * RENDER_W + stripe] = (0xff << 24) | (xb << 16) | (xg << 8) | xr;
            }
            continue;
          }

          // Shadow ghost shimmer (semi-transparent)
          if (shadowCloak && ((stripe ^ y) & 1) === 0 && transformY > 2.2) continue;

          let r = col & 0xff;
          let g = (col >> 8) & 0xff;
          let b = (col >> 16) & 0xff;

          if (isHurt) {
            r = Math.min(255, r + 170);
            g = Math.floor(g * 0.35);
            b = Math.floor(b * 0.35);
          } else {
            r = Math.min(255, Math.floor(r * light));
            g = Math.min(255, Math.floor(g * light));
            b = Math.min(255, Math.floor(b * light));
          }

          if (a < 220) {
            const bg = this.buf32[y * RENDER_W + stripe];
            const br = bg & 0xff;
            const bgG = (bg >> 8) & 0xff;
            const bb = (bg >> 16) & 0xff;
            const af = a / 255;
            r = Math.floor(r * af + br * (1 - af));
            g = Math.floor(g * af + bgG * (1 - af));
            b = Math.floor(b * af + bb * (1 - af));
          }

          this.buf32[y * RENDER_W + stripe] = (0xff << 24) | (b << 16) | (g << 8) | r;
        }
      }

      // Draw tiny boss/damaged ghost HP bar above sprite
      if (isGhost && (gRef.hp < gRef.maxHp || gRef.isBoss) && transformY < 8) {
        const barW = Math.max(12, Math.min(60, Math.floor(spriteSize * 0.6)));
        const bx0 = Math.max(2, spriteScreenX - (barW >> 1));
        const by = Math.max(4, drawStartY - 5);
        const ratio = Math.max(0, gRef.hp / gRef.maxHp);
        const fillW = Math.floor(barW * ratio);
        for (let bx = bx0; bx < Math.min(RENDER_W - 2, bx0 + barW); bx++) {
          if (transformY >= this.zBuffer[bx]) continue;
          const isFill = bx - bx0 < fillW;
          const col = isFill
            ? (gRef.isBoss ? 0xff3030ff : 0xff50e650)
            : 0xff221822;
          this.buf32[by * RENDER_W + bx] = col;
          this.buf32[(by + 1) * RENDER_W + bx] = col;
        }
      }
    }

    // 4. 3D Shatter / Ectoplasm / Glass Particles
    for (const pt of particles) {
      const relX = pt.x - player.x;
      const relY = pt.y - player.y;
      const tx = invDet * (dirY * relX - dirX * relY);
      const ty = invDet * (-planeY * relX + planeX * relY);
      if (ty <= 0.15) continue;
      const sx = Math.floor((RENDER_W / 2) * (1 + tx / ty));
      const sy = Math.floor(horizon + ((pt.z * RENDER_H) / ty));
      const sz = Math.max(1, Math.min(5, Math.floor((pt.size * RENDER_H) / ty)));
      if (sx < 0 || sx >= RENDER_W || sy < 0 || sy >= RENDER_H) continue;
      if (ty >= this.zBuffer[sx]) continue;
      for (let py = sy; py < Math.min(RENDER_H, sy + sz); py++) {
        for (let px = sx; px < Math.min(RENDER_W, sx + sz); px++) {
          this.buf32[py * RENDER_W + px] = pt.col;
        }
      }
    }

    // 5. Drunk Vision Post-Processor (Wave Warp + Double Vision + Chromatic Shift + Damage/Glitch + Brightness)
    this._applyDrunkAndHorrorPostFX(time, drunkVisual, isOverpower, damageFlash, screechGlitch, brightness, crtScanlines);

    // 6. Draw First-Person Hands / Weapon / Bottle Chug onto canvas
    this._drawFirstPersonOverlay(
      time,
      swingProgress,
      drinkAnim,
      activeBottleId,
      activeWeaponId || 'fists',
      muzzleFlash || 0,
      isOverpower,
      drunkVisual,
      bobPhase
    );
  }

  _applyDrunkAndHorrorPostFX(time, drunk, isOverpower, damageFlash, screechGlitch, brightness = 1.05, crtScanlines = true) {
    const src = this.buf32;
    const dst = this.post32;

    const wobbleAmp = drunk * 4.5 + (isOverpower ? 1.8 : 0);
    const dblShiftX = Math.round(Math.sin(time * 2.7) * drunk * 11);
    const dblShiftY = Math.round(Math.cos(time * 1.9) * drunk * 4);
    const chromaShift = Math.round(drunk * 2.5 + (isOverpower ? 1.5 : 0) + (screechGlitch > 0 ? 5 : 0));
    const dblMix = Math.min(0.45, drunk * 0.42);
    const dmgAmt = Math.min(0.75, damageFlash);

    for (let y = 0; y < RENDER_H; y++) {
      const rowOff = y * RENDER_W;
      const scanDim = crtScanlines && (y & 1) === 1 ? 0.91 : 1.0;
      const rowBright = brightness * scanDim;

      // Scanline wave distortion when drunk + glitch tear during ghost screech
      let waveX = wobbleAmp > 0.1 ? Math.round(Math.sin(y * 0.085 + time * 5.2) * wobbleAmp) : 0;
      if (screechGlitch > 0 && ((y + Math.floor(time * 60)) % 17 < 4)) {
        waveX += Math.round((Math.random() - 0.5) * 26 * screechGlitch);
      }

      const dblY = Math.max(0, Math.min(RENDER_H - 1, y + dblShiftY));
      const dblRowOff = dblY * RENDER_W;

      for (let x = 0; x < RENDER_W; x++) {
        const sx = Math.max(0, Math.min(RENDER_W - 1, x + waveX));
        const base = src[rowOff + sx];

        let r = base & 0xff;
        let g = (base >> 8) & 0xff;
        let b = (base >> 16) & 0xff;

        // Chromatic aberration (RGB split)
        if (chromaShift > 0) {
          const rx = Math.max(0, Math.min(RENDER_W - 1, sx - chromaShift));
          const bx = Math.max(0, Math.min(RENDER_W - 1, sx + chromaShift));
          r = (r + (src[rowOff + rx] & 0xff)) >> 1;
          b = (b + ((src[rowOff + bx] >> 16) & 0xff)) >> 1;
        }

        // Double vision ghosting!
        if (dblMix > 0.04) {
          const dx = Math.max(0, Math.min(RENDER_W - 1, sx + dblShiftX));
          const dc = src[dblRowOff + dx];
          const dr = dc & 0xff;
          const dg = (dc >> 8) & 0xff;
          const db = (dc >> 16) & 0xff;
          r = Math.floor(r * (1 - dblMix) + dr * dblMix);
          g = Math.floor(g * (1 - dblMix) + dg * dblMix);
          b = Math.floor(b * (1 - dblMix) + db * dblMix);
        }

        // Brightness + CRT scanline
        if (rowBright !== 1.0) {
          r = Math.min(255, Math.floor(r * rowBright));
          g = Math.min(255, Math.floor(g * rowBright));
          b = Math.min(255, Math.floor(b * rowBright));
        }

        // Damage red vignette flash
        if (dmgAmt > 0.02) {
          r = Math.min(255, Math.floor(r + 190 * dmgAmt));
          g = Math.floor(g * (1 - dmgAmt * 0.65));
          b = Math.floor(b * (1 - dmgAmt * 0.65));
        }

        // Screech static noise
        if (screechGlitch > 0.05 && Math.random() < 0.14 * screechGlitch) {
          const n = 160 + ((Math.random() * 95) | 0);
          r = g = b = n;
        }

        dst[rowOff + x] = (0xff << 24) | (b << 16) | (g << 8) | r;
      }
    }

    this.ctx.putImageData(this.postData, 0, 0);
  }

  _drawFirstPersonOverlay(time, swingProgress, drinkAnim, activeBottleId, activeWeaponId, muzzleFlash, isOverpower, drunk, bobPhase) {
    const hctx = this.hudCtx;
    hctx.clearRect(0, 0, RENDER_W, RENDER_H);

    const idleX = Math.sin(bobPhase * 0.5) * 6 + Math.sin(time * 2.8) * drunk * 7;
    const idleY = Math.abs(Math.cos(bobPhase * 0.5)) * 6;

    // Bottle Chug Animation (brings bottle up to mouth!)
    if (drinkAnim > 0) {
      const bInfo = BOTTLES[activeBottleId] || BOTTLES.whisky;
      const t = Math.sin(drinkAnim * Math.PI);
      hctx.save();
      hctx.translate(RENDER_W * 0.54 + (1 - t) * 55, RENDER_H - 35 - t * 68);
      hctx.rotate(-t * 1.15);
      hctx.fillStyle = bInfo.color;
      hctx.fillRect(-12, -26, 24, 52);
      hctx.fillRect(-6, -44, 12, 20);
      hctx.fillStyle = '#e8dcc8';
      hctx.fillRect(-10, -14, 20, 18);
      hctx.fillStyle = '#111';
      hctx.font = 'bold 7px monospace';
      hctx.fillText('XXX', -7, -2);
      hctx.restore();
    }

    const swingCurve = swingProgress > 0 ? Math.sin(swingProgress * Math.PI) : 0;
    const isGun = activeWeaponId === 'pistol' || activeWeaponId === 'smg' || activeWeaponId === 'shotgun' || activeWeaponId === 'sniper';

    // Muzzle flash glow
    if (isGun && muzzleFlash > 0) {
      const fx = RENDER_W * 0.58;
      const fy = RENDER_H - 68;
      hctx.fillStyle = `rgba(255, 220, 90, ${Math.min(0.85, muzzleFlash * 0.9)})`;
      hctx.beginPath();
      hctx.arc(fx, fy, 16 + muzzleFlash * 14, 0, Math.PI * 2);
      hctx.fill();
      hctx.fillStyle = '#fff8d0';
      hctx.fillRect(fx - 6, fy - 6, 12, 12);
    }

    // Right hand equipped weapon
    hctx.save();
    if (isGun) {
      const recoilY = swingCurve * 14;
      const recoilRot = -swingCurve * 0.16;
      const gx = RENDER_W * 0.62 + idleX;
      const gy = RENDER_H - 12 + idleY + recoilY;
      hctx.translate(gx, gy);
      hctx.rotate(recoilRot + Math.sin(time * 3.1) * drunk * 0.08);

      if (activeWeaponId === 'pistol') {
        hctx.fillStyle = '#d49a74';
        hctx.fillRect(-10, -24, 20, 32);
        hctx.fillStyle = '#b8c4d0';
        hctx.fillRect(-7, -64, 14, 44);
        hctx.fillStyle = '#eef4fa';
        hctx.fillRect(-5, -64, 4, 42);
        hctx.fillStyle = '#333';
        hctx.fillRect(-3, -67, 6, 3);
      } else if (activeWeaponId === 'smg') {
        hctx.fillStyle = '#3c424c';
        hctx.fillRect(-12, -56, 24, 44);
        hctx.fillStyle = '#687280';
        hctx.fillRect(-5, -80, 10, 26);
        hctx.fillStyle = '#22262c';
        hctx.fillRect(10, -40, 16, 8);
        hctx.fillStyle = '#c48d6a';
        hctx.fillRect(-10, -20, 20, 26);
      } else if (activeWeaponId === 'shotgun') {
        hctx.fillStyle = '#6e3b1e';
        hctx.fillRect(-13, -32, 26, 40);
        hctx.fillStyle = '#4e545e';
        hctx.fillRect(-11, -84, 9, 54);
        hctx.fillRect(2, -84, 9, 54);
        hctx.fillStyle = '#9aa2ae';
        hctx.fillRect(-9, -84, 3, 52);
        hctx.fillRect(4, -84, 3, 52);
      } else if (activeWeaponId === 'sniper') {
        hctx.fillStyle = '#35483d';
        hctx.fillRect(-6, -96, 12, 76);
        hctx.fillStyle = '#5a3822';
        hctx.fillRect(-10, -34, 20, 42);
        // Scope mounted on top
        hctx.fillStyle = '#1e2228';
        hctx.fillRect(-8, -68, 16, 26);
        hctx.fillStyle = '#64f0ff';
        hctx.fillRect(-5, -66, 10, 6);
      }
    } else if (activeWeaponId === 'blade') {
      const wx = RENDER_W * 0.74 + idleX - swingCurve * 130;
      const wy = RENDER_H - 18 + idleY - swingCurve * 48;
      hctx.translate(wx, wy);
      hctx.rotate(-0.25 - swingCurve * 1.15 + Math.sin(time * 3.1) * drunk * 0.1);
      hctx.fillStyle = '#d49a74';
      hctx.fillRect(-12, -16, 24, 30);
      hctx.fillStyle = '#d6ad3e';
      hctx.fillRect(-18, -22, 36, 6);
      hctx.fillStyle = '#c6d9ec';
      hctx.beginPath();
      hctx.moveTo(-7, -22);
      hctx.lineTo(-4, -92);
      hctx.lineTo(8, -78);
      hctx.lineTo(7, -22);
      hctx.closePath();
      hctx.fill();
      hctx.fillStyle = '#ffffff';
      hctx.fillRect(-4, -86, 3, 62);
    } else {
      // Fists / Broken Bottle
      const wx = RENDER_W * 0.74 + idleX - swingCurve * 110;
      const wy = RENDER_H - 18 + idleY - swingCurve * 55;
      hctx.translate(wx, wy);
      hctx.rotate(-swingCurve * 0.85 + Math.sin(time * 3.1) * drunk * 0.12);

      if (isOverpower) {
        hctx.fillStyle = 'rgba(255, 200, 40, 0.32)';
        hctx.fillRect(-26, -88, 52, 95);
        hctx.fillStyle = '#7aff9a';
        hctx.beginPath();
        hctx.moveTo(-14, -38);
        hctx.lineTo(-10, -76);
        hctx.lineTo(-2, -56);
        hctx.lineTo(6, -82);
        hctx.lineTo(13, -54);
        hctx.lineTo(15, -38);
        hctx.closePath();
        hctx.fill();
        hctx.fillStyle = '#256e38';
        hctx.fillRect(-14, -40, 28, 36);
        hctx.fillStyle = '#d49a74';
        hctx.fillRect(-16, -12, 34, 34);
        hctx.fillStyle = '#8b573b';
        hctx.fillRect(-16, -12, 34, 5);
      } else {
        hctx.fillStyle = '#c48d6a';
        hctx.fillRect(-18, -32, 36, 48);
        hctx.fillStyle = '#8e5d42';
        hctx.fillRect(-18, -32, 36, 6);
        hctx.fillRect(-8, -32, 2, 16);
        hctx.fillRect(2, -32, 2, 16);
      }
    }
    hctx.restore();

    // Left hand dim lighter flame (when unarmed & not overpowered)
    if (!isOverpower && drinkAnim <= 0 && activeWeaponId === 'fists') {
      const lx = 58 - idleX * 0.7;
      const ly = RENDER_H - 14 + idleY;
      hctx.fillStyle = '#555a60';
      hctx.fillRect(lx - 8, ly - 18, 16, 28);
      const fl = 4 + Math.sin(time * 21) * 2;
      hctx.fillStyle = 'rgba(255, 160, 40, 0.35)';
      hctx.beginPath();
      hctx.arc(lx, ly - 26, 12 + fl, 0, Math.PI * 2);
      hctx.fill();
      hctx.fillStyle = '#ffbb33';
      hctx.fillRect(lx - 2, ly - 28 - fl, 4, 8 + fl);
      hctx.fillStyle = '#fff5aa';
      hctx.fillRect(lx - 1, ly - 24, 2, 5);
    }

    // Center crosshair (sways slightly with drunkness; sniper shows fine cross)
    const cx = (RENDER_W >> 1) + Math.round(Math.sin(time * 3.4) * drunk * 4);
    const cy = (RENDER_H >> 1) + Math.round(Math.cos(time * 2.7) * drunk * 3);
    hctx.fillStyle = activeWeaponId === 'sniper' ? '#80ff9c' : isOverpower ? '#ffd73b' : 'rgba(255,255,255,0.65)';
    const gap = activeWeaponId === 'shotgun' ? 4 : 2;
    const len = activeWeaponId === 'sniper' ? 7 : 3;
    hctx.fillRect(cx - gap - len, cy, len, 1);
    hctx.fillRect(cx + gap + 1, cy, len, 1);
    hctx.fillRect(cx, cy - gap - len, 1, len);
    hctx.fillRect(cx, cy + gap + 1, 1, len);

    this.ctx.drawImage(this.hudCanvas, 0, 0);
  }
}
