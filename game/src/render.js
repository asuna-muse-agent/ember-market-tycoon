// render.js — every pixel of EMBER MARKET, drawn in Canvas 2D.
// Night sky, lantern strings, distinct stall silhouettes, walking customers,
// flying coins, one top strip for money / day / stock.
import { VIEW_W, VIEW_H, HUD_H, STALL_TYPES, UPGRADES, STAFF_TYPES, WEATHERS, NIGHT_SECONDS } from './config.js';
import { totalStock, stallCount } from './state.js';

export function render(ctx, state) {
  state.ui = [];
  const t = state.time;
  drawSky(ctx, state, t);
  drawGround(ctx, state, t);
  if (state.screen === 'title') { drawTitle(ctx, state, t); return; }
  for (const slot of state.slots) drawSlot(ctx, state, slot, t);
  drawGate(ctx, state, t);
  for (const c of state.customers) drawCustomer(ctx, state, c, t);
  drawCoins(ctx, state);
  drawFloaters(ctx, state);
  drawHUD(ctx, state, t);
  if (state.screen === 'play') {
    if (state.panelTab === 'build' && state.selectedSlot) drawBuildPanel(ctx, state);
    if (state.panelTab === 'stall' && state.selectedStall) drawStallPanel(ctx, state);
    if (!state.selectedSlot && !state.selectedStall) drawToolbar(ctx, state);
    drawMessage(ctx, state);
  }
  if (state.screen === 'profit') drawProfit(ctx, state, t);
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, weight = 700, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, -apple-system, 'Segoe UI', sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function drawSky(ctx, state, t) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#171233');
  g.addColorStop(0.45, '#2a1a4a');
  g.addColorStop(0.75, '#4a2547');
  g.addColorStop(1, '#1c1430');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Stars.
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 70; i++) {
    const x = (i * 173) % VIEW_W, y = (i * 97) % 130;
    ctx.globalAlpha = 0.25 + ((i * 37) % 10) / 18;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
  // Moon.
  ctx.fillStyle = '#ffeec2';
  ctx.beginPath(); ctx.arc(1120, 62, 30, 0, 7); ctx.fill();
  ctx.fillStyle = '#f5d98a';
  ctx.beginPath(); ctx.arc(1112, 56, 6, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(1128, 70, 4, 0, 7); ctx.fill();
  // Distant rooftops.
  ctx.fillStyle = '#241a3e';
  for (let i = 0; i < 9; i++) {
    const x = i * 150 - 20, w = 130, h = 34 + ((i * 53) % 30);
    ctx.fillRect(x, 128 - h, w, h);
    ctx.beginPath();
    ctx.moveTo(x - 6, 128 - h); ctx.lineTo(x + w / 2, 128 - h - 18); ctx.lineTo(x + w + 6, 128 - h);
    ctx.closePath(); ctx.fill();
  }
  // String lights across the sky.
  for (let row = 0; row < 2; row++) {
    const y0 = 84 + row * 26;
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, y0); ctx.quadraticCurveTo(640, y0 + 26, VIEW_W, y0); ctx.stroke();
    for (let i = 0; i < 16; i++) {
      const x = 40 + i * 78;
      const y = y0 + 12 + Math.sin((x / VIEW_W) * Math.PI) * 14;
      const sway = Math.sin(t * 0.9 + i) * 2;
      const colors = ['#ff5a4e', '#ffb020', '#37d67a', '#4da6ff', '#ff7ab8'];
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath(); ctx.ellipse(x + sway, y, 7, 9, 0, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,220,120,0.85)';
      ctx.beginPath(); ctx.ellipse(x + sway, y, 3, 4, 0, 0, 7); ctx.fill();
    }
  }
  if (state.weather === 'rain') drawRain(ctx, t);
}

function drawRain(ctx, t) {
  ctx.strokeStyle = 'rgba(160,190,255,0.35)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 60; i++) {
    const x = (i * 211 + t * 160) % VIEW_W;
    const y = (i * 137 + t * 420) % VIEW_H;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 6, y + 18); ctx.stroke();
  }
}

