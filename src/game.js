// Main Game Logic: Roguelike Drunkard FPS, Weapons & Drops, Secret Areas, Relics & High Score

import { createAssets, rgba } from './textures.js';
import {
  AMMO_PACKS,
  BOTTLES,
  RARITY_INFO,
  RELICS,
  WEAPONS,
  generateLevel,
} from './maps.js';
import { RetroEngine } from './engine.js';
import { SoundEngine } from './audio.js';

const HIGHSCORE_KEY = 'bohorror_highscore_v1';

export class BohorrorGame {
  constructor(dom) {
    this.dom = dom;
    this.assets = createAssets();
    this.engine = new RetroEngine(dom.canvas, this.assets);
    this.audio = new SoundEngine();

    this.state = 'menu'; // 'menu' | 'playing' | 'paused' | 'exit_choice' | 'gameover' | 'victory'
    this.floorNum = 1;
    this.level = null;

    this.time = 0;
    this.score = 0;
    this.highScore = this._loadHighScore();
    this.comboCount = 0;
    this.comboTimer = 0;

    this.player = {
      x: 1.5,
      y: 1.5,
      dir: 0,
      hp: 100,
      maxHp: 100,
      bac: 0,
      drunkVisual: 0,
      overpower: false,
      hangoverTimer: 0,
      inventory: [null, null, null, null], // 4 bottle slots
      selectedSlot: 0,
      weapons: ['fists', null, null, null], // slot 0 always fists, 1..3 found weapons
      activeWeaponSlot: 0,
      ammo: {
        blade: 0,
        pistol: 0,
        smg: 0,
        shotgun: 0,
        sniper: 0,
      },
      buffs: {
        whisky: 0,
        vodka: 0,
        absinthe: 0,
        rum: 0,
        grappa: 0,
        wine: 0,
      },
      attackCd: 0,
      swingAnim: 0,
      muzzleFlash: 0,
      drinkAnim: 0,
      lastDrankId: 'whisky',
      bobPhase: 0,
      stepAccum: 0,
      hiccupTimer: 4,
    };

    this.collectedRelics = [];
    this.scoreBreakdown = this._emptyBreakdown();

    this.particles = [];
    this.projectiles = [];
    this.explored = new Set();

    this.damageFlash = 0;
    this.screechGlitch = 0;
    this.screenShake = 0;
    this.hitstop = 0;
    this.bannerTimer = 0;

    this.keys = new Set();
    this.firingHeld = false;
    this.pointerLocked = false;
    this.ignoreLockPause = false;
    this.lastTs = 0;

    this._bindInput();
    this._syncHomeHighScore();
  }

  _emptyBreakdown() {
    return {
      fistKillsCount: 0,
      fistKillsScore: 0,
      weaponKillsCount: 0,
      weaponKillsScore: 0,
      alcoholCount: 0,
      alcoholScore: 0,
      secretsCount: 0,
      secretsScore: 0,
      relicsScore: 0,
      floorClearScore: 0,
      escapeBonus: 0,
    };
  }

  _loadHighScore() {
    try {
      const v = parseInt(localStorage.getItem(HIGHSCORE_KEY) || '0', 10);
      return Number.isFinite(v) ? v : 0;
    } catch {
      return 0;
    }
  }

  _saveHighScore() {
    if (this.score > this.highScore) {
      this.highScore = this.score;
      try {
        localStorage.setItem(HIGHSCORE_KEY, String(this.highScore));
      } catch {}
      this._syncHomeHighScore();
      return true;
    }
    return false;
  }

  _syncHomeHighScore() {
    if (this.dom.homeHighScore) {
      this.dom.homeHighScore.textContent = `HIGH SCORE ATTUALE: ${this.highScore} PT`;
    }
  }

  _bindInput() {
    window.addEventListener('keydown', (e) => {
      const code = e.code;

      if (code === 'Escape' || code === 'KeyP') {
        if (this.state === 'playing') {
          e.preventDefault();
          this.pauseGame();
          return;
        }
        if (this.state === 'paused') {
          e.preventDefault();
          this.resumeGame();
          return;
        }
      }

      this.keys.add(code);
      if (this.state !== 'playing') return;

      if (code === 'Digit1') this.useBottleSlot(0);
      else if (code === 'Digit2') this.useBottleSlot(1);
      else if (code === 'Digit3') this.useBottleSlot(2);
      else if (code === 'Digit4') this.useBottleSlot(3);
      else if (code === 'KeyF') this.useBottleSlot(this.player.selectedSlot);
      else if (code === 'KeyZ') this.selectWeaponSlot(0);
      else if (code === 'KeyX') this.selectWeaponSlot(1);
      else if (code === 'KeyC') this.selectWeaponSlot(2);
      else if (code === 'KeyV') this.selectWeaponSlot(3);
      else if (code === 'Tab' || code === 'KeyR') {
        e.preventDefault();
        this.cycleWeapon();
      } else if (code === 'KeyG') {
        this.dropActiveWeapon();
      } else if (code === 'KeyE') {
        this.tryInteractDoor();
      } else if (code === 'Space') {
        e.preventDefault();
        this.firingHeld = true;
        this.tryAttack();
      } else if (code === 'KeyM') {
        this.toggleMute();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      if (e.code === 'Space') this.firingHeld = false;
    });

    this.dom.canvas.addEventListener('mousedown', (e) => {
      if (this.state !== 'playing') return;
      this.audio.init();
      if (e.button === 0) {
        if (!this.pointerLocked && this.dom.canvas.requestPointerLock) {
          this.dom.canvas.requestPointerLock();
        }
        this.firingHeld = true;
        this.tryAttack();
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.firingHeld = false;
    });

    this.dom.canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      if (this.state === 'playing') {
        this.useBottleSlot(this.player.selectedSlot);
      }
    });

    window.addEventListener('wheel', (e) => {
      if (this.state !== 'playing') return;
      const dir = e.deltaY > 0 ? 1 : -1;
      this.player.selectedSlot = (this.player.selectedSlot + dir + 4) % 4;
      this._updateHud();
    });

    document.addEventListener('pointerlockchange', () => {
      const wasLocked = this.pointerLocked;
      this.pointerLocked = document.pointerLockElement === this.dom.canvas;
      this.dom.lockHint.style.display = this.state === 'playing' && !this.pointerLocked ? 'block' : 'none';

      // When user presses ESC while pointer-locked, browser exits pointer lock: open Pause menu!
      if (wasLocked && !this.pointerLocked && this.state === 'playing' && !this.ignoreLockPause) {
        this.pauseGame();
      }
      this.ignoreLockPause = false;
    });

    document.addEventListener('mousemove', (e) => {
      if (this.state === 'playing' && this.pointerLocked) {
        const swaySens = 0.0024 * (1 + this.player.drunkVisual * 0.25);
        this.player.dir += e.movementX * swaySens;
      }
    });
  }

