// Retro VHS Pixel-Art Intro Cutscene Player (4 comedic horror scenes)

export class CutscenePlayer {
  constructor(dom, audio, onComplete) {
    this.dom = dom;
    this.audio = audio;
    this.onComplete = onComplete;

    this.ctx = dom.cutsceneCanvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this.dom.cutsceneCanvas.width = 320;
    this.dom.cutsceneCanvas.height = 150;

    this.active = false;
    this.sceneIdx = 0;
    this.charIdx = 0;
    this.typeAccum = 0;
    this.animTime = 0;
    this.rafId = null;
    this.lastTs = 0;
    this.scenes = [];
  }

  _buildScenes(nick) {
    return [
      {
        stamp: 'VHS REC // 02:47 — OSTERIA "DAL FEGATO BUCATO"',
        text: `${nick} aveva giurato di bere "solo un amaro per digerire". Sei ore dopo cercava di pagare il conto con un tappo di sughero, spiegando al lampione che la Terra e' a forma di fiasco.`,
      },
      {
        stamp: 'VHS REC // 03:19 — LA SCORCIATOIA GENIALE',
        text: `Tornando a casa a zig-zag, ${nick} incappa in una villa sinistra col cartello "PROPRIETA' MALEDETTA — NON ENTRARE". Convinto ci fosse scritto "BAR H24 - HAPPY HOUR", scavalca il cancello di testa.`,
      },
      {
        stamp: 'VHS REC // 03:44 — IL RISVEGLIO NELL\'ATRIO',
        text: `${nick} si sveglia sul tappeto impolverato con un bernoccolo, un accendino mezzo scarico e decine di fantasmi furiosi che gli urlano "FUORI!". Da sobrio trema... finche' non sente odore di Whisky e Grappa!`,
      },
      {
        stamp: 'VHS REC // 03:45 — LA LEGGE DELLA BOTTIGLIA',
        text: `"Volete spaventarmi, lenzuoli ambulanti?!" ruggisce ${nick} afferrando la prima bottiglia. "Datemi due goccini e vi spacco le ossa ectoplasmatiche uno per uno!"`,
      },
    ];
  }

  start(nickname) {
    this.scenes = this._buildScenes(nickname);
    this.sceneIdx = 0;
    this.charIdx = 0;
    this.typeAccum = 0;
    this.animTime = 0;
    this.active = true;
    this.lastTs = performance.now();

    this.dom.cutsceneOverlay.style.display = 'flex';
    this._updateSceneText();
    this._loop(this.lastTs);
  }

  stop() {
    this.active = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.dom.cutsceneOverlay.style.display = 'none';
  }

  advance() {
    if (!this.active) return;
    const full = this.scenes[this.sceneIdx].text;
    if (this.charIdx < full.length) {
      // Finish typing current slide immediately
      this.charIdx = full.length;
      this._updateSceneText();
      return;
    }
    if (this.sceneIdx + 1 < this.scenes.length) {
      this.sceneIdx += 1;
      this.charIdx = 0;
      this.typeAccum = 0;
      this._updateSceneText();
    } else {
      this.skip();
    }
  }

  skip() {
    this.stop();
    if (this.onComplete) this.onComplete();
  }

  _updateSceneText() {
    const sc = this.scenes[this.sceneIdx];
    this.dom.cutsceneStamp.textContent = sc.stamp;
    this.dom.cutsceneText.textContent = sc.text.slice(0, this.charIdx);
    const doneTyping = this.charIdx >= sc.text.length;
    const isLast = this.sceneIdx === this.scenes.length - 1;
    this.dom.cutsceneNextBtn.textContent = doneTyping && isLast ? 'ENTRA NELLA MANSION >' : 'AVANTI >';
  }

