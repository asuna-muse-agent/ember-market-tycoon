// state.js — the whole game state: money, day, stalls, customers, ledger.
import { START_MONEY, SLOTS, WEATHERS, weatherForNight } from './config.js';

export function createState() {
  return {
    screen: 'title', // title | play | profit
    money: START_MONEY,
    day: 1,
    weather: 'clear',
    nightTime: 0, // seconds into the current night
    speed: 1,
    muted: false,
    slots: SLOTS.map((s) => ({ ...s, stall: null })),
    customers: [],
    coins: [],
    floaters: [],
    staff: { runner: 0, cook: 0 },
    selectedSlot: null,
    selectedStall: null,
    panelTab: 'build', // build | stall
    spawnTimer: 2,
    totalServed: 0,
    totalWalked: 0,
    totalSoldOut: 0,
    // Tonight's ledger (reset each night).
    ledger: freshLedger(),
    bestNight: loadBest(),
    nightHistory: [],
    message: '',
    messageTimer: 0,
    frozen: false, // screenshot mode: render a fixed moment, never advance
    time: 0, // ambient animation clock
    rngSeed: 1,
  };
}

export function freshLedger() {
  return { income: 0, builds: 0, wages: 0, restock: 0, upgrades: 0, served: 0, walked: 0 };
}

export function loadBest() {
  try {
    return Number(window.localStorage.getItem('ember-market-best') || 0) || 0;
  } catch {
    return 0;
  }
}

export function saveBest(v) {
  try { window.localStorage.setItem('ember-market-best', String(v)); } catch { /* offline-safe */ }
}

export function startNight(state) {
  state.screen = 'play';
  state.weather = weatherForNight(state.day);
  state.nightTime = 0;
  state.spawnTimer = 1.2;
  state.customers = [];
  state.coins = [];
  state.floaters = [];
  state.ledger = freshLedger();
  state.selectedSlot = null;
  state.selectedStall = null;
  state.panelTab = 'build';
  state.message = `${WEATHERS[state.weather].name} — ${WEATHERS[state.weather].desc}`;
  state.messageTimer = 4;
}

// Close the night: pay wages, write the ledger, show the profit screen.
export function endNight(state) {
  const wages = state.staff.runner * 40 + state.staff.cook * 60;
  state.ledger.wages = wages;
  state.money -= wages;
  const profit = state.ledger.income - state.ledger.builds - state.ledger.wages
    - state.ledger.restock - state.ledger.upgrades;
  const entry = {
    day: state.day, income: state.ledger.income, builds: state.ledger.builds,
    wages, restock: state.ledger.restock, upgrades: state.ledger.upgrades,
    profit, served: state.ledger.served, walked: state.ledger.walked,
    weather: state.weather,
  };
  state.nightHistory.push(entry);
  if (profit > state.bestNight) {
    state.bestNight = profit;
    saveBest(profit);
  }
  state.lastNight = entry;
  state.screen = 'profit';
  state.customers = [];
}

export function nextDay(state) {
  state.day += 1;
  startNight(state);
}

export function totalStock(state) {
  return state.slots.reduce((n, s) => n + (s.stall ? s.stall.stock : 0), 0);
}

export function stallCount(state) {
  return state.slots.filter((s) => s.stall).length;
}
