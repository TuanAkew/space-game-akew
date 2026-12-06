// The interface in the fiction's own brass-and-parchment: gauges, chart, log, choices.
import { PALETTE, SITES_TO_CHART, VIEW, WORLD } from './config.js';
import { chartedCount, surveyPercent, yieldText } from './encounters.js';
import { speedOf } from './ship.js';
import { rivalPos } from './sector.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill(); ctx.stroke();
}
function gauge(ctx, x, y, w, label, value, max, color, suffix = '') {
  ctx.font = 'bold 16px Georgia, serif'; ctx.textAlign = 'left'; ctx.fillStyle = PALETTE.parchment;
  ctx.fillText(label, x, y);
  ctx.textAlign = 'right'; ctx.fillText(`${Math.ceil(value)}${suffix}`, x + w, y);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(x, y + 7, w, 13, 6); ctx.fill();
  ctx.fillStyle = color;
  const frac = Math.max(0, Math.min(1, value / max));
  if (frac > 0) { ctx.beginPath(); ctx.roundRect(x, y + 7, Math.max(13, w * frac), 13, 6); ctx.fill(); }
}

export function drawHud(ctx, state) {
  // Objective bar.
  panel(ctx, 300, 14, 680, 52);
  ctx.textAlign = 'center'; ctx.fillStyle = PALETTE.parchment;
  ctx.font = 'bold 21px Georgia, serif';
  const mins = Math.max(0, Math.floor(state.timeLeft / 60));
  const secs = Math.max(0, Math.floor(state.timeLeft % 60));
  ctx.fillText(`Chart ${chartedCount(state)}/${SITES_TO_CHART} true places → reach the Wake Gate`, 640, 38);
  ctx.font = '16px Georgia, serif'; ctx.fillStyle = state.timeLeft < 90 ? PALETTE.coral : PALETTE.brass;
  ctx.fillText(`Solstice in ${mins}:${String(secs).padStart(2, '0')} · Survey ${surveyPercent(state)}% · Drift ${Math.round(speedOf(state.ship))}`, 640, 59);

  // Ship gauges.
  panel(ctx, 16, 14, 252, 212);
  ctx.textAlign = 'left'; ctx.fillStyle = PALETTE.brass; ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText('✦ LANTERNFALL', 32, 42);
  gauge(ctx, 32, 72, 220, 'Fuel', state.fuel, 120, state.fuel < 18 ? PALETTE.coral : PALETTE.amber);
  gauge(ctx, 32, 116, 220, 'Hull', state.hull, state.maxHull, state.hull < 30 ? PALETTE.coral : PALETTE.teal);
  gauge(ctx, 32, 160, 220, 'Scan charge', state.charge, 100, PALETTE.violet);
  ctx.textAlign = 'left'; ctx.font = 'bold 17px Georgia, serif'; ctx.fillStyle = PALETTE.parchment;
  ctx.fillText(`◆ Relics ${state.relics}`, 32, 212);
  if (state.upgrades.length) {
    ctx.font = '14px Georgia, serif'; ctx.fillStyle = '#8ff5e2';
    ctx.fillText(state.upgrades.join(' · '), 118, 212);
  }

  drawExpedition(ctx, state);
  drawChart(ctx, state);
  drawLog(ctx, state);
  drawPrompt(ctx, state);
  if (state.docked) drawChoices(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, state);
  if (state.screen === 'won' || state.screen === 'lost') drawEnding(ctx, state);
}

