// config.js — every tunable number for EMBER MARKET in one place.
// A night-market tycoon: build stalls on a lantern-lit plot, set prices,
// hire staff, serve customers whose demand shifts with the weather.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const HUD_H = 64;
export const NIGHT_SECONDS = 90;
export const START_MONEY = 500;
export const MAX_SLOTS = 8;

// Slot grid: two rows of four buildable plots on the market ground.
export const SLOTS = [];
for (let row = 0; row < 2; row++) {
  for (let col = 0; col < 4; col++) {
    SLOTS.push({
      id: row * 4 + col,
      x: 64 + col * 296,
      y: 148 + row * 208,
      w: 264,
      h: 176,
    });
  }
}

// Stall types: distinct silhouettes, colours, prices and appetites.
export const STALL_TYPES = [
  {
    id: 'noodle', name: 'Noodle Cart', cost: 120, price: 6,
    color: '#d8402f', dark: '#8f1f14', accent: '#ffd166',
    blurb: 'Steaming bowls, fast queue',
    serve: 3.2, stock: 24, appeal: 1.15, restock: 12,
  },
  {
    id: 'tea', name: 'Bubble Tea Stand', cost: 200, price: 5,
    color: '#0e9d8a', dark: '#07584e', accent: '#ffe9a8',
    blurb: 'Sweet, slow, high margin',
    serve: 4.0, stock: 20, appeal: 1.0, restock: 10,
  },
  {
    id: 'lantern', name: 'Lantern Shop', cost: 320, price: 8,
    color: '#e8a020', dark: '#8a5a08', accent: '#fff3c4',
    blurb: 'Glowing gifts, big spenders',
    serve: 5.0, stock: 14, appeal: 0.9, restock: 18,
  },
  {
    id: 'ring', name: 'Ring Toss Booth', cost: 450, price: 7,
    color: '#7a4fd0', dark: '#452a7d', accent: '#ffb3e2',
    blurb: 'Games of skill, festival hit',
    serve: 4.4, stock: 18, appeal: 1.05, restock: 14,
  },
];

export const UPGRADES = [
  { id: 'seat', name: 'Extra Seat', cost: 60, blurb: '+1 queue space, happier guests' },
  { id: 'cook', name: 'Faster Cook', cost: 90, blurb: 'Serves 30% faster' },
  { id: 'neon', name: 'Neon Sign', cost: 110, blurb: '+25% foot traffic to this stall' },
];

export const STAFF_TYPES = [
  { id: 'runner', name: 'Runner', wage: 40, blurb: 'Queues move 15% faster' },
  { id: 'cook', name: 'Cook', wage: 60, blurb: 'All stalls serve 25% faster' },
];

export const WEATHERS = {
  clear: { name: 'Clear Night', mult: 1.0, desc: 'A calm, busy night' },
  rain: { name: 'Rainy Night', mult: 0.45, desc: 'Rain keeps crowds home' },
  festival: { name: 'Festival Night', mult: 1.8, desc: 'Lantern festival — crowds pour in' },
};

// Customer types: different budgets, tastes and patience.
export const CUSTOMER_TYPES = [
  { id: 'family', name: 'Family', color: '#4da6ff', budget: 9, patience: 14, tastes: ['noodle', 'lantern'], weight: 0.4 },
  { id: 'couple', name: 'Couple', color: '#ff7ab8', budget: 12, patience: 10, tastes: ['tea', 'ring'], weight: 0.35 },
  { id: 'foodie', name: 'Foodie', color: '#ffb020', budget: 18, patience: 8, tastes: ['noodle', 'tea'], weight: 0.25 },
];

export function stallType(id) {
  return STALL_TYPES.find((t) => t.id === id);
}
export function weatherForNight(night) {
  // Night 1 is always clear so the first night teaches the loop; then a
  // fixed-feeling rotation with a festival every 3rd night.
  if (night === 1) return 'clear';
  if (night % 3 === 0) return 'festival';
  if (night % 4 === 1) return 'rain';
  return 'clear';
}
