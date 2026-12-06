#!/usr/bin/env python3
"""Assemble index.html (standalone repo) and the minigame-collection version
from the single sources: mancala.js (logic), ui.js (page), style.css.

Usage: python3 tools/build.py [--minigame-out PATH]
"""
import argparse
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

BODY = """<h1>マンカラ（カラハ）</h1>
<p>種をまいて、自分のストアにたくさん集めた方の勝ちです。</p>
<div class="controls">
  <label>モード
    <select id="mode">
      <option value="cpu">CPU対戦</option>
      <option value="2p">2人対戦</option>
    </select>
  </label>
  <label>CPUの強さ
    <select id="level">
      <option value="weak">弱い</option>
      <option value="normal" selected>普通</option>
      <option value="strong">強い</option>
    </select>
  </label>
  <button id="reset" type="button">リセット</button>
  <button id="swap" type="button">先手を交代して開始</button>
</div>
<p id="status"></p>
<div id="board"></div>
<div class="rules">
  <h2>ルール</h2>
  <ul>
    <li>自分のピットを1つ選ぶと、その種をすべて取り、反時計回りに1個ずつまいていきます（相手のストアは飛ばします）。</li>
    <li>最後の種が自分のストアに入ると、もう1手打てます。</li>
    <li>最後の種が自分の空のピットに入り、向かい側のピットに種があれば、その種と自分の種の両方を自分のストアに獲得します。</li>
    <li>どちらかの側のピットがすべて空になったら終了です。残った種は、その側の持ち主のストアに入ります。</li>
    <li>ストアの種が多い方の勝ちです。</li>
  </ul>
</div>
"""

META = """<!-- minigame-meta
title: マンカラ
category: 対戦
icon: 🫘
description: 種をまいてストアに集める古代のボードゲーム「マンカラ（カラハ）」。CPU対戦と2人対戦ができます。
-->
"""


def build(meta: str = "") -> str:
    css = (ROOT / "style.css").read_text(encoding="utf-8")
    logic = (ROOT / "mancala.js").read_text(encoding="utf-8")
    ui = (ROOT / "ui.js").read_text(encoding="utf-8")
    return (
        f"{meta}<!DOCTYPE html>\n<html lang=\"ja\">\n<head>\n<meta charset=\"utf-8\">\n"
        "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n"
        "<title>マンカラ（カラハ）</title>\n<style>\n" + css + "\n</style>\n</head>\n<body>\n"
        + BODY + "<script>\n" + logic + "\n</script>\n<script>\n" + ui + "\n</script>\n</body>\n</html>\n"
    )


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--minigame-out", default=None)
    args = ap.parse_args()
    (ROOT / "index.html").write_text(build(), encoding="utf-8")
    print("wrote index.html")
    if args.minigame_out:
        Path(args.minigame_out).write_text(build(META), encoding="utf-8")
        print("wrote", args.minigame_out)


if __name__ == "__main__":
    main()
