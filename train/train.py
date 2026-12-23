# -*- coding: utf-8 -*-
"""訓練小模型（邏輯迴歸），寫出 model.js：一張看得懂的「兩個字 → 分數」表。

- 門檻只看練習資料的交叉驗證：每一折把「整類手法」留下來考，模擬沒看過的講法。
- eval/ 裡標為「考試」的題目完全不參與；只有標為「開發」的那半可以用 --dev 加進練習。
- 用法：node train/features.mjs f.jsonl，再 python -X utf8 train/train.py f.jsonl [--dev d1.jsonl d2.jsonl] [--fpr 0.07] [--dry]
Copyright 2026 林其衞 (Larry) — Apache License 2.0
"""
import argparse
import collections
import datetime as dt
import json
import os
import re

import numpy as np
from scipy.sparse import csr_matrix
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score

HERE = os.path.dirname(os.path.abspath(__file__))
MIN_DF, C = 2, 10
# 第二輪練習稿和第一輪同一類的，要一起留下來考，不然等於偷看
SAME = {
    "假投資對話片段": "假投資群組", "假客服對話片段": "假銀行專員", "假買家對話片段": "假買家認證", "假親友對話片段": "盜LINE借錢",
    "假老闆對話片段": "假老闆", "假銀行簡訊": "異常登入", "釣魚短句": "釣魚郵件短句", "點數與會員": "點數到期", "假政府補助": "假補助",
    "盜帳號驗證": "假LINE安全認證", "電話話術文字版": "假檢警", "假求職": "假求職給帳戶", "換手機通知親友": "家人換號碼",
    "帳號安全真提醒": "軟體服務", "驗證碼正常": "驗證碼", "家人要錢正常片段": "家人匯款", "同事主管正常片段": "同事交辦",
    "客服正常片段": "真客服", "買賣正常片段": "二手面交", "投資理財正常片段": "投資閒聊", "投資討論正常": "投資閒聊",
    "幣圈新聞閒聊": "投資閒聊", "銀行正常簡訊": "銀行通知", "物流正常短訊": "到店取貨", "新朋友正常聊天": "正常曖昧",
    "警察局學校防詐宣導正常": "轉傳防詐",
}


def load(path):
    with open(path, encoding="utf-8") as f:
        rows = [json.loads(x) for x in f if x.strip()]
    for r in rows:
        t = re.sub(r"2$", "", r["t"])
        r["k"] = (r["y"], SAME.get(t, t))
    return rows


def matrix(gs, vocab):
    ind, ptr, val = [], [0], []
    for g in gs:
        k = [vocab[x] for x in g if x in vocab]
        ind += k
        val += [1 / np.sqrt(max(1, len(g)))] * len(k)
        ptr.append(len(ind))
    return csr_matrix((val, ind, ptr), shape=(len(gs), len(vocab)))


def fit(rows):
    n, topics = collections.Counter(), collections.defaultdict(set)
    for r in rows:
        for g in r["g"]:
            n[g] += 1
            topics[g].add(r["k"])
    vocab = {g: i for i, g in enumerate(sorted(g for g in n if n[g] >= MIN_DF and len(topics[g]) >= 2))}
    m = LogisticRegression(C=C, solver="liblinear", class_weight="balanced", max_iter=500)
    m.fit(matrix([r["g"] for r in rows], vocab), [r["y"] for r in rows])
    return vocab, m.coef_[0], float(m.intercept_[0])


def predict(model, rows):
    """和 engine.js 一樣：長訊息取最像詐騙的那一段。"""
    vocab, w, b = model
    gs, who = [], []
    for i, r in enumerate(rows):
        for g in [r["g"]] + r["win"]:
            gs.append(g)
            who.append(i)
    z = np.full(len(rows), -np.inf)
    np.maximum.at(z, who, matrix(gs, vocab) @ w + b)
    return z


