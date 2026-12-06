// The sector: twelve named places worth reaching, each a different bargain.
import { WORLD } from './config.js';
import { mulberry32 } from './random.js';

// kind drives the silhouette the renderer draws; yields drive the docking choices.
const SITE_DEFS = [
  { kind: 'ember', name: 'Vesper Ember', x: 620, y: 620, r: 74, colors: ['#ff9a3d', '#c33d1e', '#5c1608'], blurb: 'A cracked furnace world. Its vents breathe fuel vapour.', yields: { fuel: 26, relics: 1, hull: -8 } },
  { kind: 'ice', name: 'Pale Widow', x: 1180, y: 420, r: 58, colors: ['#dff6ff', '#7fc4de', '#2c5f7c'], blurb: 'An ice moon ringing like a struck bell. Clean water, clean repairs.', yields: { fuel: 8, hull: 22, relics: 0 } },
  { kind: 'ringed', name: 'Saffron Giant', x: 1750, y: 760, r: 96, colors: ['#ffd98a', '#e08a3c', '#7a3d14'], blurb: 'A ringed giant shedding golden ice. Scoop it or mine it — not both.', yields: { fuel: 20, relics: 2, hull: -6 } },
  { kind: 'ark', name: 'The Hollow Ark', x: 2320, y: 480, r: 66, colors: ['#b8c4d8', '#5d6f8c', '#232c42'], blurb: 'A generation ship, dark for a century. Something still knocks inside.', yields: { fuel: 12, relics: 3, hull: -12 } },
  { kind: 'reef', name: 'Crystal Reef', x: 900, y: 1250, r: 62, colors: ['#8ff5e2', '#2aa198', '#0d4f4a'], blurb: 'Glass coral growing on a dead comet. It sings when scanned.', yields: { fuel: 0, relics: 3, hull: -5 } },
  { kind: 'shrine', name: 'Storm Shrine', x: 1560, y: 1400, r: 54, colors: ['#c9b3ff', '#7a5fd0', '#33235e'], blurb: 'Pilgrims chained their ships here and walked into the lightning.', yields: { fuel: 16, relics: 2, hull: -14 } },
  { kind: 'buoy', name: 'Tallow Buoy', x: 2050, y: 1180, r: 40, colors: ['#ffe9a8', '#e8b45a', '#8a5f1e'], blurb: 'A trading buoy run by a cheerful machine that never sleeps.', yields: { fuel: 18, hull: 14, relics: 0 }, shop: true },
  { kind: 'anomaly', name: 'Blackglass Eye', x: 2750, y: 1050, r: 70, colors: ['#3a2a6e', '#12082e', '#000000'], blurb: 'Light bends around it. Your lanterns lean toward the dark.', yields: { fuel: -10, relics: 4, hull: -16 }, gravity: 260 },
  { kind: 'comet', name: 'Widowmaker Comet', x: 1300, y: 1950, r: 46, colors: ['#ffffff', '#a8dcff', '#3d7ca8'], blurb: 'A fast comet with a tail of frozen fuel. Catch it gently.', yields: { fuel: 30, relics: 1, hull: -10 } },
  { kind: 'garden', name: 'Moth Garden', x: 2250, y: 1850, r: 80, colors: ['#b6f09a', '#4da653', '#17451f'], blurb: 'A green world lit by moths the size of sails. They follow lanterns.', yields: { fuel: 10, hull: 26, relics: 2 } },
  { kind: 'wreck', name: 'Cartographer’s Wreck', x: 3050, y: 1700, r: 56, colors: ['#d8a878', '#8c5a34', '#3d2412'], blurb: 'Your predecessor’s ship. Her charts end mid-sentence.', yields: { fuel: 14, relics: 2, hull: -4 } },
  { kind: 'gate', name: 'The Wake Gate', x: 3420, y: 700, r: 84, colors: ['#a8fff2', '#43d9c3', '#0d5f56'], blurb: 'The way home. It opens for a chart of eight true places.', yields: { fuel: 0, relics: 0, hull: 0 }, gate: true },
];

