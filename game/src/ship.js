// The lantern-ship: thrust, drift, brake, scan — and what the dark does back.
import { SHIP, WORLD } from './config.js';
import { clamp, dist } from './random.js';
import { stormX, leviathanPos, currentAt } from './sector.js';

export function makeShip() {
  return { x: 420, y: 900, vx: 0, vy: 0, angle: -0.5, thrusting: false, wake: [] };
}
export function lanternRadius(state) {
  return SHIP.lanternRadius * (state.upgrades.includes('lantern') ? 1.45 : 1);
}
export function scanRange(state) {
  return SHIP.scanRange * (state.upgrades.includes('scanner') ? 1.6 : 1);
}

export function fireScan(state) {
  const cost = SHIP.scanChargeCost * (state.upgrades.includes('scanner') ? 0.5 : 1);
  if (state.charge < cost || state.scan) return false;
  state.charge -= cost;
  state.scan = { r: 30, found: [] };
  return true;
}

export function stepShip(state, input, dt) {
  const ship = state.ship;
  const ax = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const ay = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  ship.thrusting = (ax !== 0 || ay !== 0) && state.fuel > 0;
  if (ship.thrusting) {
    const len = Math.hypot(ax, ay);
    ship.vx += (ax / len) * SHIP.thrust * dt;
    ship.vy += (ay / len) * SHIP.thrust * dt;
    ship.angle = Math.atan2(ay, ax);
    const burn = SHIP.fuelPerThrustSecond * (state.upgrades.includes('sails') ? 0.6 : 1) * (state.inCurrent ? 0.55 : 1);
    state.fuel = Math.max(0, state.fuel - burn * dt);
  }
  // The Blackglass Eye pulls; drifting past it is a route, not an accident.
  for (const site of state.sector.sites) {
    if (!site.gravity) continue;
    const d = dist(ship.x, ship.y, site.x, site.y);
    if (d < 620 && d > site.r * 0.8) {
      const pull = site.gravity * (1 - d / 620) * dt;
      ship.vx += ((site.x - ship.x) / d) * pull;
      ship.vy += ((site.y - ship.y) / d) * pull;
    }
  }
  const lane = currentAt(ship.x, ship.y);
  state.inCurrent = lane ? lane.name : null;
  if (lane && !input.brake) {
    ship.vx += lane.dx * 62 * lane.strength * dt;
    ship.vy += lane.dy * 62 * lane.strength * dt;
    if (lane.strength > 0.55) state.charge = clamp(state.charge + 2.4 * dt, 0, 100);
  }
  const damp = input.brake ? SHIP.brakeDamping : SHIP.driftDamping;
  const keep = Math.exp(-damp * dt);
  ship.vx *= keep; ship.vy *= keep;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) { ship.vx *= SHIP.maxSpeed / speed; ship.vy *= SHIP.maxSpeed / speed; }
  if (speed > 12 && !ship.thrusting) ship.angle = Math.atan2(ship.vy, ship.vx);
  ship.x = clamp(ship.x + ship.vx * dt, 60, WORLD.width - 60);
  ship.y = clamp(ship.y + ship.vy * dt, 60, WORLD.height - 60);
  ship.wake.push({ x: ship.x, y: ship.y });
  if (ship.wake.length > 90) ship.wake.shift();

  state.charge = clamp(state.charge + SHIP.chargeRegen * dt, 0, 100);
  stepScan(state, dt);
  stepHazards(state, dt);
  discoverByLantern(state);
}

function stepScan(state, dt) {
  if (!state.scan) return;
  state.scan.r += 520 * dt;
  for (const site of state.sector.sites) {
    const d = dist(state.ship.x, state.ship.y, site.x, site.y);
    if (!site.discovered && d <= state.scan.r && d <= scanRange(state)) {
      site.discovered = true;
      state.scan.found.push(site.name);
      state.log.unshift({ text: `Scan answered: ${site.name} — ${site.blurb}`, kind: 'scan' });
    }
  }
  if (state.scan.r >= scanRange(state)) {
    if (state.scan.found.length === 0) state.log.unshift({ text: 'Scan answered with silence. The dark keeps this stretch.', kind: 'warn' });
    state.scan = null;
  }
}

function discoverByLantern(state) {
  const r = lanternRadius(state) + 90;
  for (const site of state.sector.sites) {
    if (!site.discovered && dist(state.ship.x, state.ship.y, site.x, site.y) < r + site.r) {
      site.discovered = true;
      state.log.unshift({ text: `Lanterns found ${site.name}. ${site.blurb}`, kind: 'find' });
    }
  }
}

function stepHazards(state, dt) {
  const ship = state.ship;
  const plated = state.upgrades.includes('keel') ? 0.5 : 1;
  // Asteroids drift and bite.
  for (const rock of state.sector.asteroids) {
    rock.x += rock.vx * dt; rock.y += rock.vy * dt; rock.rot += rock.vr * dt;
    if (rock.x < 40 || rock.x > WORLD.width - 40) rock.vx *= -1;
    if (rock.y < 40 || rock.y > WORLD.height - 40) rock.vy *= -1;
    const d = dist(ship.x, ship.y, rock.x, rock.y);
    if (d < rock.r + 20 && state.hurtCooldown <= 0) {
      state.hull -= 7 * plated; state.hurtCooldown = 1.1;
      ship.vx += ((ship.x - rock.x) / (d || 1)) * 130;
      ship.vy += ((ship.y - rock.y) / (d || 1)) * 130;
      state.log.unshift({ text: 'Rock strike! Hull plates sing, then hold.', kind: 'warn' });
      state.shake = 7;
    }
  }
  // The solstice storm band.
  const sx = stormX(state.time);
  state.inStorm = Math.abs(ship.x - sx) < 150;
  if (state.inStorm) {
    state.hull -= 4.5 * plated * dt;
    state.charge = clamp(state.charge + 14 * dt, 0, 100); // lightning feeds the scanner
    if (Math.sin(state.time * 13.7) > 0.86) state.shake = Math.max(state.shake, 3);
  }
  // The leviathan: too close in the dark and it takes a bite of hull and nerve.
  const lev = leviathanPos(state.time);
  state.leviathanNear = dist(ship.x, ship.y, lev.x, lev.y) < 300;
  if (dist(ship.x, ship.y, lev.x, lev.y) < 120 && state.hurtCooldown <= 0) {
    state.hull -= 13 * plated; state.hurtCooldown = 2.2; state.shake = 11;
    state.log.unshift({ text: 'The leviathan brushed the hull. Lanterns flared; it turned away.', kind: 'warn' });
  }
  state.hurtCooldown = Math.max(0, state.hurtCooldown - dt);
  state.shake = Math.max(0, state.shake - dt * 16);
}

export function nearestDockable(state) {
  let best = null;
  for (const site of state.sector.sites) {
    if (!site.discovered) continue;
    const d = dist(state.ship.x, state.ship.y, site.x, site.y);
    if (d < site.r + SHIP.dockRange && (!best || d < best.d)) best = { site, d };
  }
  return best ? best.site : null;
}
export const speedOf = (ship) => Math.hypot(ship.vx, ship.vy);
