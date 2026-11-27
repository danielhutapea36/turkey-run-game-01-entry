// Drawing only: the world's state and the current screen in, pixels out.
// The 1280x720 playfield is scaled to fit the window and centred, the margin
// filled with the backdrop colour. Every character and prop is drawn from
// flat shapes — the turkey, the farmer, the farm and the kitchen are the
// entry's own art, no images are loaded.

import { FIELD, FONT, LIVES, PALETTE, STAGES, TURKEY } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const GROUND_TOP = FIELD.groundY;

function roundRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align = 'left', weight = '') {
    const key = `${weight}${size}`;
    if (!fonts.has(key)) fonts.set(key, `${weight} ${size}px ${FONT}`.trim());
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function sky(state) {
    const stage = STAGES[state.stageIndex] ?? STAGES[0];
    const gradient = context.createLinearGradient(0, 0, 0, GROUND_TOP);
    gradient.addColorStop(0, stage.sky[0]);
    gradient.addColorStop(1, stage.sky[1]);
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, GROUND_TOP);
    // Low autumn sun and slow clouds, drifting with the scroll.
    context.fillStyle = '#fff2b0';
    context.beginPath();
    context.arc(1080 - (state.distance * 2) % 200, 96, 46, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(255, 255, 255, 0.75)';
    for (let index = 0; index < 4; index += 1) {
      const cx = ((index * 360 - state.distance * 14) % 1500 + 1500) % 1500 - 110;
      const cy = 70 + index * 46;
      context.beginPath();
      context.ellipse(cx, cy, 74, 20, 0, 0, Math.PI * 2);
      context.ellipse(cx + 44, cy + 8, 52, 16, 0, 0, Math.PI * 2);
      context.fill();
    }
  }

  function scenery(state) {
    const stage = STAGES[state.stageIndex] ?? STAGES[0];
    const offset = state.distance * 40;
    if (state.stageIndex === 0) {
      // The red barn and its fence posts, sliding past in the farmyard.
      const barnX = 900 - ((offset * 0.5) % 1600);
      context.fillStyle = '#a63d2f';
      context.fillRect(barnX, 380, 220, 232);
      context.fillStyle = '#7e2d22';
      context.beginPath();
      context.moveTo(barnX - 16, 384);
      context.lineTo(barnX + 110, 300);
      context.lineTo(barnX + 236, 384);
      context.closePath();
      context.fill();
      context.fillStyle = '#5b2d20';
      context.fillRect(barnX + 82, 470, 56, 142);
      context.fillStyle = '#fff3d6';
      context.fillRect(barnX + 30, 420, 40, 40);
      context.fillRect(barnX + 150, 420, 40, 40);
      context.fillStyle = '#8a5a2b';
      for (let index = 0; index < 9; index += 1) {
        const fx = ((index * 160 - offset) % 1440 + 1440) % 1440 - 80;
        context.fillRect(fx, 560, 10, 52);
      }
      context.fillRect(0, 576, FIELD.width, 8);
    } else if (state.stageIndex === 1) {
      // Rows of tall corn, near and far, in the cornfield.
      context.fillStyle = '#8a6d1f';
      for (let index = 0; index < 14; index += 1) {
        const cx = ((index * 110 - offset * 0.7) % 1540 + 1540) % 1540 - 130;
        context.fillRect(cx, 430, 8, 182);
        context.beginPath();
        context.ellipse(cx + 4, 420, 26, 40, 0.3, 0, Math.PI * 2);
        context.fill();
      }
    } else {
      // The kitchen: a window, hanging pans and a checkered floor.
      context.fillStyle = '#e8d9b8';
      context.fillRect(0, 0, FIELD.width, 240);
      context.fillStyle = '#bcd8e8';
      context.fillRect(120, 60, 200, 140);
      context.fillStyle = '#8a5a3b';
      context.fillRect(112, 52, 216, 12);
      context.fillRect(112, 200, 216, 12);
      context.fillRect(112, 52, 12, 160);
      context.fillRect(316, 52, 12, 160);
      context.fillStyle = '#3d3d3d';
      for (let index = 0; index < 4; index += 1) {
        const px = 480 + index * 150;
        context.beginPath();
        context.arc(px, 130, 34, 0, Math.PI * 2);
        context.fill();
        context.fillRect(px - 4, 92, 8, 12);
      }
      // A framed pumpkin picture and a wall clock on the kitchen wall.
      context.fillStyle = '#8a5a2b';
      context.fillRect(880, 300, 140, 110);
      context.fillStyle = '#f7e8c8';
      context.fillRect(890, 310, 120, 90);
      context.fillStyle = '#e07856';
      context.beginPath();
      context.arc(950, 360, 26, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#7fae4e';
      context.fillRect(946, 328, 8, 12);
      context.fillStyle = '#fff3d6';
      context.beginPath();
      context.arc(80, 320, 34, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = '#2b1a0c';
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(80, 320);
      context.lineTo(80, 296);
      context.moveTo(80, 320);
      context.lineTo(96, 328);
      context.stroke();
      for (let x = 0; x < FIELD.width; x += 64) {
        for (let y = GROUND_TOP; y < FIELD.height; y += 32) {
          if (((x + y) / 32) % 2 === 0) {
            context.fillStyle = 'rgba(255, 255, 255, 0.16)';
            context.fillRect(x, y, 32, 32);
          }
        }
      }
    }
    // The ground band, tinted per stage.
    context.fillStyle = stage.ground;
    context.fillRect(0, GROUND_TOP, FIELD.width, FIELD.height - GROUND_TOP);
    context.fillStyle = stage.grass;
    context.fillRect(0, GROUND_TOP, FIELD.width, 10);
    context.fillStyle = 'rgba(0, 0, 0, 0.12)';
    for (let index = 0; index < 10; index += 1) {
      const gx = ((index * 173 - offset) % 1400 + 1400) % 1400 - 60;
      context.beginPath();
      context.ellipse(gx, GROUND_TOP + 52, 46, 7, 0, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawHideZone(zone) {
    if (zone.kind === 'haystack') {
      context.fillStyle = '#d9a441';
      context.beginPath();
      context.moveTo(zone.x, GROUND_TOP);
      context.quadraticCurveTo(zone.x + zone.width / 2, GROUND_TOP - 130, zone.x + zone.width, GROUND_TOP);
      context.closePath();
      context.fill();
      context.strokeStyle = '#b57f22';
      context.lineWidth = 3;
      for (let index = 0; index < 5; index += 1) {
        const hx = zone.x + 24 + index * 42;
        context.beginPath();
        context.moveTo(hx, GROUND_TOP - 18);
        context.quadraticCurveTo(hx + 8, GROUND_TOP - 70, hx + 2, GROUND_TOP - 104);
        context.stroke();
      }
      text('HIDE', zone.x + zone.width / 2, GROUND_TOP - 142, 20, '#fff3d6', 'center', '700');
    } else if (zone.kind === 'corn') {
      for (let index = 0; index < 7; index += 1) {
        const cx = zone.x + 16 + index * 32;
        context.fillStyle = index % 2 === 0 ? '#7fae4e' : '#93c25e';
        context.fillRect(cx, GROUND_TOP - 190, 10, 190);
        context.beginPath();
        context.ellipse(cx + 5, GROUND_TOP - 196, 22, 44, 0.25, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = PALETTE.corn;
        context.beginPath();
        context.ellipse(cx + 14, GROUND_TOP - 120, 10, 26, 0.3, 0, Math.PI * 2);
        context.fill();
      }
      text('HIDE', zone.x + zone.width / 2, GROUND_TOP - 208, 20, '#fff3d6', 'center', '700');
    } else {
      context.fillStyle = '#a8763e';
      context.fillRect(zone.x + 20, GROUND_TOP - 96, 90, 96);
      context.fillRect(zone.x + 120, GROUND_TOP - 60, 80, 60);
      context.strokeStyle = '#7a5326';
      context.lineWidth = 4;
      context.strokeRect(zone.x + 20, GROUND_TOP - 96, 90, 96);
      context.strokeRect(zone.x + 120, GROUND_TOP - 60, 80, 60);
      text('HIDE', zone.x + zone.width / 2, GROUND_TOP - 112, 20, '#fff3d6', 'center', '700');
    }
  }

  function drawObstacle(item) {
    const top = item.y;
    if (item.kind === 'fence') {
      // A hazard fence, darker than the scenery fence and flagged red, so it
      // reads as something to jump at a glance.
      context.fillStyle = 'rgba(0, 0, 0, 0.18)';
      context.beginPath();
      context.ellipse(item.x + item.width / 2, GROUND_TOP + 2, item.width, 7, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#5b3a1a';
      context.fillRect(item.x, top, 8, item.height);
      context.fillRect(item.x + item.width - 8, top, 8, item.height);
      context.fillRect(item.x - 6, top + 12, item.width + 12, 9);
      context.fillRect(item.x - 6, top + 40, item.width + 12, 9);
      context.strokeStyle = '#5b3a1a';
      context.lineWidth = 6;
      context.beginPath();
      context.moveTo(item.x + 4, top + 10);
      context.lineTo(item.x + item.width - 4, top + item.height - 4);
      context.stroke();
      context.fillStyle = '#e5484d';
      context.beginPath();
      context.moveTo(item.x + item.width / 2 - 4, top - 22);
      context.lineTo(item.x + item.width / 2 + 14, top - 16);
      context.lineTo(item.x + item.width / 2 - 4, top - 10);
      context.closePath();
      context.fill();
      context.fillRect(item.x + item.width / 2 - 5, top - 24, 2, 26);
    } else if (item.kind === 'bale') {
      context.fillStyle = '#d9a441';
      context.beginPath();
      context.arc(item.x + item.width / 2, top + item.height / 2, item.width / 2, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = '#b57f22';
      context.lineWidth = 4;
      context.beginPath();
      context.arc(item.x + item.width / 2, top + item.height / 2, item.width / 2 - 12, 0, Math.PI * 2);
      context.stroke();
      context.beginPath();
      context.arc(item.x + item.width / 2, top + item.height / 2, item.width / 2 - 24, 0, Math.PI * 2);
      context.stroke();
    } else if (item.kind === 'branch') {
      context.fillStyle = '#6e4a22';
      context.fillRect(item.x, top, item.width, 12);
      context.fillStyle = '#7fae4e';
      for (let index = 0; index < 4; index += 1) {
        context.beginPath();
        context.ellipse(item.x + 12 + index * 22, top - 6, 16, 10, 0, 0, Math.PI * 2);
        context.fill();
      }
      text('DUCK!', item.x + item.width / 2, top - 22, 18, '#fff3d6', 'center', '700');
    } else if (item.kind === 'scarecrow') {
      context.fillStyle = '#6e4a22';
      context.fillRect(item.x + item.width / 2 - 4, top + 30, 8, item.height - 30);
      context.fillStyle = '#4a6fa5';
      context.fillRect(item.x + 2, top + 44, item.width - 4, 26);
      context.fillStyle = '#e8b98a';
      context.beginPath();
      context.arc(item.x + item.width / 2, top + 18, 16, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#5b4636';
      context.fillRect(item.x - 2, top - 2, item.width + 4, 10);
      context.fillRect(item.x + 8, top - 16, item.width - 16, 16);
    } else if (item.kind === 'knife') {
      context.save();
      context.translate(item.x + item.width / 2, top + item.height / 2);
      context.rotate(-0.12);
      context.fillStyle = PALETTE.knifeBlade;
      context.beginPath();
      context.moveTo(-44, -8);
      context.lineTo(18, -8);
      context.lineTo(44, 0);
      context.lineTo(18, 8);
      context.lineTo(-44, 8);
      context.closePath();
      context.fill();
      context.fillStyle = PALETTE.knifeHandle;
      roundRect(context, -48, -9, 12, 18, 4);
      context.fill();
      context.restore();
      text('DUCK!', item.x + item.width / 2, top - 16, 18, '#fff3d6', 'center', '700');
    } else if (item.kind === 'oven') {
      context.fillStyle = '#3d3d3d';
      roundRect(context, item.x, top, item.width, item.height, 8);
      context.fill();
      context.fillStyle = '#ff7a2f';
      roundRect(context, item.x + 12, top + 34, item.width - 24, 52, 6);
      context.fill();
      context.fillStyle = '#ffd94d';
      context.beginPath();
      context.moveTo(item.x + 26, top + 80);
      context.quadraticCurveTo(item.x + 34, top + 44, item.x + 48, top + 80);
      context.quadraticCurveTo(item.x + 62, top + 44, item.x + 70, top + 80);
      context.closePath();
      context.fill();
      context.fillStyle = '#d7dce4';
      context.beginPath();
      context.arc(item.x + 22, top + 16, 6, 0, Math.PI * 2);
      context.arc(item.x + 48, top + 16, 6, 0, Math.PI * 2);
      context.arc(item.x + 74, top + 16, 6, 0, Math.PI * 2);
      context.fill();
    } else if (item.kind === 'pot') {
      context.fillStyle = '#4a4a4a';
      roundRect(context, item.x + 6, top + 26, item.width - 12, 32, 6);
      context.fill();
      context.fillStyle = '#666';
      roundRect(context, item.x + 14, top, item.width - 28, 30, 6);
      context.fill();
      context.fillStyle = '#888';
      context.fillRect(item.x + 2, top + 22, item.width - 4, 6);
    } else if (item.kind === 'pin') {
      context.fillStyle = '#c9a06a';
      roundRect(context, item.x, top, item.width, item.height, 13);
      context.fill();
      context.fillStyle = '#a8763e';
      context.beginPath();
      context.arc(item.x + 8, top + item.height / 2, 7, 0, Math.PI * 2);
      context.arc(item.x + item.width - 8, top + item.height / 2, 7, 0, Math.PI * 2);
      context.fill();
    } else if (item.kind === 'puddle') {
      context.fillStyle = 'rgba(90, 120, 160, 0.75)';
      context.beginPath();
      context.ellipse(item.x + item.width / 2, GROUND_TOP - 4, item.width / 2, 9, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = 'rgba(255, 255, 255, 0.5)';
      context.beginPath();
      context.ellipse(item.x + item.width / 2 - 20, GROUND_TOP - 6, 22, 3, 0, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawPickup(item) {
    if (item.kind === 'corn') {
      context.fillStyle = PALETTE.cornHusk;
      context.beginPath();
      context.moveTo(item.x, item.y + 10);
      context.lineTo(item.x - 8, item.y + item.height);
      context.lineTo(item.x + 8, item.y + item.height);
      context.closePath();
      context.fill();
      context.fillStyle = PALETTE.corn;
      context.beginPath();
      context.ellipse(item.x + item.width / 2, item.y + 12, 11, 15, 0, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = '#d9a441';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(item.x + 6, item.y + 4);
      context.lineTo(item.x + 6, item.y + 20);
      context.moveTo(item.x + 13, item.y + 4);
      context.lineTo(item.x + 13, item.y + 20);
      context.moveTo(item.x + 20, item.y + 4);
      context.lineTo(item.x + 20, item.y + 20);
      context.stroke();
    } else if (item.kind === 'feather') {
      // A golden quill, bigger than a corn cob and brightly outlined, so it
      // reads as the rare pickup it is.
      context.strokeStyle = '#c96f2e';
      context.lineWidth = 3;
      context.fillStyle = PALETTE.feather;
      context.beginPath();
      context.ellipse(item.x + 15, item.y + 16, 11, 20, 0.5, 0, Math.PI * 2);
      context.fill();
      context.stroke();
      context.strokeStyle = '#8a5230';
      context.lineWidth = 2.5;
      context.beginPath();
      context.moveTo(item.x + 15, item.y + 1);
      context.lineTo(item.x + 15, item.y + 35);
      context.stroke();
      context.fillStyle = '#fff3d6';
      context.beginPath();
      context.arc(item.x + 20, item.y + 10, 3, 0, Math.PI * 2);
      context.fill();
    } else {
      context.fillStyle = PALETTE.heart;
      context.beginPath();
      context.moveTo(item.x + 14, item.y + 26);
      context.bezierCurveTo(item.x - 2, item.y + 12, item.x + 4, item.y - 2, item.x + 14, item.y + 8);
      context.bezierCurveTo(item.x + 24, item.y - 2, item.x + 30, item.y + 12, item.x + 14, item.y + 26);
      context.fill();
    }
  }

  /** The turkey: a fanned tail, a round body, a head with a wattle, legs that run. */
  function drawTurkey(turkey, hidden) {
    if (hidden) {
      // Hidden in the hay or the corn: only the tail feathers poke out.
      context.save();
      context.translate(turkey.x + turkey.width / 2, GROUND_TOP - 8);
      for (let index = 0; index < 5; index += 1) {
        context.fillStyle = PALETTE.tail[index];
        context.beginPath();
        context.ellipse(-36 + index * 18, -26 - Math.abs(index - 2) * -6, 10, 26, (index - 2) * 0.22, 0, Math.PI * 2);
        context.fill();
      }
      context.restore();
      return;
    }
    if (turkey.invulnerable > 0 && Math.floor(turkey.invulnerable * 12) % 2 === 0) return;
    const cx = turkey.x + turkey.width / 2;
    const feet = turkey.y + TURKEY.height;
    const ducking = turkey.ducking;
    const phase = turkey.runPhase;
    const legSwing = turkey.onGround ? Math.sin(phase) * 12 : 6;
    context.save();
    // Legs.
    context.strokeStyle = PALETTE.leg;
    context.lineWidth = 5;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(cx - 10, feet - 8);
    context.lineTo(cx - 10 + legSwing, feet);
    context.moveTo(cx + 10, feet - 8);
    context.lineTo(cx + 10 - legSwing, feet);
    context.stroke();
    // Tail fan, swaying with the run.
    const sway = Math.sin(phase * 0.5) * 0.06;
    for (let index = 0; index < 5; index += 1) {
      context.fillStyle = PALETTE.tail[index];
      context.save();
      context.translate(cx - 18, feet - 26);
      context.rotate(-0.9 + index * 0.45 + sway);
      context.beginPath();
      context.ellipse(0, -26, 11, 28, 0, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
    // Body, squashed while ducking.
    context.fillStyle = PALETTE.turkeyBody;
    context.beginPath();
    if (ducking) context.ellipse(cx + 6, feet - 16, 34, 16, 0, 0, Math.PI * 2);
    else context.ellipse(cx, feet - 26, 30, 26, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.turkeyLight;
    context.beginPath();
    context.ellipse(cx + 8, feet - 22, 16, 14, 0, 0, Math.PI * 2);
    context.fill();
    // Wing, flapping when airborne.
    const flap = turkey.onGround ? Math.sin(phase) * 4 : -14;
    context.fillStyle = PALETTE.turkeyDark;
    context.beginPath();
    context.ellipse(cx - 4, feet - 26 + flap * 0.4, 16, 10, -0.4 + flap * 0.02, 0, Math.PI * 2);
    context.fill();
    // Head, beak and wattle.
    const headX = ducking ? cx + 30 : cx + 18;
    const headY = ducking ? feet - 30 : feet - 56;
    context.fillStyle = PALETTE.head;
    context.beginPath();
    context.arc(headX, headY, 13, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.beak;
    context.beginPath();
    context.moveTo(headX + 10, headY - 2);
    context.lineTo(headX + 24, headY + 3);
    context.lineTo(headX + 10, headY + 7);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.wattle;
    context.beginPath();
    context.ellipse(headX + 8, headY + 11, 4, 7, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#2b1a0c';
    context.beginPath();
    context.arc(headX + 4, headY - 3, 2.5, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  /** The farmer: hat, overalls and a pitchfork, running in from the left. */
  function drawFarmer(state) {
    const x = state.farmerX;
    if (x < -160 || x > FIELD.width + 40) return;
    const feet = GROUND_TOP;
    const phase = state.elapsed * 9;
    const swing = Math.sin(phase) * 14;
    context.save();
    context.strokeStyle = '#2b1a0c';
    context.lineWidth = 6;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(x + 28, feet - 52);
    context.lineTo(x + 28 + swing, feet);
    context.moveTo(x + 48, feet - 52);
    context.lineTo(x + 48 - swing, feet);
    context.stroke();
    // Overalls and shirt.
    context.fillStyle = PALETTE.farmerOveralls;
    context.fillRect(x + 22, feet - 96, 34, 48);
    context.fillStyle = PALETTE.farmerShirt;
    context.fillRect(x + 18, feet - 128, 42, 36);
    // Arms reaching forward, one holding the pitchfork.
    context.strokeStyle = PALETTE.farmerShirt;
    context.lineWidth = 9;
    context.beginPath();
    context.moveTo(x + 52, feet - 118);
    context.lineTo(x + 78, feet - 96);
    context.stroke();
    context.strokeStyle = '#8a6d3b';
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(x + 78, feet - 150);
    context.lineTo(x + 78, feet - 60);
    context.stroke();
    context.strokeStyle = '#d7dce4';
    context.lineWidth = 4;
    for (let index = -1; index <= 1; index += 1) {
      context.beginPath();
      context.moveTo(x + 78 + index * 9, feet - 150);
      context.lineTo(x + 78 + index * 9, feet - 172);
      context.stroke();
    }
    // Head and hat, eyes fixed on the turkey.
    context.fillStyle = PALETTE.farmerSkin;
    context.beginPath();
    context.arc(x + 40, feet - 146, 17, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.farmerHat;
    context.beginPath();
    context.ellipse(x + 40, feet - 158, 28, 7, 0, 0, Math.PI * 2);
    context.fill();
    context.fillRect(x + 24, feet - 176, 32, 20);
    context.fillStyle = '#2b1a0c';
    context.beginPath();
    context.arc(x + 46, feet - 148, 2.5, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#2b1a0c';
    context.lineWidth = 2.5;
    context.beginPath();
    context.moveTo(x + 42, feet - 136);
    context.lineTo(x + 52, feet - 136);
    context.stroke();
    context.restore();
  }

  function drawParticles(state) {
    for (const particle of state.particles) {
      if (!particle.active) continue;
      context.globalAlpha = Math.max(0, particle.life);
      context.fillStyle = particle.color;
      context.beginPath();
      context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawHearts(state) {
    for (let index = 0; index < LIVES; index += 1) {
      const x = 1180 - index * 34;
      const y = 34;
      context.fillStyle = index < state.lives ? PALETTE.heart : 'rgba(255,255,255,0.3)';
      context.beginPath();
      context.moveTo(x, y + 10);
      context.bezierCurveTo(x - 12, y, x - 6, y - 10, x, y - 3);
      context.bezierCurveTo(x + 6, y - 10, x + 12, y, x, y + 10);
      context.fill();
    }
  }

  function drawHud(state, extras) {
    context.fillStyle = PALETTE.hudPanel;
    roundRect(context, 16, 12, 560, 54, 12);
    context.fill();
    text(`SCORE ${Math.floor(state.score)}`, 32, 48, 26, PALETTE.hudText, 'left', '700');
    text(`${Math.floor(state.distance)} m`, 250, 48, 26, PALETTE.hudText, 'left', '700');
    const stage = STAGES[state.stageIndex] ?? STAGES[STAGES.length - 1];
    text(stage.short, 430, 48, 20, PALETTE.hudAccent, 'left', '700');
    drawHearts(state);
    // The farmer gap bar: how close the farmer is behind the turkey.
    context.fillStyle = PALETTE.hudPanel;
    roundRect(context, 16, 76, 420, 30, 10);
    context.fill();
    text('FARMER', 28, 97, 15, PALETTE.hudText, 'left', '700');
    const gapRatio = Math.max(0, Math.min(1, state.farmerGap / 60));
    context.fillStyle = state.spotted ? PALETTE.danger : PALETTE.hudAccent;
    roundRect(context, 100, 83, 196 * gapRatio, 16, 8);
    context.fill();
    text(`CORN ${state.corn}`, 316, 97, 15, PALETTE.hudText, 'left', '700');
    if (state.spotted) {
      const flash = Math.floor(state.elapsed * 6) % 2 === 0;
      if (flash) {
        context.fillStyle = 'rgba(229, 72, 77, 0.22)';
        context.fillRect(0, 0, FIELD.width, FIELD.height);
        text('SPOTTED! RUN!', FIELD.width / 2, 150, 44, PALETTE.danger, 'center', '800');
      }
    }
    if (extras.banner) {
      context.font = `700 26px ${FONT}`;
      const width = context.measureText(extras.banner).width + 60;
      context.fillStyle = PALETTE.hudPanel;
      roundRect(context, (FIELD.width - width) / 2, 180, width, 52, 12);
      context.fill();
      text(extras.banner, FIELD.width / 2, 216, 26, PALETTE.hudText, 'center', '700');
    }
    if (extras.muted) text('MUTED (M)', FIELD.width - 24, FIELD.height - 20, 16, '#fff3d6', 'right');
  }

  function drawTitle(state, best) {
    sky(state);
    scenery(state);
    for (const zone of state.hides) if (zone.active) drawHideZone(zone);
    for (const item of state.pickups) if (item.active) drawPickup(item);
    drawTurkey(state.turkey, false);
    drawParticles(state);
    context.fillStyle = 'rgba(43, 26, 12, 0.45)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    roundRect(context, 290, 84, 700, 420, 18);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 4;
    roundRect(context, 290, 84, 700, 420, 18);
    context.stroke();
    text('GOBBLE RUN', 640, 168, 72, '#8a3b12', 'center', '800');
    text('The Great Turkey Escape', 640, 212, 30, PALETTE.text, 'center', '600');
    text('Thanksgiving is coming. The farmer is coming faster.', 640, 252, 21, PALETTE.muted, 'center');
    text('Outrun him through the farmyard, the cornfield', 640, 288, 21, PALETTE.text, 'center');
    text('and the kitchen — and slip out the back door to freedom.', 640, 316, 21, PALETTE.text, 'center');
    text('SPACE / CLICK — jump      ↓ / S — duck & hide      P — pause      M — mute', 640, 372, 19, PALETTE.text, 'center', '600');
    text('Jump fences and ovens. Duck under knives. Hide in hay and tall corn.', 640, 404, 19, PALETTE.muted, 'center');
    text('Corn feeds you and slows the farmer. Three stumbles and you are dinner.', 640, 432, 19, PALETTE.muted, 'center');
    text('PRESS SPACE OR CLICK TO START', 640, 482, 26, '#8a3b12', 'center', '800');
    if (best > 0) text(`Best escape: ${Math.floor(best)} points`, 640, 516, 18, PALETTE.muted, 'center');
  }

  function drawPaused() {
    context.fillStyle = 'rgba(43, 26, 12, 0.55)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    text('PAUSED', FIELD.width / 2, 330, 64, '#fff3d6', 'center', '800');
    text('Press P or click to keep running', FIELD.width / 2, 380, 24, '#fff3d6', 'center');
  }

  function drawOver(state, best) {
    context.fillStyle = state.escaped ? 'rgba(30, 80, 30, 0.5)' : 'rgba(90, 20, 16, 0.55)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    roundRect(context, 340, 150, 600, 380, 18);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 4;
    roundRect(context, 340, 150, 600, 380, 18);
    context.stroke();
    if (state.escaped) {
      text('ESCAPED!', 640, 240, 68, '#2f7a2f', 'center', '800');
      text('You slipped out the back door and into the woods.', 640, 284, 22, PALETTE.text, 'center');
      text('No turkey dinner this Thanksgiving.', 640, 314, 22, PALETTE.text, 'center');
    } else {
      text('CAUGHT!', 640, 240, 68, '#a63d2f', 'center', '800');
      text('The farmer got you — dinner is served.', 640, 284, 22, PALETTE.text, 'center');
      text('The woods were so close. Run again?', 640, 314, 22, PALETTE.text, 'center');
    }
    text(`Score ${Math.floor(state.score)}    Distance ${Math.floor(state.distance)} m`, 640, 372, 24, PALETTE.text, 'center', '700');
    text(`Corn ${state.corn}    Golden feathers ${state.feathers}`, 640, 408, 20, PALETTE.muted, 'center');
    text(`Best ${Math.floor(Math.max(best, state.score))} points`, 640, 440, 20, PALETTE.muted, 'center');
    text('PRESS SPACE OR CLICK TO RUN AGAIN', 640, 494, 24, '#8a3b12', 'center', '800');
  }

  function draw(state, screen, best, extras = {}) {
    resize();
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = '#2b1a0c';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    if (screen === SCREEN_TITLE) {
      drawTitle(state, best);
      return;
    }
    sky(state);
    scenery(state);
    for (const zone of state.hides) if (zone.active) drawHideZone(zone);
    for (const item of state.obstacles) if (item.active) drawObstacle(item);
    for (const item of state.pickups) if (item.active) drawPickup(item);
    drawFarmer(state);
    drawTurkey(state.turkey, state.turkey.hiding);
    drawParticles(state);
    drawHud(state, extras);
    if (screen === SCREEN_PAUSED) drawPaused();
    if (screen === SCREEN_OVER) drawOver(state, best);
  }

  return { draw, resize };
}
