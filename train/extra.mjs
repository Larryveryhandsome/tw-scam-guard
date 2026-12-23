// 把任何 {text,label,type} 題庫轉成同格式特徵（只在開發檢查時用）。用法：node train/extra.mjs <題庫.jsonl> <輸出檔> [--ids=檔] [--half=a|b]
import fs from 'node:fs';
import { createRequire } from 'node:module';
const E = createRequire(import.meta.url)('../engine.js');
const [src, dst, ...rest] = process.argv.slice(2);
const opt = (k) => rest.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const ids = opt('ids') ? new Set(fs.readFileSync(opt('ids'), 'utf8').split(/\s+/)) : null;
const rows = fs.readFileSync(src, 'utf8').split('\n').filter((l) => l.trim()).map((l) => JSON.parse(l)).filter((c) => !ids || ids.has(c.id));
fs.writeFileSync(dst, rows.map((c) => { const a = E.analyze(c.text, { model: null }); return JSON.stringify({ y: c.label === 'scam' ? 1 : 0, t: c.type, id: c.id, g: E.features(c.text)[0], win: E.features(c.text).slice(1), r: a.level }); }).join('\n') + '\n');
console.log(dst, rows.length);
