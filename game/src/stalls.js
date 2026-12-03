// stalls.js — building, upgrading, staffing and restocking stalls.
import { stallType, UPGRADES } from './config.js';

export function buildStall(state, slot, typeId) {
  const def = stallType(typeId);
  if (!def || slot.stall || state.money < def.cost) return false;
  state.money -= def.cost;
  state.ledger.builds += def.cost;
  slot.stall = {
    type: def.id, name: def.name, price: def.price, serve: def.serve,
    stock: def.stock, maxStock: def.stock, restock: def.restock,
    color: def.color, dark: def.dark, accent: def.accent,
    appeal: def.appeal, earned: 0, served: 0,
    up: { seat: false, cook: false, neon: false },
    queue: [],
  };
  return true;
}

export function buyUpgrade(state, stall, upgradeId) {
  const def = UPGRADES.find((u) => u.id === upgradeId);
  if (!def || !stall || stall.up[upgradeId] || state.money < def.cost) return false;
  state.money -= def.cost;
  state.ledger.upgrades += def.cost;
  stall.up[upgradeId] = true;
  return true;
}

export function hireStaff(state, staffId) {
  const wage = staffId === 'runner' ? 40 : 60;
  if (state.staff[staffId] >= 2) return false;
  state.staff[staffId] += 1;
  state.message = `${staffId === 'runner' ? 'Runner' : 'Cook'} hired — $${wage}/night`;
  state.messageTimer = 3;
  return true;
}

export function restockStall(state, stall) {
  const cost = stall.restock;
  if (state.money < cost || stall.stock >= stall.maxStock) return false;
  state.money -= cost;
  state.ledger.restock += cost;
  stall.stock = stall.maxStock;
  return true;
}

export function changePrice(stall, delta) {
  stall.price = Math.max(2, Math.min(15, stall.price + delta));
}

export function stallAppeal(state, stall) {
  let a = stall.appeal;
  if (stall.up.neon) a *= 1.25;
  return a;
}
