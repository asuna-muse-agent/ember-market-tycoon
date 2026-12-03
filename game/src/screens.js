// screens.js — screen flow helpers: title, play, profit.
// The night loop itself lives in main.js (tick) and state.js (endNight).
import { startNight, nextDay } from './state.js';

export function goTitle(state) {
  state.screen = 'title';
}

export function goPlay(state) {
  startNight(state);
}

export function goNextNight(state) {
  nextDay(state);
}
