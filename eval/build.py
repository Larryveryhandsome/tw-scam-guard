"""從 cases_scam.txt、cases_legit.txt 重產 cases.jsonl，並檢查題目。用法：python -I eval/build.py
原始格式：「#類型」開一組，其餘每行「內容|說明」。"""
import collections
import json
import pathlib
import re
import sys

here = pathlib.Path(__file__).resolve().parent
out = []
for label, prefix in (("scam", "S"), ("legit", "L")):
    kind, n = None, 0
    for line in (here / f"cases_{label}.txt").read_text(encoding="utf-8").splitlines():
        if not line.strip():
            continue
        if line.startswith("#"):
            kind = line[1:].strip()
            continue
        text, note = line.split("|")
        n += 1
        out.append({"id": f"{prefix}{n:03d}", "text": text, "label": label, "type": kind, "note": note})

with open(here / "cases.jsonl", "w", encoding="utf-8", newline="\n") as f:
    f.write("".join(json.dumps(o, ensure_ascii=False) + "\n" for o in out))

sys.stdout.reconfigure(encoding="utf-8")
print(collections.Counter(o["label"] for o in out))
print(collections.Counter((o["label"], o["type"]) for o in out))
print("重複題數", len(out) - len({o["text"] for o in out}))
everything = " ".join(o["text"] for o in out)
print("網域", sorted(set(re.findall(r"https?://[^\s/]+", everything))))
print("手機", re.findall(r"09\d\d[-\d]+", everything))
