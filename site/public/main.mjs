import { directions, freshGame, instructions, registers, step, tick, turn, columns, rows } from './engine.mjs';

const $ = id => document.getElementById(id);
const board = document.querySelector('canvas');
const ctx = board.getContext('2d');
const palettes = [
  ['#101b19', '#243730', '#c6ff59', '#ff7960'],
  ['#141639', '#252957', '#76efff', '#ff9bcb'],
  ['#201428', '#412b45', '#ff96d9', '#ffe061'],
  ['#191618', '#342d27', '#ffe16f', '#ff8777'],
  ['#151617', '#34373a', '#e8eef2', '#a9bad6'],
  ['#171630', '#2c2a58', '#b6a4ff', '#7ef5ba'],
];
let palette = 0;
let game = freshGame();
let high = 0;
let timer;
const speeds = document.querySelectorAll('#speed button');
let delay = Number(document.querySelector('#speed [aria-pressed=true]').value);
try { high = Number(localStorage.getItem('arm-snake-score')) || 0; } catch {}

function paint() {
  if ($('mask').textContent !== String(game.direction)) {
    $('mask').textContent = game.direction;
    for (const button of arrows) {
      button.classList.toggle('heading', directions[button.dataset.turn] === game.direction);
    }
  }
  const [background, wall, snake, fruit] = palettes[palette];
  const rect = (x, y, w, h, colour) => {
    ctx.fillStyle = colour;
    ctx.fillRect(x, y, w, h);
  };
  rect(0, 0, board.width, board.height, background);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const edge = !x || !y || x === columns - 1 || y === rows - 1;
      const inset = edge ? 2 : 14;
      rect(x * 32 + inset, y * 32 + inset, 32 - 2 * inset, 32 - 2 * inset, wall);
    }
  }
  game.body.forEach(({ x, y }, i) => {
    ctx.globalAlpha = 1 - (i / game.body.length) * .42;
    rect(x * 32 + 1, y * 32 + 1, 30, 30, snake);
    if (i === 0) {
      const horizontal = game.direction === directions.Right || game.direction === directions.Left;
      const front = game.direction === directions.Up || game.direction === directions.Left ? 6 : 20;
      for (const eye of [5, 21]) {
        rect(x * 32 + (horizontal ? front : eye), y * 32 + (horizontal ? eye : front), 6, 6, background);
      }
    }
  });
  ctx.globalAlpha = 1;
  if (game.food) {
    const x = game.food.x * 32;
    const y = game.food.y * 32;
    rect(x + 6, y + 7, 20, 22, fruit);
    rect(x + 1, y + 11, 30, 13, fruit);
    rect(x + 16, y + 1, 10, 5, snake);
    rect(x + 7, y + 12, 5, 5, '#fff');
  }
}

function render() {
  const [background, , snake, fruit] = palettes[palette];
  document.documentElement.style.setProperty('--screen', background);
  document.documentElement.style.setProperty('--glow', snake);
  document.documentElement.style.setProperty('--fruit', fruit);
  const [status, action] = {
    ready: ['Ready', 'Start'],
    playing: ['Playing', 'Pause'],
    paused: ['Paused', 'Resume'],
    over: ['Game over', 'Retry'],
    won: ['You win', 'Replay'],
  }[game.state];
  $('status').textContent = status;
  $('power').textContent = action;
  $('notice').hidden = game.state === 'playing' || game.state === 'ready';
  $('notice').textContent = status;
  if (game.score > high) {
    high = game.score;
    try { localStorage.setItem('arm-snake-score', high); } catch {}
  }
  $('score').textContent = String(game.score).padStart(3, '0');
  $('best').textContent = String(high).padStart(3, '0');
  paint();
}

function schedule() {
  clearTimeout(timer);
  if (game.state !== 'playing') return;
  timer = setTimeout(() => {
    const score = game.score;
    tick(game);
    if (game.score !== score || game.state !== 'playing') render();
    else paint();
    schedule();
  }, delay);
}

function toggle() {
  if (game.state === 'over' || game.state === 'won') game = freshGame();
  game.state = game.state === 'playing' ? 'paused' : 'playing';
  render();
  schedule();
}

function steer(name) {
  if (game.state === 'ready') toggle();
  if (game.state === 'playing') turn(game, directions[name]);
}

