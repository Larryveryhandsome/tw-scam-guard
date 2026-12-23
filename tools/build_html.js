// 把 lists.js、model.js 與 engine.js 打包進單一檔 index.html，並更新 sw.js 的快取版本。
// Copyright 2026 林其衞 (Larry) — Apache License 2.0
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const root = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');

function render() {
  const safe = (js) => js.replace(/<\/script/gi, '<\\/script');
  return read('src/index.template.html')
    .replace('/*__LISTS__*/', () => safe(read('lists.js')))
    .replace('/*__MODEL__*/', () => (fs.existsSync(path.join(root, 'model.js')) ? safe(read('model.js')) : '/* 這一版沒有小模型 */'))
    .replace('/*__ENGINE__*/', () => safe(read('engine.js')));
}

function version(html) {
  return crypto.createHash('sha256').update(html).digest('hex').slice(0, 12);
}

module.exports = { render, version };

if (require.main === module) {
  const html = render();
  fs.writeFileSync(path.join(root, 'index.html'), html);
  const sw = read('sw.js').replace(/const CACHE = '[^']*';/, `const CACHE = 'twsg-${version(html)}';`);
  fs.writeFileSync(path.join(root, 'sw.js'), sw);
  console.log(`index.html ${Math.round(Buffer.byteLength(html) / 1024)} KB, cache twsg-${version(html)}`);
}