  _releasePointer() {
    if (document.pointerLockElement) {
      this.ignoreLockPause = true;
      document.exitPointerLock();
    }
  }

  toggleMute() {
    this.audio.setMuted(!this.audio.muted);
    this.dom.muteBtn.textContent = this.audio.muted ? 'AUDIO: OFF (M)' : 'AUDIO: ON (M)';
  }

  startNewGame() {
    this.audio.init();
    this.floorNum = 1;
    this.score = 0;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.collectedRelics = [];
    this.scoreBreakdown = this._emptyBreakdown();

    this.player.hp = 100;
    this.player.bac = 0;
    this.player.drunkVisual = 0;
    this.player.overpower = false;
    this.player.hangoverTimer = 0;
    this.player.inventory = ['whisky', null, null, null];
    this.player.selectedSlot = 0;
    this.player.weapons = ['fists', null, null, null];
    this.player.activeWeaponSlot = 0;
    this.player.ammo = { blade: 0, pistol: 0, smg: 0, shotgun: 0, sniper: 0 };
    Object.keys(this.player.buffs).forEach((k) => (this.player.buffs[k] = 0));

    this.firingHeld = false;
    this.loadLevel(1);
    this.state = 'playing';

    this.dom.overlay.style.display = 'none';
    this.dom.pauseOverlay.style.display = 'none';
    this.dom.exitOverlay.style.display = 'none';
    this.dom.endOverlay.style.display = 'none';
    this.dom.hud.style.display = 'flex';
    this.dom.lockHint.style.display = this.pointerLocked ? 'none' : 'block';
    this._showBanner('PIANO 1: CERCA ALCOL, ARMI E SEGRETI!', '#ffd73b', 3.4);
  }

