// 用法：node eval/run.mjs [engine 路徑]，預設 ../engine.js
// high / caution 都算「有提醒」，high 算「強烈警告」。
import fs from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';

const casesFile = new URL('./cases.jsonl', import.meta.url);
// --half=a|b：考題依類型分層後用固定種子隨機切兩半（a 用來找問題、b 只做驗證）
const SEED = 20261223;
const half = process.argv.find((a) => a.startsWith('--half='))?.slice(7);
const arg = process.argv.slice(2).find((a) => !a.startsWith('--'));
const engineUrl = !arg ? new URL('../engine.js', import.meta.url)
  : /^(data|file):/.test(arg) ? new URL(arg) : pathToFileURL(arg);

const pick = (m) => m?.analyze ?? m?.default?.analyze ?? (typeof m?.default === 'function' ? m.default : undefined);

// 支援 ES module、CommonJS、以及瀏覽器直接 <script> 載入的寫法
async function loadAnalyze() {
  if (engineUrl.protocol === 'file:' && !fs.existsSync(engineUrl)) {
    throw new Error('找不到 engine：' + fileURLToPath(engineUrl));
  }
  let importError;
  try {
    const fn = pick(await import(engineUrl.href));
    if (fn) return fn;
  } catch (e) { importError = e; }
  const g = pick(globalThis) ?? pick(globalThis.TWScamGuard);
  if (g) return g;
  if (engineUrl.protocol === 'file:') {
    const box = { console, URL, module: { exports: {} } };
    box.exports = box.module.exports;
    box.window = box.self = box.globalThis = box;
    try {
      vm.runInNewContext(fs.readFileSync(engineUrl, 'utf8'), box, { timeout: 5000 });
      const fn = pick(box) ?? pick(box.module.exports) ?? pick(box.TWScamGuard);
      if (fn) return fn;
    } catch (e) { importError ??= e; }
  }
  throw new Error('engine 沒有提供 analyze(text)' + (importError ? '：' + importError.message : ''));
}

let analyze;
try { analyze = await loadAnalyze(); }
catch (e) { console.error(e.message); process.exit(2); }

const cases = fs.readFileSync(casesFile, 'utf8').split('\n').filter((l) => l.trim()).map((l) => JSON.parse(l));
function halfOf(list) {
  let x = SEED;
  const rnd = () => (x = (x * 48271) % 2147483647) / 2147483647;
  const side = new Map();
  let turn = 0; // 奇數題的類型輪流分給 a、b，兩半才會一樣大
  for (const t of new Set(list.map((c) => c.label + '/' + c.type))) {
    const g = list.filter((c) => c.label + '/' + c.type === t);
    for (let i = g.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [g[i], g[j]] = [g[j], g[i]]; }
    for (const c of g) side.set(c.id, turn++ % 2 ? 'b' : 'a');
  }
  return side;
}
const side = halfOf(cases);

const results = [];
for (const c of cases.filter((c) => !half || side.get(c.id) === half)) {
  let level;
  try { level = String((await analyze(c.text))?.level); }
  catch (e) { level = 'error'; console.error(c.id, '執行錯誤：', e.message); }
  results.push({ ...c, level });
}

const alerted = (r) => r.level === 'high' || r.level === 'caution';
const isHigh = (r) => r.level === 'high';
const count = (list, f) => list.filter(f).length;
const pct = (a, b) => (b ? ((a / b) * 100).toFixed(1) + '%' : '-');
const line = (name, list, f) => console.log(`${name}：${count(list, f)}/${list.length}（${pct(count(list, f), list.length)}）`);
const scam = results.filter((r) => r.label === 'scam');
const legit = results.filter((r) => r.label === 'legit');

console.log(`題數：詐騙 ${scam.length}、正常 ${legit.length}`);
line('詐騙有提醒（high+caution）', scam, alerted);
line('詐騙強烈警告（high）', scam, isHigh);
line('正常被誤提醒（high+caution）', legit, alerted);
line('正常被誤判 high', legit, isHigh);
console.log('出現過的 level：', [...new Set(results.map((r) => r.level))].join(', '));
console.log('執行錯誤：', count(results, (r) => r.level === 'error'), '則');

function byType(title, list) {
  console.log(`\n== ${title} ==`);
  for (const t of new Set(list.map((r) => r.type))) {
    const g = list.filter((r) => r.type === t);
    console.log(`${t}：有提醒 ${count(g, alerted)}/${g.length}（${pct(count(g, alerted), g.length)}），其中 high ${count(g, isHigh)}`);
  }
}
byType('每種詐騙手法抓到率', scam);
byType('正常訊息各類誤提醒', legit);

function dump(title, list) {
  console.log(`\n== ${title}（${list.length}）==`);
  for (const r of list) console.log(`${r.id} [${r.type}] ${r.level}｜${r.text}`);
}
if (half !== 'b') { // 驗證用的那一半不印題目內容
dump('漏掉的詐騙', scam.filter((r) => !alerted(r)));
dump('被誤提醒的正常訊息', legit.filter(alerted));
}