$('power').addEventListener('click', toggle);
for (const choice of speeds) {
  choice.addEventListener('click', () => {
    if (delay === Number(choice.value)) return;
    for (const button of speeds) button.setAttribute('aria-pressed', button === choice);
    delay = Number(choice.value);
    schedule();
  });
}
$('palette').addEventListener('click', () => {
  palette = (palette + 1) % palettes.length;
  render();
});
const arrows = document.querySelectorAll('[data-turn]');
for (const button of arrows) button.addEventListener('click', () => steer(button.dataset.turn));

const keys = { ArrowUp: 'Up', ArrowLeft: 'Left', ArrowDown: 'Down', ArrowRight: 'Right',
  w: 'Up', a: 'Left', s: 'Down', d: 'Right' };
document.addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.target.closest('input,#trace')) return;
  const direction = keys[event.key] ?? keys[event.key.toLowerCase()];
  if (!direction && event.key !== ' ') return;
  if (event.key === ' ' && event.target.closest('button')) return;
  const { top, bottom } = board.getBoundingClientRect();
  if (bottom < 50 || top > innerHeight - 50) return;
  event.preventDefault();
  if (event.repeat) return;
  if (direction) steer(direction);
  else toggle();
});

let start;
board.addEventListener('pointerdown', event => {
  board.setPointerCapture(event.pointerId);
  start = event;
});
board.addEventListener('pointermove', event => {
  if (!start || event.pointerId !== start.pointerId) return;
  const x = event.clientX - start.clientX;
  const y = event.clientY - start.clientY;
  if (Math.max(Math.abs(x), Math.abs(y)) < 16) return;
  steer(Math.abs(x) > Math.abs(y) ? (x > 0 ? 'Right' : 'Left') : (y > 0 ? 'Down' : 'Up'));
  start = null;
});
board.addEventListener('lostpointercapture', () => { start = null; });
function autopause() { if (game.state === 'playing') toggle(); }
document.addEventListener('focusin', event => {
  if (!event.target.closest('.console')) autopause();
});
window.addEventListener('blur', autopause);
document.addEventListener('visibilitychange', () => { if (document.hidden) autopause(); });
new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) autopause();
}).observe(board);
render();

// The trace owns its own sample so the real-time game never advances a step.
let trace;
let count;
const lines = instructions.map(instruction => {
  const li = document.createElement('li');
  li.textContent = instruction.code;
  $('code').append(li);
  return li;
});

function showRegisters() {
  for (const key of Object.keys(trace)) $(key).textContent = trace[key] ?? '·';
  $('progress').textContent = count + ' / ' + lines.length;
}

function resetTrace() {
  const name = document.querySelector('[name=heading]:checked').value;
  trace = registers({ x: columns / 2, y: rows / 2 }, directions[name]);
  count = 0;
  lines.forEach(line => line.className = '');
  $('step').disabled = false;
  $('explain').textContent = `The direction mask in r3 is ${trace.r3} (${name.toLowerCase()}). Step to test each direction in turn.`;
  showRegisters();
}
function advance() {
  const op = instructions[count];
  const skipped = !op.mask && trace.z === 1;
  if (count) lines[count - 1].classList.remove('current');
  lines[count].className = 'current ' + (skipped ? 'skipped' : 'executed');
  step(trace, op);
  count++;
  let message;
  if (op.mask) {
    message = `Test bit ${Math.log2(op.mask)} for ${op.name.toLowerCase()}. ${trace.r3} AND ${op.mask} gives ${trace.r3 & op.mask}, so Z becomes ${trace.z}.`;
  } else if (skipped) {
    message = 'Skipped. NE means this instruction only runs when Z is zero.';
  } else {
    message = `Z is zero. Move one pixel ${op.name.toLowerCase()} by changing ${op.register} to ${trace[op.register]}.`;
  }
  if (count === instructions.length) {
    $('step').disabled = true;
    message += ` Done at x = ${trace.r1}, y = ${trace.r0}.`;
  }
  $('explain').textContent = message;
  showRegisters();
}
$('step').addEventListener('click', advance);
$('reset').addEventListener('click', resetTrace);
for (const radio of document.querySelectorAll('[name=heading]')) radio.addEventListener('change', resetTrace);
resetTrace();

// Play once on a visible tab. The unfragmented icon is the static fallback.
window.addEventListener("load", () => {
  const icon = document.querySelector('link[rel="icon"]');
  const base = icon.href;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const frames = "abcdcba";
  let next = 0;
  function advance() {
    if (document.hidden || motion.matches || next === frames.length) {
      icon.href = base;
      return;
    }
    icon.href = base + "#" + frames[next++];
    setTimeout(advance, 180);
  }
  if (!document.hidden && !motion.matches) advance();
}, { once: true });