// Star-currents: ride them to cross the sector cheaply, fight them and burn.
export const CURRENTS = [
  { name: 'Violet Current', color: '154,123,255', points: [[420, 900], [900, 700], [1180, 420], [1750, 760], [2320, 480]] },
  { name: 'Amber Current', color: '255,179,71', points: [[420, 900], [900, 1250], [1560, 1400], [2250, 1850], [3050, 1700]] },
  { name: 'Wake Current', color: '67,217,195', points: [[2050, 1180], [2750, 1050], [3420, 700]] },
];
export function currentAt(x, y) {
  let best = null;
  for (const lane of CURRENTS) {
    for (let i = 0; i < lane.points.length - 1; i += 1) {
      const [ax, ay] = lane.points[i]; const [bx, by] = lane.points[i + 1];
      const dx = bx - ax; const dy = by - ay; const len2 = dx * dx + dy * dy;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / len2));
      const px = ax + dx * t; const py = ay + dy * t;
      const d = Math.hypot(x - px, y - py);
      if (d < 135 && (!best || d < best.d)) {
        const len = Math.sqrt(len2);
        best = { name: lane.name, dx: dx / len, dy: dy / len, strength: 1 - d / 135, d };
      }
    }
  }
  return best;
}
// Sister Vane, rival cartographer, races the same chart on a violet lantern-ship.
const RIVAL_ROUTE = [[620, 620], [1180, 420], [1750, 760], [2320, 480], [900, 1250], [1560, 1400], [2250, 1850], [3050, 1700], [3420, 700]];
export function rivalPos(time) {
  const seg = Math.min(RIVAL_ROUTE.length - 2, Math.floor(time / 48));
  const t = Math.min(1, (time - seg * 48) / 48);
  const [ax, ay] = RIVAL_ROUTE[seg]; const [bx, by] = RIVAL_ROUTE[seg + 1];
  const ease = t * t * (3 - 2 * t);
  return { x: ax + (bx - ax) * ease, y: ay + (by - ay) * ease, angle: Math.atan2(by - ay, bx - ax), charted: Math.min(8, seg + (t > 0.92 ? 1 : 0)) };
}

export function makeSector(seed) {
  const rand = mulberry32(seed);
  const sites = SITE_DEFS.map((d, i) => ({
    ...d, id: i, discovered: i === 0, charted: false, visited: false,
    spin: rand() * Math.PI * 2, pulse: rand() * Math.PI * 2,
  }));
  const stars = Array.from({ length: 900 }, () => ({
    x: rand() * WORLD.width, y: rand() * WORLD.height,
    r: 0.6 + rand() * 1.9, tw: rand() * Math.PI * 2, layer: rand() < 0.5 ? 0.35 : 0.65,
  }));
  const nebulae = Array.from({ length: 26 }, (_, i) => ({
    x: rand() * WORLD.width, y: rand() * WORLD.height, r: 260 + rand() * 520,
    hue: [222, 262, 188, 318, 24][i % 5], alpha: 0.05 + rand() * 0.08,
  }));
  const asteroids = [];
  for (let i = 0; i < 130; i += 1) {
    const x = 200 + rand() * (WORLD.width - 400), y = 200 + rand() * (WORLD.height - 400);
    if (sites.some((s) => Math.hypot(s.x - x, s.y - y) < s.r + 150)) continue;
    asteroids.push({ x, y, r: 12 + rand() * 30, vx: (rand() - 0.5) * 14, vy: (rand() - 0.5) * 14, rot: rand() * 6.28, vr: (rand() - 0.5) * 0.6, seed: rand() * 100 });
  }
  return { sites, stars, nebulae, asteroids };
}

// The solstice storm: a band of lightning sweeping the sector, faster as time runs out.
export function stormX(time) {
  const cycle = 150;
  const t = (time % cycle) / cycle;
  return -300 + t * (WORLD.width + 600);
}
// The leviathan circles the Blackglass Eye; lantern light keeps it at bay.
export function leviathanPos(time) {
  const cx = 2750, cy = 1050, orbit = 430;
  const a = time * 0.055;
  return { x: cx + Math.cos(a) * orbit, y: cy + Math.sin(a) * orbit * 0.72, angle: a + Math.PI / 2 };
}
