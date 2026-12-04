// Haunted House Roguelike Generator, Alcohols, Weapons, Ammo, Relics & Ghosts

export const DIFFICULTIES = {
  easy: {
    id: 'easy',
    name: 'FACILE',
    subtitle: 'Gita al Bar',
    color: '#50ff78',
    maxHp: 125,
    regenDelay: 5.0,
    regenRate: 5.0,
    bacDecayMult: 0.75,
    drunkSwayMult: 0.85,
    visOffset: 1.0,
    ghostHpMult: 0.75,
    ghostDmgMult: 0.7,
    ghostSpdMult: 0.85,
    ghostCountDelta: -2,
    healCountDelta: 2,
    bottleCountDelta: 2,
    ammoMult: 1.25,
    scoreMult: 0.8,
    starterBottle: 'whisky',
    desc: '125 HP, rigenerazione rapida dopo 5s, fantasmi più deboli, +cure e +munizioni (Score x0.8).',
  },
  normal: {
    id: 'normal',
    name: 'NORMALE',
    subtitle: 'Notte da Sbronzo',
    color: '#ffd73b',
    maxHp: 100,
    regenDelay: 7.0,
    regenRate: 3.5,
    bacDecayMult: 1.0,
    drunkSwayMult: 1.0,
    visOffset: 0,
    ghostHpMult: 1.0,
    ghostDmgMult: 1.0,
    ghostSpdMult: 1.0,
    ghostCountDelta: 0,
    healCountDelta: 0,
    bottleCountDelta: 0,
    ammoMult: 1.0,
    scoreMult: 1.0,
    starterBottle: 'whisky',
    desc: '100 HP, rigenerazione dopo 7s, equilibrio classico di bottiglie, cure e spettri (Score x1.0).',
  },
  hard: {
    id: 'hard',
    name: 'DIFFICILE',
    subtitle: 'Delirium Tremens',
    color: '#ff6e3b',
    maxHp: 90,
    regenDelay: 10.0,
    regenRate: 2.2,
    bacDecayMult: 1.25,
    drunkSwayMult: 1.12,
    visOffset: -0.8,
    ghostHpMult: 1.35,
    ghostDmgMult: 1.4,
    ghostSpdMult: 1.15,
    ghostCountDelta: 3,
    healCountDelta: -1,
    bottleCountDelta: -1,
    ammoMult: 0.85,
    scoreMult: 1.5,
    starterBottle: 'whisky',
    desc: '90 HP, regen lenta dopo 10s, più fantasmi letali, meno cure e buio fitto (Score x1.5). Sblocca HARDCORE!',
  },
  hardcore: {
    id: 'hardcore',
    name: 'HARDCORE',
    subtitle: 'Sbornia Mortale',
    color: '#ff2e63',
    maxHp: 75,
    regenDelay: Infinity,
    regenRate: 0,
    bacDecayMult: 1.4,
    drunkSwayMult: 1.3,
    visOffset: -1.4,
    ghostHpMult: 1.75,
    ghostDmgMult: 1.85,
    ghostSpdMult: 1.28,
    ghostCountDelta: 5,
    healCountDelta: -2,
    bottleCountDelta: -2,
    ammoMult: 0.7,
    scoreMult: 2.25,
    starterBottle: null,
    desc: '75 HP, NESSUNA rigenerazione passiva, niente Whisky iniziale, orda letale e sbornia estrema (Score x2.25).',
  },
};

