// shots.js — deterministic setups for the four screenshots (?shot=...).
// Each shot builds a fixed, seeded state and freezes the simulation so the
// render is identical every time. This is still the game's own code drawing.
import { mulberry32, range } from './random.js';
import { buildStall, buyUpgrade, hireStaff } from './stalls.js';
import { startNight, endNight } from './state.js';

export function applyShot(state, shot) {
  const rng = mulberry32(20261203);
  state.rngSeed = 20261203;
  state.frozen = true;
  state.time = 6.5; // fixed ambient clock: lanterns, steam, glow identical
  if (shot === 'title') {
    state.screen = 'title';
    state.bestNight = 312;
    return;
  }
  if (shot === 'build') {
    state.day = 2;
    state.money = 486;
    startNight(state);
    state.money = 5000;
    state.frozen = true; state.time = 6.5;
    buildStall(state, state.slots[0], 'noodle');
    buildStall(state, state.slots[1], 'tea');
    buildStall(state, state.slots[4], 'lantern');
    state.slots[0].stall.stock = 18; state.slots[0].stall.earned = 42; state.slots[0].stall.served = 7;
    state.slots[1].stall.stock = 14; state.slots[1].stall.earned = 30; state.slots[1].stall.served = 6;
    state.slots[4].stall.stock = 10; state.slots[4].stall.earned = 48; state.slots[4].stall.served = 6;
    state.money = 486;
    state.selectedSlot = state.slots[2];
    state.panelTab = 'build';
    state.nightTime = 24;
    seedCrowd(state, rng, 4, 2);
    return;
  }
  if (shot === 'customers') {
    state.day = 3;
    startNight(state);
    state.money = 5000;
    state.frozen = true; state.time = 6.5;
    state.weather = 'festival';
    buildStall(state, state.slots[0], 'noodle');
    buildStall(state, state.slots[1], 'tea');
    buildStall(state, state.slots[2], 'ring');
    buildStall(state, state.slots[4], 'lantern');
    buyUpgrade(state, state.slots[0].stall, 'cook');
    buyUpgrade(state, state.slots[1].stall, 'neon');
    hireStaff(state, 'runner');
    state.message = 'Festival Night — crowds pour in';
    state.messageTimer = 3;
    state.slots[0].stall.stock = 16; state.slots[0].stall.earned = 96; state.slots[0].stall.served = 16;
    state.slots[1].stall.stock = 12; state.slots[1].stall.earned = 75; state.slots[1].stall.served = 15;
    state.slots[2].stall.stock = 14; state.slots[2].stall.earned = 63; state.slots[2].stall.served = 9;
    state.slots[4].stall.stock = 9; state.slots[4].stall.earned = 88; state.slots[4].stall.served = 11;
    state.money = 642;
    state.ledger.served = 51;
    state.nightTime = 41;
    seedCrowd(state, rng, 15, 3);
    // Coins mid-flight to the till.
    state.coins = [
      { x: 420, y: 520, t: 0.4, tx: 300, ty: 40, amount: 6 },
      { x: 700, y: 480, t: 0.55, tx: 300, ty: 40, amount: 5 },
      { x: 980, y: 540, t: 0.3, tx: 300, ty: 40, amount: 8 },
      { x: 250, y: 430, t: 0.65, tx: 300, ty: 40, amount: 7 },
    ];
    state.floaters = [
      { x: 420, y: 480, text: '+$6', t: 0.3, color: '#ffd166' },
      { x: 700, y: 440, text: '+$5', t: 0.5, color: '#ffd166' },
      { x: 980, y: 500, text: '+$8', t: 0.2, color: '#ffd166' },
    ];
    return;
  }
  if (shot === 'profit') {
    state.day = 3;
    startNight(state);
    state.money = 5000;
    state.frozen = true; state.time = 6.5;
    state.weather = 'festival';
    buildStall(state, state.slots[0], 'noodle');
    buildStall(state, state.slots[1], 'tea');
    buildStall(state, state.slots[4], 'lantern');
    state.ledger.income = 486;
    state.ledger.builds = 120;
    state.ledger.upgrades = 90;
    state.ledger.restock = 24;
    state.ledger.served = 51;
    state.ledger.walked = 6;
    state.staff.runner = 1;
    endNight(state);
    state.money = 712;
    state.frozen = true; state.time = 6.5;
    return;
  }
  // Default: title.
  state.screen = 'title';
}

// Place customers at fixed spots: some queued at stalls, some walking.
function seedCrowd(state, rng, count, queued) {
  const types = [
    { id: 'family', name: 'Family', color: '#4da6ff', budget: 9, patience: 14, tastes: ['noodle', 'lantern'] },
    { id: 'couple', name: 'Couple', color: '#ff7ab8', budget: 12, patience: 10, tastes: ['tea', 'ring'] },
    { id: 'foodie', name: 'Foodie', color: '#ffb020', budget: 18, patience: 8, tastes: ['noodle', 'tea'] },
  ];
  const built = state.slots.filter((s) => s.stall);
  for (let i = 0; i < count; i++) {
    const type = types[Math.floor(rng() * types.length)];
    const slot = built[Math.floor(rng() * built.length)];
    const inQueue = i < queued;
    const c = {
      id: 100 + i, type,
      x: inQueue ? slot.x + 40 + (i % 3) * 56 : range(rng, 60, 1220),
      y: inQueue ? slot.y + slot.h + 26 : 648 + range(rng, -8, 8),
      tx: slot.x + slot.w / 2, ty: slot.y + slot.h + 26,
      slot, phase: inQueue ? 'queue' : 'walk',
      wait: range(rng, 0, 3), serveLeft: 0, speed: 65,
      bob: rng() * 6.28, mood: i % 5 === 4 ? 'happy' : 'ok',
    };
    if (inQueue) slot.stall.queue.push(c);
    state.customers.push(c);
  }
  // One customer being served at the noodle cart, progress bar visible.
  const noodle = state.slots[0].stall;
  if (noodle && state.customers.length) {
    const c = state.customers[0];
    c.phase = 'served';
    c.serveLeft = 1.4;
    noodle.busy = c;
    noodle.queue = noodle.queue.filter((q) => q !== c);
  }
}
