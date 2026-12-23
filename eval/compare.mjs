// 比較「只有規則」和「規則＋小模型」。只印數字，不印題目（加 --show 才印漏掉與誤報的題目）。
// 用法：node eval/compare.mjs <題庫.jsonl> [--types] [--show] [--only=id1,id2] [--ids=檔案]
import fs from 'node:fs';
import { createRequire } from 'node:module';

const E = createRequire(import.meta.url)('../engine.js');
const args = process.argv.slice(2);
const opt = (k) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const ids = opt('ids') ? new Set(fs.readFileSync(opt('ids'), 'utf8').split(/\s+/)) : null;
const cases = fs.readFileSync(args.find((a) => !a.startsWith('--')), 'utf8').split('\n').filter((l) => l.trim()).map((l) => JSON.parse(l)).filter((c) => !ids || ids.has(c.id));
const pct = (a, b) => (b ? `${a}/${b}（${((a / b) * 100).toFixed(1)}%）` : '—');

const run = (options) => cases.map((c) => ({ ...c, r: E.analyze(c.text, options) }));
const report = (name, rows) => {
  const of = (label) => rows.filter((x) => x.label === label);
  const warn = (xs) => xs.filter((x) => x.r.level !== 'none').length;
  const high = (xs) => xs.filter((x) => x.r.level === 'high').length;
  const s = of('scam'), l = of('legit');
  console.log(`${name}：詐騙有提醒 ${pct(warn(s), s.length)}、其中很可能是詐騙 ${pct(high(s), s.length)}｜正常被誤提醒 ${pct(warn(l), l.length)}、其中誤判很可能是詐騙 ${pct(high(l), l.length)}`);
};
const rules = run({ model: null });
const both = run({});
report('只有規則　　', rules);
report('規則＋小模型', both);
if (args.includes('--types')) {
  for (const t of new Set(cases.map((c) => `${c.label === 'scam' ? '詐騙' : '正常'}/${c.type}`))) {
    const f = (rows) => { const x = rows.filter((c) => `${c.label === 'scam' ? '詐騙' : '正常'}/${c.type}` === t); return `${x.filter((c) => c.r.level !== 'none').length}/${x.length}`; };
    console.log(`  ${t}：規則 ${f(rules)} → 加小模型 ${f(both)}`);
  }
}
if (args.includes('--show')) {
  for (const c of both) {
    const wrong = c.label === 'scam' ? c.r.level === 'none' : c.r.level !== 'none';
    if (wrong) console.log(`${c.label === 'scam' ? '漏掉' : '誤報'} ${c.id} [${c.type}] 分數 ${c.r.score} ${c.r.reasons.map((x) => x.code + '=' + x.evidence).join('；')}\n    ${c.text.replace(/\n/g, '⏎')}`);
  }
}