function drawGround(ctx, state, t) {
  // Cobble market ground with warm light pools under the lanterns.
  const g = ctx.createLinearGradient(0, 128, 0, VIEW_H);
  g.addColorStop(0, '#3a2a4d');
  g.addColorStop(1, '#241a33');
  ctx.fillStyle = g;
  ctx.fillRect(0, 128, VIEW_W, VIEW_H - 128);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 1;
  for (let y = 150; y < VIEW_H; y += 34) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VIEW_W, y); ctx.stroke();
  }
  for (let x = 0; x < VIEW_W; x += 52) {
    ctx.beginPath(); ctx.moveTo(x, 128); ctx.lineTo(x - 18, VIEW_H); ctx.stroke();
  }
  // Walkway along the bottom where customers stroll.
  ctx.fillStyle = '#4a3560';
  ctx.fillRect(0, 596, VIEW_W, 124);
  ctx.fillStyle = '#5d4376';
  ctx.fillRect(0, 596, VIEW_W, 6);
  for (let x = 20; x < VIEW_W; x += 90) {
    ctx.fillStyle = 'rgba(255,200,110,0.10)';
    ctx.beginPath(); ctx.ellipse(x, 660, 46, 12, 0, 0, 7); ctx.fill();
  }
  // Warm pools under each slot row.
  for (let i = 0; i < 4; i++) {
    const x = 64 + i * 296 + 132;
    const glow = ctx.createRadialGradient(x, 240, 10, x, 240, 190);
    glow.addColorStop(0, 'rgba(255,180,80,0.14)');
    glow.addColorStop(1, 'rgba(255,180,80,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 190, 130, 380, 240);
  }
}