function drawExpedition(ctx, state) {
  if (!state.crew) return;
  const x = 16; const y = 486; const w = 252; const h = 168;
  panel(ctx, x, y, w, h);
  ctx.textAlign = 'left'; ctx.fillStyle = PALETTE.brass; ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('CREW · RIVAL · CURRENT', x + 16, y + 25);
  ctx.font = '14.5px Georgia, serif';
  state.crew.forEach((c, i) => {
    const cy = y + 50 + i * 24;
    ctx.fillStyle = PALETTE.parchment; ctx.fillText(`${c.name} · ${c.role}`, x + 16, cy);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath(); ctx.roundRect(x + 158, cy - 10, 62, 9, 4); ctx.fill();
    ctx.fillStyle = c.morale < 45 ? PALETTE.coral : PALETTE.teal;
    ctx.beginPath(); ctx.roundRect(x + 158, cy - 10, Math.max(9, 62 * c.morale / 100), 9, 4); ctx.fill();
  });
  ctx.fillStyle = '#d9c6ff'; ctx.font = 'bold 14.5px Georgia, serif';
  ctx.fillText(`Sister Vane charted ${state.rivalCharted ?? 0}/8`, x + 16, y + 132);
  ctx.fillStyle = state.inCurrent ? '#ffd166' : '#8b93b8';
  ctx.fillText(state.inCurrent ? `Riding the ${state.inCurrent}` : 'No current under the keel', x + 16, y + 154);
}
function drawChart(ctx, state) {
  const x = 982, y = 14, w = 282, h = 196;
  panel(ctx, x, y, w, h);
  ctx.textAlign = 'left'; ctx.fillStyle = PALETTE.brass; ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText('SECTOR CHART', x + 16, y + 26);
  const mx = x + 16, my = y + 38, mw = w - 32, mh = h - 54;
  ctx.fillStyle = 'rgba(20,26,64,0.9)';
  ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 8); ctx.fill();
  const charted = state.sector.sites.filter((s) => s.charted);
  if (charted.length > 1) {
    ctx.strokeStyle = 'rgba(255,209,102,0.8)'; ctx.lineWidth = 1.6; ctx.setLineDash([3, 4]);
    ctx.beginPath();
    charted.forEach((s, i) => {
      const px = mx + (s.x / WORLD.width) * mw; const py = my + (s.y / WORLD.height) * mh;
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    });
    ctx.stroke(); ctx.setLineDash([]);
  }
  for (const site of state.sector.sites) {
    if (!site.discovered) continue;
    const px = mx + (site.x / WORLD.width) * mw, py = my + (site.y / WORLD.height) * mh;
    ctx.fillStyle = site.gate ? PALETTE.teal : site.charted ? '#8ff5e2' : PALETTE.amber;
    ctx.beginPath(); ctx.arc(px, py, site.gate ? 6 : 4.5, 0, 6.29); ctx.fill();
    if (site.gate) { ctx.strokeStyle = PALETTE.teal; ctx.beginPath(); ctx.arc(px, py, 10, 0, 6.29); ctx.stroke(); }
  }
  const rival = rivalPos(state.time);
  ctx.fillStyle = '#c4a0ff';
  ctx.beginPath(); ctx.arc(mx + (rival.x / WORLD.width) * mw, my + (rival.y / WORLD.height) * mh, 4.5, 0, 6.29); ctx.fill();
  const sx = mx + (state.ship.x / WORLD.width) * mw, sy = my + (state.ship.y / WORLD.height) * mh;
  ctx.fillStyle = '#fff'; ctx.strokeStyle = PALETTE.amber; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(sx, sy, 5, 0, 6.29); ctx.fill(); ctx.stroke();
}

function drawLog(ctx, state) {
  const x = 982, y = 222, w = 282, h = 252;
  panel(ctx, x, y, w, h);
  ctx.textAlign = 'left'; ctx.fillStyle = PALETTE.brass; ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText('DISCOVERY LOG', x + 16, y + 26);
  ctx.font = '14.5px Georgia, serif';
  let ly = y + 52;
  for (const entry of state.log.slice(0, 6)) {
    ctx.fillStyle = entry.kind === 'warn' ? '#ffb0a0' : entry.kind === 'scan' ? '#b8c9ff' : '#d9f5e8';
    for (const line of wrap(ctx, entry.text, w - 32).slice(0, 3)) {
      if (ly > y + h - 14) break;
      ctx.fillText(line, x + 16, ly); ly += 18;
    }
    ly += 7;
    if (ly > y + h - 14) break;
  }
}

function wrap(ctx, text, maxWidth) {
  const words = text.split(' '); const lines = []; let line = '';
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > maxWidth && line) { lines.push(line); line = word; }
    else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  return lines;
}

function drawPrompt(ctx, state) {
  if (state.screen !== 'play' || state.docked) return;
  let text = 'WASD thrust · Shift brake · SPACE scan · E dock';
  if (state.nearSite) text = `E — dock at ${state.nearSite.name}`;
  else if (state.inCurrent) text = `Riding the ${state.inCurrent} — cheap miles, hold Shift to brake out`;
  else if (state.inStorm) text = '⚡ In the storm: hull burns, scanner drinks lightning — get out or use it';
  else if (state.leviathanNear) text = '🐋 The leviathan is near. Keep your lanterns between you and it.';
  else if (state.fuel < 18) text = 'Fuel low — the next place you strip may be the one that saves you';
  panel(ctx, 340, VIEW.height - 58, 600, 42);
  ctx.textAlign = 'center'; ctx.font = 'bold 18px Georgia, serif'; ctx.fillStyle = PALETTE.parchment;
  ctx.fillText(text, 640, VIEW.height - 31);
}