export const BOTTLES = {
  whisky: {
    id: 'whisky',
    name: 'Whisky Torbato',
    shortName: 'WHISKY',
    tag: 'ATTACCO ++',
    color: '#ff9632',
    desc: '+180% Danno & pugni spaccafantasmi!',
    duration: 18,
    bacAdd: 36,
    heal: 8,
    atkMult: 2.8,
    spdMult: 1.1,
    visAdd: 1.5,
    defAdd: 0.15,
    score: 60,
  },
  vodka: {
    id: 'vodka',
    name: 'Vodka Sputnik 99°',
    shortName: 'VODKA',
    tag: 'VELOCITÀ ++',
    color: '#64d8ff',
    desc: '+75% Velocità & colpi fulminei!',
    duration: 18,
    bacAdd: 34,
    heal: 5,
    atkMult: 1.4,
    spdMult: 1.75,
    visAdd: 1.0,
    defAdd: 0.1,
    score: 60,
  },
  absinthe: {
    id: 'absinthe',
    name: 'Assenzio Fata Verde',
    shortName: 'ASSENZIO',
    tag: 'VISIONE ++',
    color: '#50ff78',
    desc: 'Vedi fantasmi, segreti & tesori attraverso i muri!',
    duration: 22,
    bacAdd: 38,
    heal: 10,
    atkMult: 1.4,
    spdMult: 1.15,
    visAdd: 7.5,
    defAdd: 0.1,
    xray: true,
    score: 80,
  },
  rum: {
    id: 'rum',
    name: 'Rum del Kraken',
    shortName: 'RUM',
    tag: 'SCUDO & HP',
    color: '#ff4b4b',
    desc: '+40 HP & 65% resistenza ai colpi!',
    duration: 20,
    bacAdd: 32,
    heal: 40,
    atkMult: 1.35,
    spdMult: 1.05,
    visAdd: 1.0,
    defAdd: 0.65,
    score: 60,
  },
  grappa: {
    id: 'grappa',
    name: 'Grappa Fuoco del Nonno',
    shortName: 'GRAPPA OP',
    tag: 'OVERPOWER!!',
    color: '#ffd73b',
    desc: 'SBORNIA DIVINA ISTANTANEA! Distruggi tutto!',
    duration: 15,
    bacAdd: 75,
    heal: 30,
    atkMult: 3.6,
    spdMult: 1.55,
    visAdd: 6.0,
    defAdd: 0.55,
    instantOp: true,
    score: 120,
  },
  wine: {
    id: 'wine',
    name: 'Vino Marcio della Casa',
    shortName: 'VINO',
    tag: '+HP & EBREZZA',
    color: '#d9486b',
    desc: '+20 HP & mantiene alta la sbornia!',
    duration: 12,
    bacAdd: 24,
    heal: 20,
    atkMult: 1.25,
    spdMult: 1.1,
    visAdd: 1.0,
    defAdd: 0.15,
    score: 40,
  },
};

export const WEAPONS = {
  fists: {
    id: 'fists',
    name: 'Pugni / Bottiglia',
    shortName: 'PUGNI',
    kind: 'melee',
    ammoType: null,
    startAmmo: Infinity,
    cooldown: 0.42,
    damage: 12,
    range: 1.65,
    spread: 0,
    pellets: 1,
    auto: false,
    color: '#e6c8a8',
    killBonus: 40,
    desc: 'Sempre pronti. Diventano letali da sbronzo!',
  },
  blade: {
    id: 'blade',
    name: 'Lama Spettrale',
    shortName: 'LAMA',
    kind: 'blade',
    ammoType: 'ammo_blade',
    ammoLabel: 'LAME',
    startAmmo: 14,
    cooldown: 0.25,
    damage: 78,
    range: 2.35,
    spread: 0,
    pellets: 1,
    auto: false,
    color: '#c8e0ff',
    killBonus: 70,
    desc: 'Fendente rapido d\'argento a portata estesa.',
  },
  pistol: {
    id: 'pistol',
    name: 'Pistola .38 Argento',
    shortName: 'PISTOLA',
    kind: 'hitscan',
    ammoType: 'ammo_pistol',
    ammoLabel: '.38',
    startAmmo: 14,
    cooldown: 0.34,
    damage: 65,
    range: 22,
    spread: 0.018,
    pellets: 1,
    auto: false,
    color: '#ffd278',
    killBonus: 80,
    desc: 'Precisa e affidabile contro qualsiasi spettro.',
  },
  smg: {
    id: 'smg',
    name: 'Mitra Tommy',
    shortName: 'MITRA',
    kind: 'hitscan',
    ammoType: 'ammo_smg',
    ammoLabel: '9MM',
    startAmmo: 36,
    cooldown: 0.1,
    damage: 28,
    range: 18,
    spread: 0.055,
    pellets: 1,
    auto: true,
    color: '#6ec8ff',
    killBonus: 90,
    desc: 'Raffica automatica ad alta cadenza.',
  },
  shotgun: {
    id: 'shotgun',
    name: 'Doppietta 12ga',
    shortName: 'DOPPIETTA',
    kind: 'hitscan',
    ammoType: 'ammo_shotgun',
    ammoLabel: '12GA',
    startAmmo: 8,
    cooldown: 0.7,
    damage: 27,
    range: 11,
    spread: 0.14,
    pellets: 6,
    auto: false,
    color: '#ff6e52',
    killBonus: 100,
    desc: 'Rosa di 6 pallettoni devastante da vicino.',
  },
  sniper: {
    id: 'sniper',
    name: 'Cecchino Benedetto',
    shortName: 'CECCHINO',
    kind: 'hitscan',
    ammoType: 'ammo_sniper',
    ammoLabel: '.50',
    startAmmo: 5,
    cooldown: 0.92,
    damage: 220,
    range: 32,
    spread: 0.004,
    pellets: 1,
    pierce: true,
    auto: false,
    color: '#80ff9c',
    killBonus: 140,
    desc: 'Perfora più fantasmi in linea. Danno estremo!',
  },
};