function drawGate(ctx, state, t) {
  // Entrance arch on the left of the walkway.
  ctx.fillStyle = '#7a2d20';
  ctx.fillRect(6, 560, 12, 90);
  ctx.fillRect(96, 560, 12, 90);
  ctx.fillStyle = '#b03a28';
  rr(ctx, 0, 540, 114, 26, 8); ctx.fill();
  text(ctx, 'ENTER', 57, 553, 13, '#ffe9a8', 800, 'center');
  const sway = Math.sin(t * 1.2) * 3;
  ctx.fillStyle = '#ff5a4e';
  ctx.beginPath(); ctx.ellipse(18 + sway, 576, 8, 10, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffb020';
  ctx.beginPath(); ctx.ellipse(96 + sway, 576, 8, 10, 0, 0, 7); ctx.fill();
}

function drawSlot(ctx, state, slot, t) {
  const { x, y, w, h } = slot;
  // Plot slab.
  ctx.fillStyle = '#2e2140';
  rr(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = state.selectedSlot === slot ? '#ffd166' : 'rgba(255,209,102,0.35)';
  ctx.lineWidth = state.selectedSlot === slot ? 3 : 2;
  ctx.setLineDash([8, 6]);
  rr(ctx, x + 3, y + 3, w - 6, h - 6, 10); ctx.stroke();
  ctx.setLineDash([]);
  if (!slot.stall) {
    text(ctx, '+  BUILD', x + w / 2, y + h / 2 - 14, 20, 'rgba(255,233,168,0.85)', 800, 'center');
    text(ctx, 'empty plot — click to build', x + w / 2, y + h / 2 + 14, 12, 'rgba(255,233,168,0.55)', 600, 'center');
    text(ctx, `PLOT ${slot.id + 1}`, x + w / 2, y + 18, 11, 'rgba(255,233,168,0.4)', 700, 'center');
    state.ui.push({ x, y, w, h, action: { kind: 'slot', slot } });
    return;
  }
  drawStall(ctx, state, slot, t);
  state.ui.push({ x, y, w, h, action: { kind: 'stall', slot } });
}

function drawStall(ctx, state, slot, t) {
  const s = slot.stall;
  const { x, y, w, h } = slot;
  const cx = x + w / 2;
  // Awning: striped canopy, the stall's silhouette.
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 === 0 ? s.color : '#fff3e0';
    ctx.fillRect(x + 8 + i * ((w - 16) / 6), y + 8, (w - 16) / 6 + 1, 30);
  }
  ctx.fillStyle = s.dark;
  rr(ctx, x + 8, y + 34, w - 16, 10, 4); ctx.fill();
  // Body / counter.
  ctx.fillStyle = s.color;
  rr(ctx, x + 14, y + 44, w - 28, h - 66, 8); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(x + 14, y + h - 44, w - 28, 22);
  // Type-specific silhouette.
  if (s.type === 'noodle') {
    // Steaming pot + bowls.
    ctx.fillStyle = '#3a3a3a';
    ctx.beginPath(); ctx.ellipse(cx, y + 78, 52, 16, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.ellipse(cx, y + 74, 44, 10, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      const sx = cx - 24 + i * 24;
      ctx.beginPath();
      ctx.moveTo(sx, y + 62);
      ctx.quadraticCurveTo(sx + Math.sin(t * 2 + i) * 5, y + 44, sx, y + 30);
      ctx.stroke();
    }
    ctx.fillStyle = '#fff3e0';
    ctx.beginPath(); ctx.arc(x + 52, y + 96, 12, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(x + w - 52, y + 96, 12, 0, 7); ctx.fill();
  } else if (s.type === 'tea') {
    // Big bubble-tea cup with straw and pearls.
    ctx.fillStyle = '#fff3e0';
    rr(ctx, cx - 30, y + 52, 60, 62, 8); ctx.fill();
    ctx.fillStyle = '#c98a4b';
    ctx.fillRect(cx - 30, y + 52, 60, 16);
    ctx.fillStyle = '#5b3a1e';
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(cx - 18 + i * 9, y + 104, 3.5, 0, 7); ctx.fill(); }
    ctx.strokeStyle = '#ff5a8a';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(cx + 12, y + 56); ctx.lineTo(cx + 26, y + 28); ctx.stroke();
  } else if (s.type === 'lantern') {
    // Hanging paper lanterns, glowing.
    for (let i = 0; i < 3; i++) {
      const lx = cx - 56 + i * 56;
      const glow = ctx.createRadialGradient(lx, y + 78, 4, lx, y + 78, 34);
      glow.addColorStop(0, 'rgba(255,190,80,0.55)');
      glow.addColorStop(1, 'rgba(255,190,80,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(lx - 34, y + 44, 68, 68);
      ctx.fillStyle = i === 1 ? '#ff5a4e' : '#ffb020';
      ctx.beginPath(); ctx.ellipse(lx, y + 78, 17, 21, 0, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,240,180,0.9)';
      ctx.fillRect(lx - 3, y + 60, 6, 6);
      ctx.fillRect(lx - 3, y + 94, 6, 6);
    }
  } else {
    // Ring toss: bottles + flying rings.
    ctx.fillStyle = '#2e6b34';
    for (let i = 0; i < 4; i++) {
      const bx = cx - 60 + i * 40;
      rr(ctx, bx - 7, y + 82, 14, 34, 4); ctx.fill();
      ctx.fillStyle = '#7ed67a';
      ctx.fillRect(bx - 3, y + 74, 6, 8);
      ctx.fillStyle = '#2e6b34';
    }
    ctx.strokeStyle = '#ffb3e2';
    ctx.lineWidth = 4;
    for (let i = 0; i < 3; i++) {
      const rx = cx - 40 + i * 40 + Math.sin(t * 1.6 + i * 2) * 6;
      ctx.beginPath(); ctx.ellipse(rx, y + 58 + Math.cos(t * 1.6 + i) * 3, 13, 5, 0, 0, 7); ctx.stroke();
    }
  }
  // Sign: name + price, always legible.
  ctx.fillStyle = '#1d1428';
  rr(ctx, x + 20, y + h - 34, w - 40, 26, 6); ctx.fill();
  text(ctx, s.name.toUpperCase(), x + 30, y + h - 21, 12, '#ffe9a8', 800);
  text(ctx, `$${s.price}`, x + w - 30, y + h - 21, 13, '#ffd166', 800, 'right');
  // Stock pips.
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i < Math.ceil((s.stock / s.maxStock) * 5) ? '#37d67a' : 'rgba(255,255,255,0.2)';
    ctx.beginPath(); ctx.arc(x + 24 + i * 12, y + h - 48, 4, 0, 7); ctx.fill();
  }
  text(ctx, `STOCK ${s.stock}`, x + 92, y + h - 48, 10, 'rgba(255,255,255,0.75)', 700);
  // Upgrade dots: seat / cook / neon.
  const ups = [['seat', '#4da6ff'], ['cook', '#ff7ab8'], ['neon', '#ffd166']];
  ups.forEach(([id, col], i) => {
    ctx.fillStyle = s.up[id] ? col : 'rgba(255,255,255,0.18)';
    ctx.beginPath(); ctx.arc(x + w - 24 - i * 20, y + 52, 6, 0, 7); ctx.fill();
  });
  // Queue: waiting customers already drawn; show a busy progress bar.
  if (s.busy) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    rr(ctx, x + 20, y + 118, w - 40, 8, 4); ctx.fill();
    ctx.fillStyle = '#ffd166';
    const frac = 1 - Math.max(0, s.busy.serveLeft) / s.serve;
    rr(ctx, x + 20, y + 118, (w - 40) * Math.min(1, frac), 8, 4); ctx.fill();
  }
  // Earned tonight, small.
  if (s.earned > 0) text(ctx, `earned $${s.earned}`, x + w - 14, y + 18, 11, '#ffd166', 700, 'right');
}

function drawCustomer(ctx, state, c, t) {
  const bob = Math.sin(c.bob) * 2;
  const x = c.x, y = c.y + bob;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(x, c.y + 14, 12, 4, 0, 0, 7); ctx.fill();
  // Body.
  ctx.fillStyle = c.type.color;
  rr(ctx, x - 9, y - 8, 18, 20, 7); ctx.fill();
  // Head.
  ctx.fillStyle = '#ffd9b3';
  ctx.beginPath(); ctx.arc(x, y - 16, 10, 0, 7); ctx.fill();
  ctx.fillStyle = '#2a1a2e';
  ctx.beginPath(); ctx.arc(x, y - 20, 10, Math.PI, 0); ctx.fill();
  // Face: happy / angry / neutral, drawn — no emoji.
  ctx.fillStyle = '#2a1a2e';
  if (c.mood === 'happy') {
    ctx.beginPath(); ctx.arc(x - 4, y - 17, 1.6, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 4, y - 17, 1.6, 0, 7); ctx.fill();
    ctx.strokeStyle = '#2a1a2e'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(x, y - 15, 4, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  } else if (c.mood === 'angry') {
    ctx.beginPath(); ctx.moveTo(x - 6, y - 20); ctx.lineTo(x - 2, y - 18); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 6, y - 20); ctx.lineTo(x + 2, y - 18); ctx.stroke();
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x - 4, y - 11); ctx.lineTo(x + 4, y - 11); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(x - 4, y - 17, 1.4, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 4, y - 17, 1.4, 0, 7); ctx.fill();
  }
  // Thought bubble: what they want (stall colour dot).
  if (c.phase === 'walk' || c.phase === 'queue') {
    const stall = c.slot && c.slot.stall;
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath(); ctx.arc(x + 16, y - 34, 10, 0, 7); ctx.fill();
    ctx.fillStyle = stall ? stall.color : '#888';
    ctx.beginPath(); ctx.arc(x + 16, y - 34, 5, 0, 7); ctx.fill();
  }
  // Serving sparkle.
  if (c.phase === 'served') {
    ctx.fillStyle = '#ffd166';
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('...', x, y - 34);
  }
}

