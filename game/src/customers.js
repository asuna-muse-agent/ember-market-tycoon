// customers.js — customers walk in from the gate, queue, buy, eat and leave.
// Happy when served at a fair price, angry when priced out or sold out.
import { CUSTOMER_TYPES, WEATHERS } from './config.js';
import { mulberry32, pick, range } from './random.js';
import { willPay, serveTime, queueCapacity, completeSale, walkAway } from './economy.js';
import { stallAppeal } from './stalls.js';
import { stallType } from './config.js';

let cid = 0;

export function spawnCustomer(state, rng) {
  const built = state.slots.filter((s) => s.stall);
  if (built.length === 0) return;
  const roll = rng();
  let type = CUSTOMER_TYPES[0];
  let acc = 0;
  for (const t of CUSTOMER_TYPES) {
    acc += t.weight;
    if (roll <= acc) { type = t; break; }
  }
  // Taste + neon appeal steer the choice; busy stalls get skipped.
  const weighted = built.map((s) => ({ slot: s, w: stallAppeal(state, s.stall) * (type.tastes.includes(s.stall.type) ? 1.6 : 1) }));
  const total = weighted.reduce((n, w) => n + w.w, 0);
  let r = rng() * total;
  let target = weighted[0].slot;
  for (const w of weighted) { r -= w.w; if (r <= 0) { target = w.slot; break; } }
  const c = {
    id: ++cid,
    type,
    x: -30, y: 648 + range(rng, -8, 8),
    tx: target.x + target.w / 2, ty: target.y + target.h + 26,
    slot: target, phase: 'walk', // walk | queue | served | eat | leave | angry
    wait: 0, serveLeft: 0, speed: range(rng, 55, 80),
    bob: rng() * 6.28, mood: 'ok',
  };
  state.customers.push(c);
}

export function updateCustomers(state, dt) {
  const rng = mulberry32(state.rngSeed + state.customers.length * 7 + Math.floor(state.nightTime));
  for (const c of state.customers) {
    c.bob += dt * 6;
    if (c.phase === 'walk') {
      moveToward(c, c.tx, c.ty, c.speed * dt);
      if (reached(c, c.tx, c.ty)) {
        const stall = c.slot.stall;
        if (!stall) { c.phase = 'leave'; c.mood = 'angry'; continue; }
        if (stall.stock <= 0) {
          c.phase = 'leave'; c.mood = 'angry';
          walkAway(state, c, 'SOLD OUT');
          continue;
        }
        if (!willPay(c, stall)) {
          c.phase = 'leave'; c.mood = 'angry';
          walkAway(state, c, 'TOO PRICEY');
          continue;
        }
        if (stall.queue.length >= queueCapacity(stall)) {
          // Full queue: try another built stall, else leave.
          const other = state.slots.find((s) => s.stall && s !== c.slot && s.stall.queue.length < queueCapacity(s.stall));
          if (other) {
            c.slot = other;
            c.tx = other.x + other.w / 2; c.ty = other.y + other.h + 26;
          } else {
            c.phase = 'leave'; c.mood = 'angry';
            walkAway(state, c, 'QUEUE FULL');
          }
          continue;
        }
        stall.queue.push(c);
        c.phase = 'queue';
        c.wait = 0;
        // Queue position: spread along the stall front.
        const idx = stall.queue.indexOf(c);
        c.tx = c.slot.x + 40 + idx * 56;
        c.ty = c.slot.y + c.slot.h + 26;
      }
    } else if (c.phase === 'queue') {
      const stall = c.slot.stall;
      moveToward(c, c.tx, c.ty, c.speed * dt);
      c.wait += dt;
      const patience = c.type.patience * (stall && stall.up.seat ? 1.3 : 1);
      if (c.wait > patience) {
        if (stall) stall.queue = stall.queue.filter((q) => q !== c);
        c.phase = 'leave'; c.mood = 'angry';
        walkAway(state, c, 'TOO SLOW');
        continue;
      }
      if (stall && stall.queue[0] === c && !stall.busy) {
        stall.busy = c;
        c.phase = 'served';
        c.serveLeft = serveTime(state, stall);
      }
    } else if (c.phase === 'served') {
      const stall = c.slot.stall;
      c.serveLeft -= dt;
      if (c.serveLeft <= 0 && stall) {
        stall.queue = stall.queue.filter((q) => q !== c);
        stall.busy = null;
        if (stall.stock <= 0) {
          c.phase = 'leave'; c.mood = 'angry';
          walkAway(state, c, 'SOLD OUT');
        } else {
          completeSale(state, stall, c);
          c.phase = 'eat';
          c.mood = 'happy';
          c.eatLeft = 2.2;
          c.tx = 640 + range(rng, -260, 260);
          c.ty = 600 + range(rng, -14, 14);
        }
      }
    } else if (c.phase === 'eat') {
      moveToward(c, c.tx, c.ty, c.speed * 0.8 * dt);
      c.eatLeft -= dt;
      if (c.eatLeft <= 0 || reached(c, c.tx, c.ty)) { c.phase = 'leave'; }
    } else if (c.phase === 'leave') {
      c.tx = 1310; c.ty = 648;
      moveToward(c, c.tx, c.ty, c.speed * 1.3 * dt);
      if (c.x > 1300) c.gone = true;
    }
  }
  state.customers = state.customers.filter((c) => !c.gone);
}

function moveToward(c, tx, ty, step) {
  const dx = tx - c.x, dy = ty - c.y;
  const d = Math.hypot(dx, dy);
  if (d <= step || d === 0) { c.x = tx; c.y = ty; return; }
  c.x += (dx / d) * step;
  c.y += (dy / d) * step;
}

function reached(c, tx, ty) {
  return Math.hypot(tx - c.x, ty - c.y) < 4;
}