export const AMMO_PACKS = {
  ammo_blade: { id: 'ammo_blade', weaponId: 'blade', name: 'Pietre & Lame (+8)', amount: 8, color: '#c8e0ff' },
  ammo_pistol: { id: 'ammo_pistol', weaponId: 'pistol', name: 'Colpi .38 (+12)', amount: 12, color: '#ffd278' },
  ammo_smg: { id: 'ammo_smg', weaponId: 'smg', name: 'Caricatore 9mm (+28)', amount: 28, color: '#6ec8ff' },
  ammo_shotgun: { id: 'ammo_shotgun', weaponId: 'shotgun', name: 'Cartucce 12ga (+6)', amount: 6, color: '#ff6e52' },
  ammo_sniper: { id: 'ammo_sniper', weaponId: 'sniper', name: 'Colpi .50 Benedetti (+4)', amount: 4, color: '#80ff9c' },
};

export const HEAL_ITEMS = {
  heal_small: {
    id: 'heal_small',
    name: 'Bende & Aspirina',
    heal: 25,
    cureHangover: false,
    score: 30,
    color: '#6bffa3',
  },
  heal_large: {
    id: 'heal_large',
    name: 'Kit Pronto Soccorso',
    heal: 55,
    cureHangover: true,
    score: 60,
    color: '#3eff7e',
  },
};

export const RARITY_INFO = {
  common: { label: 'COMUNE', color: '#b8c0cc' },
  rare: { label: 'RARO', color: '#4dc3ff' },
  epic: { label: 'EPICO', color: '#c95cff' },
  legendary: { label: 'LEGGENDARIO', color: '#ffd73b' },
};

export const RELICS = {
  candle: { id: 'candle', name: 'Candela d\'Argento', rarity: 'common', score: 150, sprite: 'relic_common' },
  watch: { id: 'watch', name: 'Orologio da Tasca', rarity: 'common', score: 180, sprite: 'relic_common' },
  key: { id: 'key', name: 'Chiave della Cripta', rarity: 'common', score: 210, sprite: 'relic_common' },
  chalice: { id: 'chalice', name: 'Calice Infestato', rarity: 'rare', score: 420, sprite: 'relic_rare' },
  mirror: { id: 'mirror', name: 'Specchio dell\'Incubo', rarity: 'rare', score: 480, sprite: 'relic_rare' },
  mask: { id: 'mask', name: 'Maschera Vittoriana', rarity: 'rare', score: 540, sprite: 'relic_rare' },
  skull: { id: 'skull', name: 'Teschio di Cristallo', rarity: 'epic', score: 950, sprite: 'relic_epic' },
  grimoire: { id: 'grimoire', name: 'Diario dell\'Esorcista', rarity: 'epic', score: 1150, sprite: 'relic_epic' },
  crown: { id: 'crown', name: 'Corona del Padrone', rarity: 'legendary', score: 2000, sprite: 'relic_legendary' },
  elixir: { id: 'elixir', name: 'Elisir Eterno d\'Oro', rarity: 'legendary', score: 2600, sprite: 'relic_legendary' },
};

