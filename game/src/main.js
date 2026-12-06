// Lanternfall: chart eight true places in a dark nebula and reach the Wake Gate
// before the solstice storm closes the sector. Fuel, hull and relics trade off
// at every docking; the scan pulse and your lanterns decide what you can see.
import { SOLSTICE_SECONDS, START, VIEW } from './config.js';
import { makeSector } from './sector.js';
import { makeShip, stepShip, fireScan, nearestDockable } from './ship.js';
import { choicesFor, applyChoice, checkEnding } from './encounters.js';
import { drawWorld } from './render-world.js';
import { drawHud } from './render-hud.js';
import { makeInput } from './input.js';
import { applyShot } from './shots.js';
import { sound } from './sound.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width; canvas.height = VIEW.height;
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);

function newGame() {
  return {
    screen: 'title', time: 0, timeLeft: SOLSTICE_SECONDS, blink: true,
    sector: makeSector(seed), ship: makeShip(),
    fuel: START.fuel, hull: START.hull, maxHull: START.hull,
    charge: START.charge, relics: START.relics, upgrades: [],
    scan: null, docked: null, nearSite: null, choiceRects: [],
    hurtCooldown: 0, shake: 0, inStorm: false, leviathanNear: false, endReason: '', inCurrent: null,
    crew: [
      { name: 'Mara', role: 'navigator', morale: 82 },
      { name: 'Ivo', role: 'engineer', morale: 76 },
      { name: 'Sef', role: 'lookout', morale: 88 },
    ], rivalCharted: 0, rivalWarned: false,
    log: [{ text: 'Lanterns lit. Vesper Ember burns to the north-east; the dark is uncharted.', kind: 'find' }],
  };
}
let state = newGame();
const shot = params.get('shot');
if (shot) {
  const dockSite = applyShot(state, shot);
  if (dockSite) state.docked = { site: dockSite, choices: choicesFor(state, dockSite) };
}

function openDock(site) {
  state.docked = { site, choices: choicesFor(state, site) };
  state.ship.vx *= 0.25; state.ship.vy *= 0.25;
  sound.dock();
}
function choose(index) {
  if (!state.docked) return;
  const choice = state.docked.choices[index];
  if (!choice) return;
  const wasWon = state.screen;
  applyChoice(state, state.docked.site, choice);
  if (state.screen === 'won' && wasWon !== 'won') sound.win();
  else sound.found();
}

const input = makeInput(canvas, (action, arg) => {
  if (action === 'restart' && state.screen !== 'title') { state = newGame(); state.screen = 'play'; return; }
  if (state.screen === 'title') {
    if (action === 'dock' || action === 'scan' || action === 'click') state.screen = 'play';
    return;
  }
  if (state.screen !== 'play') return;
  if (action === 'scan' && !state.docked && fireScan(state)) sound.scan();
  if (action === 'dock') {
    if (state.docked) state.docked = null;
    else if (state.nearSite) openDock(state.nearSite);
  }
  if (action === 'undock') state.docked = null;
  if (action === 'choose') choose(arg);
  if (action === 'click' && state.docked) {
    const hit = state.choiceRects.find((r) => arg.x >= r.x && arg.x <= r.x + r.w && arg.y >= r.y && arg.y <= r.y + r.h);
    if (hit) choose(hit.index);
  }
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.blink = Math.floor(now / 600) % 2 === 0;
  if (state.screen === 'play' && !shot) {
    state.time += dt;
    state.timeLeft -= dt;
    if (!state.docked) stepShip(state, input, dt);
    else { state.charge = Math.min(100, state.charge + dt * 5); }
    state.nearSite = nearestDockable(state);
    state.rivalCharted = Math.min(8, Math.floor(state.time / 48));
    if (state.rivalCharted >= 6 && !state.rivalWarned) {
      state.rivalWarned = true;
      state.log.unshift({ text: 'Sister Vane has charted six places. Her violet lanterns are gaining.', kind: 'warn' });
    }
    checkEnding(state);
  } else if (shot) {
    state.nearSite = nearestDockable(state);
  }
  drawWorld(ctx, state);
  drawHud(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
