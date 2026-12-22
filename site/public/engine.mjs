// Masks and register assignments inside directionTests$ in programs/main.s.
export const directions = { Up: 4, Right: 8, Down: 16, Left: 32 };
export const columns = 32;
export const rows = 24;
export const pixelSize = 32;

export const instructions = Object.entries(directions).flatMap(([name, mask]) => {
  const register = name === 'Up' || name === 'Down' ? 'r0' : 'r1';
  const delta = name === 'Up' || name === 'Left' ? -1 : 1;
  const op = delta === 1 ? 'addne' : 'subne';
  return [
    { code: `tst r3,#${mask}`, name, mask },
    { code: `${op} ${register},${register},#1`, name, register, delta },
  ];
});

// Model only the registers and flag read by these eight instructions.
export function step(regs, instruction) {
  const { mask, register, delta } = instruction;
  if (mask) regs.z = Number((regs.r3 & mask) === 0);
  else if (!regs.z) regs[register] = (regs[register] + delta) >>> 0;
}

export function registers({ x, y }, direction) {
  return { r0: y * pixelSize, r1: x * pixelSize, r3: direction, z: null };
}

export function freshGame() {
  const body = [];
  for (let x = 18; x > 10; x--) body.push({ x, y: 10 });
  for (let y = 10; y < 16; y++) body.push({ x: 10, y });
  for (let x = 9; x >= 5; x--) body.push({ x, y: 15 });
  return { body, direction: directions.Right, turns: [], food: { x: 24, y: 10 }, score: 0, state: 'ready' };
}

export function turn(game, direction) {
  const previous = game.turns.at(-1) ?? game.direction;
  if (game.turns.length >= 2 || direction === previous || direction * 4 === previous || previous * 4 === direction) return;
  game.turns.push(direction);
}

function occupied(body, x, y) {
  return body.some(part => part.x === x && part.y === y);
}

function placeFood(body) {
  const empty = [];
  for (let y = 1; y < rows - 1; y++) {
    for (let x = 1; x < columns - 1; x++) {
      if (!occupied(body, x, y)) empty.push({ x, y });
    }
  }
  return empty[Math.floor(Math.random() * empty.length)];
}

export function tick(game) {
  if (game.state !== 'playing') return;
  game.direction = game.turns.shift() ?? game.direction;
  const regs = registers(game.body[0], game.direction);
  for (let i = 0; i < pixelSize; i++) {
    for (const instruction of instructions) step(regs, instruction);
  }
  const x = regs.r1 / pixelSize;
  const y = regs.r0 / pixelSize;
  if (x <= 0 || y <= 0 || x >= columns - 1 || y >= rows - 1 || occupied(game.body, x, y)) {
    game.state = 'over';
    return;
  }
  game.body.unshift({ x, y });
  if (x === game.food.x && y === game.food.y) {
    game.score++;
    game.food = placeFood(game.body);
    if (!game.food) game.state = 'won';
  } else {
    game.body.pop();
  }
}
