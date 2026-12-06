// Screenshot scenes (?shot=cover|scan|dock|gate): real game states, posed mid-voyage
// so each frame shows the route decisions the game is actually about.
export function applyShot(state, name) {
  const byKind = (kind) => state.sector.sites.find((s) => s.kind === kind);
  const discover = (...kinds) => kinds.forEach((k) => { byKind(k).discovered = true; });
  const chart = (...kinds) => kinds.forEach((k) => { const s = byKind(k); s.discovered = true; s.charted = true; s.visited = true; });
  state.screen = 'play';

  if (name === 'cover') {
    // Mid-crossing beside the Saffron Giant, storm behind, log full of finds.
    chart('ember', 'ice', 'reef');
    discover('ringed', 'ark', 'buoy', 'shrine');
    state.ship.x = 1560; state.ship.y = 880; state.ship.vx = 120; state.ship.vy = -40;
    state.ship.angle = -0.32; state.ship.thrusting = true;
    state.fuel = 54; state.hull = 82; state.charge = 68; state.relics = 4;
    state.time = 96; state.timeLeft = 324;
    state.inCurrent = 'Violet Current'; state.rivalCharted = 2;
    state.log = [
      { text: 'Riding the Violet Current: cheap miles toward the Giant.', kind: 'find' },
      { text: 'Sister Vane charted Pale Widow. Her violet lanterns trail yours.', kind: 'warn' },
      { text: 'Scan answered: The Hollow Ark — something still knocks inside.', kind: 'scan' },
      { text: 'Charted Crystal Reef: take everything (Relics +3 · Hull -5). 3/8 true places.', kind: 'find' },
      { text: 'Lanterns found Saffron Giant. Scoop its golden ice or mine it — not both.', kind: 'find' },
      { text: 'Charted Pale Widow: work carefully (Fuel +4 · Hull +22). 2/8 true places.', kind: 'find' },
    ];
    seedWake(state, -420, 190);
  } else if (name === 'scan') {
    // The scan pulse answering: new places lighting up on the chart at once.
    chart('ember', 'ice', 'ringed', 'reef');
    discover('shrine', 'buoy', 'ark');
    state.ship.x = 1980; state.ship.y = 1330; state.ship.vx = 40; state.ship.vy = -70;
    state.ship.angle = -1.05;
    state.fuel = 41; state.hull = 74; state.charge = 30; state.relics = 6;
    state.upgrades = ['lantern']; state.inCurrent = 'Amber Current'; state.rivalCharted = 3;
    state.crew[2].morale = 94;
    state.time = 168; state.timeLeft = 252;
    state.scan = { r: 470, found: ['Storm Shrine', 'Tallow Buoy'] };
    state.log = [
      { text: 'Scan answered: Tallow Buoy — a trading machine that never sleeps.', kind: 'scan' },
      { text: 'Scan answered: Storm Shrine — pilgrims walked into the lightning.', kind: 'scan' },
      { text: 'Fitted Wider Lanterns. The ship feels less like prey.', kind: 'find' },
      { text: 'Charted Saffron Giant: take everything (Fuel +20 · Relics +2 · Hull -6). 4/8.', kind: 'find' },
    ];
    seedWake(state, -260, 300);
  } else if (name === 'dock') {
    // Docked at the Hollow Ark: the bargain, in cards.
    chart('ember', 'ice', 'ringed', 'reef', 'shrine');
    discover('ark', 'buoy', 'anomaly');
    const ark = byKind('ark');
    state.ship.x = ark.x - 150; state.ship.y = ark.y + 90; state.ship.angle = -0.5;
    state.fuel = 33; state.hull = 61; state.charge = 84; state.relics = 5;
    state.upgrades = ['lantern', 'sails']; state.rivalCharted = 4;
    state.time = 214; state.timeLeft = 206;
    state.log = [
      { text: 'Docked at The Hollow Ark. Something still knocks inside.', kind: 'scan' },
      { text: 'Charted Storm Shrine: work carefully (Fuel +8 · Relics +1). 5/8 true places.', kind: 'find' },
      { text: 'Rock strike! Hull plates sing, then hold.', kind: 'warn' },
    ];
    seedWake(state, -380, 240);
    return ark; // main opens the docking choices for this site
  } else if (name === 'gate') {
    // Endgame: eight charted, garden moths astern, the Wake Gate ahead, storm closing.
    chart('ember', 'ice', 'ringed', 'ark', 'reef', 'shrine', 'garden', 'wreck');
    discover('buoy', 'anomaly', 'comet', 'gate');
    state.ship.x = 3160; state.ship.y = 860; state.ship.vx = 150; state.ship.vy = -80;
    state.ship.angle = -0.48; state.ship.thrusting = true;
    state.fuel = 22; state.hull = 57; state.charge = 92; state.relics = 3;
    state.upgrades = ['lantern', 'sails', 'keel'];
    state.maxHull = 140; state.inCurrent = 'Wake Current'; state.rivalCharted = 7;
    state.time = 356; state.timeLeft = 64;
    state.log = [
      { text: 'Charted Cartographer’s Wreck: her charts end mid-sentence. 8/8 true places!', kind: 'find' },
      { text: 'The leviathan brushed the hull. Lanterns flared; it turned away.', kind: 'warn' },
      { text: 'Scan answered: The Wake Gate — the way home remembers you.', kind: 'scan' },
    ];
    seedWake(state, -460, 260);
  }
  return null;
}

function seedWake(state, dx, dy) {
  state.ship.wake = [];
  for (let i = 0; i <= 40; i += 1) {
    const t = i / 40;
    state.ship.wake.push({
      x: state.ship.x + dx * (1 - t),
      y: state.ship.y + dy * (1 - t) + Math.sin(t * 5.2) * 26 * (1 - t),
    });
  }
}
