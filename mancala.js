'use strict';
/*
 * Mancala (Kalah) pure logic. Board layout (array of 14):
 *   indices 0-5 : player 0 pits
 *   index  6    : player 0 store
 *   indices 7-12: player 1 pits
 *   index  13   : player 1 store
 * Sowing proceeds with increasing index (mod 14), skipping the opponent's store.
 * Works in browser (window.Mancala) and Node (module.exports) for tests.
 */
(function (global) {
  function initialBoard() {
    return [4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0];
  }
  function pitStart(player) { return player === 0 ? 0 : 7; }
  function storeIndex(player) { return player === 0 ? 6 : 13; }
  function legalMoves(board, player) {
    var start = pitStart(player), moves = [];
    for (var i = 0; i < 6; i++) if (board[start + i] > 0) moves.push(start + i);
    return moves;
  }
  function sideSum(board, player) {
    var start = pitStart(player), s = 0;
    for (var i = 0; i < 6; i++) s += board[start + i];
    return s;
  }
  function isOwnPit(player, idx) {
    var start = pitStart(player);
    return idx >= start && idx < start + 6;
  }
  // Apply a move. pit must be an absolute index of a non-empty pit of `player`.
  // Returns {board, nextPlayer, extraTurn, captured, lastIndex, gameOver, winner}
  // winner: 0 | 1 | 'draw' | null (null while the game continues)
  function applyMove(board, player, pit) {
    if (!isOwnPit(player, pit)) throw new Error('not own pit: ' + pit);
    if (board[pit] <= 0) throw new Error('empty pit: ' + pit);
    var b = board.slice();
    var oppStore = storeIndex(1 - player);
    var seeds = b[pit];
    b[pit] = 0;
    var idx = pit;
    while (seeds > 0) {
      idx = (idx + 1) % 14;
      if (idx === oppStore) continue;
      b[idx] += 1;
      seeds -= 1;
    }
    var captured = 0;
    var myStore = storeIndex(player);
    // Capture: last seed landed in an own empty pit (now exactly 1) and the
    // opposite pit holds seeds -> both go to the player's store.
    if (isOwnPit(player, idx) && b[idx] === 1) {
      var opp = 12 - idx;
      if (b[opp] > 0) {
        captured = b[opp] + 1;
        b[myStore] += captured;
        b[idx] = 0;
        b[opp] = 0;
      }
    }
    var extraTurn = idx === myStore;
    var gameOver = false, winner = null;
    if (sideSum(b, 0) === 0 || sideSum(b, 1) === 0) {
      // Game end: remaining seeds on each side go to that side's owner store
      // (i.e. the seeds left on the non-empty side go to the opponent of the
      // player whose side became empty).
      for (var p = 0; p < 2; p++) {
        var st = pitStart(p);
        for (var i = 0; i < 6; i++) { b[storeIndex(p)] += b[st + i]; b[st + i] = 0; }
      }
      gameOver = true;
      if (b[6] > b[13]) winner = 0;
      else if (b[13] > b[6]) winner = 1;
      else winner = 'draw';
    }
    return {
      board: b,
      nextPlayer: gameOver ? player : (extraTurn ? player : 1 - player),
      extraTurn: extraTurn,
      captured: captured,
      lastIndex: idx,
      gameOver: gameOver,
      winner: winner
    };
  }
  function evaluate(board, player) {
    var opp = 1 - player;
    var score = (board[storeIndex(player)] - board[storeIndex(opp)]) * 10;
    score += (sideSum(board, player) - sideSum(board, opp));
    // Seeds close to the own store are slightly more valuable.
    var start = pitStart(player);
    for (var i = 0; i < 6; i++) score += board[start + i] * (i / 10);
    return score;
  }
  function minimax(board, player, rootPlayer, depth, alpha, beta) {
    // Terminal check without mutating: a side is empty.
    if (sideSum(board, 0) === 0 || sideSum(board, 1) === 0 || depth === 0) {
      var b = board.slice();
      if (sideSum(b, 0) === 0 || sideSum(b, 1) === 0) {
        for (var p = 0; p < 2; p++) {
          var st = pitStart(p);
          for (var i = 0; i < 6; i++) { b[storeIndex(p)] += b[st + i]; b[st + i] = 0; }
        }
      }
      return evaluate(b, rootPlayer);
    }
    var moves = legalMoves(board, player);
    var i, r, v;
    if (player === rootPlayer) {
      v = -Infinity;
      for (i = 0; i < moves.length; i++) {
        r = applyMove(board, player, moves[i]);
        v = Math.max(v, minimax(r.board, r.nextPlayer, rootPlayer, depth - 1, alpha, beta));
        alpha = Math.max(alpha, v);
        if (beta <= alpha) break;
      }
      return v;
    }
    v = Infinity;
    for (i = 0; i < moves.length; i++) {
      r = applyMove(board, player, moves[i]);
      v = Math.min(v, minimax(r.board, r.nextPlayer, rootPlayer, depth - 1, alpha, beta));
      beta = Math.min(beta, v);
      if (beta <= alpha) break;
    }
    return v;
  }
  // CPU move choice. level: 'weak' | 'normal' | 'strong'
  function chooseCpuMove(board, player, level, rng) {
    var moves = legalMoves(board, player);
    if (!moves.length) return null;
    var rand = rng || Math.random;
    if (level === 'weak') {
      return moves[Math.floor(rand() * moves.length)];
    }
    if (level === 'normal') {
      var best = null, bestScore = -Infinity;
      for (var i = 0; i < moves.length; i++) {
        var r = applyMove(board, player, moves[i]);
        var s = evaluate(r.board, player) + (r.extraTurn ? 5 : 0) + r.captured;
        if (s > bestScore) { bestScore = s; best = moves[i]; }
      }
      return best;
    }
    // strong: alpha-beta search
    var bestMove = null, bestVal = -Infinity;
    for (var j = 0; j < moves.length; j++) {
      var rr = applyMove(board, player, moves[j]);
      var val = minimax(rr.board, rr.nextPlayer, player, 7, -Infinity, Infinity);
      if (val > bestVal) { bestVal = val; bestMove = moves[j]; }
    }
    return bestMove;
  }
  var api = {
    initialBoard: initialBoard, pitStart: pitStart, storeIndex: storeIndex,
    legalMoves: legalMoves, sideSum: sideSum, applyMove: applyMove,
    evaluate: evaluate, chooseCpuMove: chooseCpuMove
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.Mancala = api;
})(typeof window !== 'undefined' ? window : globalThis);
