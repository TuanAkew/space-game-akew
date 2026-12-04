// Lanternfall tuning: one place for the numbers that make a route a decision.
export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 3800, height: 2500 };
export const SOLSTICE_SECONDS = 420; // the dark closes in; chart fast or be stranded
export const SITES_TO_CHART = 8;
export const SHIP = {
  thrust: 210, driftDamping: 0.32, brakeDamping: 2.4, maxSpeed: 265,
  fuelPerThrustSecond: 1.55, lanternRadius: 330, dockRange: 118,
  scanRange: 640, scanChargeCost: 34, chargeRegen: 5.2,
};
export const START = { fuel: 72, hull: 100, charge: 100, relics: 0 };
export const PALETTE = {
  ink: '#070a1c', deep: '#0d1230', brass: '#e8b45a', amber: '#ffb347',
  parchment: '#f3e5c3', teal: '#43d9c3', coral: '#ff7a66', violet: '#9a7bff',
  panel: 'rgba(13,17,44,0.82)', panelEdge: 'rgba(232,180,90,0.55)',
};
export const UPGRADES = [
  { id: 'lantern', name: 'Wider Lanterns', cost: 2, text: '+45% light radius. The dark gives up its secrets sooner.' },
  { id: 'sails', name: 'Ion Sails', cost: 2, text: 'Thrust burns 40% less fuel. Long crossings stop being gambles.' },
  { id: 'keel', name: 'Plated Keel', cost: 3, text: 'Hull +40 and storm/rock damage halved.' },
  { id: 'scanner', name: 'Deep Scanner', cost: 3, text: 'Scan pulse reaches 60% further and costs half charge.' },
];
