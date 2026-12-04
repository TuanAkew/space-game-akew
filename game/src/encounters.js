// Docking choices: every place offers a bargain, never a free lunch.
import { SITES_TO_CHART, UPGRADES } from './config.js';
import { clamp } from './random.js';

const fmt = (label, v) => (v ? `${label} ${v > 0 ? '+' : ''}${v}` : null);
function yieldText(y) {
  return [fmt('Fuel', y.fuel), fmt('Hull', y.hull), fmt('Relics', y.relics)].filter(Boolean).join(' · ') || 'No cargo';
}

// Three ways to leave a place: take everything and pay, take carefully, or chart and go.
export function choicesFor(state, site) {
  if (site.gate) {
    const charted = chartedCount(state);
    return [{
      title: charted >= SITES_TO_CHART ? 'Open the Wake Gate' : `The gate is shut (${charted}/${SITES_TO_CHART} charted)`,
      text: charted >= SITES_TO_CHART
        ? 'Eight true places on the chart. The way home remembers you.'
        : 'It wants a chart of eight true places before it opens.',
      effect: charted >= SITES_TO_CHART ? 'win' : 'none', yields: {},
    }, leaveChoice()];
  }
  const y = site.yields;
  const choices = [
    {
      title: site.visited ? 'Strip what remains' : 'Take everything',
      text: site.visited ? 'Pick the bones clean. Less here than before, and it still bites.'
        : 'Full holds, full risk. The place takes its price in hull.',
      yields: site.visited
        ? { fuel: Math.ceil((y.fuel || 0) / 2), relics: 0, hull: Math.min(0, y.hull || 0) }
        : y,
    },
    {
      title: 'Work carefully',
      text: 'Half the yield, none of the damage. Slower, safer, still charted.',
      yields: { fuel: Math.ceil(Math.max(0, y.fuel || 0) / 2), hull: Math.max(0, y.hull || 0), relics: Math.floor((y.relics || 0) / 2) },
    },
    {
      title: 'Chart it and go',
      text: 'Mark the place true on the chart, burn nothing, take nothing.',
      yields: {},
    },
  ];
  if (site.shop) {
    for (const up of UPGRADES) {
      if (!state.upgrades.includes(up.id)) {
        choices.push({ title: `Fit: ${up.name} (${up.cost} relics)`, text: up.text, upgrade: up, yields: {} });
      }
    }
  }
  return choices;
}
const leaveChoice = () => ({ title: 'Back away', text: 'Leave the dark to itself, for now.', yields: {}, effect: 'leave' });

export function chartedCount(state) {
  return state.sector.sites.filter((s) => s.charted && !s.gate).length;
}
export function surveyPercent(state) {
  const found = state.sector.sites.filter((s) => s.discovered).length;
  return Math.round((found / state.sector.sites.length) * 100);
}

export function applyChoice(state, site, choice) {
  if (choice.effect === 'win') { state.screen = 'won'; return; }
  if (choice.upgrade) {
    if (state.relics < choice.upgrade.cost) {
      state.log.unshift({ text: `The Buoy chirps: "${choice.upgrade.name} costs ${choice.upgrade.cost} relics. You hold ${state.relics}."`, kind: 'warn' });
      return;
    }
    state.relics -= choice.upgrade.cost;
    state.upgrades.push(choice.upgrade.id);
    if (choice.upgrade.id === 'keel') { state.maxHull += 40; state.hull += 40; }
    state.log.unshift({ text: `Fitted ${choice.upgrade.name}. The ship feels less like prey.`, kind: 'find' });
  }
  const y = choice.yields || {};
  state.fuel = clamp(state.fuel + (y.fuel || 0), 0, 120);
  state.hull = clamp(state.hull + (y.hull || 0), 0, state.maxHull);
  state.relics += y.relics || 0;
  if (!site.gate && choice.effect !== 'leave') {
    const first = !site.charted;
    site.charted = true; site.visited = true;
    state.log.unshift({
      text: `${first ? 'Charted' : 'Revisited'} ${site.name}: ${choice.title.toLowerCase()} (${yieldText(y)}). ${chartedCount(state)}/${SITES_TO_CHART} true places.`,
      kind: 'find',
    });
  }
  state.docked = null;
}

export function checkEnding(state) {
  if (state.screen !== 'play') return;
  if (state.hull <= 0) { state.screen = 'lost'; state.endReason = 'The hull gave out in the dark between places.'; }
  else if (state.timeLeft <= 0) { state.screen = 'lost'; state.endReason = 'The solstice closed over the sector. The chart goes unfinished.'; }
  else if (state.fuel <= 0 && Math.hypot(state.ship.vx, state.ship.vy) < 8) {
    state.screen = 'lost'; state.endReason = 'Stranded, lanterns dimming, too far from anywhere that burns.';
  }
}
export { yieldText };
