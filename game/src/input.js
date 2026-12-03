// input.js — mouse clicks on the canvas hot rects render.js registers,
// plus keyboard shortcuts. Hot rects are checked newest-first so a panel
// button wins over the slot beneath it.
import { buildStall, buyUpgrade, hireStaff, restockStall, changePrice } from './stalls.js';
import { startNight, nextDay, endNight } from './state.js';

export function attachInput(canvas, state) {
  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (canvas.width / rect.width);
    const y = (e.clientY - rect.top) * (canvas.height / rect.height);
    handleClick(state, x, y);
  });
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
      e.preventDefault();
      if (state.screen === 'play') state.speed = state.speed === 1 ? 3 : 1;
    }
    if (e.code === 'KeyN') {
      if (state.screen === 'play') endNight(state);
      else if (state.screen === 'profit') nextDay(state);
    }
    if (e.code === 'Enter') {
      if (state.screen === 'title') startNight(state);
      else if (state.screen === 'profit') nextDay(state);
    }
    if (e.code === 'Escape') {
      state.selectedSlot = null;
      state.selectedStall = null;
    }
    if (e.code === 'KeyM') state.muted = !state.muted;
  });
}

export function handleClick(state, x, y) {
  const ui = state.ui || [];
  for (let i = ui.length - 1; i >= 0; i--) {
    const r = ui[i];
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
      return doAction(state, r.action);
    }
  }
  state.selectedSlot = null;
  state.selectedStall = null;
}

function doAction(state, a) {
  if (!a) return;
  switch (a.kind) {
    case 'start':
      startNight(state);
      break;
    case 'next':
      nextDay(state);
      break;
    case 'slot':
      state.selectedSlot = a.slot;
      state.selectedStall = null;
      state.panelTab = 'build';
      break;
    case 'stall':
      state.selectedStall = a.slot;
      state.selectedSlot = null;
      state.panelTab = 'stall';
      break;
    case 'build': {
      if (buildStall(state, a.slot, a.typeId)) {
        state.selectedSlot = null;
        state.selectedStall = a.slot;
        state.panelTab = 'stall';
        state.message = `${a.typeId === 'noodle' ? 'Noodle Cart' : a.typeId === 'tea' ? 'Bubble Tea Stand' : a.typeId === 'lantern' ? 'Lantern Shop' : 'Ring Toss Booth'} built — set its price!`;
        state.messageTimer = 3;
      }
      break;
    }
    case 'close':
      state.selectedSlot = null;
      state.selectedStall = null;
      break;
    case 'priceUp':
    case 'priceDown': {
      const s = state.selectedStall && state.selectedStall.stall;
      if (s) changePrice(s, a.kind === 'priceUp' ? 1 : -1);
      break;
    }
    case 'restock': {
      const s = state.selectedStall && state.selectedStall.stall;
      if (s) restockStall(state, s);
      break;
    }
    case 'upgrade': {
      const s = state.selectedStall && state.selectedStall.stall;
      if (s) buyUpgrade(state, s, a.upgradeId);
      break;
    }
    case 'hire':
      hireStaff(state, a.staffId);
      break;
    case 'speed':
      state.speed = state.speed === 1 ? 3 : 1;
      break;
    case 'endnight':
      if (state.screen === 'play') endNight(state);
      break;
    default:
      break;
  }
}