function drawCoins(ctx, state) {
  for (const coin of state.coins) {
    const k = Math.min(1, coin.t * 2.2);
    const x = coin.x + (coin.tx - coin.x) * k;
    const y = coin.y + (coin.ty - coin.y) * k - Math.sin(k * Math.PI) * 46;
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); ctx.fill();
    ctx.strokeStyle = '#b8860b';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); ctx.stroke();
    ctx.fillStyle = '#8a5a08';
    ctx.font = '800 10px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('$', x, y + 0.5);
  }
}

function drawFloaters(ctx, state) {
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.t / 1.4);
    text(ctx, f.text, f.x, f.y - f.t * 34, 14, f.color, 800, 'center');
  }
  ctx.globalAlpha = 1;
}

function drawHUD(ctx, state, t) {
  ctx.fillStyle = '#160f24';
  ctx.fillRect(0, 0, VIEW_W, HUD_H);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(0, HUD_H - 3, VIEW_W, 3);
  text(ctx, 'EMBER MARKET', 20, 26, 22, '#ffd166', 900);
  text(ctx, 'night-market tycoon', 20, 48, 11, 'rgba(255,233,168,0.6)', 600);
  // Money.
  pill(ctx, 268, 10, 170, 44, '#2a1a4a');
  text(ctx, 'MONEY', 282, 24, 10, 'rgba(255,233,168,0.65)', 700);
  text(ctx, `$${state.money}`, 282, 42, 18, state.money < 0 ? '#ff7a6b' : '#ffd166', 800);
  // Day / night clock.
  pill(ctx, 452, 10, 190, 44, '#2a1a4a');
  text(ctx, `DAY ${state.day}  •  ${WEATHERS[state.weather].name.toUpperCase()}`, 466, 24, 10, 'rgba(255,233,168,0.65)', 700);
  const frac = state.screen === 'play' ? Math.min(1, state.nightTime / NIGHT_SECONDS) : 0;
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  rr(ctx, 466, 36, 162, 8, 4); ctx.fill();
  ctx.fillStyle = '#ff9a3d';
  rr(ctx, 466, 36, 162 * frac, 8, 4); ctx.fill();
  // Stock.
  pill(ctx, 656, 10, 130, 44, '#2a1a4a');
  text(ctx, 'STOCK', 670, 24, 10, 'rgba(255,233,168,0.65)', 700);
  text(ctx, `${totalStock(state)} units`, 670, 42, 15, '#e8ffd9', 800);
  // Staff.
  pill(ctx, 800, 10, 150, 44, '#2a1a4a');
  text(ctx, 'STAFF', 814, 24, 10, 'rgba(255,233,168,0.65)', 700);
  text(ctx, `${state.staff.runner} runner${state.staff.runner === 1 ? '' : 's'} • ${state.staff.cook} cook${state.staff.cook === 1 ? '' : 's'}`, 814, 42, 12, '#e8ffd9', 700);
  // Served tonight.
  pill(ctx, 964, 10, 110, 44, '#2a1a4a');
  text(ctx, 'SERVED', 978, 24, 10, 'rgba(255,233,168,0.65)', 700);
  text(ctx, `${state.ledger.served} guests`, 978, 42, 13, '#e8ffd9', 800);
  if (state.screen === 'play') {
    button(ctx, state, 1090, 10, 84, 44, state.speed === 1 ? 'SPEED ×1' : 'SPEED ×3', 'speed');
    button(ctx, state, 1182, 10, 84, 44, 'END NIGHT', 'endnight', '#d8402f');
  }
}

