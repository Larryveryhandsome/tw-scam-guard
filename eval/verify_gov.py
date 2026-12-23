# -*- coding: utf-8 -*-
"""逐則打開 real_gov.jsonl 的來源網頁，確認題目真的一字不差出現在那一頁；對不上的不列入考題。

結果寫進 real_gov_ok.txt（通過的 id）。只印數字，不印題目。
用法：python -X utf8 eval/verify_gov.py
Copyright 2026 林其衞 (Larry) — Apache License 2.0
"""
import collections
import html
import json
import os
import re
import ssl
import unicodedata
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))


def norm(s):
    """拿掉空白、標點和全形半形差異，只比字。"""
    s = unicodedata.normalize("NFKC", html.unescape(s)).lower()
    return "".join(c for c in s if c.isalnum())


def page(url):
    u = urllib.parse.urlsplit(url)
    url = urllib.parse.urlunsplit((u.scheme, u.netloc, urllib.parse.quote(u.path, safe="/%:@"), urllib.parse.quote(u.query, safe="=&%?/:;,+@"), ""))
    ctx = ssl.create_default_context()
    ctx.verify_flags &= ~ssl.VERIFY_X509_STRICT  # 部分政府憑證少一個欄位，仍驗證簽發者與網域
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (tw-scam-guard eval check)", "Accept-Language": "zh-TW"})
    with urllib.request.urlopen(req, timeout=30, context=ctx) as r:
        raw, kind = r.read(20_000_000), r.headers.get("Content-Type", "")
    if "pdf" in kind or raw[:4] == b"%PDF":
        try:
            import fitz  # PyMuPDF，只有來源是 PDF 時才需要
        except ImportError:
            return None
        with fitz.open(stream=raw, filetype="pdf") as d:
            return norm("".join(x.get_text() for x in d))
    m = re.search(rb"charset=[\"']?([\w-]+)", raw[:4000])
    t = raw.decode((m.group(1).decode() if m else "utf-8"), "replace")
    t = re.sub(r"(?is)<(script|style)\b.*?</\1>", " ", t)
    return norm(re.sub(r"(?s)<[^>]+>", "", t))


def main():
    with open(os.path.join(HERE, "real_gov.jsonl"), encoding="utf-8") as f:
        rows = [json.loads(x) for x in f if x.strip()]
    ok, why = [], collections.Counter()

    def get(url):
        try:
            return page(url)
        except (OSError, ValueError, LookupError, RuntimeError) as e:
            return f"!{type(e).__name__} {str(e)[:60]}"

    urls = sorted({r["url"] for r in rows if (urllib.parse.urlsplit(r["url"]).hostname or "").endswith(".gov.tw")})
    with ThreadPoolExecutor(5) as ex:
        cache = dict(zip(urls, ex.map(get, urls)))
    for r in rows:
        host = urllib.parse.urlsplit(r["url"]).hostname or ""
        if not host.endswith(".gov.tw"):
            why["不是 gov.tw"] += 1
            continue
        p = cache[r["url"]]
        if p is None:
            why["PDF 沒比對（沒裝 PyMuPDF）"] += 1
        elif p.startswith("!"):
            why["網頁打不開 " + p[1:60]] += 1
        elif norm(r["text"]) in p:
            ok.append(r)
        else:
            why["原文對不上"] += 1
    with open(os.path.join(HERE, "real_gov_ok.txt"), "w", encoding="utf-8", newline="\n") as f:
        f.write("\n".join(r["id"] for r in ok) + "\n")
    print("總數", len(rows), "通過", len(ok), dict(collections.Counter(r["label"] for r in ok)), "沒過", dict(why))
    print("機關數", len({r["agency"] for r in ok}), "頁數", len({r["url"] for r in ok}))
    print("類型", dict(collections.Counter(f"{r['label']}/{r['type']}" for r in ok)))


if __name__ == "__main__":
    main()
