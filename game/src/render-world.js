// Rendering the sector: nebula, named worlds, the leviathan, lantern light.
import { PALETTE, VIEW, WORLD } from './config.js';
import { clamp } from './random.js';
import { stormX, leviathanPos, CURRENTS, rivalPos } from './sector.js';
import { lanternRadius } from './ship.js';

export function cameraOf(state) {
  return {
    x: clamp(state.ship.x - VIEW.width / 2, 0, WORLD.width - VIEW.width),
    y: clamp(state.ship.y - VIEW.height / 2, 0, WORLD.height - VIEW.height),
  };
}

export function drawWorld(ctx, state) {
  const cam = cameraOf(state);
  const shakeX = state.shake ? Math.sin(state.time * 71) * state.shake : 0;
  const shakeY = state.shake ? Math.cos(state.time * 83) * state.shake : 0;
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, '#0a0f2e'); grad.addColorStop(0.55, '#0d1236'); grad.addColorStop(1, '#160b2e');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  for (const neb of state.sector.nebulae) {
    const x = neb.x - cam.x * 0.55, y = neb.y - cam.y * 0.55;
    if (x < -neb.r || y < -neb.r || x > VIEW.width + neb.r || y > VIEW.height + neb.r) continue;
    const g = ctx.createRadialGradient(x, y, 0, x, y, neb.r);
    g.addColorStop(0, `hsla(${neb.hue},80%,62%,${neb.alpha + 0.05})`);
    g.addColorStop(1, `hsla(${neb.hue},80%,50%,0)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, neb.r, 0, 6.29); ctx.fill();
  }
  for (const star of state.sector.stars) {
    const x = star.x - cam.x * star.layer, y = star.y - cam.y * star.layer;
    if (x < 0 || y < 0 || x > VIEW.width || y > VIEW.height) continue;
    const tw = 0.55 + 0.45 * Math.sin(state.time * 2 + star.tw);
    ctx.fillStyle = `rgba(255,244,214,${0.35 + 0.6 * tw})`;
    ctx.beginPath(); ctx.arc(x, y, star.r, 0, 6.29); ctx.fill();
  }

  ctx.save();
  ctx.translate(-cam.x + shakeX, -cam.y + shakeY);
  drawStorm(ctx, state);
  drawCurrents(ctx, state);
  drawConstellation(ctx, state);
  drawWake(ctx, state);
  for (const site of state.sector.sites) if (site.discovered) drawSite(ctx, state, site);
  for (const rock of state.sector.asteroids) drawAsteroid(ctx, rock);
  drawLeviathan(ctx, state);
  drawRival(ctx, state);
  if (state.scan) drawScan(ctx, state);
  drawShip(ctx, state);
  ctx.restore();

  drawDarkness(ctx, state, cam);
  // Labels after darkness so the chart stays readable at thumbnail size.
  ctx.save(); ctx.translate(-cam.x + shakeX, -cam.y + shakeY);
  for (const site of state.sector.sites) if (site.discovered) drawSiteLabel(ctx, state, site);
  ctx.restore();
}

function drawStorm(ctx, state) {
  const sx = stormX(state.time);
  const g = ctx.createLinearGradient(sx - 190, 0, sx + 190, 0);
  g.addColorStop(0, 'rgba(154,123,255,0)'); g.addColorStop(0.5, 'rgba(154,123,255,0.30)'); g.addColorStop(1, 'rgba(154,123,255,0)');
  ctx.fillStyle = g; ctx.fillRect(sx - 190, 0, 380, WORLD.height);
  ctx.strokeStyle = 'rgba(220,200,255,0.75)'; ctx.lineWidth = 2;
  for (let i = 0; i < 7; i += 1) {
    const y = ((i * 397 + state.time * 260) % WORLD.height);
    const x = sx + Math.sin(i * 9.1 + state.time * 3) * 90;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.lineTo(x - 14, y + 42); ctx.lineTo(x + 8, y + 46); ctx.lineTo(x - 18, y + 96); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(220,200,255,0.9)'; ctx.font = 'bold 17px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('SOLSTICE STORM', sx, 44);
}

function drawCurrents(ctx, state) {
  for (const lane of CURRENTS) {
    ctx.strokeStyle = `rgba(${lane.color},0.20)`; ctx.lineWidth = 54; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); lane.points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
    ctx.strokeStyle = `rgba(${lane.color},0.75)`; ctx.lineWidth = 4; ctx.setLineDash([26, 30]); ctx.lineDashOffset = -state.time * 90;
    ctx.beginPath(); lane.points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); ctx.setLineDash([]);
    const [lx, ly] = lane.points[1];
    ctx.font = 'bold 17px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillStyle = `rgba(${lane.color},0.95)`;
    ctx.fillText(`~ ${lane.name.toUpperCase()} ~`, lx, ly - 46);
  }
}
function drawConstellation(ctx, state) {
  const charted = state.sector.sites.filter((s) => s.charted);
  if (charted.length < 2) return;
  ctx.strokeStyle = 'rgba(255,209,102,0.55)'; ctx.lineWidth = 2.5; ctx.setLineDash([3, 9]); ctx.lineCap = 'round';
  ctx.beginPath(); charted.forEach((s, i) => (i ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y))); ctx.stroke(); ctx.setLineDash([]);
  for (const s of charted) { ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(s.x, s.y - s.r - 18, 5, 0, 6.29); ctx.fill(); }
}
function drawRival(ctx, state) {
  const r = rivalPos(state.time);
  for (let i = 0; i < 6; i += 1) {
    const a = state.time * 0.9 + (i / 6) * 6.29;
    const x = r.x + Math.cos(a) * 50; const y = r.y + Math.sin(a) * 36;
    const g = ctx.createRadialGradient(x, y, 0, x, y, 26);
    g.addColorStop(0, 'rgba(196,160,255,0.95)'); g.addColorStop(1, 'rgba(140,90,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 26, 0, 6.29); ctx.fill();
  }
  ctx.save(); ctx.translate(r.x, r.y); ctx.rotate(r.angle);
  ctx.fillStyle = '#4b2a7a';
  ctx.beginPath(); ctx.moveTo(36, 0); ctx.lineTo(4, -15); ctx.lineTo(-28, -10); ctx.lineTo(-34, 0); ctx.lineTo(-28, 10); ctx.lineTo(4, 15); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(196,160,255,0.95)';
  ctx.beginPath(); ctx.moveTo(-2, -10); ctx.lineTo(-32, -40); ctx.lineTo(-16, -6); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-2, 10); ctx.lineTo(-32, 40); ctx.lineTo(-16, 6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#efe6ff'; ctx.beginPath(); ctx.arc(11, 0, 8, 0, 6.29); ctx.fill();
  ctx.restore();
  ctx.font = 'bold 17px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(10,6,28,0.72)';
  const label = `Sister Vane · ${r.charted}/8`;
  const w = ctx.measureText(label).width + 24;
  ctx.beginPath(); ctx.roundRect(r.x - w / 2, r.y - 86, w, 30, 8); ctx.fill();
  ctx.fillStyle = '#d9c6ff'; ctx.fillText(label, r.x, r.y - 65);
}
function drawWake(ctx, state) {
  const wake = state.ship.wake;
  if (wake.length < 2) return;
  ctx.strokeStyle = 'rgba(255,179,71,0.55)'; ctx.lineWidth = 3; ctx.setLineDash([2, 12]); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(wake[0].x, wake[0].y);
  for (const p of wake) ctx.lineTo(p.x, p.y);
  ctx.stroke(); ctx.setLineDash([]);
}

function planetBody(ctx, site, t) {
  const [light, mid, dark] = site.colors;
  const g = ctx.createRadialGradient(site.x - site.r * 0.4, site.y - site.r * 0.4, site.r * 0.1, site.x, site.y, site.r);
  g.addColorStop(0, light); g.addColorStop(0.55, mid); g.addColorStop(1, dark);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(site.x, site.y, site.r, 0, 6.29); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(site.x, site.y, site.r, 0, 6.29); ctx.clip();
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath(); ctx.ellipse(site.x + site.r * 0.55, site.y + site.r * 0.2, site.r * 0.75, site.r * 1.05, 0.4, 0, 6.29); ctx.fill();
  // Surface markings per kind, so places read apart at a glance.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3;
  if (site.kind === 'ember') {
    ctx.strokeStyle = 'rgba(255,220,120,0.95)'; ctx.lineWidth = 4;
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.moveTo(site.x - site.r * 0.7 + i * site.r * 0.32, site.y - site.r * 0.5);
      ctx.lineTo(site.x - site.r * 0.45 + i * site.r * 0.3, site.y + site.r * 0.55); ctx.stroke();
    }
  } else if (site.kind === 'ice' || site.kind === 'garden' || site.kind === 'ringed') {
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath(); ctx.ellipse(site.x, site.y + i * site.r * 0.34, site.r * 0.95, site.r * 0.16, 0, 0, 6.29); ctx.stroke();
    }
  } else if (site.kind === 'reef') {
    ctx.fillStyle = 'rgba(190,255,240,0.9)';
    for (let i = 0; i < 9; i += 1) {
      const a = i * 0.7 + site.spin, rr = site.r * (0.3 + (i % 3) * 0.24);
      const x = site.x + Math.cos(a) * rr, y = site.y + Math.sin(a) * rr;
      ctx.beginPath(); ctx.moveTo(x, y - 20); ctx.lineTo(x + 9, y + 12); ctx.lineTo(x - 9, y + 12); ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,240,200,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(site.x, site.y, site.r, 0, 6.29); ctx.stroke();
  void t;
}

function drawSite(ctx, state, site) {
  const t = state.time + site.pulse;
  // Orbit ring + dock ring.
  ctx.strokeStyle = site.charted ? 'rgba(67,217,195,0.5)' : 'rgba(232,180,90,0.35)';
  ctx.lineWidth = 2; ctx.setLineDash([6, 9]);
  ctx.beginPath(); ctx.arc(site.x, site.y, site.r + 34, 0, 6.29); ctx.stroke(); ctx.setLineDash([]);
  if (site.kind === 'ringed') {
    ctx.strokeStyle = 'rgba(255,217,138,0.85)'; ctx.lineWidth = 13;
    ctx.beginPath(); ctx.ellipse(site.x, site.y, site.r * 1.75, site.r * 0.42, -0.32, 0, 6.29); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(site.x, site.y, site.r * 1.98, site.r * 0.5, -0.32, 0, 6.29); ctx.stroke();
  }
  if (site.kind === 'gate') {
    const glow = 0.6 + 0.4 * Math.sin(t * 2.2);
    ctx.strokeStyle = `rgba(67,217,195,${glow})`; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.arc(site.x, site.y, site.r, 0, 6.29); ctx.stroke();
    ctx.strokeStyle = 'rgba(220,255,248,0.9)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(site.x, site.y, site.r * 0.72, t * 0.4, t * 0.4 + 4.4); ctx.stroke();
    ctx.fillStyle = 'rgba(67,217,195,0.16)';
    ctx.beginPath(); ctx.arc(site.x, site.y, site.r * 0.72, 0, 6.29); ctx.fill();
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * 6.29 + t * 0.15;
      ctx.fillStyle = PALETTE.amber;
      ctx.beginPath(); ctx.arc(site.x + Math.cos(a) * site.r, site.y + Math.sin(a) * site.r, 7, 0, 6.29); ctx.fill();
    }
    return;
  }
  if (site.kind === 'ark' || site.kind === 'wreck' || site.kind === 'buoy' || site.kind === 'shrine') {
    drawStructure(ctx, site, t);
    return;
  }
  if (site.kind === 'anomaly') {
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(site.x, site.y, site.r * 0.72, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(200,170,255,0.95)'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.ellipse(site.x, site.y, site.r * 1.45, site.r * 0.34, -0.5, 0, 6.29); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,179,71,0.8)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(site.x, site.y, site.r * 0.86, t, t + 3.6); ctx.stroke();
    return;
  }
  if (site.kind === 'comet') {
    const tail = ctx.createLinearGradient(site.x, site.y, site.x - 300, site.y + 150);
    tail.addColorStop(0, 'rgba(190,235,255,0.85)'); tail.addColorStop(1, 'rgba(190,235,255,0)');
    ctx.fillStyle = tail;
    ctx.beginPath(); ctx.moveTo(site.x, site.y - 26); ctx.lineTo(site.x - 320, site.y + 190); ctx.lineTo(site.x - 40, site.y + 40); ctx.closePath(); ctx.fill();
  }
  planetBody(ctx, site, t);
  if (site.kind === 'garden') {
    ctx.fillStyle = 'rgba(255,240,170,0.95)';
    for (let i = 0; i < 12; i += 1) {
      const a = t * 0.5 + i * 0.52, rr = site.r + 26 + Math.sin(t * 2 + i) * 12;
      const x = site.x + Math.cos(a) * rr, y = site.y + Math.sin(a) * rr * 0.8;
      ctx.beginPath(); ctx.ellipse(x - 8, y, 9, 4, a, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x + 8, y, 9, 4, a, 0, 6.29); ctx.fill();
    }
  }
}

function drawStructure(ctx, site, t) {
  const [light, mid, dark] = site.colors;
  ctx.save(); ctx.translate(site.x, site.y); ctx.rotate(site.spin * 0.3);
  if (site.kind === 'buoy') {
    ctx.fillStyle = mid; ctx.fillRect(-14, -46, 28, 92);
    ctx.fillStyle = light; ctx.beginPath(); ctx.arc(0, -58, 20, 0, 6.29); ctx.fill();
    ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, 0, 52, 0, 6.29); ctx.stroke();
    ctx.fillStyle = `rgba(255,179,71,${0.6 + 0.4 * Math.sin(t * 4)})`;
    ctx.beginPath(); ctx.arc(0, -58, 11, 0, 6.29); ctx.fill();
  } else if (site.kind === 'shrine') {
    ctx.fillStyle = dark;
    for (let i = -2; i <= 2; i += 1) ctx.fillRect(i * 26 - 9, -58 + Math.abs(i) * 14, 18, 116 - Math.abs(i) * 28);
    ctx.fillStyle = light; ctx.beginPath(); ctx.arc(0, -72, 17, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(220,200,255,0.9)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-70, -30); ctx.lineTo(-30, 6); ctx.lineTo(-52, 14); ctx.lineTo(-8, 62); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(66, -44); ctx.lineTo(34, -4); ctx.lineTo(54, 4); ctx.lineTo(18, 54); ctx.stroke();
  } else { // ark / wreck: a long hull with lit windows and a broken ring
    ctx.fillStyle = mid;
    ctx.beginPath();
    ctx.moveTo(-110, 0); ctx.lineTo(-60, -34); ctx.lineTo(70, -26); ctx.lineTo(118, 6); ctx.lineTo(66, 32); ctx.lineTo(-62, 30);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = dark; ctx.fillRect(-40, -52, 90, 26);
    ctx.strokeStyle = light; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(10, 0, 74, 0.4, 4.6); ctx.stroke();
    ctx.fillStyle = site.kind === 'ark' ? 'rgba(255,210,120,0.95)' : 'rgba(255,150,90,0.8)';
    for (let i = 0; i < 8; i += 1) ctx.fillRect(-84 + i * 24, -6 + (i % 2) * 12, 10, 7);
    if (site.kind === 'wreck') {
      ctx.strokeStyle = 'rgba(255,160,90,0.7)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(40, -40); ctx.lineTo(88, -92); ctx.stroke();
    }
  }
  ctx.restore();
}

function drawSiteLabel(ctx, state, site) {
  const y = site.y - site.r - 52;
  ctx.font = 'bold 21px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(7,10,28,0.72)';
  const w = ctx.measureText(site.name).width + 26;
  ctx.beginPath(); ctx.roundRect(site.x - w / 2, y - 24, w, 34, 9); ctx.fill();
  ctx.fillStyle = site.charted ? '#8ff5e2' : PALETTE.parchment;
  ctx.fillText(`${site.charted ? '✓ ' : ''}${site.name}`, site.x, y);
  void state;
}

function drawAsteroid(ctx, rock) {
  ctx.save(); ctx.translate(rock.x, rock.y); ctx.rotate(rock.rot);
  ctx.fillStyle = '#4a4266'; ctx.strokeStyle = 'rgba(200,190,230,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * 6.29, rr = rock.r * (0.72 + 0.38 * Math.abs(Math.sin(rock.seed + i * 2.3)));
    const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.arc(-rock.r * 0.3, -rock.r * 0.3, rock.r * 0.32, 0, 6.29); ctx.fill();
  ctx.restore();
}

function drawLeviathan(ctx, state) {
  const lev = leviathanPos(state.time);
  ctx.save(); ctx.translate(lev.x, lev.y); ctx.rotate(lev.angle);
  ctx.fillStyle = 'rgba(8,6,26,0.92)';
  ctx.beginPath(); ctx.ellipse(0, 0, 150, 44, 0, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-140, 0); ctx.lineTo(-215, -58); ctx.lineTo(-196, 0); ctx.lineTo(-215, 58); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-20, -38); ctx.lineTo(36, -92); ctx.lineTo(70, -34); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(154,123,255,0.55)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, 0, 150, 44, 0, 0, 6.29); ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(112, -14, 7, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(255,240,200,0.9)';
  for (let i = 0; i < 7; i += 1) { ctx.beginPath(); ctx.arc(128 - i * 17, 22 + Math.sin(i) * 4, 3.4, 0, 6.29); ctx.fill(); }
  ctx.restore();
}

function drawScan(ctx, state) {
  ctx.strokeStyle = 'rgba(67,217,195,0.85)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(state.ship.x, state.ship.y, state.scan.r, 0, 6.29); ctx.stroke();
  ctx.strokeStyle = 'rgba(67,217,195,0.35)'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.arc(state.ship.x, state.ship.y, state.scan.r * 0.82, 0, 6.29); ctx.stroke();
}

function drawShip(ctx, state) {
  const ship = state.ship;
  // Lantern ring towed around the hull — the silhouette you know.
  for (let i = 0; i < 7; i += 1) {
    const a = state.time * 0.7 + (i / 7) * 6.29;
    const x = ship.x + Math.cos(a) * 58, y = ship.y + Math.sin(a) * 42;
    const g = ctx.createRadialGradient(x, y, 0, x, y, 30);
    g.addColorStop(0, 'rgba(255,205,110,0.95)'); g.addColorStop(1, 'rgba(255,160,60,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 30, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffe9b0'; ctx.beginPath(); ctx.arc(x, y, 5.5, 0, 6.29); ctx.fill();
  }
  ctx.save(); ctx.translate(ship.x, ship.y); ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flick = 34 + Math.sin(state.time * 39) * 9;
    const flame = ctx.createLinearGradient(-26, 0, -26 - flick, 0);
    flame.addColorStop(0, 'rgba(255,230,160,0.95)'); flame.addColorStop(1, 'rgba(255,110,60,0)');
    ctx.fillStyle = flame;
    ctx.beginPath(); ctx.moveTo(-24, -11); ctx.lineTo(-26 - flick, 0); ctx.lineTo(-24, 11); ctx.closePath(); ctx.fill();
  }
  // Brass hull, teal sail, glass dome.
  ctx.fillStyle = '#8a5f1e';
  ctx.beginPath(); ctx.moveTo(38, 0); ctx.lineTo(8, -17); ctx.lineTo(-28, -13); ctx.lineTo(-34, 0); ctx.lineTo(-28, 13); ctx.lineTo(8, 17); ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath(); ctx.moveTo(38, 0); ctx.lineTo(6, -13); ctx.lineTo(-24, -9); ctx.lineTo(-24, 9); ctx.lineTo(6, 13); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(67,217,195,0.9)';
  ctx.beginPath(); ctx.moveTo(-2, -12); ctx.lineTo(-30, -44); ctx.lineTo(-16, -8); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-2, 12); ctx.lineTo(-30, 44); ctx.lineTo(-16, 8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#dff6ff'; ctx.beginPath(); ctx.arc(12, 0, 10, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#123a5c'; ctx.beginPath(); ctx.arc(15, 0, 5.5, 0, 6.29); ctx.fill();
  ctx.restore();
}

function drawDarkness(ctx, state, cam) {
  const sx = state.ship.x - cam.x, sy = state.ship.y - cam.y;
  const r = lanternRadius(state);
  ctx.fillStyle = 'rgba(4,5,18,0.52)';
  ctx.beginPath();
  ctx.rect(0, 0, VIEW.width, VIEW.height);
  ctx.arc(sx, sy, r, 0, 6.29, true);
  ctx.fill('evenodd');
  const g = ctx.createRadialGradient(sx, sy, r * 0.55, sx, sy, r * 1.25);
  g.addColorStop(0, 'rgba(255,190,90,0.10)'); g.addColorStop(0.75, 'rgba(255,170,70,0.05)'); g.addColorStop(1, 'rgba(4,5,18,0.30)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const v = ctx.createRadialGradient(640, 360, 420, 640, 360, 820);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(2,3,12,0.55)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}