function pill(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  rr(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.25)';
  ctx.lineWidth = 1;
  rr(ctx, x, y, w, h, 10); ctx.stroke();
}

function button(ctx, state, x, y, w, h, label, action, color = '#3a2a5e') {
  ctx.fillStyle = color;
  rr(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.5)';
  ctx.lineWidth = 1.5;
  rr(ctx, x, y, w, h, 10); ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, 12, '#ffe9a8', 800, 'center');
  state.ui.push({ x, y, w, h, action: { kind: action } });
}

function drawToolbar(ctx, state) {
  ctx.fillStyle = 'rgba(22,15,36,0.92)';
  rr(ctx, 330, 668, 620, 40, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.35)';
  ctx.lineWidth = 1;
  rr(ctx, 330, 668, 620, 40, 10); ctx.stroke();
  text(ctx, 'Click a plot to build  •  click a stall for prices, upgrades & staff  •  SPACE speed  •  N end night', 640, 688, 12, '#ffe9a8', 600, 'center');
}

function drawMessage(ctx, state) {
  if (state.messageTimer <= 0 || !state.message) return;
  ctx.globalAlpha = Math.min(1, state.messageTimer);
  ctx.fillStyle = 'rgba(22,15,36,0.9)';
  const w = ctx.measureText(state.message).width + 120;
  rr(ctx, 640 - 200, 74, 400, 30, 15); ctx.fill();
  text(ctx, state.message, 640, 89, 13, '#ffe9a8', 700, 'center');
  ctx.globalAlpha = 1;
}

