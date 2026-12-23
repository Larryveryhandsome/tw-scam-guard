// 把 train/parts/*.txt 的練習訊息轉成特徵，給 train.py 用。切字和訊號直接用 engine.js 的，保證練習和判斷一致。
// 用法：node train/features.mjs <輸出檔>
import fs from 'node:fs';
import { createRequire } from 'node:module';

const E = createRequire(import.meta.url)('../engine.js');
const dir = new URL('./parts/', import.meta.url);
// 練習稿裡的 {網址} 換成示範網域。小模型只看得到「這裡有連結」，看不到網址長相；長相由規則判斷
const LINKS = { 1: ['https://a.example.top/b', 'https://example.cc/x1', 'a-example.shop', 'https://www.example.com/pay', 'example.xyz/tw', 'https://example.net/q'], 0: ['https://www.example.com.tw/a', 'https://example.org.tw/news', 'https://www.example.com/q'] };
const fill = (t, i, y) => t
  .replace(/⏎/g, '\n')
  .replace(/\{官網\}|\{官方網站\}/g, ' https://www.example.gov.tw/a ')
  .replace(/\{(網址|連結|網站)\}/g, ` ${LINKS[y][i % LINKS[y].length]} `)
  .replace(/\{(電話|手機|手機號碼|電話號碼)\}/g, '0900000000')
  .replace(/\{(LINE帳號|LINE ?ID|LINE)\}/gi, ' ' + (i * 7919 + 46656).toString(36) + ' ')
  .replace(/\{(帳號|銀行帳號|帳戶)\}/g, '000000000000')
  .replace(/\{[^{}]{1,12}\}/g, ' ');

const seen = new Set();
const out = [];
let dup = 0, n = 0;
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.txt')).sort()) {
  let y = null, t = '';
  for (const raw of fs.readFileSync(new URL(f, dir), 'utf8').split('\n')) {
    const line = raw.trim();
    const h = /^#\s*(scam|legit)\s*\|\s*(.+)$/.exec(line);
    if (h) { y = h[1] === 'scam' ? 1 : 0; t = h[2]; continue; }
    if (!line || y === null) continue;
    const text = fill(line, n++, y), [g, ...win] = E.features(text), a = E.analyze(text, { model: null });
    const key = g.slice(0, 14).join('|'); // 開頭幾乎一樣的算重複
    if (g.length < 3 || seen.has(key)) { dup++; continue; }
    seen.add(key);
    out.push(JSON.stringify({ y, t, g, win, r: a.level }));
  }
}
fs.writeFileSync(process.argv[2], out.join('\n') + '\n');
console.log(`可用 ${out.length} 則，去掉重複或太短 ${dup} 則`);
