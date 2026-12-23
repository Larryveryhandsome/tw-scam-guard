# -*- coding: utf-8 -*-
"""畫出 App 圖示（藍底白盾牌加打勾），只用標準函式庫。
Copyright 2026 林其衞 (Larry) — Apache License 2.0"""
import pathlib
import struct
import zlib

BLUE, WHITE = (31, 78, 121), (255, 255, 255)


def shield(x, y):
    if not 0.2 <= y <= 0.84:
        return False
    half = 0.28 if y <= 0.5 else 0.28 * (1 - ((y - 0.5) / 0.34) ** 2) ** 0.5
    return abs(x - 0.5) <= half


def near(x, y, a, b, w=0.045):
    dx, dy = b[0] - a[0], b[1] - a[1]
    t = max(0, min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)))
    return (x - a[0] - t * dx) ** 2 + (y - a[1] - t * dy) ** 2 <= w * w


def png(size):
    rows = b""
    for j in range(size):
        row = bytearray(b"\0")
        for i in range(size):
            x, y = (i + 0.5) / size, (j + 0.5) / size
            check = near(x, y, (0.38, 0.47), (0.47, 0.57)) or near(x, y, (0.47, 0.57), (0.64, 0.37))
            row += bytes(WHITE if shield(x, y) and not check else BLUE)
        rows += bytes(row)

    def chunk(tag, data):
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data))

    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(rows, 9)) + chunk(b"IEND", b""))


if __name__ == "__main__":
    out = pathlib.Path(__file__).resolve().parent.parent / "icons"
    out.mkdir(exist_ok=True)
    for s in (192, 512):
        (out / f"icon-{s}.png").write_bytes(png(s))
