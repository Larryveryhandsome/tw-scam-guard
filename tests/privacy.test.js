// 隱私檢查：程式裡不能有任何連外呼叫或外部資源。
// Copyright 2026 林其衞 (Larry) — Apache License 2.0
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { render, version } = require('../tools/build_html.js');

const root = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');

function codeFiles(dir = root) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = path.join(dir, d.name);
    if (d.isDirectory()) return ['tests', 'eval', '.git', 'node_modules'].includes(d.name) ? [] : codeFiles(p);
    return /\.(js|mjs|html|css|json|webmanifest)$/.test(d.name) ? [p] : [];
  });
}

const BANNED = [
  [/\bfetch\s*\(/, 'fetch 呼叫'],
  [/XMLHttpRequest/, 'XMLHttpRequest'],
  [/sendBeacon/, 'sendBeacon'],
  [/\bWebSocket\b|\bEventSource\b|RTCPeerConnection/, '其他連線'],
  [/importScripts|\bimport\s*\(/, '動態載入'],
  [/<(script|img|iframe|audio|video|source)\b[^>]*\bsrc\s*=\s*["']?\s*(https?:)?\/\//i, '外部資源 src'],
  [/<link\b[^>]*\bhref\s*=\s*["']?\s*(https?:)?\/\//i, '外部樣式或字型'],
  [/@import|url\(\s*["']?\s*(https?:)?\/\//i, 'CSS 外部資源'],
  [/new\s+Image\b|\.src\s*=|location\.(href\s*=|assign|replace)|window\.open/, '可能把資料帶出去的寫法']
];

test('沒有任何連外呼叫或外部資源', () => {
  const files = codeFiles();
  assert.ok(files.length >= 5);
  for (const f of files) {
    const s = fs.readFileSync(f, 'utf8');
    for (const [re, what] of BANNED) assert.ok(!re.test(s), `${path.basename(f)} 出現 ${what}`);
  }
});

test('網頁有擋連外的 CSP', () => {
  assert.match(read('index.html'), /default-src 'none'[^"]*connect-src 'none'/);
});

test('index.html 與原始碼同步（改完要跑 node tools/build_html.js）', () => {
  assert.strictEqual(read('index.html'), render());
  assert.ok(read('sw.js').includes(`twsg-${version(render())}`));
});

test('畫面必要元素', () => {
  const h = read('src/index.template.html');
  for (const s of ['幫我看', '>貼上<', 'href="tel:165"', '傳給家人看', '內容只在這支手機上判斷，不會傳出去', '沒看到詐騙特徵（不代表安全）']) {
    assert.ok(h.includes(s), s);
  }
  for (const m of h.matchAll(/font(?:-size)?:\s*(\d+)px/g)) assert.ok(Number(m[1]) >= 20, m[0]);
});

test('英文區的三個範例，結果分別是很可能、要小心、沒看到', () => {
  const { analyze } = require('../engine.js');
  const ex = [...read('src/index.template.html').matchAll(/data-ex="([^"]+)"/g)].map((m) => analyze(m[1]).level);
  assert.deepStrictEqual(ex, ['high', 'caution', 'none']);
});

test('manifest 只指向本機檔', () => {
  const m = JSON.parse(read('manifest.webmanifest'));
  for (const i of m.icons) assert.ok(fs.existsSync(path.join(root, i.src)));
  assert.ok(!/:\/\//.test(JSON.stringify(m)));
});