function drawChoices(ctx, state) {
  const site = state.docked.site;
  const choices = state.docked.choices;
  const cardW = Math.min(300, (VIEW.width - 80) / choices.length - 14);
  const totalW = choices.length * cardW + (choices.length - 1) * 14;
  const startX = (VIEW.width - totalW) / 2, y = VIEW.height - 238;
  panel(ctx, startX - 18, y - 86, totalW + 36, 308);
  ctx.textAlign = 'center';
  ctx.font = 'bold 27px Georgia, serif'; ctx.fillStyle = PALETTE.parchment;
  ctx.fillText(site.name, 640, y - 50);
  ctx.font = 'italic 16.5px Georgia, serif'; ctx.fillStyle = '#cdd8ff';
  ctx.fillText(site.blurb, 640, y - 24);
  state.choiceRects = [];
  choices.forEach((choice, i) => {
    const x = startX + i * (cardW + 14);
    ctx.fillStyle = 'rgba(38,30,78,0.95)'; ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(x, y, cardW, 196, 14); ctx.fill(); ctx.stroke();
    state.choiceRects.push({ x, y, w: cardW, h: 196, index: i });
    ctx.textAlign = 'left'; ctx.fillStyle = PALETTE.amber; ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText(`[${i + 1}]`, x + 14, y + 28);
    ctx.fillStyle = PALETTE.parchment; ctx.font = 'bold 19px Georgia, serif';
    let ly = y + 56;
    for (const line of wrap(ctx, choice.title, cardW - 28).slice(0, 2)) { ctx.fillText(line, x + 14, ly); ly += 23; }
    ctx.font = '15px Georgia, serif'; ctx.fillStyle = '#d5dcff';
    for (const line of wrap(ctx, choice.text, cardW - 28).slice(0, 4)) { ctx.fillText(line, x + 14, ly + 4); ly += 20; }
    const yields = yieldText(choice.yields || {});
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillStyle = yields.includes('Hull -') ? '#ffb0a0' : '#8ff5e2';
    ctx.fillText(yields, x + 14, y + 178);
  });
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(5,7,24,0.55)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.amber; ctx.font = 'bold 76px Georgia, serif';
  ctx.fillText('LANTERNFALL', 640, 238);
  ctx.font = 'italic 24px Georgia, serif'; ctx.fillStyle = PALETTE.parchment;
  ctx.fillText('Chart eight true places in the dark. Reach the Wake Gate before the solstice.', 640, 286);
  ctx.font = '19px Georgia, serif'; ctx.fillStyle = '#cdd8ff';
  ctx.fillText('WASD / arrows thrust and drift · Shift brake · SPACE scan pulse · E dock · 1–7 choose', 640, 340);
  ctx.fillText('Every place is a bargain: fuel, hull and relics trade against each other.', 640, 372);
  ctx.fillStyle = PALETTE.brass; ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText(state.blink ? 'Press ENTER to light the lanterns' : '', 640, 448);
}

function drawEnding(ctx, state) {
  ctx.fillStyle = 'rgba(5,7,24,0.62)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  const won = state.screen === 'won';
  ctx.fillStyle = won ? '#8ff5e2' : PALETTE.coral; ctx.font = 'bold 62px Georgia, serif';
  ctx.fillText(won ? 'THE GATE OPENS' : 'THE DARK KEEPS YOU', 640, 250);
  ctx.font = 'italic 22px Georgia, serif'; ctx.fillStyle = PALETTE.parchment;
  ctx.fillText(won ? 'Eight true places, and the way home remembers your lanterns.' : state.endReason, 640, 300);
  ctx.font = '20px Georgia, serif'; ctx.fillStyle = '#cdd8ff';
  ctx.fillText(`Charted ${chartedCount(state)}/${SITES_TO_CHART} · Survey ${surveyPercent(state)}% · Relics ${state.relics} · Fuel ${Math.ceil(state.fuel)} · Hull ${Math.ceil(state.hull)}`, 640, 352);
  ctx.fillStyle = PALETTE.brass; ctx.font = 'bold 23px Georgia, serif';
  ctx.fillText('Press R to chart it again', 640, 430);
}