def unseen(rows, seed, k=8):
    """每一類手法都當過一次「沒練過」的考題。"""
    rng, fold = np.random.default_rng(seed), {}
    for y in (0, 1):
        ks = sorted({r["k"] for r in rows if r["k"][0] == y})
        for i, j in enumerate(rng.permutation(len(ks))):
            fold[ks[j]] = i % k
    z = np.zeros(len(rows))
    for i in range(k):
        te = [j for j, r in enumerate(rows) if fold[r["k"]] == i]
        z[te] = predict(fit([r for r in rows if fold[r["k"]] != i]), [rows[j] for j in te])
    return z


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("feats")
    ap.add_argument("--dev", nargs="*", default=[])
    ap.add_argument("--fpr", type=float, default=0.07, help="規則加小模型合計，正常訊息最多容許誤提醒多少")
    ap.add_argument("--fpr-high", type=float, default=0.01)
    ap.add_argument("--dry", action="store_true")
    a = ap.parse_args()
    rows = load(a.feats)
    y = np.tile([r["y"] for r in rows], 3)
    rule = np.tile([r["r"] != "none" for r in rows], 3)
    zs = [unseen(rows, s) for s in (1, 2, 3)]
    z = np.concatenate(zs)
    quiet = (y == 0) & ~rule  # 規則沒說話的正常訊息，才輪到小模型決定要不要提醒
    room = a.fpr * (y == 0).sum() - ((y == 0) & rule).sum()
    caution = float(np.quantile(z[quiet], 1 - max(room, 0) / quiet.sum()))
    high = float(np.quantile(z[y == 0], 1 - a.fpr_high))
    both = rule | (z >= caution)
    cv = {"auc": round(float(np.mean([roc_auc_score(y[:len(rows)], q) for q in zs])), 3),
          "rules_recall": round(float(rule[y == 1].mean()), 3), "rules_false": round(float(rule[y == 0].mean()), 3),
          "recall": round(float(both[y == 1].mean()), 3), "false": round(float(both[y == 0].mean()), 3)}
    print(f"練習 {len(rows)} 則（詐騙 {sum(r['y'] for r in rows)}）、{len({r['k'] for r in rows})} 類。沒練過的手法：", cv)
    dev = [r for f in a.dev for r in load(f)]
    vocab, w, b = fit(rows + dev)
    w100 = {g: int(round(w[i] * 100)) for g, i in vocab.items()}
    w100 = {g: v for g, v in w100.items() if abs(v) >= 3}
    top = sorted(w100, key=w100.get)
    print("字詞", len(w100), "最像詐騙", top[-30:][::-1], "最像正常", top[:30])
    print("門檻 要小心", round(caution, 3), "很確定", round(high, 3))
    if a.dry:
        return
    meta = {"date": f"{dt.date.today()}", "messages": len(rows) + len(dev), "words": len(w100), "cv": cv}
    words = " ".join(f"{g}:{w100[g]}" for g in sorted(w100, key=lambda g: (-w100[g], g)))
    js = f"""/*
 * tw-scam-guard 小模型（邏輯迴歸）。程式產生，請改 train/ 再重跑，不要手改。
 * 內容就是一張表：「兩個字:分數」，正的像詐騙、負的像正常，分數是原值乘 100；數字一律記成 0。
 * Copyright 2026 林其衞 (Larry) — Apache License 2.0
 */
(function (root) {{
  'use strict';
  var w = Object.create(null);
  '{words}'.split(' ').forEach(function (x) {{ var i = x.lastIndexOf(':'); w[x.slice(0, i)] = x.slice(i + 1) / 100; }});
  var M = {{ meta: {json.dumps(meta, ensure_ascii=False)}, bias: {b:.4f}, caution: {caution:.4f}, high: {high:.4f}, w: w }};
  if (typeof module === 'object' && module.exports) module.exports = M; else root.TWSG_MODEL = M;
}})(typeof self !== 'undefined' ? self : this);
"""
    p = os.path.join(HERE, "..", "model.js")
    with open(p + ".tmp", "w", encoding="utf-8", newline="\n") as f:
        f.write(js)
    os.replace(p + ".tmp", p)
    print("寫好 model.js", round(len(js.encode()) / 1024), "KB")


if __name__ == "__main__":
    main()
