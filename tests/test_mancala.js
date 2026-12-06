'use strict';
/* Rule tests for mancala.js — run: node tests/test_mancala.js */
const assert = require('assert');
const M = require('../mancala.js');

let passed = 0;
function check(name, fn) { fn(); passed++; console.log('ok -', name); }

check('initial board: 4 seeds x12 pits, empty stores, total 48', () => {
  const b = M.initialBoard();
  assert.strictEqual(b.length, 14);
  assert.strictEqual(b.reduce((a, c) => a + c, 0), 48);
  assert.strictEqual(b[6], 0); assert.strictEqual(b[13], 0);
});

check('distribution: sowing skips opponent store (and capture applies)', () => {
  // Player 1 pit 12 has 8 seeds: sows to 13(store),0,1,2,3,4,5, then 6 is
  // player 0's store = opponent store, so it is skipped and the 8th seed
  // lands on 7. Pit 7 was an own empty pit, so the seed there and the seed
  // just sown into the opposite pit 5 are captured into store 13.
  // Pit 8 keeps 3 seeds so player 1's side is not emptied (no game-end sweep).
  const b = [0,0,0,0,0,0,0, 0,3,0,0,0,8,0];
  const r = M.applyMove(b, 1, 12);
  assert.strictEqual(r.gameOver, false);
  assert.strictEqual(r.board[6], 0, 'opponent store must be skipped');
  assert.strictEqual(r.board[0], 1);
  assert.strictEqual(r.captured, 2);
  assert.strictEqual(r.board[13], 3, '1 sown into store + 2 captured');
  assert.strictEqual(r.board[7], 0); assert.strictEqual(r.board[5], 0);
  assert.strictEqual(r.board.reduce((a, c) => a + c, 0), 11);
});

check('extra turn: last seed in own store grants another move', () => {
  const b = M.initialBoard();
  const r = M.applyMove(b, 0, 2); // 4 seeds: 3,4,5,6(store)
  assert.strictEqual(r.lastIndex, 6);
  assert.strictEqual(r.extraTurn, true);
  assert.strictEqual(r.nextPlayer, 0);
  assert.strictEqual(r.board[6], 1);
});

check('no extra turn: turn passes to opponent', () => {
  const b = M.initialBoard();
  const r = M.applyMove(b, 0, 0); // lands on 4
  assert.strictEqual(r.extraTurn, false);
  assert.strictEqual(r.nextPlayer, 1);
});

check('capture: last seed in own empty pit captures opposite pit', () => {
  // Player 0 pit 0 has 1 seed -> lands on empty pit 1; opposite pit 11 has 5.
  const b = [1,0,0,0,0,0,0, 0,0,0,0,5,0,0];
  const r = M.applyMove(b, 0, 0);
  assert.strictEqual(r.captured, 6);
  assert.strictEqual(r.board[6], 6);
  assert.strictEqual(r.board[1], 0);
  assert.strictEqual(r.board[11], 0);
});

check('no capture when opposite pit is empty', () => {
  // Pit 7 keeps player 1's side non-empty so the game does not end here.
  const b = [1,0,0,0,0,0,0, 2,0,0,0,0,0,3];
  const r = M.applyMove(b, 0, 0);
  assert.strictEqual(r.gameOver, false);
  assert.strictEqual(r.captured, 0);
  assert.strictEqual(r.board[6], 0);
  assert.strictEqual(r.board[1], 1);
});

check('game end: one side empty -> remaining seeds swept, winner decided', () => {
  // Player 0 plays last seed from pit 5 into store; side 0 becomes empty.
  const b = [0,0,0,0,0,1,20, 3,0,0,0,0,0,10];
  const r = M.applyMove(b, 0, 5);
  assert.strictEqual(r.gameOver, true);
  assert.strictEqual(r.board[6], 21);
  assert.strictEqual(r.board[13], 13, 'remaining 3 seeds go to player 1 store');
  assert.strictEqual(r.board[7], 0);
  assert.strictEqual(r.winner, 0);
  assert.strictEqual(r.board.reduce((a, c) => a + c, 0), 34);
});

check('illegal moves throw', () => {
  const b = M.initialBoard();
  assert.throws(() => M.applyMove(b, 0, 7));
  const e = [0,4,4,4,4,4,0, 4,4,4,4,4,4,0];
  assert.throws(() => M.applyMove(e, 0, 0));
});

check('full random game terminates with total 48 preserved', () => {
  let b = M.initialBoard(), player = 0, turns = 0, over = false, winner = null;
  let seed = 42;
  const rng = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  while (!over && turns < 1000) {
    const moves = M.legalMoves(b, player);
    assert.ok(moves.length > 0);
    const pit = moves[Math.floor(rng() * moves.length)];
    const r = M.applyMove(b, player, pit);
    b = r.board; player = r.nextPlayer; over = r.gameOver; winner = r.winner; turns++;
    assert.strictEqual(b.reduce((a, c) => a + c, 0), 48);
  }
  assert.ok(over, 'game must finish within 1000 turns');
  assert.ok(winner === 0 || winner === 1 || winner === 'draw');
});

check('cpu: all levels return a legal move', () => {
  const b = M.initialBoard();
  for (const level of ['weak', 'normal', 'strong']) {
    const pit = M.chooseCpuMove(b, 1, level);
    assert.ok(M.legalMoves(b, 1).includes(pit), level);
  }
});

check('cpu strong prefers the extra-turn move on the initial board', () => {
  const b = M.initialBoard();
  const pit = M.chooseCpuMove(b, 0, 'strong');
  // Pit 2 lands exactly in the store (extra turn); strong search must value it.
  assert.strictEqual(pit, 2);
});

console.log(`\nAll ${passed} tests passed.`);
