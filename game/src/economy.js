// economy.js — pricing, demand, wages and the nightly ledger.
// The core tension: price too high and customers walk away; too low and
// stock runs out before the night ends. Upgrades and staff compound.
import { WEATHERS, STAFF_TYPES } from './config.js';

export function demandMultiplier(state) {
  return WEATHERS[state.weather].mult;
}

// Seconds between customer arrivals, given how much is built.
export function spawnInterval(state, built) {
  const base = 2.6 - Math.min(built, 4) * 0.35;
  return base / demandMultiplier(state);
}

// Will this customer pay this stall's price? Budget + a taste bonus.
export function willPay(customer, stall) {
  const taste = customer.type.tastes.includes(stall.type) ? 1.35 : 1.0;
  return stall.price <= customer.type.budget * taste;
}

// Serve time for one customer at a stall, after upgrades and staff.
export function serveTime(state, stall) {
  let t = stall.serve;
  if (stall.up.cook) t *= 0.7;
  if (state.staff.cook > 0) t *= Math.pow(0.75, state.staff.cook);
  if (state.staff.runner > 0) t *= Math.pow(0.9, state.staff.runner);
  return t;
}

export function queueCapacity(stall) {
  return 3 + (stall.up.seat ? 1 : 0);
}

// A sale lands: money, ledger, a coin flies to the till.
export function completeSale(state, stall, customer) {
  const price = stall.price;
  state.money += price;
  state.ledger.income += price;
  state.ledger.served += 1;
  state.totalServed += 1;
  stall.stock -= 1;
  stall.earned += price;
  stall.served += 1;
  state.coins.push({
    x: customer.x, y: customer.y - 26, t: 0,
    tx: 300, ty: 40, amount: price,
  });
  state.floaters.push({ x: customer.x, y: customer.y - 44, text: `+$${price}`, t: 0, color: '#ffd166' });
}

export function walkAway(state, customer, reason) {
  state.ledger.walked += 1;
  state.totalWalked += 1;
  if (reason === 'soldout') state.totalSoldOut += 1;
  state.floaters.push({ x: customer.x, y: customer.y - 44, text: reason, t: 0, color: '#ff7a6b' });
}

export function restockCost(stall) {
  return stall.restock;
}

export function nightlyWages(state) {
  return state.staff.runner * 40 + state.staff.cook * 60;
}

export function staffDef(id) {
  return STAFF_TYPES.find((s) => s.id === id);
}