function drawBuildPanel(ctx, state) {
  const slot = state.selectedSlot;
  ctx.fillStyle = 'rgba(16,10,28,0.96)';
  rr(ctx, 40, 560, 1200, 148, 14); ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  rr(ctx, 40, 560, 1200, 148, 14); ctx.stroke();
  text(ctx, `BUILD ON PLOT ${slot.id + 1} — choose a stall`, 64, 584, 16, '#ffd166', 800);
  text(ctx, `You have $${state.money}`, 1216, 584, 14, '#ffe9a8', 700, 'right');
  STALL_TYPES.forEach((def, i) => {
    const x = 64 + i * 296, y = 600, w = 272, h = 92;
    const afford = state.money >= def.cost;
    ctx.fillStyle = afford ? '#2a1a4a' : '#241a33';
    rr(ctx, x, y, w, h, 10); ctx.fill();
    ctx.strokeStyle = afford ? def.color : 'rgba(255,255,255,0.15)';
    ctx.lineWidth = 2;
    rr(ctx, x, y, w, h, 10); ctx.stroke();
    ctx.fillStyle = def.color;
    rr(ctx, x + 10, y + 10, 44, 44, 8); ctx.fill();
    text(ctx, def.name.split(' ')[0][0] + def.name.split(' ')[1][0], x + 32, y + 33, 18, '#fff', 900, 'center');
    text(ctx, def.name, x + 64, y + 24, 15, '#ffe9a8', 800);
    text(ctx, def.blurb, x + 64, y + 44, 11, 'rgba(255,233,168,0.65)', 600);
    text(ctx, `$${def.cost}  •  sells $${def.price}  •  stock ${def.stock}`, x + 64, y + 64, 11, '#e8ffd9', 700);
    text(ctx, afford ? 'CLICK TO BUILD' : 'NOT ENOUGH MONEY', x + 64, y + 82, 11, afford ? '#37d67a' : '#ff7a6b', 800);
    if (afford) state.ui.push({ x, y, w, h, action: { kind: 'build', slot, typeId: def.id } });
  });
  button(ctx, state, 1120, 566, 96, 26, 'CLOSE ✕', 'close', '#3a2a5e');
}