export const GHOST_TYPES = {
  shadow: {
    id: 'shadow',
    name: 'Ombra Sussurrante',
    hp: 65,
    speed: 1.65,
    damage: 14,
    range: 1.05,
    score: 150,
    semiInvisible: true,
    ranged: false,
  },
  banshee: {
    id: 'banshee',
    name: 'Spettro Urlante',
    hp: 95,
    speed: 2.2,
    damage: 18,
    range: 1.15,
    score: 250,
    semiInvisible: false,
    ranged: false,
    screech: true,
  },
  poltergeist: {
    id: 'poltergeist',
    name: 'Frate Maledetto',
    hp: 155,
    speed: 1.38,
    damage: 22,
    range: 1.1,
    score: 400,
    semiInvisible: false,
    ranged: true,
  },
  boss: {
    id: 'boss',
    name: 'IL PADRONE SPETTRALE',
    hp: 520,
    speed: 1.9,
    damage: 30,
    range: 1.35,
    score: 1600,
    semiInvisible: false,
    ranged: true,
    screech: true,
    isBoss: true,
  },
};

const FLOOR_THEMES = [
  {
    name: 'ALA DEGLI OSPITI',
    walls: [1, 4, 2, 1],
    floorColor: [32, 20, 16],
    ceilColor: [14, 10, 12],
  },
  {
    name: 'CANTINA DEI VINI MALEDETTI',
    walls: [3, 3, 2, 3],
    floorColor: [22, 24, 22],
    ceilColor: [10, 11, 14],
  },
  {
    name: 'BIBLIOTECA OCCULTA',
    walls: [5, 4, 5, 2],
    floorColor: [28, 18, 18],
    ceilColor: [12, 8, 14],
  },
  {
    name: 'SOFFITTA DEI RITUALI',
    walls: [8, 4, 2, 8],
    floorColor: [26, 14, 16],
    ceilColor: [12, 6, 10],
  },
];

