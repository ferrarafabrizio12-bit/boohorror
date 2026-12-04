// Persistent Settings, Keyboard Bindings & Gamepad Bindings

export const SETTINGS_KEY = 'bohorror_settings_v1';

export const DEFAULT_SETTINGS = {
  volume: 0.75,
  brightness: 1.05,
  mouseSens: 1.0,
  padSens: 1.15,
  touchSens: 1.0,
  touchControls: 'auto', // 'auto' | 'on' | 'off'
  drunkIntensity: 1.0,
  crtScanlines: true,
  keyBinds: {
    moveFwd: 'KeyW',
    moveBack: 'KeyS',
    strafeLeft: 'KeyA',
    strafeRight: 'KeyD',
    turnLeft: 'ArrowLeft',
    turnRight: 'ArrowRight',
    attack: 'Space',
    drink: 'KeyF',
    interact: 'KeyE',
    cycleWeapon: 'Tab',
    dropWeapon: 'KeyG',
    pause: 'Escape',
  },
  padBinds: {
    attack: 7,       // RT / R2
    drink: 1,        // B / Circle
    interact: 0,     // A / Cross
    cycleWeapon: 3,  // Y / Triangle
    dropWeapon: 4,   // LB / L1
    nextBottle: 5,   // RB / R1
    prevBottle: 14,  // D-Pad Left
    pause: 9,        // Start / Options
  },
};

export const KEY_ACTION_LABELS = [
  { id: 'moveFwd', label: 'Muovi Avanti' },
  { id: 'moveBack', label: 'Muovi Indietro' },
  { id: 'strafeLeft', label: 'Passo Sinistra' },
  { id: 'strafeRight', label: 'Passo Destra' },
  { id: 'turnLeft', label: 'Gira Sinistra' },
  { id: 'turnRight', label: 'Gira Destra' },
  { id: 'attack', label: 'Spara / Spacca' },
  { id: 'drink', label: 'Bevi Bottiglia' },
  { id: 'interact', label: 'Apri Porte / Segreti' },
  { id: 'cycleWeapon', label: 'Cambia Arma' },
  { id: 'dropWeapon', label: 'Droppa Arma' },
  { id: 'pause', label: 'Menu Pausa' },
];

export const PAD_ACTION_LABELS = [
  { id: 'attack', label: 'Spara / Spacca' },
  { id: 'drink', label: 'Bevi Bottiglia' },
  { id: 'interact', label: 'Apri Porte / Segreti' },
  { id: 'cycleWeapon', label: 'Cambia Arma' },
  { id: 'dropWeapon', label: 'Droppa Arma' },
  { id: 'nextBottle', label: 'Bottiglia Succ.' },
  { id: 'prevBottle', label: 'Bottiglia Prec.' },
  { id: 'pause', label: 'Menu Pausa' },
];

export function formatKeyCode(code) {
  if (!code) return '---';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  const map = {
    Space: 'SPAZIO',
    Escape: 'ESC',
    Tab: 'TAB',
    ShiftLeft: 'SHIFT SX',
    ShiftRight: 'SHIFT DX',
    ControlLeft: 'CTRL SX',
    ControlRight: 'CTRL DX',
    ArrowUp: 'FRECCIA SU',
    ArrowDown: 'FRECCIA GIU',
    ArrowLeft: 'FRECCIA SX',
    ArrowRight: 'FRECCIA DX',
    Enter: 'INVIO',
  };
  return map[code] || code.toUpperCase();
}

export function formatPadButton(btnIdx) {
  if (btnIdx === null || btnIdx === undefined) return '---';
  const names = {
    0: 'A / Croce',
    1: 'B / Cerchio',
    2: 'X / Quadrato',
    3: 'Y / Triangolo',
    4: 'LB / L1',
    5: 'RB / R1',
    6: 'LT / L2',
    7: 'RT / R2',
    8: 'Back / Share',
    9: 'Start / Options',
    10: 'L3 (Stick Sx)',
    11: 'R3 (Stick Dx)',
    12: 'D-Pad Su',
    13: 'D-Pad Giu',
    14: 'D-Pad Sx',
    15: 'D-Pad Dx',
  };
  return names[btnIdx] || `Btn ${btnIdx}`;
}

export function cloneDefaults() {
  return {
    ...DEFAULT_SETTINGS,
    keyBinds: { ...DEFAULT_SETTINGS.keyBinds },
    padBinds: { ...DEFAULT_SETTINGS.padBinds },
  };
}

export function loadSettings() {
  const base = cloneDefaults();
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw);
    if (typeof parsed.volume === 'number') base.volume = Math.max(0, Math.min(1, parsed.volume));
    if (typeof parsed.brightness === 'number') base.brightness = Math.max(0.6, Math.min(1.6, parsed.brightness));
    if (typeof parsed.mouseSens === 'number') base.mouseSens = Math.max(0.4, Math.min(2.5, parsed.mouseSens));
    if (typeof parsed.padSens === 'number') base.padSens = Math.max(0.4, Math.min(2.5, parsed.padSens));
    if (typeof parsed.touchSens === 'number') base.touchSens = Math.max(0.4, Math.min(2.5, parsed.touchSens));
    if (parsed.touchControls === 'auto' || parsed.touchControls === 'on' || parsed.touchControls === 'off') {
      base.touchControls = parsed.touchControls;
    }
    if (typeof parsed.drunkIntensity === 'number') base.drunkIntensity = Math.max(0, Math.min(1.5, parsed.drunkIntensity));
    if (typeof parsed.crtScanlines === 'boolean') base.crtScanlines = parsed.crtScanlines;
    if (parsed.keyBinds && typeof parsed.keyBinds === 'object') {
      for (const k of Object.keys(base.keyBinds)) {
        if (typeof parsed.keyBinds[k] === 'string' && parsed.keyBinds[k].length > 0) {
          base.keyBinds[k] = parsed.keyBinds[k];
        }
      }
    }
    if (parsed.padBinds && typeof parsed.padBinds === 'object') {
      for (const k of Object.keys(base.padBinds)) {
        if (typeof parsed.padBinds[k] === 'number' && Number.isInteger(parsed.padBinds[k])) {
          base.padBinds[k] = parsed.padBinds[k];
        }
      }
    }
  } catch {}
  return base;
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {}
}