function drawStallPanel(ctx, state) {
  const slot = state.selectedStall;
  const s = slot.stall;
  if (!s) return;
  ctx.fillStyle = 'rgba(16,10,28,0.96)';
  rr(ctx, 40, 560, 1200, 148, 14); ctx.fill();
  ctx.strokeStyle = s.color;
  ctx.lineWidth = 2;
  rr(ctx, 40, 560, 1200, 148, 14); ctx.stroke();
  text(ctx, `${s.name.toUpperCase()} — PLOT ${slot.id + 1}`, 64, 584, 16, '#ffd166', 800);
  text(ctx, `earned $${s.earned} tonight  •  served ${s.served}`, 64, 606, 12, '#e8ffd9', 600);
  // Price controls.
  text(ctx, 'PRICE', 64, 634, 11, 'rgba(255,233,168,0.65)', 700);
  button(ctx, state, 64, 646, 40, 36, '− $1', 'priceDown', '#3a2a5e');
  pill(ctx, 112, 646, 70, 36, '#2a1a4a');
  text(ctx, `$${s.price}`, 147, 664, 18, '#ffd166', 800, 'center');
  button(ctx, state, 190, 646, 40, 36, '+ $1', 'priceUp', '#3a2a5e');
  text(ctx, 'too high = walk-aways, too low = sold out', 244, 664, 11, 'rgba(255,233,168,0.6)', 600);
  // Restock.
  text(ctx, `STOCK ${s.stock}/${s.maxStock}`, 560, 634, 11, 'rgba(255,233,168,0.65)', 700);
  button(ctx, state, 560, 646, 150, 36, `RESTOCK $${s.restock}`, 'restock', state.money >= s.restock && s.stock < s.maxStock ? '#0e7d5e' : '#3a2a5e');
  // Upgrades.
  text(ctx, 'UPGRADES', 740, 634, 11, 'rgba(255,233,168,0.65)', 700);
  UPGRADES.forEach((u, i) => {
    const x = 740 + i * 150;
    const owned = s.up[u.id];
    const afford = state.money >= u.cost;
    button(ctx, state, x, 646, 140, 36, owned ? `${u.name} ✓` : `${u.name} $${u.cost}`, owned ? 'noop' : 'upgrade', owned ? '#0e7d5e' : (afford ? '#3a2a5e' : '#241a33'));
    if (!owned) state.ui.push({ x, y: 646, w: 140, h: 36, action: { kind: 'upgrade', upgradeId: u.id } });
  });
  // Staff.
  text(ctx, 'HIRE ($/night)', 64, 700, 11, 'rgba(255,233,168,0.65)', 700);
  STAFF_TYPES.forEach((st, i) => {
    const x = 220 + i * 170;
    button(ctx, state, x, 684, 160, 20, '', 'noop', '#241a33');
    text(ctx, `${st.name} $${st.wage} — have ${state.staff[st.id]}`, x + 80, 694, 11, '#e8ffd9', 700, 'center');
    state.ui.push({ x, y: 684, w: 160, h: 20, action: { kind: 'hire', staffId: st.id } });
  });
  button(ctx, state, 1120, 566, 96, 26, 'CLOSE ✕', 'close', '#3a2a5e');
}

