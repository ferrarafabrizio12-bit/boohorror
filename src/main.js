import { BohorrorGame } from './game.js';

const dom = {
  canvas: document.getElementById('game-canvas'),
  hud: document.getElementById('hud'),
  overlay: document.getElementById('overlay'),
  homeHighScore: document.getElementById('home-highscore'),
  startBtn: document.getElementById('start-btn'),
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
  slots: Array.from(document.querySelectorAll('.bottle-slot')),
  weaponSlots: Array.from(document.querySelectorAll('.weapon-slot')),
};

const game = new BohorrorGame(dom);
game.loadLevel(1);
game.startLoop();

dom.startBtn.onclick = () => game.startNewGame();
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
  if (!document.fullscreenElement) {
    if (shell.requestFullscreen) shell.requestFullscreen();
  } else {
    if (document.exitFullscreen) document.exitFullscreen();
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