  pauseGame() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.firingHeld = false;
    this.keys.clear();
    this._releasePointer();
    this.dom.canvas.style.transform = 'none';
    this.dom.pauseScore.textContent = `Score attuale: ${this.score} PT  |  Piano ${this.floorNum}`;
    this.dom.pauseOverlay.style.display = 'flex';
  }

  resumeGame() {
    if (this.state !== 'paused') return;
    this.state = 'playing';
    this.dom.pauseOverlay.style.display = 'none';
    this.lastTs = performance.now();
    if (this.dom.canvas.requestPointerLock) {
      try { this.dom.canvas.requestPointerLock(); } catch {}
    }
  }

  goHome() {
    this.state = 'menu';
    this.firingHeld = false;
    this.keys.clear();
    this._releasePointer();
    this.dom.canvas.style.transform = 'none';
    this.dom.pauseOverlay.style.display = 'none';
    this.dom.exitOverlay.style.display = 'none';
    this.dom.endOverlay.style.display = 'none';
    this.dom.hud.style.display = 'none';
    this.dom.lockHint.style.display = 'none';
    this.loadLevel(1);
    this._syncHomeHighScore();
    this.dom.overlay.style.display = 'flex';
  }

  loadLevel(floorNum) {
    this.floorNum = floorNum;
    this.level = generateLevel(floorNum);
    this.player.x = this.level.playerStart.x;
    this.player.y = this.level.playerStart.y;
    this.player.dir = this.level.playerStart.dir;
    this.particles = [];
    this.projectiles = [];
    this.explored.clear();
    this._markExplored();
    this._updateHud();
  }

  continueToNextFloor() {
    this.audio.playLevelClear();
    const clearBonus = 300 * this.floorNum;
    this.score += clearBonus;
    this.scoreBreakdown.floorClearScore += clearBonus;
    this.player.hp = Math.min(this.player.maxHp, this.player.hp + 25);

    this.dom.exitOverlay.style.display = 'none';
    this.loadLevel(this.floorNum + 1);
    this.state = 'playing';
    this._showBanner(`${this.level.title} (+${clearBonus} PT BONUS!)`, '#64d8ff', 3.4);
  }

  escapeHouse() {
    this.audio.playLevelClear();
    const escapeBonus = 450 * this.floorNum;
    this.score += escapeBonus;
    this.scoreBreakdown.escapeBonus += escapeBonus;
    this.dom.exitOverlay.style.display = 'none';
    this._showEndScreen(true);
  }

  startLoop() {
    const loop = (ts) => {
      if (!this.lastTs) this.lastTs = ts;
      const dt = Math.min(0.05, (ts - this.lastTs) / 1000);
      this.lastTs = ts;

      if (this.state === 'playing') {
        this._update(dt);
        this._render();
      } else if (this.level) {
        this._render();
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  _showBanner(text, color = '#ffd73b', duration = 2.2) {
    this.bannerTimer = duration;
    this.dom.banner.textContent = text;
    this.dom.banner.style.color = color;
    this.dom.banner.style.opacity = '1';
  }

  selectWeaponSlot(slotIdx) {
    if (slotIdx < 0 || slotIdx > 3) return;
    if (!this.player.weapons[slotIdx]) return;
    this.player.activeWeaponSlot = slotIdx;
    this._updateHud();
  }

  cycleWeapon() {
    for (let i = 1; i <= 4; i++) {
      const cand = (this.player.activeWeaponSlot + i) % 4;
      if (this.player.weapons[cand]) {
        this.player.activeWeaponSlot = cand;
        this._updateHud();
        return;
      }
    }
  }

  dropActiveWeapon() {
    const slot = this.player.activeWeaponSlot;
    if (slot === 0) {
      this._showBanner('NON PUOI DROPPARE I TUOI PUGNI!', '#ff7766', 1.5);
      return;
    }
    const wId = this.player.weapons[slot];
    if (!wId) return;

    const wDef = WEAPONS[wId];
    const remainingAmmo = this.player.ammo[wId] || 0;
    this.player.ammo[wId] = 0;
    this.player.weapons[slot] = null;
    this.player.activeWeaponSlot = 0;

    // Drop weapon physically slightly ahead of player if walkable, else at player feet
    const dropDist = 0.75;
    let dx = this.player.x + Math.cos(this.player.dir) * dropDist;
    let dy = this.player.y + Math.sin(this.player.dir) * dropDist;
    if (this._isSolid(Math.floor(dx), Math.floor(dy))) {
      dx = this.player.x;
      dy = this.player.y;
    }

    this.level.items.push({
      id: `drop_${Date.now()}_${Math.random()}`,
      kind: 'weapon',
      type: wId,
      ammo: remainingAmmo,
      dropCooldown: 1.6,
      x: dx,
      y: dy,
      collected: false,
      bobOffset: 0,
    });

    this.audio.playDropWeapon();
    this._showBanner(`DROPPATA: ${wDef.name.toUpperCase()}`, '#ccc', 1.8);
    this._updateHud();
  }

  useBottleSlot(slotIdx) {
    const item = this.player.inventory[slotIdx];
    this.player.selectedSlot = slotIdx;
    if (!item) {
      const alt = this.player.inventory.findIndex((x) => x !== null);
      if (alt === -1) {
        this._showBanner('ZAINO ALCOLICI VUOTO!', '#ff6666', 1.5);
        this._updateHud();
        return;
      }
      slotIdx = alt;
      this.player.selectedSlot = alt;
    }

    const bottleId = this.player.inventory[slotIdx];
    this.player.inventory[slotIdx] = null;
    this._consumeBottle(bottleId);
    this._updateHud();
  }

  _consumeBottle(bottleId) {
    const b = BOTTLES[bottleId];
    if (!b) return;

    const wasOp = this.player.overpower;
    this.player.buffs[bottleId] = Math.max(this.player.buffs[bottleId], b.duration);
    this.player.bac = Math.min(100, this.player.bac + b.bacAdd);
    this.player.hp = Math.min(this.player.maxHp, this.player.hp + b.heal);
    this.player.hangoverTimer = 0;
    this.player.drinkAnim = 1.0;
    this.player.lastDrankId = bottleId;

    // Score for drinking alcohol!
    this.score += b.score;
    this.scoreBreakdown.alcoholCount += 1;
    this.scoreBreakdown.alcoholScore += b.score;

    if (b.instantOp || this.player.bac >= 60) {
      this.player.overpower = true;
    }

    const triggeredOp = !wasOp && this.player.overpower;
    this.audio.playDrink(triggeredOp);

    if (triggeredOp) {
      this._showBanner(`MODALITÀ OVERPOWER!! (+${b.score} PT)`, '#ffd73b', 3.0);
      this.screenShake = 0.45;
    } else {
      this._showBanner(`${b.name.toUpperCase()}: ${b.tag} (+${b.score} PT)`, b.color, 2.2);
    }
  }

  _getStats() {
    const p = this.player;
    let atk = 11;
    let spd = 2.85;
    let vis = 5.4;
    let def = 0;
    let xray = false;
    let cdMult = 1.0;

    if (p.buffs.whisky > 0) atk *= BOTTLES.whisky.atkMult;
    if (p.buffs.vodka > 0) {
      spd *= BOTTLES.vodka.spdMult;
      cdMult *= 0.7;
    }
    if (p.buffs.absinthe > 0) {
      vis += BOTTLES.absinthe.visAdd;
      xray = true;
    }
    if (p.buffs.rum > 0) {
      def = Math.max(def, BOTTLES.rum.defAdd);
    }
    if (p.buffs.grappa > 0) {
      atk *= 2.2;
      spd *= 1.35;
      vis += 4.5;
      def = Math.max(def, 0.5);
      cdMult *= 0.75;
    }
    if (p.buffs.wine > 0) {
      atk *= 1.2;
    }

    if (p.overpower) {
      atk = Math.max(atk * 1.85, 68);
      spd *= 1.25;
      vis += 2.2;
      def = Math.max(def, 0.42);
      cdMult *= 0.78;
    } else if (p.hangoverTimer > 0) {
      spd *= 0.72;
      atk *= 0.8;
    }

    const gunMult =
      (p.overpower ? 1.35 : 1.0) *
      (p.buffs.whisky > 0 ? 1.25 : 1.0) *
      (p.buffs.grappa > 0 ? 1.2 : 1.0);

    return { atk, spd, vis, def, xray, cdMult, gunMult };
  }

  tryInteractDoor() {
    const dirX = Math.cos(this.player.dir);
    const dirY = Math.sin(this.player.dir);
    for (let dist = 0.6; dist <= 1.6; dist += 0.35) {
      const tx = Math.floor(this.player.x + dirX * dist);
      const ty = Math.floor(this.player.y + dirY * dist);
      const d = this.level.doors.get(`${tx},${ty}`);
      if (d) {
        if (!d.opening) {
          d.opening = true;
          if (d.isSecret) {
            this.audio.playSecretFound();
          } else {
            this.audio.playDoorCreak();
          }
        }
        return;
      }
      if (this.level.map[ty] && this.level.map[ty][tx] === 7) {
        const alive = this.level.ghosts.filter((g) => !g.dead).length;
        if (alive > 0) {
          this._showBanner(`USCITA SIGILLATA! SPACCA ALTRI ${alive} FANTASMI!`, '#ff5555', 2.0);
        }
      }
    }
  }

  tryAttack() {
    const p = this.player;
    if (p.attackCd > 0) return;

    const wId = p.weapons[p.activeWeaponSlot] || 'fists';
    const wDef = WEAPONS[wId];
    const stats = this._getStats();

    // Check ammo for non-fists weapons
    if (wDef.ammoType) {
      const curAmmo = p.ammo[wId] || 0;
      if (curAmmo <= 0) {
        p.attackCd = 0.25;
        this.audio.playEmptyClick();
        this._showBanner('MUNIZIONI ESAURITE! [G] DROPPARE O [TAB] CAMBIA ARMA', '#ff6655', 1.8);
        return;
      }
      p.ammo[wId] = curAmmo - 1;
    }

    p.attackCd = wDef.cooldown * stats.cdMult;
    p.swingAnim = 1.0;

    if (wDef.kind === 'melee') {
      this._performFistsAttack(stats);
    } else if (wDef.kind === 'blade') {
      this._performBladeAttack(wDef, stats);
    } else {
      this._performHitscanAttack(wDef, stats);
    }

    this._updateHud();
  }

  _performFistsAttack(stats) {
    const p = this.player;
    const isPowerful = p.overpower || p.buffs.whisky > 0 || p.buffs.grappa > 0;
    this.audio.playSwing(isPowerful);

    const reach = p.overpower ? 2.15 : 1.6;
    const minDot = p.overpower ? 0.35 : 0.55;
    const dirX = Math.cos(p.dir);
    const dirY = Math.sin(p.dir);

    let hitAny = false;
    for (const g of this.level.ghosts) {
      if (g.dead) continue;
      const dx = g.x - p.x;
      const dy = g.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist > reach) continue;

      const dot = (dx * dirX + dy * dirY) / Math.max(0.001, dist);
      if (dot < minDot && dist > 0.6) continue;
      if (!this._hasLineOfSight(p.x, p.y, g.x, g.y)) continue;

      hitAny = true;
      const dmg = Math.round(stats.atk * (0.9 + Math.random() * 0.25));
      const kb = p.overpower ? 7.5 : isPowerful ? 4.5 : 1.5;
      this._damageGhost(g, dmg, (dx / Math.max(0.2, dist)) * kb, (dy / Math.max(0.2, dist)) * kb, 'fists', isPowerful);
    }

    if (hitAny && isPowerful) this.hitstop = 0.035;
  }

  _performBladeAttack(wDef, stats) {
    const p = this.player;
    this.audio.playBladeSlash();

    const dirX = Math.cos(p.dir);
    const dirY = Math.sin(p.dir);
    let hitAny = false;

    for (const g of this.level.ghosts) {
      if (g.dead) continue;
      const dx = g.x - p.x;
      const dy = g.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist > wDef.range) continue;

      const dot = (dx * dirX + dy * dirY) / Math.max(0.001, dist);
      if (dot < 0.35 && dist > 0.65) continue;
      if (!this._hasLineOfSight(p.x, p.y, g.x, g.y)) continue;

      hitAny = true;
      const dmg = Math.round(wDef.damage * stats.gunMult * (0.95 + Math.random() * 0.2));
      this._damageGhost(g, dmg, (dx / Math.max(0.2, dist)) * 4.5, (dy / Math.max(0.2, dist)) * 4.5, 'blade', true);
    }
    if (hitAny) this.hitstop = 0.03;
  }

  _performHitscanAttack(wDef, stats) {
    const p = this.player;
    p.muzzleFlash = 1.0;
    this.screenShake = Math.max(this.screenShake, wDef.id === 'shotgun' || wDef.id === 'sniper' ? 0.25 : 0.09);
    this.audio.playGunshot(wDef.id);

    const drunkSpread = p.drunkVisual * 0.045;
    const totalSpread = wDef.spread + drunkSpread;

    for (let pel = 0; pel < wDef.pellets; pel++) {
      const ang = p.dir + (Math.random() - 0.5) * 2 * totalSpread;
      const rx = Math.cos(ang);
      const ry = Math.sin(ang);

      // Ray-march to wall
      let wallDist = wDef.range;
      for (let d = 0.2; d <= wDef.range; d += 0.12) {
        const tx = Math.floor(p.x + rx * d);
        const ty = Math.floor(p.y + ry * d);
        if (this._isSolid(tx, ty)) {
          wallDist = d;
          break;
        }
      }

      // Check intersections with alive ghosts sorted by distance
      const candidates = [];
      for (const g of this.level.ghosts) {
        if (g.dead) continue;
        const gx = g.x - p.x;
        const gy = g.y - p.y;
        const proj = gx * rx + gy * ry;
        if (proj < 0.1 || proj > wallDist) continue;
        const perpSq = gx * gx + gy * gy - proj * proj;
        const hitRad = g.isBoss ? 0.56 : 0.38;
        if (perpSq <= hitRad * hitRad) {
          candidates.push({ g, dist: proj });
        }
      }

      candidates.sort((a, b) => a.dist - b.dist);
      const maxTargets = wDef.pierce ? candidates.length : 1;
      for (let ti = 0; ti < Math.min(maxTargets, candidates.length); ti++) {
        const { g } = candidates[ti];
        const dmg = Math.round(wDef.damage * stats.gunMult * (0.92 + Math.random() * 0.16));
        const kb = wDef.id === 'shotgun' ? 4.2 : wDef.id === 'sniper' ? 5.5 : 1.8;
        this._damageGhost(g, dmg, rx * kb, ry * kb, wDef.id, true);
      }

      // Wall impact spark
      if (candidates.length === 0 && wallDist < wDef.range) {
        this.particles.push({
          x: p.x + rx * (wallDist - 0.08),
          y: p.y + ry * (wallDist - 0.08),
          z: -0.05 + (Math.random() - 0.5) * 0.15,
          vx: (Math.random() - 0.5) * 1.4,
          vy: (Math.random() - 0.5) * 1.4,
          vz: -0.6,
          size: 0.06,
          life: 0.25,
          col: rgba(255, 225, 130),
        });
      }
    }
  }

  _damageGhost(g, dmg, kbx, kby, weaponId, strongImpact) {
    g.hp -= dmg;
    g.hurtTimer = 0.2;
    g.vx += kbx;
    g.vy += kby;

    if (g.hp <= 0) {
      this._smashGhost(g, weaponId);
    } else if (strongImpact) {
      if (weaponId === 'fists' || weaponId === 'blade') this.audio.playGhostSmash(false);
      this._spawnShatterParticles(g.x, g.y, 10, g.type);
    } else {
      this.audio.playWeakHit();
      this._showBanner('SEI SOBRIO! CERCA ALCOL O UN\'ARMA!', '#ff8866', 1.4);
    }
  }

  _smashGhost(g, weaponId) {
    g.dead = true;
    this.comboCount++;
    this.comboTimer = 4.2;

    const wDef = WEAPONS[weaponId] || WEAPONS.fists;
    const isFist = weaponId === 'fists';
    const opBonus = isFist && this.player.overpower ? 90 : 0;
    const comboBonus = this.comboCount > 1 ? this.comboCount * 45 : 0;
    const pts = g.score + wDef.killBonus + opBonus + comboBonus;

    this.score += pts;
    if (isFist) {
      this.scoreBreakdown.fistKillsCount += 1;
      this.scoreBreakdown.fistKillsScore += pts;
    } else {
      this.scoreBreakdown.weaponKillsCount += 1;
      this.scoreBreakdown.weaponKillsScore += pts;
    }

    this.audio.playGhostSmash(true);
    this.screenShake = Math.max(this.screenShake, g.isBoss ? 0.85 : 0.35);
    this.hitstop = Math.max(this.hitstop, 0.04);
    this._spawnShatterParticles(g.x, g.y, g.isBoss ? 80 : 38, g.type);

    if (g.isBoss) {
      this._showBanner(`IL PADRONE FRANTUMATO! (+${pts} PT)`, '#ffd73b', 3.5);
    } else if (this.comboCount >= 2) {
      this._showBanner(`COMBO x${this.comboCount}! (+${pts} PT)`, '#ffd73b', 1.8);
    } else {
      this._showBanner(`${g.name.toUpperCase()} ELIMINATO (+${pts} PT)`, '#7dff8b', 1.5);
    }

    const remaining = this.level.ghosts.filter((gh) => !gh.dead).length;
    if (remaining === 0) {
      this._showBanner('PIANO RIPULITO! RAGGIUNGI IL CANCELLO VERDE!', '#50ff78', 4.0);
    }
    this._updateHud();
  }

  _spawnShatterParticles(gx, gy, count, ghostType) {
    const palette =
      ghostType === 'boss'
        ? [rgba(255, 50, 50), rgba(255, 210, 60), rgba(235, 225, 210)]
        : ghostType === 'poltergeist'
        ? [rgba(215, 70, 255), rgba(130, 255, 190), rgba(240, 230, 255)]
        : [rgba(120, 255, 175), rgba(220, 245, 255), rgba(90, 200, 255)];

    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.2 + Math.random() * 4.2;
      this.particles.push({
        x: gx,
        y: gy,
        z: -0.25 + Math.random() * 0.4,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        vz: -1.4 - Math.random() * 1.8,
        size: 0.07 + Math.random() * 0.09,
        life: 0.65 + Math.random() * 0.65,
        col: palette[i % palette.length],
      });
    }
  }

  _update(dt) {
    if (this.hitstop > 0) {
      this.hitstop -= dt;
      return;
    }

    this.time += dt;
    const p = this.player;
    const stats = this._getStats();

    if (p.attackCd > 0) p.attackCd = Math.max(0, p.attackCd - dt);
    if (p.swingAnim > 0) p.swingAnim = Math.max(0, p.swingAnim - dt * 5.2);
    if (p.muzzleFlash > 0) p.muzzleFlash = Math.max(0, p.muzzleFlash - dt * 11);
    if (p.drinkAnim > 0) p.drinkAnim = Math.max(0, p.drinkAnim - dt * 2.4);
    if (this.damageFlash > 0) this.damageFlash = Math.max(0, this.damageFlash - dt * 2.2);
    if (this.screechGlitch > 0) this.screechGlitch = Math.max(0, this.screechGlitch - dt * 1.6);
    if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - dt * 2.4);
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.comboCount = 0;
    }
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.dom.banner.style.opacity = '0';
    }

    // Automatic fire for SMG when held
    const activeW = WEAPONS[p.weapons[p.activeWeaponSlot] || 'fists'];
    if (this.firingHeld && activeW.auto && p.attackCd <= 0) {
      this.tryAttack();
    }

    for (const k of Object.keys(p.buffs)) {
      if (p.buffs[k] > 0) p.buffs[k] = Math.max(0, p.buffs[k] - dt);
    }

    if (p.bac > 0) {
      const decayRate = p.overpower ? 3.8 : 2.2;
      p.bac = Math.max(0, p.bac - decayRate * dt);
      if (p.overpower && p.bac < 40 && p.buffs.grappa <= 0) {
        p.overpower = false;
        p.hangoverTimer = 2.6;
        this._showBanner('SBORNIA FINITA! POSTUMI... TROVA UN\'ALTRA BOTTIGLIA!', '#ff8844', 2.4);
      }
    }
    if (p.hangoverTimer > 0) p.hangoverTimer = Math.max(0, p.hangoverTimer - dt);

    const targetDrunk = Math.min(1.0, p.bac / 82);
    p.drunkVisual += (targetDrunk - p.drunkVisual) * Math.min(1, dt * 3.0);

    if (p.drunkVisual > 0.3) {
      p.hiccupTimer -= dt;
      if (p.hiccupTimer <= 0) {
        p.hiccupTimer = 3.5 + Math.random() * 4.5;
        this.audio.playHiccup();
        p.dir += (Math.random() - 0.5) * 0.14 * p.drunkVisual;
        this.screenShake = Math.max(this.screenShake, 0.16);
      }
    }

    const turnSpeed = 2.55;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyQ')) p.dir -= turnSpeed * dt;
    if (this.keys.has('ArrowRight')) p.dir += turnSpeed * dt;

    let fwd = 0;
    let strafe = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) fwd += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) fwd -= 1;
    if (this.keys.has('KeyA')) strafe -= 1;
    if (this.keys.has('KeyD')) strafe += 1;

    const dirX = Math.cos(p.dir);
    const dirY = Math.sin(p.dir);
    const rightX = -dirY;
    const rightY = dirX;

    let moveX = dirX * fwd + rightX * strafe;
    let moveY = dirY * fwd + rightY * strafe;
    const mag = Math.hypot(moveX, moveY);

    if (mag > 0.01) {
      moveX /= mag;
      moveY /= mag;
      const sway = Math.sin(this.time * 2.9) * p.drunkVisual * 0.24;
      const finalX = (moveX + rightX * sway) * stats.spd * dt;
      const finalY = (moveY + rightY * sway) * stats.spd * dt;
      this._moveEntity(p, finalX, finalY, 0.26, true);

      p.bobPhase += dt * (8.5 + stats.spd * 1.4);
      p.stepAccum += dt * stats.spd;
      if (p.stepAccum > 1.45) {
        p.stepAccum = 0;
        this.audio.playFootstep(stats.spd > 4.0);
      }
      this._markExplored();
      this._checkSecretAreaEntry();
    }

    for (const d of this.level.doors.values()) {
      if (d.opening && d.open < 1) {
        d.open = Math.min(1, d.open + dt * 2.2);
      }
    }

    // Pickups (Bottles, Weapons, Ammo Packs, Special Relics)
    for (const item of this.level.items) {
      if (item.collected) continue;
      if (item.dropCooldown > 0) {
        item.dropCooldown -= dt;
        continue;
      }
      if (Math.hypot(item.x - p.x, item.y - p.y) < 0.65) {
        this._handlePickup(item);
      }
    }

    // Check Exit Gate (tile 7) -> Opens Roguelike Exit / Continue choice!
    const aliveGhosts = this.level.ghosts.filter((g) => !g.dead).length;
    if (aliveGhosts === 0) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const tx = Math.floor(p.x) + dx;
          const ty = Math.floor(p.y) + dy;
          if (this.level.map[ty] && this.level.map[ty][tx] === 7) {
            if (Math.hypot(tx + 0.5 - p.x, ty + 0.5 - p.y) < 0.92) {
              this._openExitChoice();
              return;
            }
          }
        }
      }
    }

    // Ghosts AI
    let nearestDist = 99;
    for (const g of this.level.ghosts) {
      if (g.dead) continue;
      if (g.hurtTimer > 0) g.hurtTimer = Math.max(0, g.hurtTimer - dt);

      if (Math.abs(g.vx) > 0.05 || Math.abs(g.vy) > 0.05) {
        this._moveEntity(g, g.vx * dt, g.vy * dt, 0.24, false);
        g.vx *= Math.pow(0.05, dt);
        g.vy *= Math.pow(0.05, dt);
      }

      const dx = p.x - g.x;
      const dy = p.y - g.y;
      const dist = Math.hypot(dx, dy);
      if (dist < nearestDist) nearestDist = dist;

      const seesPlayer = dist < 10.5 && this._hasLineOfSight(g.x, g.y, p.x, p.y);
      if (seesPlayer) {
        g.state = dist < g.range + 0.45 ? 'attack' : 'chase';
      } else if (dist < 4.5) {
        g.state = 'chase';
      }

      if (g.state === 'chase' || g.state === 'attack') {
        if (dist > g.range * 0.72) {
          const spd = g.speed * (p.overpower ? 0.85 : 1.0);
          this._moveEntity(g, (dx / dist) * spd * dt, (dy / dist) * spd * dt, 0.24, false);
        }

        if (g.attackCd > 0) g.attackCd -= dt;
        if (dist <= g.range && g.attackCd <= 0) {
          g.attackCd = g.isBoss ? 1.05 : 1.25;
          this._damagePlayer(g.damage, g.screech);
        }

        if (g.ranged && seesPlayer && dist > 2.2) {
          g.rangedCd -= dt;
          if (g.rangedCd <= 0) {
            g.rangedCd = g.isBoss ? 2.2 : 3.4;
            const orbSpd = g.isBoss ? 4.4 : 3.5;
            this.projectiles.push({
              x: g.x,
              y: g.y,
              vx: (dx / dist) * orbSpd,
              vy: (dy / dist) * orbSpd,
              dmg: g.isBoss ? 20 : 14,
              life: 3.5,
            });
          }
        }
      }
    }

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.life -= dt;
      const tx = Math.floor(pr.x);
      const ty = Math.floor(pr.y);
      if (pr.life <= 0 || this._isSolid(tx, ty)) {
        this.projectiles.splice(i, 1);
        continue;
      }
      if (Math.hypot(pr.x - p.x, pr.y - p.y) < 0.42) {
        this.projectiles.splice(i, 1);
        this._damagePlayer(pr.dmg, false);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.z += pt.vz * dt;
      pt.vz += 5.5 * dt;
      if (pt.z > 0.45) {
        pt.z = 0.45;
        pt.vz *= -0.4;
        pt.vx *= 0.7;
        pt.vy *= 0.7;
      }
      pt.life -= dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }

    this.audio.updateAtmosphere(nearestDist, p.overpower, p.drunkVisual, this.time);

    const rollDeg = Math.sin(this.time * 1.75) * p.drunkVisual * 6.5;
    const shakeX = (Math.random() - 0.5) * this.screenShake * 18;
    const shakeY = (Math.random() - 0.5) * this.screenShake * 14;
    const scale = 1.0 + p.drunkVisual * 0.14;
    this.dom.canvas.style.transform = `translate(${shakeX.toFixed(1)}px, ${shakeY.toFixed(1)}px) rotate(${rollDeg.toFixed(2)}deg) scale(${scale.toFixed(3)})`;

    this._updateHud();
  }

  _checkSecretAreaEntry() {
    const key = `${Math.floor(this.player.x)},${Math.floor(this.player.y)}`;
    const secId = this.level.secretCells.get(key);
    if (!secId) return;
    const sec = this.level.secretAreas.find((s) => s.id === secId);
    if (sec && !sec.discovered) {
      sec.discovered = true;
      const pts = 350;
      this.score += pts;
      this.scoreBreakdown.secretsCount += 1;
      this.scoreBreakdown.secretsScore += pts;
      this.audio.playSecretFound();
      this._showBanner(`AREA SEGRETA SCOPERTA! (+${pts} PT)`, '#ffd73b', 3.0);
      this._updateHud();
    }
  }

  _handlePickup(item) {
    const p = this.player;

    if (item.kind === 'bottle') {
      item.collected = true;
      this.audio.playPickupBottle();
      const freeSlot = p.inventory.findIndex((x) => x === null);
      if (freeSlot !== -1) {
        p.inventory[freeSlot] = item.type;
        p.selectedSlot = freeSlot;
        const b = BOTTLES[item.type];
        this._showBanner(`RACCOLTO: ${b.name.toUpperCase()} [TASTO ${freeSlot + 1} / DESTRO]`, b.color, 2.0);
      } else {
        this._consumeBottle(item.type);
      }
    } else if (item.kind === 'weapon') {
      const wId = item.type;
      const wDef = WEAPONS[wId];
      const existingSlot = p.weapons.indexOf(wId);
      if (existingSlot !== -1) {
        // Already have this weapon -> add its ammo!
        item.collected = true;
        const added = item.ammo ?? Math.ceil(wDef.startAmmo * 0.7);
        p.ammo[wId] = (p.ammo[wId] || 0) + added;
        this.audio.playAmmoPickup();
        this._showBanner(`${wDef.shortName}: +${added} ${wDef.ammoLabel}`, wDef.color, 2.0);
      } else {
        const freeW = p.weapons.indexOf(null);
        if (freeW !== -1) {
          item.collected = true;
          p.weapons[freeW] = wId;
          p.ammo[wId] = (p.ammo[wId] || 0) + (item.ammo ?? wDef.startAmmo);
          p.activeWeaponSlot = freeW;
          this.audio.playAmmoPickup();
          this._showBanner(`NUOVA ARMA: ${wDef.name.toUpperCase()}!`, wDef.color, 2.4);
        } else {
          // Inventory full -> tell player to drop with G!
          this._showBanner(`ARMI PIENE! PREMI [G] PER DROPPARE E PRENDERE ${wDef.shortName}`, '#ffaa44', 1.4);
          return;
        }
      }
    } else if (item.kind === 'ammo') {
      item.collected = true;
      const am = AMMO_PACKS[item.type];
      p.ammo[am.weaponId] = (p.ammo[am.weaponId] || 0) + am.amount;
      this.audio.playAmmoPickup();
      this._showBanner(`MUNIZIONI: ${am.name.toUpperCase()}`, am.color, 2.0);
    } else if (item.kind === 'relic') {
      item.collected = true;
      const rel = RELICS[item.type];
      const rar = RARITY_INFO[rel.rarity];
      this.score += rel.score;
      this.scoreBreakdown.relicsScore += rel.score;
      this.collectedRelics.push(rel);
      this.audio.playRelicPickup(rel.rarity);
      this._showBanner(`[${rar.label}] ${rel.name.toUpperCase()} (+${rel.score} PT)`, rar.color, 2.6);
    }

    this._updateHud();
  }

  _damagePlayer(rawDmg, isScreech) {
    const stats = this._getStats();
    const dmg = Math.max(2, Math.round(rawDmg * (1 - stats.def)));
    this.player.hp = Math.max(0, this.player.hp - dmg);
    this.damageFlash = 0.75;
    this.screenShake = Math.max(this.screenShake, 0.45);

    if (isScreech) {
      this.screechGlitch = 0.9;
      this.audio.playGhostScreech();
    } else {
      this.audio.playPlayerHurt();
    }

    if (this.player.hp <= 0) {
      this._showEndScreen(false);
    }
  }

  _isSolid(tx, ty) {
    if (ty < 0 || ty >= this.level.rows || tx < 0 || tx >= this.level.cols) return true;
    const cell = this.level.map[ty][tx];
    if (cell === 0) return false;
    if (cell === 6 || cell === 9) {
      const d = this.level.doors.get(`${tx},${ty}`);
      return !d || d.open < 0.75;
    }
    return true;
  }

  _moveEntity(ent, dx, dy, rad, isPlayer) {
    const tryPos = (nx, ny) => {
      const checks = [
        [nx - rad, ny - rad],
        [nx + rad, ny - rad],
        [nx - rad, ny + rad],
        [nx + rad, ny + rad],
      ];
      for (const [cx, cy] of checks) {
        const tx = Math.floor(cx);
        const ty = Math.floor(cy);
        if (this._isSolid(tx, ty)) {
          if (isPlayer && this.level.map[ty] && (this.level.map[ty][tx] === 6 || this.level.map[ty][tx] === 9)) {
            const d = this.level.doors.get(`${tx},${ty}`);
            if (d && !d.opening) {
              d.opening = true;
              if (d.isSecret) {
                this.audio.playSecretFound();
              } else {
                this.audio.playDoorCreak();
              }
            }
          }
          return false;
        }
      }
      return true;
    };

    if (tryPos(ent.x + dx, ent.y)) ent.x += dx;
    if (tryPos(ent.x, ent.y + dy)) ent.y += dy;
  }

  _hasLineOfSight(x0, y0, x1, y1) {
    const dist = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.ceil(dist * 4);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const sx = Math.floor(x0 + (x1 - x0) * t);
      const sy = Math.floor(y0 + (y1 - y0) * t);
      if (this._isSolid(sx, sy)) return false;
    }
    return true;
  }

  _markExplored() {
    const px = Math.floor(this.player.x);
    const py = Math.floor(this.player.y);
    for (let dy = -3; dy <= 3; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        this.explored.add(`${px + dx},${py + dy}`);
      }
    }
  }

  _openExitChoice() {
    this.audio.playLevelClear();
    this.state = 'exit_choice';
    this.firingHeld = false;
    this.keys.clear();
    this._releasePointer();
    this.dom.canvas.style.transform = 'none';

    const escapePreview = 450 * this.floorNum;
    const clearPreview = 300 * this.floorNum;
    this.dom.exitTitle.textContent = `PIANO ${this.floorNum} COMPLETATO!`;
    this.dom.exitDesc.textContent =
      `Hai raggiunto l'uscita! Score attuale: ${this.score} PT. Puoi uscire vivo dalla casa adesso (+${escapePreview} PT Bonus Fuga) oppure scendere al Piano ${this.floorNum + 1} (+${clearPreview} PT) per cercare tesori più rari!`;
    this.dom.exitNextBtn.textContent = `SCENDI AL PIANO ${this.floorNum + 1} (+${clearPreview} PT)`;
    this.dom.exitEscapeBtn.textContent = `ESCI DALLA CASA (+${escapePreview} PT)`;
    this.dom.exitOverlay.style.display = 'flex';
  }

  _showEndScreen(isVictory) {
    this.state = isVictory ? 'victory' : 'gameover';
    this.firingHeld = false;
    this.keys.clear();
    this._releasePointer();
    this.dom.canvas.style.transform = 'none';

    if (!isVictory) this.audio.playGameOver();
    const isNewRecord = this._saveHighScore();

    this.dom.endTitle.textContent = isVictory
      ? 'SEI USCITO DALLA CASA INFESTATA!'
      : 'SEI STATO POSSEDUTO...';
    this.dom.endTitle.style.color = isVictory ? '#ffd73b' : '#ff3848';

    this.dom.endScoreBig.innerHTML = `
      SCORE FINALE: <strong>${this.score} PT</strong>
      ${isNewRecord ? '<span class="new-rec">NUOVO RECORD!</span>' : `<span class="best-rec">RECORD: ${this.highScore} PT</span>`}
    `;

    const sb = this.scoreBreakdown;
    this.dom.endBreakdown.innerHTML = `
      <div><span>Kill Pugni / Ubriaco (${sb.fistKillsCount}):</span><strong>+${sb.fistKillsScore}</strong></div>
      <div><span>Kill con Armi (${sb.weaponKillsCount}):</span><strong>+${sb.weaponKillsScore}</strong></div>
      <div><span>Alcolici Bevuti (${sb.alcoholCount}):</span><strong>+${sb.alcoholScore}</strong></div>
      <div><span>Aree Segrete (${sb.secretsCount}):</span><strong>+${sb.secretsScore}</strong></div>
      <div><span>Oggetti Speciali (${this.collectedRelics.length}):</span><strong>+${sb.relicsScore}</strong></div>
      <div><span>Bonus Piani &amp; Uscita:</span><strong>+${sb.floorClearScore + sb.escapeBonus}</strong></div>
    `;

    // Group & sort collected relics by rarity
    const order = { legendary: 0, epic: 1, rare: 2, common: 3 };
    const grouped = new Map();
    for (const r of this.collectedRelics) {
      const cur = grouped.get(r.id) || { ...r, qty: 0 };
      cur.qty += 1;
      grouped.set(r.id, cur);
    }
    const list = Array.from(grouped.values()).sort((a, b) => order[a.rarity] - order[b.rarity]);

    if (list.length === 0) {
      this.dom.endRelics.innerHTML = '<div class="relic-empty">Nessun oggetto speciale raccolto in questa run.</div>';
    } else {
      this.dom.endRelics.innerHTML = list
        .map((r) => {
          const rar = RARITY_INFO[r.rarity];
          return `<div class="relic-row" style="border-color:${rar.color}">
            <span class="rar-tag" style="color:${rar.color}">[${rar.label}]</span>
            <span class="rel-name">${r.name} ${r.qty > 1 ? `x${r.qty}` : ''}</span>
            <span class="rel-pts">+${r.score * r.qty} PT</span>
          </div>`;
        })
        .join('');
    }

    this.dom.endOverlay.style.display = 'flex';
  }

  _render() {
    const stats = this._getStats();
    const alive = this.level.ghosts.filter((g) => !g.dead).length;
    const activeWId = this.player.weapons[this.player.activeWeaponSlot] || 'fists';

    this.engine.render({
      level: this.level,
      player: this.player,
      time: this.time,
      particles: this.particles,
      projectiles: this.projectiles,
      exitUnlocked: alive === 0,
      drunkVisual: this.player.drunkVisual,
      visionRange: stats.vis,
      xrayActive: stats.xray,
      isOverpower: this.player.overpower,
      damageFlash: this.damageFlash,
      screechGlitch: this.screechGlitch,
      swingProgress: this.player.swingAnim,
      muzzleFlash: this.player.muzzleFlash,
      drinkAnim: this.player.drinkAnim,
      activeBottleId: this.player.lastDrankId,
      activeWeaponId: activeWId,
      bobPhase: this.player.bobPhase,
      speedRatio: stats.spd / 3.0,
    });
    this._renderMinimap(stats.xray, alive === 0);
  }

  _renderMinimap(xray, exitUnlocked) {
    const mc = this.dom.minimap;
    const mctx = mc.getContext('2d');
    const sz = 4;
    mc.width = this.level.cols * sz;
    mc.height = this.level.rows * sz;
    mctx.fillStyle = 'rgba(8, 6, 10, 0.85)';
    mctx.fillRect(0, 0, mc.width, mc.height);

    for (let y = 0; y < this.level.rows; y++) {
      for (let x = 0; x < this.level.cols; x++) {
        if (!xray && !this.explored.has(`${x},${y}`)) continue;
        const c = this.level.map[y][x];
        if (c === 7) {
          mctx.fillStyle = exitUnlocked ? '#50ff78' : '#ff3848';
          mctx.fillRect(x * sz, y * sz, sz, sz);
        } else if (c === 6) {
          mctx.fillStyle = '#9b6b3e';
          mctx.fillRect(x * sz, y * sz, sz, sz);
        } else if (c === 9) {
          mctx.fillStyle = xray ? '#ffd73b' : '#4e4246';
          mctx.fillRect(x * sz, y * sz, sz, sz);
        } else if (c > 0) {
          mctx.fillStyle = '#4e4246';
          mctx.fillRect(x * sz, y * sz, sz, sz);
        }
      }
    }

    for (const item of this.level.items) {
      if (item.collected) continue;
      const key = `${Math.floor(item.x)},${Math.floor(item.y)}`;
      if (!xray && !this.explored.has(key)) continue;
      if (item.kind === 'bottle') mctx.fillStyle = BOTTLES[item.type].color;
      else if (item.kind === 'weapon') mctx.fillStyle = WEAPONS[item.type].color;
      else if (item.kind === 'relic') mctx.fillStyle = RARITY_INFO[RELICS[item.type].rarity].color;
      else mctx.fillStyle = '#d8d8d8';
      mctx.fillRect(item.x * sz - 1, item.y * sz - 1, 3, 3);
    }

    if (xray) {
      for (const g of this.level.ghosts) {
        if (g.dead) continue;
        mctx.fillStyle = '#ff3848';
        mctx.fillRect(g.x * sz - 2, g.y * sz - 2, 4, 4);
      }
    }

    mctx.fillStyle = '#ffd73b';
    mctx.fillRect(this.player.x * sz - 2, this.player.y * sz - 2, 4, 4);
    mctx.strokeStyle = '#ffd73b';
    mctx.beginPath();
    mctx.moveTo(this.player.x * sz, this.player.y * sz);
    mctx.lineTo(
      (this.player.x + Math.cos(this.player.dir) * 1.4) * sz,
      (this.player.y + Math.sin(this.player.dir) * 1.4) * sz
    );
    mctx.stroke();
  }

  _updateHud() {
    const p = this.player;
    const stats = this._getStats();
    const alive = this.level ? this.level.ghosts.filter((g) => !g.dead).length : 0;

    this.dom.hpBar.style.width = `${(p.hp / p.maxHp) * 100}%`;
    this.dom.hpText.textContent = `${Math.ceil(p.hp)}/${p.maxHp}`;

    this.dom.bacBar.style.width = `${p.bac}%`;
    this.dom.bacText.textContent = p.overpower
      ? `OVERPOWER!! (${Math.round(p.bac)}%)`
      : p.hangoverTimer > 0
      ? 'POSTUMI!'
      : `${Math.round(p.bac)}%`;
    this.dom.bacBar.classList.toggle('op-pulse', p.overpower);

    this.dom.ghostCount.textContent = alive === 0 ? 'USCITA APERTA!' : `FANTASMI: ${alive}`;
    this.dom.ghostCount.style.color = alive === 0 ? '#50ff78' : '#ff6868';
    this.dom.scoreText.textContent = `PT: ${this.score} (REC: ${Math.max(this.score, this.highScore)})`;
    this.dom.floorText.textContent = `PIANO ${this.floorNum} (∞)`;

    const buffs = [];
    if (p.overpower) buffs.push({ label: 'OVERPOWER', col: '#ffd73b', t: `${Math.round(p.bac)}%` });
    if (p.buffs.whisky > 0) buffs.push({ label: 'ATK++', col: '#ff9632', t: `${Math.ceil(p.buffs.whisky)}s` });
    if (p.buffs.vodka > 0) buffs.push({ label: 'VEL++', col: '#64d8ff', t: `${Math.ceil(p.buffs.vodka)}s` });
    if (p.buffs.absinthe > 0) buffs.push({ label: 'VIS++', col: '#50ff78', t: `${Math.ceil(p.buffs.absinthe)}s` });
    if (p.buffs.rum > 0) buffs.push({ label: 'DEF++', col: '#ff4b4b', t: `${Math.ceil(p.buffs.rum)}s` });
    if (p.buffs.grappa > 0) buffs.push({ label: 'GRAPPA', col: '#ffd73b', t: `${Math.ceil(p.buffs.grappa)}s` });

    this.dom.buffsRow.innerHTML = buffs
      .map((b) => `<span class="buff-pill" style="border-color:${b.col};color:${b.col}">${b.label} ${b.t}</span>`)
      .join('');

    this.dom.statsText.textContent = `ATK:${Math.round(stats.atk)} VEL:${stats.spd.toFixed(1)} VIS:${stats.vis.toFixed(0)} DEF:${Math.round(stats.def * 100)}%`;

    // Bottle slots (1-4)
    this.dom.slots.forEach((el, idx) => {
      const id = p.inventory[idx];
      el.classList.toggle('selected', idx === p.selectedSlot);
      if (id) {
        const b = BOTTLES[id];
        el.innerHTML = `<span class="slot-num">${idx + 1}</span><span class="slot-name" style="color:${b.color}">${b.shortName}</span><span class="slot-tag">${b.tag}</span>`;
      } else {
        el.innerHTML = `<span class="slot-num">${idx + 1}</span><span class="slot-empty">VUOTO</span>`;
      }
    });

    // Weapon slots (Z, X, C, V)
    const wKeys = ['Z', 'X', 'C', 'V'];
    this.dom.weaponSlots.forEach((el, idx) => {
      const wId = p.weapons[idx];
      el.classList.toggle('selected', idx === p.activeWeaponSlot);
      if (wId) {
        const w = WEAPONS[wId];
        const ammoTxt = w.ammoType ? `${p.ammo[wId] || 0} ${w.ammoLabel}` : '∞';
        const emptyCls = w.ammoType && (p.ammo[wId] || 0) <= 0 ? 'ammo-zero' : '';
        el.innerHTML = `<span class="slot-num">${wKeys[idx]}</span><span class="slot-name" style="color:${w.color}">${w.shortName}</span><span class="slot-tag ${emptyCls}">${ammoTxt}</span>`;
      } else {
        el.innerHTML = `<span class="slot-num">${wKeys[idx]}</span><span class="slot-empty">LIBERO</span>`;
      }
    });
  }
}