function drawTitle(ctx, state, t) {
  // Dim the market ground behind the title so the text reads clean.
  ctx.fillStyle = 'rgba(14,9,26,0.62)';
  ctx.fillRect(0, 128, VIEW_W, 480);
  // Crowd silhouettes along the bottom.
  for (let i = 0; i < 14; i++) {
    const x = 60 + i * 88 + Math.sin(t * 0.7 + i) * 4;
    const y = 640;
    ctx.fillStyle = ['#4da6ff', '#ff7ab8', '#ffb020', '#37d67a'][i % 4];
    ctx.globalAlpha = 0.85;
    rr(ctx, x - 10, y - 10, 20, 26, 8); ctx.fill();
    ctx.fillStyle = '#ffd9b3';
    ctx.beginPath(); ctx.arc(x, y - 18, 11, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
  }
  // Big lanterns framing the title.
  for (const lx of [180, 1100]) {
    const glow = ctx.createRadialGradient(lx, 220, 10, lx, 220, 150);
    glow.addColorStop(0, 'rgba(255,170,60,0.35)');
    glow.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 150, 70, 300, 300);
    ctx.fillStyle = '#ff5a4e';
    ctx.beginPath(); ctx.ellipse(lx, 220, 52, 64, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffb020';
    ctx.beginPath(); ctx.ellipse(lx, 220, 30, 40, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.font = '900 34px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('灯', lx, 220);
  }
  text(ctx, 'A NIGHT-MARKET TYCOON', 640, 190, 18, '#ffb020', 800, 'center');
  ctx.fillStyle = '#ffd166';
  ctx.font = '900 92px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('EMBER', 640, 268);
  ctx.fillStyle = '#ff7a4e';
  ctx.fillText('MARKET', 640, 348);
  text(ctx, 'Build stalls. Set prices. Hire staff. Survive the night.', 640, 408, 17, '#ffe9a8', 600, 'center');
  // Start button.
  ctx.fillStyle = '#d8402f';
  rr(ctx, 520, 440, 240, 56, 14); ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  rr(ctx, 520, 440, 240, 56, 14); ctx.stroke();
  text(ctx, '▶  START NIGHT', 640, 468, 20, '#fff3e0', 900, 'center');
  state.ui.push({ x: 520, y: 440, w: 240, h: 56, action: { kind: 'start' } });
  text(ctx, state.bestNight > 0 ? `Best night so far: +$${state.bestNight}` : 'Your first market opens tonight — start with $500', 640, 522, 14, '#e8ffd9', 700, 'center');
  text(ctx, 'Click a plot to build  •  click a stall for prices & upgrades  •  SPACE fast-forward  •  N end the night', 640, 556, 12, 'rgba(255,233,168,0.65)', 600, 'center');
  text(ctx, '4 stall types  •  weather & festival nights  •  staff, stock & nightly ledger', 640, 580, 12, 'rgba(255,233,168,0.45)', 600, 'center');
}

function drawProfit(ctx, state, t) {
  ctx.fillStyle = 'rgba(10,6,20,0.72)';
  ctx.fillRect(0, HUD_H, VIEW_W, VIEW_H - HUD_H);
  const n = state.lastNight || { day: state.day, income: 0, builds: 0, wages: 0, restock: 0, upgrades: 0, profit: 0, served: 0, walked: 0, weather: state.weather };
  const px = 340, py = 84, pw = 600, ph = 540;
  ctx.fillStyle = '#1d1428';
  rr(ctx, px, py, pw, ph, 16); ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  rr(ctx, px, py, pw, ph, 16); ctx.stroke();
  text(ctx, `NIGHT ${n.day} — ${WEATHERS[n.weather].name.toUpperCase()}`, 640, py + 34, 15, '#ffb020', 800, 'center');
  text(ctx, 'END-OF-NIGHT LEDGER', 640, py + 62, 24, '#ffd166', 900, 'center');
  const rows = [
    ['Guests served', `${n.served}`, '#e8ffd9'],
    ['Walked away', `${n.walked}`, '#ff7a6b'],
    ['Income from sales', `+$${n.income}`, '#37d67a'],
    ['New stalls built', `-$${n.builds}`, '#ff7a6b'],
    ['Upgrades bought', `-$${n.upgrades}`, '#ff7a6b'],
    ['Ingredients restocked', `-$${n.restock}`, '#ff7a6b'],
    ['Staff wages', `-$${n.wages}`, '#ff7a6b'],
  ];
  rows.forEach(([label, val, col], i) => {
    const y = py + 104 + i * 30;
    text(ctx, label, px + 36, y, 15, '#ffe9a8', 600);
    text(ctx, val, px + pw - 36, y, 15, col, 800, 'right');
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath(); ctx.moveTo(px + 36, y + 17); ctx.lineTo(px + pw - 36, y + 17); ctx.stroke();
  });
  const y = py + 104 + rows.length * 30 + 6;
  ctx.fillStyle = n.profit >= 0 ? '#0e7d5e' : '#7a2d20';
  rr(ctx, px + 24, y, pw - 48, 52, 10); ctx.fill();
  text(ctx, 'NIGHT PROFIT', px + 44, y + 26, 15, '#ffe9a8', 800);
  text(ctx, `${n.profit >= 0 ? '+' : '-'}$${Math.abs(n.profit)}`, px + pw - 44, y + 26, 24, n.profit >= 0 ? '#7dffb0' : '#ff9a8a', 900, 'right');
  text(ctx, `Best night: +$${state.bestNight}   •   Cash now: $${state.money}`, 640, y + 82, 14, '#e8ffd9', 700, 'center');
  const verdict = n.profit >= 100 ? 'A festival-worthy night!' : n.profit >= 0 ? 'A steady night — grow the market.' : 'A bad night. Prices? Stock? Staff? Fix one thing.';
  text(ctx, verdict, 640, y + 108, 13, 'rgba(255,233,168,0.75)', 600, 'center');
  ctx.fillStyle = '#d8402f';
  rr(ctx, 520, py + ph - 58, 240, 48, 12); ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  rr(ctx, 520, py + ph - 58, 240, 48, 12); ctx.stroke();
  text(ctx, 'NEXT NIGHT  ▶', 640, py + ph - 34, 17, '#fff3e0', 900, 'center');
  state.ui.push({ x: 520, y: py + ph - 58, w: 240, h: 48, action: { kind: 'next' } });
}
