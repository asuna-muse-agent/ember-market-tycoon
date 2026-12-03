// main.js — game loop: tick the night, spawn customers, animate coins.
import { VIEW_W, VIEW_H, NIGHT_SECONDS } from './config.js';
import { createState, endNight } from './state.js';
import { spawnCustomer, updateCustomers } from './customers.js';
import { spawnInterval } from './economy.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { applyShot } from './shots.js';
import { mulberry32 } from './random.js';
import { coinSound, buildSound } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const state = createState();
window.__emberState = state; // playtests can inspect the live state
attachInput(canvas, state);

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) applyShot(state, shot);

let last = performance.now();
let prevMoney = state.money;
let prevServed = state.totalServed;

function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!state.frozen) {
    state.time += dt;
    if (state.screen === 'play') {
      const sdt = dt * state.speed;
      state.nightTime += sdt;
      state.spawnTimer -= sdt;
      const built = state.slots.filter((s) => s.stall).length;
      if (state.spawnTimer <= 0 && built > 0) {
        spawnCustomer(state, mulberry32((state.rngSeed += 13) + Math.floor(state.nightTime * 10)));
        state.spawnTimer = spawnInterval(state, built) * (0.7 + Math.random() * 0.6);
      }
      updateCustomers(state, sdt);
      updateCoins(state, sdt);
      updateFloaters(state, sdt);
      if (state.messageTimer > 0) state.messageTimer -= dt;
      if (state.nightTime >= NIGHT_SECONDS) endNight(state);
      if (state.totalServed > prevServed) coinSound(state);
      prevServed = state.totalServed;
    }
  }
  render(ctx, state);
  requestAnimationFrame(tick);
}

function updateCoins(state, dt) {
  for (const c of state.coins) c.t += dt;
  state.coins = state.coins.filter((c) => c.t < 0.6);
}

function updateFloaters(state, dt) {
  for (const f of state.floaters) f.t += dt;
  state.floaters = state.floaters.filter((f) => f.t < 1.4);
}

requestAnimationFrame(tick);
