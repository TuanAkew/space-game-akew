// Docking choices: every place offers a bargain, never a free lunch.
import { SITES_TO_CHART, UPGRADES } from './config.js';
import { clamp } from './random.js';

const fmt = (label, v) => (v ? `${label} ${v > 0 ? '+' : ''}${v}` : null);
function yieldText(y) {
  return [fmt('Fuel', y.fuel), fmt('Hull', y.hull), fmt('Relics', y.relics)].filter(Boolean).join(' · ') || 'No cargo';
}

// Each place also answers to one crew specialist — a fourth, personal bargain.
const SPECIALISTS = {
  ember: { crew: 1, title: 'Ivo vents the furnace', text: 'Engineer Ivo rides the vapour jets and bottles them clean.', yields: { fuel: 18, relics: 1 } },
  ice: { crew: 0, title: 'Mara listens to the bell', text: 'Navigator Mara charts by the ice-moon\'s ringing tone.', yields: { hull: 14, relics: 2 } },
  ringed: { crew: 2, title: 'Sef nets the golden ice', text: 'Lookout Sef times the ring-shed and nets it whole.', yields: { fuel: 14, relics: 3 } },
  ark: { crew: 2, title: 'Sef answers the knocking', text: 'Lookout Sef knocks back. Something slides a relic through the hatch.', yields: { relics: 4, hull: -4 } },
  reef: { crew: 0, title: 'Mara tunes the reef-song', text: 'Navigator Mara harmonises the scan; the coral opens.', yields: { relics: 3, fuel: 6 } },
  shrine: { crew: 1, title: 'Ivo grounds the lightning', text: 'Engineer Ivo chains the storm into the scanner banks.', yields: { fuel: 12, relics: 2 } },
  anomaly: { crew: 0, title: 'Mara slingshots the Eye', text: 'Navigator Mara plots a gravity sling no chart admits.', yields: { relics: 5, fuel: 10, hull: -8 } },
  comet: { crew: 1, title: 'Ivo rides the comet tail', text: 'Engineer Ivo surfs the frozen tail and skims its fuel.', yields: { fuel: 24, relics: 1 } },
  garden: { crew: 2, title: 'Sef feeds the moths', text: 'Lookout Sef trades lantern-glow for moth-silk repairs.', yields: { hull: 20, relics: 2 } },
  wreck: { crew: 0, title: 'Mara reads the last chart', text: 'Navigator Mara finishes her predecessor\'s sentence.', yields: { relics: 3, fuel: 8 } },
};

// Three ways to leave a place, plus the specialist who knows it best.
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
  const spec = SPECIALISTS[site.kind];
  if (spec && !site.visited) choices.push({ ...spec, specialist: true });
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
  if (state.crew) {
    if (choice.specialist) state.crew[choice.crew].morale = clamp(state.crew[choice.crew].morale + 7, 0, 100);
    else if (choice.title.startsWith('Take everything') || choice.title.startsWith('Strip')) state.crew.forEach((c) => { c.morale = clamp(c.morale - 4, 0, 100); });
    else if (choice.title === 'Work carefully') state.crew.forEach((c) => { c.morale = clamp(c.morale + 2, 0, 100); });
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
  else if (state.rivalCharted >= SITES_TO_CHART && chartedCount(state) < SITES_TO_CHART) { state.screen = 'lost'; state.endReason = 'Sister Vane charted eight true places first. The Gate opened for her lanterns.'; }
  else if (state.timeLeft <= 0) { state.screen = 'lost'; state.endReason = 'The solstice closed over the sector. The chart goes unfinished.'; }
  else if (state.fuel <= 0 && Math.hypot(state.ship.vx, state.ship.vy) < 8) {
    state.screen = 'lost'; state.endReason = 'Stranded, lanterns dimming, too far from anywhere that burns.';
  }
}
export { yieldText };
