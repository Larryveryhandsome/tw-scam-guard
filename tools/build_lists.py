# -*- coding: utf-8 -*-
"""把官方公開名單做成 lists.js（只存 SHA-256 雜湊前綴，不散布原始名單）。
Copyright 2026 林其衞 (Larry) — Apache License 2.0

用法（檔案自己先到 data.gov.tw 下載，本程式不連網）：
  python -I tools/build_lists.py --blocked 176455.csv --invest 160055.csv --moda 165027.json --downloaded YYYY-MM-DD
之後再跑 node tools/build_html.js 把名單打包進 index.html。
"""
import argparse
import base64
import csv
import datetime
import hashlib
import json
import pathlib
import re
import sys

PREFIX_BYTES = 5  # 40 位元

# 共用平台或正派大站的根網域：名單裡若出現（多半是某一頁的網址），整站不可列入
NEVER = set("""google.com play.google.com sites.google.com docs.google.com drive.google.com forms.gle
facebook.com instagram.com line.me lin.ee youtube.com apple.com apps.apple.com t.me telegram.org
whatsapp.com x.com twitter.com tiktok.com microsoft.com amazon.com yahoo.com tw.yahoo.com
github.io pages.dev workers.dev netlify.app vercel.app web.app firebaseapp.com blogspot.com
weebly.com wixsite.com cloudfront.net cloudflare.net herokuapp.com eu.cc it.com r2.dev
bit.ly reurl.cc pse.is lihi.cc tinyurl.com ppt.cc
com.tw net.tw org.tw idv.tw shopee.tw momoshop.com.tw pchome.com.tw""".split())
HOST_RE = re.compile(r"^[^\s/\\@:]+\.[^\s/\\@:.]+$")


def host_of(value):
    u = (value or "").strip().lower()
    u = re.sub(r"^[a-z][a-z0-9+.\-]*://", "", u)
    h = re.split(r"[/?#\\]", u)[0].split("@")[-1].split(":")[0].strip(".")
    return h[4:] if h.startswith("www.") else h


def read_csv(path, column):
    with open(path, encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f))
    if not rows or column not in rows[0]:
        sys.exit(f"{path}: 找不到欄位「{column}」，官方格式可能改了")
    return rows


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--blocked", required=True, help="資料集 176455 CSV")
    ap.add_argument("--invest", required=True, help="資料集 160055 CSV")
    ap.add_argument("--moda", required=True, help="資料集 165027 JSON")
    ap.add_argument("--downloaded", default=datetime.date.today().isoformat())
    ap.add_argument("--out", default=str(pathlib.Path(__file__).resolve().parent.parent / "lists.js"))
    a = ap.parse_args()

    blocked = read_csv(a.blocked, "網域")
    invest = read_csv(a.invest, "網址")
    with open(a.moda, encoding="utf-8-sig") as f:
        moda = json.load(f)

    months = sorted(r["民國年月"] for r in blocked if r.get("民國年月"))
    ends = sorted(r["統計結束日期"] for r in invest if r.get("統計結束日期"))
    stops = sorted(r["停止解析日期"] for r in moda if r.get("停止解析日期"))
    sources = [
        {"id": "176455", "name": "165反詐騙諮詢專線_遭停止解析涉詐網站", "provider": "內政部警政署",
         "period": f"民國 {months[0]} 至 {months[-1]}", "values": [r["網域"] for r in blocked]},
        {"id": "160055", "name": "165反詐騙諮詢專線_假投資(博弈)網站", "provider": "內政部警政署",
         "period": f"統計至 {ends[-1]}", "values": [r["網址"] for r in invest]},
        {"id": "165027", "name": "停止解析詐騙網址清單", "provider": "數位發展部數位產業署",
         "period": f"停止解析日 {stops[0]} 至 {stops[-1]}", "values": [r.get("網域名稱") for r in moda]},
    ]

    hosts, skipped = set(), set()
    for s in sources:
        got = set()
        for v in s.pop("values"):
            h = host_of(v)
            if not HOST_RE.match(h):
                continue
            if h in NEVER or h == "gov.tw" or h.endswith(".gov.tw") or h.endswith(".edu.tw"):
                skipped.add(h)
                continue
            got.add(h)
        s["hosts"] = len(got)
        s["license"] = "政府資料開放授權條款-第1版"
        hosts |= got

    prefixes = sorted({hashlib.sha256(h.encode("utf-8")).digest()[:PREFIX_BYTES] for h in hosts})
    meta = {
        "downloaded": a.downloaded,
        "hosts": len(hosts),
        "prefixBits": PREFIX_BYTES * 8,
        "falseMatchPerLookup": len(prefixes) / 2 ** (PREFIX_BYTES * 8),
        "sources": sources,
    }
    obj = {"meta": meta, "prefixBytes": PREFIX_BYTES,
           "data": base64.b64encode(b"".join(prefixes)).decode("ascii")}
    js = ("/* 由 tools/build_lists.py 產生，請勿手改。資料來源與授權見 NOTICE。只含雜湊前綴。 */\n"
          "(function (root) { var L = " + json.dumps(obj, ensure_ascii=False) + ";\n"
          "if (typeof module === 'object' && module.exports) module.exports = L; else root.TWSG_LISTS = L;\n"
          "})(typeof self !== 'undefined' ? self : this);\n")
    pathlib.Path(a.out).write_text(js, encoding="utf-8", newline="\n")
    report = dict(meta, skippedSafeHosts=sorted(skipped), bytes=len(js.encode("utf-8")))
    sys.stdout.buffer.write((json.dumps(report, ensure_ascii=False, indent=1) + "\n").encode("utf-8"))


if __name__ == "__main__":
    main()
