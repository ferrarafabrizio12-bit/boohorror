import { BohorrorGame } from './game.js';

const dom = {
  canvas: document.getElementById('game-canvas'),
  crtScanlinesEl: document.querySelector('.crt-scanlines'),
  hud: document.getElementById('hud'),
  overlay: document.getElementById('overlay'),
  homePlayerBadge: document.getElementById('home-player-badge'),
  homeHighScore: document.getElementById('home-highscore'),
  replayIntroBtn: document.getElementById('replay-intro-btn'),
  diffBtns: Array.from(document.querySelectorAll('.diff-btn')),
  diffDesc: document.getElementById('diff-desc'),
  startBtn: document.getElementById('start-btn'),
  homeSettingsBtn: document.getElementById('home-settings-btn'),
  pauseSettingsBtn: document.getElementById('pause-settings-btn'),
  settingsOverlay: document.getElementById('settings-overlay'),
  padStatus: document.getElementById('pad-status'),
  setVolume: document.getElementById('set-volume'),
  setVolumeVal: document.getElementById('set-volume-val'),
  setBright: document.getElementById('set-bright'),
  setBrightVal: document.getElementById('set-bright-val'),
  setMouseSens: document.getElementById('set-mouse-sens'),
  setMouseSensVal: document.getElementById('set-mouse-sens-val'),
  setPadSens: document.getElementById('set-pad-sens'),
  setPadSensVal: document.getElementById('set-pad-sens-val'),
  setTouchSens: document.getElementById('set-touch-sens'),
  setTouchSensVal: document.getElementById('set-touch-sens-val'),
  setTouchMode: document.getElementById('set-touch-mode'),
  setDrunk: document.getElementById('set-drunk'),
  setDrunkVal: document.getElementById('set-drunk-val'),
  setCrt: document.getElementById('set-crt'),
  keyBindsList: document.getElementById('key-binds-list'),
  padBindsList: document.getElementById('pad-binds-list'),
  settingsResetBtn: document.getElementById('settings-reset-btn'),
  settingsCloseBtn: document.getElementById('settings-close-btn'),
  nickOverlay: document.getElementById('nick-overlay'),
  nickInput: document.getElementById('nick-input'),
  nickError: document.getElementById('nick-error'),
  nickRandomBtn: document.getElementById('nick-random-btn'),
  nickConfirmBtn: document.getElementById('nick-confirm-btn'),
  cutsceneOverlay: document.getElementById('cutscene-overlay'),
  cutsceneStamp: document.getElementById('cutscene-stamp'),
  cutsceneCanvas: document.getElementById('cutscene-canvas'),
  cutsceneText: document.getElementById('cutscene-text'),
  cutsceneSkipBtn: document.getElementById('cutscene-skip-btn'),
  cutsceneNextBtn: document.getElementById('cutscene-next-btn'),
  pauseOverlay: document.getElementById('pause-overlay'),
  pauseScore: document.getElementById('pause-score'),
  resumeBtn: document.getElementById('resume-btn'),
  restartBtn: document.getElementById('restart-btn'),
  homeBtn: document.getElementById('home-btn'),
  exitOverlay: document.getElementById('exit-overlay'),
  exitTitle: document.getElementById('exit-title'),
  exitDesc: document.getElementById('exit-desc'),
  exitEscapeBtn: document.getElementById('exit-escape-btn'),
  exitNextBtn: document.getElementById('exit-next-btn'),
  endOverlay: document.getElementById('end-overlay'),
  endTitle: document.getElementById('end-title'),
  endPlayerLine: document.getElementById('end-player-line'),
  endScoreBig: document.getElementById('end-score-big'),
  endBreakdown: document.getElementById('end-breakdown'),
  endRelics: document.getElementById('end-relics'),
  endRestartBtn: document.getElementById('end-restart-btn'),
  endHomeBtn: document.getElementById('end-home-btn'),
  banner: document.getElementById('banner'),
  lockHint: document.getElementById('lock-hint'),
  hpBar: document.getElementById('hp-bar'),
  hpText: document.getElementById('hp-text'),
  bacBar: document.getElementById('bac-bar'),
  bacText: document.getElementById('bac-text'),
  statsText: document.getElementById('stats-text'),
  buffsRow: document.getElementById('buffs-row'),
  floorText: document.getElementById('floor-text'),
  ghostCount: document.getElementById('ghost-count'),
  scoreText: document.getElementById('score-text'),
  minimap: document.getElementById('minimap'),
  muteBtn: document.getElementById('mute-btn'),
  fsBtn: document.getElementById('fs-btn'),
  pauseBtn: document.getElementById('pause-btn'),
  dropLink: document.getElementById('drop-link'),
  touchControls: document.getElementById('touch-controls'),
  touchLookZone: document.getElementById('touch-look-zone'),
  touchJoyBase: document.getElementById('touch-joy-base'),
  touchJoyKnob: document.getElementById('touch-joy-knob'),
  tbtnAttack: document.getElementById('tbtn-attack'),
  tbtnDrink: document.getElementById('tbtn-drink'),
  tbtnInteract: document.getElementById('tbtn-interact'),
  tbtnWeapon: document.getElementById('tbtn-weapon'),
  tbtnDrop: document.getElementById('tbtn-drop'),
  slots: Array.from(document.querySelectorAll('.bottle-slot')),
  weaponSlots: Array.from(document.querySelectorAll('.weapon-slot')),
};