  _loop(ts) {
    if (!this.active) return;
    const dt = Math.min(0.05, (ts - this.lastTs) / 1000);
    this.lastTs = ts;
    this.animTime += dt;

    const full = this.scenes[this.sceneIdx].text;
    if (this.charIdx < full.length) {
      this.typeAccum += dt * 42;
      while (this.typeAccum >= 1 && this.charIdx < full.length) {
        this.typeAccum -= 1;
        this.charIdx += 1;
        if (this.charIdx % 3 === 0) this.audio.playTypeBlip();
      }
      this._updateSceneText();
    }

    this._drawScene(this.sceneIdx, this.animTime);
    this.rafId = requestAnimationFrame((n) => this._loop(n));
  }

  _drawScene(idx, t) {
    const c = this.ctx;
    const W = 320;
    const H = 150;

    // Night sky / interior backdrop
    c.fillStyle = idx >= 2 ? '#12080d' : '#090a18';
    c.fillRect(0, 0, W, H);

    if (idx === 0) {
      // Scene 1: Tavern + swaying drunkard + streetlamp
      c.fillStyle = '#181a2c';
      c.fillRect(0, 108, W, 42);
      // Moon
      c.fillStyle = '#ede3b8';
      c.fillRect(260, 16, 22, 22);
      // Tavern building
      c.fillStyle = '#3c241c';
      c.fillRect(16, 40, 110, 68);
      c.fillStyle = '#ffb84d';
      c.fillRect(32, 58, 28, 22);
      c.fillRect(78, 58, 28, 22);
      c.fillStyle = '#22120e';
      c.fillRect(54, 78, 18, 30);
      // Streetlamp
      c.fillStyle = '#404552';
      c.fillRect(210, 38, 4, 72);
      c.fillStyle = 'rgba(255, 220, 110, 0.25)';
      c.beginPath();
      c.arc(212, 38, 24 + Math.sin(t * 9) * 2, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#ffe588';
      c.fillRect(207, 34, 10, 8);
      // Drunk hero wobbling near lamp
      const px = 165 + Math.sin(t * 2.4) * 14;
      const tilt = Math.sin(t * 3.1) * 0.22;
      this._drawPixelHero(c, px, 96, tilt, true);
      // Floating hiccup bubbles
      c.fillStyle = '#9ee6ff';
      c.fillRect(px + 8, 72 - ((t * 16) % 18), 3, 3);
      c.fillRect(px + 14, 66 - ((t * 12 + 7) % 18), 2, 2);
    } else if (idx === 1) {
      // Scene 2: Haunted Victorian Mansion + Warning Sign
      c.fillStyle = '#111815';
      c.fillRect(0, 112, W, 38);
      // Lightning flash occasional
      if (Math.sin(t * 3.7) > 0.94) {
        c.fillStyle = 'rgba(200, 220, 255, 0.28)';
        c.fillRect(0, 0, W, H);
      }
      // Mansion silhouette
      c.fillStyle = '#1c121a';
      c.fillRect(110, 36, 130, 76);
      c.fillRect(124, 16, 26, 24); // left tower
      c.fillRect(198, 22, 28, 18); // right tower
      // Glowing red windows
      c.fillStyle = '#ff3848';
      c.fillRect(130, 52, 14, 18);
      c.fillRect(166, 52, 16, 18);
      c.fillRect(206, 52, 14, 18);
      // Warning sign
      c.fillStyle = '#5a3a22';
      c.fillRect(72, 74, 4, 38);
      c.fillStyle = '#c8b896';
      c.fillRect(50, 58, 48, 22);
      c.fillStyle = '#b01824';
      c.fillRect(54, 63, 40, 3);
      c.fillRect(54, 70, 34, 3);
      // Hero marching happily toward gate
      const hx = 28 + Math.sin(t * 1.4) * 12;
      this._drawPixelHero(c, hx, 100, Math.sin(t * 4) * 0.15, true);
    } else if (idx === 2) {
      // Scene 3: Inside Foyer surrounded by spooky ghosts + glowing bottle!
      c.fillStyle = '#241418';
      c.fillRect(0, 0, W, 114);
      c.fillStyle = '#140b0e';
      c.fillRect(0, 114, W, 36);
      // Hero on floor waking up
      this._drawPixelHero(c, 92, 102, 0.1, false);
      // Two floating ghosts yelling
      [185, 248].forEach((gx, i) => {
        const gy = 54 + Math.sin(t * 4 + i * 2) * 8;
        c.fillStyle = i === 0 ? '#dce8ff' : '#96a8d0';
        c.fillRect(gx - 12, gy, 24, 34);
        c.fillStyle = '#110810';
        c.fillRect(gx - 7, gy + 8, 4, 5);
        c.fillRect(gx + 3, gy + 8, 4, 5);
        c.fillRect(gx - 5, gy + 18, 10, 8);
      });
      // Glowing Whisky bottle on table!
      c.fillStyle = '#4e2c1c';
      c.fillRect(130, 92, 32, 22);
      c.fillStyle = 'rgba(255, 190, 40, 0.35)';
      c.beginPath();
      c.arc(146, 82, 14 + Math.sin(t * 6) * 2, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#ff9632';
      c.fillRect(141, 74, 10, 18);
      c.fillRect(144, 68, 4, 6);
    } else {
      // Scene 4: OVERPOWER DRUNK HERO SMASHING GHOST!
      c.fillStyle = '#2a101b';
      c.fillRect(0, 0, W, H);
      // Golden/purple aura rays
      c.fillStyle = 'rgba(255, 215, 59, 0.18)';
      c.beginPath();
      c.arc(110, 88, 48 + Math.sin(t * 10) * 6, 0, Math.PI * 2);
      c.fill();
      // Super Hero punching with broken green bottle
      this._drawPixelHero(c, 104, 96, -0.1, true, true);
      // Ghost shattering into pixels on the right!
      const gx = 215 + Math.sin(t * 18) * 3;
      c.fillStyle = '#ff4b5c';
      c.fillRect(gx - 14, 58, 28, 36);
      c.fillStyle = '#ffd73b';
      for (let p = 0; p < 12; p++) {
        const px = 220 + ((p * 29 + Math.floor(t * 60)) % 75);
        const py = 44 + ((p * 17 + Math.floor(t * 35)) % 68);
        c.fillRect(px, py, 4, 4);
      }
    }

    // VHS timestamp & scanlines
    c.fillStyle = 'rgba(0,0,0,0.22)';
    for (let y = 0; y < H; y += 3) {
      c.fillRect(0, y, W, 1);
    }
    c.fillStyle = '#ff3848';
    c.fillRect(10, 10, 6, 6);
    c.fillStyle = '#e8dfd4';
    c.font = 'bold 7px monospace';
    c.fillText('PLAY >', 20, 16);
  }

  _drawPixelHero(c, x, y, tilt, holdingBottle, powerAura = false) {
    c.save();
    c.translate(x, y);
    c.rotate(tilt);
    if (powerAura) {
      c.fillStyle = '#ffd73b';
      c.fillRect(-10, -28, 20, 36);
    }
    // Coat
    c.fillStyle = '#4e3528';
    c.fillRect(-7, -18, 14, 20);
    // Head + messy hair + red drunk nose
    c.fillStyle = '#d49a74';
    c.fillRect(-6, -30, 12, 12);
    c.fillStyle = '#221410';
    c.fillRect(-6, -32, 12, 4);
    c.fillStyle = '#ff4b5c';
    c.fillRect(0, -24, 3, 3); // drunk nose!
    // Legs
    c.fillStyle = '#262a38';
    c.fillRect(-6, 2, 5, 10);
    c.fillRect(1, 2, 5, 10);
    // Bottle in hand
    if (holdingBottle) {
      c.fillStyle = powerAura ? '#50ff78' : '#d97a24';
      c.fillRect(7, -18, 5, 12);
      c.fillRect(8, -22, 3, 4);
    }
    c.restore();
  }
}
