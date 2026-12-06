(function () {
  var board, current, firstPlayer = 0, busy = false, over = false;
  var modeEl = document.getElementById('mode');
  var levelEl = document.getElementById('level');
  var statusEl = document.getElementById('status');
  var boardEl = document.getElementById('board');

  function isCpuTurn() {
    return modeEl.value === 'cpu' && current === 1 && !over;
  }
  function playerName(p) {
    if (modeEl.value === 'cpu') return p === 0 ? 'あなた' : 'CPU';
    return p === 0 ? 'プレイヤー1' : 'プレイヤー2';
  }
  function seedsHtml(n) {
    var s = '';
    for (var i = 0; i < n; i++) s += '<span class="seed"></span>';
    return s || '<span class="seed-none">0</span>';
  }
  function pitButton(idx, owner) {
    var btn = document.createElement('button');
    btn.className = 'pit' + (owner === 0 ? ' own' : ' opp');
    btn.id = 'cell-' + idx;
    btn.innerHTML = '<span class="seeds">' + seedsHtml(board[idx]) + '</span>' +
      '<span class="count">' + board[idx] + '</span>';
    btn.disabled = busy || over || current !== owner || board[idx] === 0 ||
      (modeEl.value === 'cpu' && owner === 1);
    btn.setAttribute('aria-label', playerName(owner) + 'のピット ' + board[idx] + '個');
    btn.addEventListener('click', function () { play(idx); });
    return btn;
  }
  function storeCell(idx, owner) {
    var d = document.createElement('div');
    d.className = 'store';
    d.id = 'cell-' + idx;
    d.innerHTML = '<span class="store-label">' + playerName(owner) + ' ストア</span>' +
      '<span class="seeds">' + seedsHtml(board[idx]) + '</span>' +
      '<span class="count">' + board[idx] + '</span>';
    return d;
  }
  function render() {
    boardEl.innerHTML = '';
    var top = document.createElement('div'); top.className = 'row';
    var i;
    for (i = 12; i >= 7; i--) top.appendChild(pitButton(i, 1));
    var mid = document.createElement('div'); mid.className = 'midrow';
    mid.appendChild(storeCell(13, 1));
    var turn = document.createElement('div'); turn.className = 'turnbox';
    turn.textContent = over ? '対局終了' : playerName(current) + 'の番';
    mid.appendChild(turn);
    mid.appendChild(storeCell(6, 0));
    var bottom = document.createElement('div'); bottom.className = 'row';
    for (i = 0; i < 6; i++) bottom.appendChild(pitButton(i, 0));
    boardEl.appendChild(top); boardEl.appendChild(mid); boardEl.appendChild(bottom);
  }
  function setStatus(msg) { statusEl.textContent = msg; }
  function sowPath(player, pit) {
    var path = [], seeds = board[pit], idx = pit, oppStore = Mancala.storeIndex(1 - player);
    while (seeds > 0) {
      idx = (idx + 1) % 14;
      if (idx === oppStore) continue;
      path.push(idx); seeds -= 1;
    }
    return path;
  }
  function play(pit) {
    if (busy || over) return;
    var player = current;
    var result = Mancala.applyMove(board, player, pit);
    var path = sowPath(player, pit);
    busy = true; render();
    var step = 0;
    function highlightNext() {
      var prev = document.querySelector('.pit.hl, .store.hl');
      if (prev) prev.classList.remove('hl');
      if (step < path.length) {
        var cell = document.getElementById('cell-' + path[step]);
        if (cell) cell.classList.add('hl');
        step += 1;
        setTimeout(highlightNext, 170);
        return;
      }
      board = result.board; current = result.nextPlayer; over = result.gameOver;
      busy = false; render();
      if (result.gameOver) {
        if (result.winner === 'draw') setStatus('引き分けです。ストアは ' + board[6] + ' 対 ' + board[13] + '。');
        else setStatus(playerName(result.winner) + 'の勝ちです。ストアは ' + board[6] + ' 対 ' + board[13] + '。');
      } else if (result.captured > 0) {
        setStatus(playerName(player) + 'が ' + result.captured + '個を獲得しました。次は' + playerName(current) + 'の番です。');
      } else if (result.extraTurn) {
        setStatus(playerName(player) + 'はストアに入ったので、もう1手打てます。');
      } else {
        setStatus(playerName(current) + 'の番です。');
      }
      maybeCpu();
    }
    highlightNext();
  }
  function maybeCpu() {
    if (isCpuTurn()) {
      busy = true; render();
      setTimeout(function () {
        busy = false;
        var pit = Mancala.chooseCpuMove(board, 1, levelEl.value);
        if (pit !== null) play(pit);
      }, 450);
    }
  }
  function reset(swap) {
    if (swap) firstPlayer = 1 - firstPlayer;
    board = Mancala.initialBoard();
    current = firstPlayer; over = false; busy = false;
    render();
    setStatus(playerName(current) + 'の先手で開始します。自分のピットを選んでください。');
    maybeCpu();
  }
  document.getElementById('reset').addEventListener('click', function () { reset(false); });
  document.getElementById('swap').addEventListener('click', function () { reset(true); });
  modeEl.addEventListener('change', function () { reset(false); });
  levelEl.addEventListener('change', function () { reset(false); });
  reset(false);
})();