function randInt(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

// Infinite Roguelike Procedural Floor Generator
export function generateLevel(floorNum, difficultyId = 'normal') {
  const diff = DIFFICULTIES[difficultyId] || DIFFICULTIES.normal;
  const theme = FLOOR_THEMES[(floorNum - 1) % FLOOR_THEMES.length];
  const size = Math.min(31, 21 + Math.floor((floorNum - 1) / 2) * 2);
  const rows = size;
  const cols = size;

  const map = Array.from({ length: rows }, () => Array(cols).fill(theme.walls[0]));
  const rooms = [];
  const targetRooms = Math.min(11, 6 + Math.floor(floorNum * 0.6));

  const intersects = (r, pad = 1) =>
    rooms.some(
      (o) =>
        r.x - pad < o.x + o.w &&
        r.x + r.w + pad > o.x &&
        r.y - pad < o.y + o.h &&
        r.y + r.h + pad > o.y
    );

  // Carve rooms
  for (let attempt = 0; attempt < 220 && rooms.length < targetRooms; attempt++) {
    const w = randInt(3, 5);
    const h = randInt(3, 5);
    const x = randInt(1, cols - w - 2);
    const y = randInt(1, rows - h - 2);
    const room = {
      id: rooms.length,
      x,
      y,
      w,
      h,
      cx: x + Math.floor(w / 2),
      cy: y + Math.floor(h / 2),
      secret: false,
    };
    if (!intersects(room, 2)) {
      rooms.push(room);
      const wallType = pick(theme.walls);
      // Paint surrounding perimeter slightly varied
      for (let ry = y - 1; ry <= y + h; ry++) {
        for (let rx = x - 1; rx <= x + w; rx++) {
          if (ry >= 0 && ry < rows && rx >= 0 && rx < cols && map[ry][rx] > 0) {
            map[ry][rx] = wallType;
          }
        }
      }
      for (let ry = y; ry < y + h; ry++) {
        for (let rx = x; rx < x + w; rx++) {
          map[ry][rx] = 0;
        }
      }
    }
  }

  // Fallback guarantee if fewer than 3 rooms carved
  if (rooms.length < 3) {
    rooms.length = 0;
    const preset = [
      { id: 0, x: 2, y: 2, w: 4, h: 4, cx: 4, cy: 4, secret: false },
      { id: 1, x: 9, y: 2, w: 4, h: 4, cx: 11, cy: 4, secret: false },
      { id: 2, x: 9, y: 9, w: 5, h: 5, cx: 11, cy: 11, secret: false },
      { id: 3, x: 2, y: 9, w: 4, h: 4, cx: 4, cy: 11, secret: false },
    ];
    for (const r of preset) {
      rooms.push(r);
      for (let ry = r.y; ry < r.y + r.h; ry++) {
        for (let rx = r.x; rx < r.x + r.w; rx++) map[ry][rx] = 0;
      }
    }
  }

  // Connect rooms with L-shaped corridors
  const carveCorridor = (x0, y0, x1, y1) => {
    let x = x0;
    let y = y0;
    const horizFirst = Math.random() < 0.5;
    const stepX = () => {
      while (x !== x1) {
        map[y][x] = 0;
        x += x < x1 ? 1 : -1;
      }
    };
    const stepY = () => {
      while (y !== y1) {
        map[y][x] = 0;
        y += y < y1 ? 1 : -1;
      }
    };
    if (horizFirst) {
      stepX();
      stepY();
    } else {
      stepY();
      stepX();
    }
    map[y][x] = 0;
  };

  for (let i = 1; i < rooms.length; i++) {
    // Connect each room to closest previous room
    let best = rooms[0];
    let bestD = Infinity;
    for (let j = 0; j < i; j++) {
      const d = Math.hypot(rooms[i].cx - rooms[j].cx, rooms[i].cy - rooms[j].cy);
      if (d < bestD) {
        bestD = d;
        best = rooms[j];
      }
    }
    carveCorridor(rooms[i].cx, rooms[i].cy, best.cx, best.cy);
  }
  // Extra loop corridor for roguelike flanking
  if (rooms.length >= 4) {
    carveCorridor(rooms[0].cx, rooms[0].cy, rooms[rooms.length - 1].cx, rooms[rooms.length - 1].cy);
  }

  // Place Doors (6) on single-tile choke points adjacent to rooms
  const doors = new Map();
  for (let y = 2; y < rows - 2; y++) {
    for (let x = 2; x < cols - 2; x++) {
      if (map[y][x] !== 0) continue;
      const horizDoor = map[y][x - 1] > 0 && map[y][x + 1] > 0 && map[y - 1][x] === 0 && map[y + 1][x] === 0;
      const vertDoor = map[y - 1][x] > 0 && map[y + 1][x] > 0 && map[y][x - 1] === 0 && map[y][x + 1] === 0;
      if ((horizDoor || vertDoor) && Math.random() < 0.35) {
        // Avoid adjacent doors
        const hasAdjDoor =
          doors.has(`${x - 1},${y}`) ||
          doors.has(`${x + 1},${y}`) ||
          doors.has(`${x},${y - 1}`) ||
          doors.has(`${x},${y + 1}`);
        if (!hasAdjDoor) {
          map[y][x] = 6;
          doors.set(`${x},${y}`, { x, y, open: 0, opening: false, isSecret: false });
        }
      }
    }
  }

  // Carve 1 to 3 Secret Rooms behind Secret Cracked Walls (9)!
  const secretAreas = [];
  const secretCells = new Map(); // "x,y" -> secretAreaId
  const targetSecrets = Math.min(3, 1 + Math.floor(floorNum / 2));

  for (let attempt = 0; attempt < 260 && secretAreas.length < targetSecrets; attempt++) {
    const sw = randInt(2, 3);
    const sh = randInt(2, 3);
    const sx = randInt(1, cols - sw - 2);
    const sy = randInt(1, rows - sh - 2);

    // Must be completely solid right now (including 1-tile padding except one entrance wall)
    let allSolid = true;
    for (let ry = sy; ry < sy + sh && allSolid; ry++) {
      for (let rx = sx; rx < sx + sw; rx++) {
        if (map[ry][rx] === 0 || map[ry][rx] === 6) {
          allSolid = false;
          break;
        }
      }
    }
    if (!allSolid) continue;

    // Look for a wall cell on the border of [sx..sx+sw-1, sy..sy+sh-1] that separates this secret from an open corridor/room
    const candidates = [];
    for (let rx = sx; rx < sx + sw; rx++) {
      if (sy - 2 >= 1 && map[sy - 1][rx] > 0 && map[sy - 2][rx] === 0) {
        candidates.push({ wx: rx, wy: sy - 1 });
      }
      if (sy + sh + 1 < rows - 1 && map[sy + sh][rx] > 0 && map[sy + sh + 1][rx] === 0) {
        candidates.push({ wx: rx, wy: sy + sh });
      }
    }
    for (let ry = sy; ry < sy + sh; ry++) {
      if (sx - 2 >= 1 && map[ry][sx - 1] > 0 && map[ry][sx - 2] === 0) {
        candidates.push({ wx: sx - 1, wy: ry });
      }
      if (sx + sw + 1 < cols - 1 && map[ry][sx + sw] > 0 && map[ry][sx + sw + 1] === 0) {
        candidates.push({ wx: sx + sw, wy: ry });
      }
    }
    if (candidates.length === 0) continue;

    // Ensure no other side leaks directly into open space
    let leaks = 0;
    for (let ry = sy - 1; ry <= sy + sh; ry++) {
      for (let rx = sx - 1; rx <= sx + sw; rx++) {
        if (rx >= sx && rx < sx + sw && ry >= sy && ry < sy + sh) continue;
        if (map[ry][rx] === 0 || map[ry][rx] === 6) leaks++;
      }
    }
    if (leaks > 0) continue;

    const gate = pick(candidates);
    const secId = `sec_${secretAreas.length}`;
    for (let ry = sy; ry < sy + sh; ry++) {
      for (let rx = sx; rx < sx + sw; rx++) {
        map[ry][rx] = 0;
        secretCells.set(`${rx},${ry}`, secId);
      }
    }
    map[gate.wy][gate.wx] = 9;
    doors.set(`${gate.wx},${gate.wy}`, {
      x: gate.wx,
      y: gate.wy,
      open: 0,
      opening: false,
      isSecret: true,
      secretId: secId,
    });

    secretAreas.push({
      id: secId,
      x: sx,
      y: sy,
      w: sw,
      h: sh,
      cx: sx + Math.floor(sw / 2),
      cy: sy + Math.floor(sh / 2),
      discovered: false,
    });
  }

  // Pick Start Room (rooms[0]) & Farthest Room for Exit Gate (7)
  const startRoom = rooms[0];
  const playerStart = { x: startRoom.cx + 0.5, y: startRoom.cy + 0.5, dir: 0 };

  let exitRoom = rooms[rooms.length - 1];
  let maxRoomDist = -1;
  for (const r of rooms) {
    const d = Math.hypot(r.cx - startRoom.cx, r.cy - startRoom.cy);
    if (d > maxRoomDist) {
      maxRoomDist = d;
      exitRoom = r;
    }
  }

  // Place Exit Gate (7) on a solid wall touching exitRoom
  let exitPlaced = false;
  for (let ry = exitRoom.y; ry < exitRoom.y + exitRoom.h && !exitPlaced; ry++) {
    for (let rx = exitRoom.x; rx < exitRoom.x + exitRoom.w && !exitPlaced; rx++) {
      for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
        const wx = rx + dx;
        const wy = ry + dy;
        if (map[wy] && map[wy][wx] > 0 && map[wy][wx] !== 6 && map[wy][wx] !== 9) {
          map[wy][wx] = 7;
          exitPlaced = true;
          break;
        }
      }
    }
  }

  // Collect valid floor tiles for spawning (excluding playerStart tile and secret cells)
  const normalTiles = [];
  for (let y = 1; y < rows - 1; y++) {
    for (let x = 1; x < cols - 1; x++) {
      if (map[y][x] !== 0) continue;
      if (secretCells.has(`${x},${y}`)) continue;
      if (Math.hypot(x + 0.5 - playerStart.x, y + 0.5 - playerStart.y) < 1.4) continue;
      normalTiles.push({ x, y });
    }
  }

  const takeRandomTile = (pool) => {
    if (pool.length === 0) return null;
    const idx = Math.floor(Math.random() * pool.length);
    return pool.splice(idx, 1)[0];
  };

  // Spawn Alcohol Bottles, Weapons, Ammo Packs, Relics, Props & Ghosts!
  const items = [];
  const props = [];
  const ghosts = [];

  // 1) Guaranteed starter bottle right near spawn room so player can get tipsy fast!
  items.push({
    id: `boot_start`,
    kind: 'bottle',
    type: pick(['whisky', 'vodka', 'absinthe']),
    x: startRoom.x + 0.5,
    y: startRoom.y + 0.5,
    collected: false,
    bobOffset: Math.random() * Math.PI * 2,
  });

  // 2) Scatter Alcohol Bottles (scaled by difficulty)
  const bottlePool = ['whisky', 'vodka', 'absinthe', 'rum', 'wine', 'whisky', 'vodka', 'grappa'];
  const bottleCount = Math.max(5, Math.min(18, 9 + Math.floor(floorNum * 0.8) + diff.bottleCountDelta));
  for (let i = 0; i < bottleCount; i++) {
    const t = takeRandomTile(normalTiles);
    if (!t) break;
    items.push({
      id: `b_${i}`,
      kind: 'bottle',
      type: pick(bottlePool),
      x: t.x + 0.5,
      y: t.y + 0.5,
      collected: false,
      bobOffset: Math.random() * Math.PI * 2,
    });
  }

  // 3) Scatter Weapons (2 per floor in normal rooms + maybe 1 in secret)
  const weaponIds = ['blade', 'pistol', 'smg', 'shotgun', 'sniper'];
  const weaponCount = floorNum === 1 ? 2 : 2 + (Math.random() < 0.5 ? 1 : 0);
  for (let i = 0; i < weaponCount; i++) {
    const t = takeRandomTile(normalTiles);
    if (!t) break;
    const wId = pick(weaponIds);
    items.push({
      id: `w_${i}`,
      kind: 'weapon',
      type: wId,
      ammo: WEAPONS[wId].startAmmo,
      x: t.x + 0.5,
      y: t.y + 0.5,
      collected: false,
      bobOffset: Math.random() * Math.PI * 2,
    });
  }

  // 4) Scatter Specific Ammo Packs (5 - 8)
  const ammoKeys = Object.keys(AMMO_PACKS);
  const ammoCount = 5 + Math.min(4, floorNum);
  for (let i = 0; i < ammoCount; i++) {
    const t = takeRandomTile(normalTiles);
    if (!t) break;
    items.push({
      id: `am_${i}`,
      kind: 'ammo',
      type: pick(ammoKeys),
      x: t.x + 0.5,
      y: t.y + 0.5,
      collected: false,
      bobOffset: Math.random() * Math.PI * 2,
    });
  }

  // 5) Scatter Relics (Common & Rare in normal rooms)
  const normalRelicPool = ['candle', 'watch', 'key', 'candle', 'chalice', 'mirror', 'mask'];
  const relicCount = 4 + Math.min(4, floorNum);
  for (let i = 0; i < relicCount; i++) {
    const t = takeRandomTile(normalTiles);
    if (!t) break;
    items.push({
      id: `rel_${i}`,
      kind: 'relic',
      type: pick(normalRelicPool),
      x: t.x + 0.5,
      y: t.y + 0.5,
      collected: false,
      bobOffset: Math.random() * Math.PI * 2,
    });
  }

  // 5b) Scatter Medkits / Heal Packs (scaled by difficulty)
  const healCount = Math.max(1, 3 + Math.min(3, Math.floor(floorNum / 2)) + diff.healCountDelta);
  for (let i = 0; i < healCount; i++) {
    const t = takeRandomTile(normalTiles);
    if (!t) break;
    items.push({
      id: `hl_${i}`,
      kind: 'heal',
      type: Math.random() < 0.7 ? 'heal_small' : 'heal_large',
      x: t.x + 0.5,
      y: t.y + 0.5,
      collected: false,
      bobOffset: Math.random() * Math.PI * 2,
    });
  }

  // 6) Populate Secret Areas with RARE/EPIC/LEGENDARY loot!
  const secretRelicPool = floorNum >= 3
    ? ['chalice', 'skull', 'grimoire', 'crown', 'elixir']
    : ['chalice', 'mirror', 'mask', 'skull', 'grimoire', 'crown'];
  secretAreas.forEach((sec, idx) => {
    const secTiles = [];
    for (let ry = sec.y; ry < sec.y + sec.h; ry++) {
      for (let rx = sec.x; rx < sec.x + sec.w; rx++) {
        secTiles.push({ x: rx, y: ry });
      }
    }
    // Guaranteed high-rarity Relic
    const t1 = secTiles[0];
    items.push({
      id: `secrel_${idx}`,
      kind: 'relic',
      type: pick(secretRelicPool),
      x: t1.x + 0.5,
      y: t1.y + 0.5,
      collected: false,
      bobOffset: Math.random() * Math.PI * 2,
    });

    // Rare Booze (Grappa or Absinthe)
    const t2 = secTiles[1 % secTiles.length];
    items.push({
      id: `secbooze_${idx}`,
      kind: 'bottle',
      type: Math.random() < 0.65 ? 'grappa' : 'absinthe',
      x: t2.x + 0.5,
      y: t2.y + 0.5,
      collected: false,
      bobOffset: Math.random() * Math.PI * 2,
    });

    // Bonus Sniper / Shotgun / SMG or Ammo in bigger secrets
    if (secTiles.length >= 3) {
      const t3 = secTiles[2];
      const highW = pick(['sniper', 'shotgun', 'smg']);
      items.push({
        id: `secw_${idx}`,
        kind: Math.random() < 0.55 ? 'weapon' : 'ammo',
        type: Math.random() < 0.55 ? highW : pick(ammoKeys),
        ammo: WEAPONS[highW].startAmmo,
        x: t3.x + 0.5,
        y: t3.y + 0.5,
        collected: false,
        bobOffset: Math.random() * Math.PI * 2,
      });
    }
  });

  // 7) Candelabra Props in rooms
  for (const r of rooms) {
    props.push({ type: 'candelabra', x: r.x + 0.35, y: r.y + 0.35 });
  }

  // 8) Spawn Ghosts scaled by floorNum and difficulty!
  const hpScale = (1 + (floorNum - 1) * 0.14) * diff.ghostHpMult;
  const ghostCount = Math.max(4, Math.min(24, 7 + floorNum * 2 + diff.ghostCountDelta));
  const ghostCandidates = normalTiles.filter(
    (t) => Math.hypot(t.x + 0.5 - playerStart.x, t.y + 0.5 - playerStart.y) > 4.5
  );

  for (let i = 0; i < ghostCount; i++) {
    const t = takeRandomTile(ghostCandidates);
    if (!t) break;
    const roll = Math.random();
    const gId =
      floorNum === 1 && difficultyId !== 'hardcore'
        ? roll < 0.55 ? 'shadow' : roll < 0.9 ? 'banshee' : 'poltergeist'
        : roll < 0.32 ? 'shadow' : roll < 0.68 ? 'banshee' : 'poltergeist';
    const gType = GHOST_TYPES[gId];
    ghosts.push({
      id: `g_${floorNum}_${i}`,
      type: gType.id,
      name: gType.name,
      x: t.x + 0.5,
      y: t.y + 0.5,
      hp: Math.round(gType.hp * hpScale),
      maxHp: Math.round(gType.hp * hpScale),
      speed: (gType.speed + Math.min(0.45, (floorNum - 1) * 0.05)) * diff.ghostSpdMult,
      damage: Math.round(gType.damage * (1 + (floorNum - 1) * 0.08) * diff.ghostDmgMult),
      range: gType.range,
      score: Math.round(gType.score * (1 + (floorNum - 1) * 0.2)),
      semiInvisible: !!gType.semiInvisible,
      ranged: !!gType.ranged,
      screech: !!gType.screech,
      isBoss: false,
      state: 'idle',
      attackCd: 0.8 + Math.random(),
      rangedCd: 2.0 + Math.random() * 1.5,
      hurtTimer: 0,
      vx: 0,
      vy: 0,
      dead: false,
      bobOffset: Math.random() * Math.PI * 2,
    });
  }

  // Spawn Boss every 3 floors (3, 6, 9...) in exitRoom!
  if (floorNum % 3 === 0) {
    const bossDef = GHOST_TYPES.boss;
    const bossHp = Math.round(bossDef.hp * (1 + Math.floor(floorNum / 3 - 1) * 0.35) * diff.ghostHpMult);
    ghosts.push({
      id: `boss_${floorNum}`,
      type: 'boss',
      name: bossDef.name,
      x: exitRoom.cx + 0.5,
      y: exitRoom.cy + 0.5,
      hp: bossHp,
      maxHp: bossHp,
      speed: bossDef.speed * diff.ghostSpdMult,
      damage: Math.round(bossDef.damage * diff.ghostDmgMult),
      range: bossDef.range,
      score: bossDef.score * Math.max(1, Math.floor(floorNum / 3)),
      semiInvisible: false,
      ranged: true,
      screech: true,
      isBoss: true,
      state: 'idle',
      attackCd: 1.0,
      rangedCd: 2.2,
      hurtTimer: 0,
      vx: 0,
      vy: 0,
      dead: false,
      bobOffset: 0,
    });
  }

  return {
    id: floorNum,
    title: `PIANO ${floorNum}: ${theme.name}`,
    floorColor: theme.floorColor,
    ceilColor: theme.ceilColor,
    rows,
    cols,
    map,
    doors,
    ghosts,
    items,
    props,
    secretAreas,
    secretCells,
    playerStart,
  };
}
