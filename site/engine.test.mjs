import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { directions, freshGame, instructions, registers, step, turn, tick } from './public/engine.mjs';

test('trace matches directionTests$ before the return instruction in main.s', () => {
  const source = readFileSync(new URL('../programs/main.s', import.meta.url), 'utf8');
  const block = source.split('directionTests$:')[1].split('pop {r15}')[0];
  const lines = block.replace(/\/\*[^]*?\*\//g, '').trim().split(/\n\s*/);
  assert.deepEqual(instructions.map(op => op.code), lines);
});

for (const [name, x, y] of [['Up', 512, 383], ['Right', 513, 384], ['Down', 512, 385], ['Left', 511, 384]]) {
  test(`move one pixel ${name}`, () => {
    const r = registers({ x: 16, y: 12 }, directions[name]);
    for (const op of instructions) step(r, op);
    assert.equal(r.r0, y);
    assert.equal(r.r1, x);
    assert.equal(r.z, Number(name !== 'Left'));
  });
}

test('ignore reversals, buffer two turns, stop on contact with the body', () => {
  const game = freshGame();
  game.state = 'playing';
  turn(game, directions.Left);
  turn(game, directions.Up);
  turn(game, directions.Down);
  turn(game, directions.Left);
  turn(game, directions.Up);
  assert.deepEqual(game.turns, [directions.Up, directions.Left]);
  tick(game);
  tick(game);
  assert.deepEqual(game.body[0], { x: 17, y: 9 });
  turn(game, directions.Down);
  tick(game);
  assert.equal(game.state, 'over');
});

test('eating grows the snake, pause freezes it, hitting a wall ends the game', () => {
  const game = freshGame();
  const length = game.body.length;
  game.state = 'playing';
  for (let i = 0; i < 6; i++) tick(game);
  assert.equal(game.score, 1);
  assert.equal(game.body.length, length + 1);
  assert(!game.body.some(cell => cell.x === game.food.x && cell.y === game.food.y));
  game.state = 'paused';
  tick(game);
  assert.deepEqual(game.body[0], { x: 24, y: 10 });
  game.state = 'playing';
  for (let i = 0; i < 7; i++) tick(game);
  assert.equal(game.state, 'over');
});