const game = new BohorrorGame(dom);
game.loadLevel(1);
game.startLoop();

dom.startBtn.onclick = () => game.startNewGame();
dom.homeSettingsBtn.onclick = () => game.openSettings('menu');
dom.pauseSettingsBtn.onclick = () => game.openSettings('paused');
dom.settingsCloseBtn.onclick = () => game.closeSettings();
dom.settingsResetBtn.onclick = () => game.resetSettings();

dom.setVolume.addEventListener('input', () => {
  const v = Number(dom.setVolume.value) / 100;
  game.settings.volume = v;
  dom.setVolumeVal.textContent = `${dom.setVolume.value}%`;
  game.audio.setVolume(v);
});
dom.setBright.addEventListener('input', () => {
  game.settings.brightness = Number(dom.setBright.value) / 100;
  dom.setBrightVal.textContent = `${dom.setBright.value}%`;
});
dom.setMouseSens.addEventListener('input', () => {
  game.settings.mouseSens = Number(dom.setMouseSens.value) / 100;
  dom.setMouseSensVal.textContent = `${game.settings.mouseSens.toFixed(2)}x`;
});
dom.setPadSens.addEventListener('input', () => {
  game.settings.padSens = Number(dom.setPadSens.value) / 100;
  dom.setPadSensVal.textContent = `${game.settings.padSens.toFixed(2)}x`;
});
dom.setTouchSens.addEventListener('input', () => {
  game.settings.touchSens = Number(dom.setTouchSens.value) / 100;
  dom.setTouchSensVal.textContent = `${game.settings.touchSens.toFixed(2)}x`;
});
dom.setTouchMode.addEventListener('change', () => {
  game.settings.touchControls = dom.setTouchMode.value;
  game._applyVisualSettings();
});
dom.setDrunk.addEventListener('input', () => {
  game.settings.drunkIntensity = Number(dom.setDrunk.value) / 100;
  dom.setDrunkVal.textContent = `${dom.setDrunk.value}%`;
});
dom.setCrt.addEventListener('change', () => {
  game.settings.crtScanlines = dom.setCrt.checked;
  game._applyVisualSettings();
});
dom.replayIntroBtn.onclick = () => game.playIntroCutscene();
dom.nickRandomBtn.onclick = () => game.pickRandomNickname();
dom.nickConfirmBtn.onclick = () => game.confirmNickname();
dom.cutsceneNextBtn.onclick = () => game.cutscene.advance();
dom.cutsceneSkipBtn.onclick = () => game.cutscene.skip();
dom.diffBtns.forEach((btn) => {
  btn.addEventListener('click', () => game.selectDifficulty(btn.dataset.diff));
});
dom.resumeBtn.onclick = () => game.resumeGame();
dom.restartBtn.onclick = () => game.startNewGame();
dom.homeBtn.onclick = () => game.goHome();

dom.exitEscapeBtn.onclick = () => game.escapeHouse();
dom.exitNextBtn.onclick = () => game.continueToNextFloor();

dom.endRestartBtn.onclick = () => game.startNewGame();
dom.endHomeBtn.onclick = () => game.goHome();

dom.pauseBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  game.pauseGame();
});

dom.dropLink.addEventListener('click', (e) => {
  e.stopPropagation();
  if (game.state === 'playing') game.dropActiveWeapon();
});

dom.muteBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  game.toggleMute();
});

dom.fsBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  const shell = document.getElementById('viewport-wrap');
  const fsEl = document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement;
  if (!fsEl) {
    const req = shell.requestFullscreen || shell.webkitRequestFullscreen || shell.mozRequestFullScreen;
    if (req) {
      try {
        const p = req.call(shell);
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } catch {}
    }
  } else {
    const ex = document.exitFullscreen || document.webkitExitFullscreen || document.mozCancelFullScreen;
    if (ex) {
      try { ex.call(document); } catch {}
    }
  }
});

dom.slots.forEach((slotEl, idx) => {
  slotEl.addEventListener('click', (e) => {
    e.stopPropagation();
    if (game.state === 'playing') {
      game.useBottleSlot(idx);
    }
  });
});

dom.weaponSlots.forEach((slotEl, idx) => {
  slotEl.addEventListener('click', (e) => {
    e.stopPropagation();
    if (game.state === 'playing') {
      game.selectWeaponSlot(idx);
    }
  });
});

window.addEventListener('beforeunload', () => {
  if (navigator.sendBeacon) {
    navigator.sendBeacon('/shutdown');
  }
});
