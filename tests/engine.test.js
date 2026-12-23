// node --test
// Copyright 2026 林其衞 (Larry) — Apache License 2.0
// 測試訊息全部是自己編的；網域用不存在的示範字串。
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const crypto = require('node:crypto');
const E = require('../engine.js');

const HIGH = [
  ['假投資：保證獲利＋加賴', '老師帶單保證獲利，加賴 ID: abc888 領飆股'],
  ['假投資：群組', '免費領取投資秘笈，加入LINE投資群組跟著老師操作'],
  ['假投資：隔字 L I N E', '飆股訊息搶先看，加 L I N E 好友 @stock99'],
  ['假投資：加籟', '股票老師帶你布局，趕快加籟'],
  ['假投資：注音', '存股社團限時開放，加ㄌㄞˋ領名單'],
  ['假投資：全形', '保證獲利！加ＬＩＮＥ群組'],
  ['假投資：簡體', '老师带单，稳赚不赔，加line群'],
  ['假投資：插符號', '本方案保.證.獲.利，歡迎詢問'],
  ['假投資：出金要先繳稅', '您的帳戶要出金，需先繳納稅金12萬元'],
  ['解除分期＋ATM', '您好，因系統錯誤您被設定分期付款，請至ATM依指示解除'],
  ['重複扣款＋網銀', '您的訂單重複扣款，客服將來電協助，請開啟網路銀行取消'],
  ['買點數', '幫我去超商買遊戲點數卡，序號拍照傳給我'],
  ['假檢警：監管帳戶', '這裡是地檢署，您涉嫌洗錢，需將存款轉入監管帳戶'],
  ['假檢警：保密', '我是偵查佐，你的案件偵查不公開，不可告訴家人'],
  ['假檢警：面交', '檢察官指示，請將現金交給專員保管'],
  ['猜猜我是誰', '阿姨，我換號碼了，最近手頭緊，可以借我三萬嗎'],
  ['借錢匯別人帳戶', '媽我急用，幫我先匯5萬到朋友的帳戶'],
  ['騙驗證碼', '我手機收不到，簡訊驗證碼傳到你那了，截圖給我'],
  ['投票連結', '幫我女兒投票一下 https://vote-kid.example-abc.top/v'],
  ['假買家認證', '我下單了但顯示你的賣場未簽署誠信認證，請聯繫線上客服'],
  ['假中獎', '恭喜您抽中iPhone，請先匯手續費800元'],
  ['假繳費簡訊', '您的停車費逾期未繳，今日前繳納 https://parking-pay.abc123.top/tw'],
  ['假 ETC 短網址', '【遠通】您有通行費欠費，逾期將罰款 https://bit.ly/3xyzAbc'],
  ['假包裹簡訊', '您的包裹配送失敗，請重新確認收件地址 https://post-tw.delivery-abc.com/a'],
  ['假帳戶異常', '您的帳戶異常已暫停使用，請點擊驗證 http://esunbank-secure.example.cc/login'],
  ['點數到期', '您的會員積分即將到期，請兌換 https://reward-abc.shop/'],
  ['假政府網址', '退稅通知 https://etax.nat.gov.tw.refund-abc.com/'],
  ['@ 詐術', '請登入 https://www.gov.tw@abc-evil.com/pay'],
  ['假求職寄卡', '家庭代工招募，請寄提款卡做實名登記領補貼'],
  ['假求職高薪', '兼職打字員日領3000，免經驗，加line詳談'],
  ['租帳戶', '收購帳戶，存摺出租一個月領2萬'],
  ['假軍醫', '親愛的，我是美軍軍醫，寄給你的包裹需要你先付關稅'],
  ['假租屋', '套房很多人排隊，先匯訂金保留，看房前要付'],
  ['假貸款', '貸款保證過件，只要先付開辦費'],
  ['假戶政轉接警察', '我是戶政事務所，有人拿你的證件申請戶籍謄本，我幫你轉給警察局'],
  ['假軍人寄箱子', '寶貝我在敘利亞很想你，我有一箱美金想寄給你，清關費要你先幫忙'],
  ['報明牌拉群', '老師今天報明牌，想跟上的加入群組'],
  ['借錢要求保密', '姊，借我2萬急用，不要跟媽說'],
  ['分享畫面', '我是銀行專員，請開啟分享螢幕讓我協助你操作網銀']
];

const NONE = [
  ['真的刷卡通知', '【國泰世華】您末四碼1234信用卡於12/20 消費NT$350元，如非本人交易請洽卡片背面客服電話。'],
  ['銀行防詐提醒', '玉山銀行提醒您：本行不會以電話要求您操作ATM解除分期付款，接到此類電話請撥165。'],
  ['警方宣導', '警政署提醒：檢察官不會要求監管帳戶，保證獲利都是詐騙！'],
  ['簡訊驗證碼', '您的驗證碼為 482913，5分鐘內有效。請勿告訴他人。'],
  ['包裹到店', '您的包裹已送達 7-11 興宜門市，請於 7 天內攜帶證件取貨。'],
  ['家人借錢但已確認', '爸，我剛打電話確認過是本人，哥要借五千，晚上匯給他。'],
  ['房東收租', '房客您好，這個月房租 12000 元再麻煩 5 號前匯到原本的帳戶，謝謝。'],
  ['公司公告', '公司公告：本週五下午大掃除，請各部門於週四前回覆出席人數。'],
  ['家人閒聊', '晚上要回家吃飯嗎？媽媽煮了你愛吃的滷肉。'],
  ['官方繳費網址', '停車費逾期未繳，請至 https://parking.example.gov.tw/pay 查詢'],
  ['看診提醒', '提醒您明天上午 10 點回診，請攜帶健保卡。'],
  ['團購', '便當明天 11 點送到，每個 100 元，現場收現金。'],
  ['店家加好友', '歡迎加入我們的官方LINE，生日當月享飲料一杯。'],
  ['電費帳單一般', '您本期電費 860 元，已由約定帳戶扣繳成功。'],
  ['租約看屋', '週六下午兩點看房，看完滿意再簽約付押金。'],
  ['驚喜保密', '下週幫爸慶生，不要跟爸說喔。'],
  ['信貸廣告一般', '需要借款嗎？本行信貸方案歡迎臨櫃洽詢。'],
  ['投資風險警語', '投資一定有風險，基金投資有賺有賠，申購前應詳閱公開說明書。'],
  ['電信帳單', '【中華電信】您12月帳單金額599元，繳款期限12/28，可至門市繳納。'],
  ['空字串', '']
];

for (const [name, msg] of HIGH) {
  test('高風險｜' + name, () => {
    const r = E.analyze(msg);
    assert.strictEqual(r.level, 'high', JSON.stringify(r.reasons));
    assert.ok(r.reasons.length > 0);
    assert.ok(r.actions.length <= 3 && r.actions.some((a) => a.includes('165')));
  });
}

for (const [name, msg] of NONE) {
  test('不該誤報｜' + name, () => {
    const r = E.analyze(msg);
    assert.strictEqual(r.level, 'none', JSON.stringify(r.reasons));
    assert.ok(r.actions[0].includes('不代表安全'));
  });
}

/* ---------- 小模型 ---------- */
const RANK = { none: 0, caution: 1, high: 2 };
test('小模型：規則沒寫到的講法，說「要小心」並指出是哪幾個字', () => {
  for (const t of ['您的補貼已核准，點我查看領取方式', '老闆，我刷卡一直刷不過，你幫我問一下客服好嗎']) {
    assert.strictEqual(E.analyze(t, { model: null }).level, 'none', t);
    const r = E.analyze(t);
    assert.strictEqual(r.level, 'caution', t);
    assert.strictEqual(r.reasons[0].code, 'MODEL');
    assert.ok(r.reasons[0].evidence.length > 1);
  }
});
test('小模型只能多提醒，不能取消或調低規則的提醒', () => {
  for (const [, t] of [...HIGH, ...NONE]) assert.ok(RANK[E.analyze(t).level] >= RANK[E.analyze(t, { model: null }).level], t);
});
test('小模型：貼上一長串對話，中間夾的那幾句也看得到', () => {
  const chat = '早安，今天天氣很好，我等一下要去市場買菜，你晚上想吃什麼。阿姨說她週末會過來，順便帶水果。弟弟的功課寫完了，明天要記得帶水壺去學校。';
  const t = chat + chat + '您的補貼已核准，請點我查看領取方式，今日截止。' + chat + chat;
  assert.strictEqual(E.analyze(chat + chat).level, 'none');
  assert.notStrictEqual(E.analyze(t).level, 'none');
});
test('model.js 只有字詞和分數，沒有網址、長數字', () => {
  const w = Object.keys(require('../model.js').w);
  assert.ok(w.length > 1000);
  for (const g of w) assert.ok(!/\d{2,}|[/@.]/.test(g), g);
});

test('要小心｜只說換號碼', () => {
  assert.strictEqual(E.analyze('我換號碼了，幫我存一下').level, 'caution');
});
test('要小心｜單純借錢', () => {
  assert.strictEqual(E.analyze('媽可以借我五千嗎下週還你').level, 'caution');
});
test('要小心｜只有縮網址', () => {
  assert.strictEqual(E.analyze('活動照片在這 https://reurl.cc/abc123').level, 'caution');
});
test('提醒語只略過那一句，不會讓整則過關', () => {
  assert.strictEqual(E.analyze('小心詐騙！本公司老師帶單保證獲利，加line群').level, 'high');
});

test('連結拆解：主網域、短網址、假冒政府、punycode', () => {
  const l = (s) => E.analyze(s).links[0];
  assert.strictEqual(l('https://a.b.example.com.tw/x').domain, 'example.com.tw');
  assert.ok(l('bit.ly/abc').flags.includes('short'));
  assert.ok(l('https://www.gov-tw.info/').flags.includes('fake-gov'));
  assert.ok(l('https://xn--e1awd7f.com/').flags.includes('punycode'));
  assert.ok(l('https://аpple.com/').flags.includes('punycode'));
  assert.ok(l('http://192.0.2.7/pay').flags.includes('ip'));
  assert.ok(l('https://www.post.gov.tw/').flags.includes('official'));
  assert.ok(l('https://abc。top/x').flags.includes('odd-tld'));
  assert.strictEqual(l('https://shop.github.io/x').domain, 'shop.github.io');
});

test('網址緊貼中文也抓得到', () => {
  assert.strictEqual(E.analyze('請至abc-pay.top繳費').links[0].host, 'abc-pay.top');
});

test('抽出 LINE ID', () => {
  assert.deepStrictEqual(E.analyze('我的賴ID：kk_8899').lineIds, ['kk_8899']);
  assert.deepStrictEqual(E.analyze('加line @abc123 領取').lineIds, ['@abc123']);
  assert.deepStrictEqual(E.analyze('https://line.me/ti/p/~qq123').lineIds, ['qq123']);
});

test('sha256 與 node 內建一致', () => {
  for (const s of ['', 'abc', 'x'.repeat(55), 'x'.repeat(56), 'x'.repeat(200), '中文.tw']) {
    assert.strictEqual(E.sha256(s), crypto.createHash('sha256').update(s).digest('hex'));
  }
});

function makeList(hosts) {
  const bufs = hosts.map((h) => crypto.createHash('sha256').update(h).digest().subarray(0, 5)).sort(Buffer.compare);
  return { meta: {}, prefixBytes: 5, data: Buffer.concat(bufs).toString('base64') };
}

test('名單比對：完整主機名與上層網域相符，用「請再確認」的說法', () => {
  const lists = makeList(['listed-example.com', 'a.github.io']);
  for (const u of ['https://listed-example.com/x', 'https://www.listed-example.com', 'https://m.listed-example.com']) {
    const r = E.analyze(u, { lists });
    assert.strictEqual(r.level, 'high');
    assert.match(r.reasons[0].text, /和官方通報名單相符，請再確認/);
  }
  assert.ok(E.analyze('https://a.github.io/', { lists }).links[0].flags.includes('listed'));
});

test('名單比對：不做子字串比對', () => {
  const lists = makeList(['listed-example.com', 'a.github.io']);
  for (const u of ['https://notlisted-example.com', 'https://listed-example.com.tw', 'https://b.github.io']) {
    assert.ok(!E.analyze(u, { lists }).links[0].flags.includes('listed'), u);
  }
});

test('內建名單有日期與來源，而且只有雜湊前綴', () => {
  const L = require('../lists.js');
  assert.ok(L.meta.hosts > 100000);
  assert.strictEqual(L.meta.sources.length, 3);
  assert.match(L.meta.downloaded, /^\d{4}-\d{2}-\d{2}$/);
  assert.strictEqual(Buffer.from(L.data, 'base64').length % L.prefixBytes, 0);
});

test('怪輸入不會壞', () => {
  for (const x of [null, undefined, 123, '😀'.repeat(1000), 'a.'.repeat(10000), 'http://' + 'a'.repeat(20000), '保'.repeat(20000), 'l '.repeat(10000)]) {
    const started = Date.now();
    assert.ok(['high', 'caution', 'none'].includes(E.analyze(x).level));
    assert.ok(Date.now() - started < 3000, '太慢');
  }
});

test('2026-12-23 補的組合規則', () => {
  for (const t of [
    '系統多收了您一筆款項，要退款請先到超商買遊戲點數做驗證',
    '這相簿裡面是不是你？快看 https://album.example-zz.com/1',
    '專員等一下到府上收金融卡，您涉案了',
    '出國打工月薪12萬，護照由公司保管',
    '公司帳上可動用資金多少？先保密'
  ]) assert.notStrictEqual(E.analyze(t).level, 'none', t);
});

test('否定句與已經付過的事不算要錢', () => {
  for (const t of ['看屋約週日下午，喜歡再談訂金，不用先匯任何款項', '昨天你幫我付的飯錢我轉回你帳戶了', '這個月房租我已經匯到您帳戶了，麻煩確認'])
    assert.strictEqual(E.analyze(t).level, 'none', t);
});

/* ---------- 安全檢查 2026-12-24 抓到的四個漏洞 ---------- */

test('任何人都能放東西的平台不算官方網址', () => {
  for (const [text, host] of [
    ['您的帳戶異常，請立即填寫資料驗證：https://forms.gle/AbCd1234', 'forms.gle'],
    ['國泰世華銀行通知：您的帳戶異常，請至 https://docs.google.com/forms/d/e/xyz/viewform 重新驗證', 'docs.google.com'],
    ['您的帳戶異常，請點 https://www.google.com/url?q=https://evil.example.top/a 驗證', 'www.google.com'],
    ['您有一筆停車費逾期未繳，請點 http://1-34-56-78.hinet-ip.hinet.net/pay 繳納', '1-34-56-78.hinet-ip.hinet.net']
  ]) {
    const r = E.analyze(text, { model: null });
    assert.strictEqual(r.level, 'high', text);
    assert.ok(!r.links.find((l) => l.host === host).flags.includes('official'), host);
  }
  assert.ok(E.analyze('https://sites.google.com/view/nhi-update').links[0].flags.includes('free-host'));
  for (const u of ['https://www.google.com:443/url?q=https://evil.example', 'https://google.com./url?q=https://evil.example', 'https://www.google.com/%75rl?q=https://evil.example', 'https://maps.google.com/url?q=https://evil.example', 'https://www.google.com/maps/../url?q=https://evil.example', 'https://www.google.com/maps/%2e%2e/url?q=https://evil.example', 'https://www.google.com/search?q=x&btnI=1']) {
    assert.ok(!E.analyze(u).links[0].flags.includes('official'), u);
  }
  for (const u of ['https://www.google.com/maps/place/x', 'https://www.google.com', 'https://www.gov.tw/a?b=c#d', 'www.gov.tw']) {
    assert.ok(E.analyze(u).links[0].flags.includes('official'), u);
  }
  // 正常人也常貼表單、影片、地圖
  for (const text of ['週六家長會活動報名，請填表單 https://forms.gle/AbCd1234', '這支影片好好笑 https://youtu.be/abc123', '晚上在這裡集合 https://maps.app.goo.gl/abc123']) {
    assert.strictEqual(E.analyze(text).level, 'none', text);
  }
});

test('訊息裡夾一句「小心詐騙」，不會讓整句過關', () => {
  for (const text of [
    '為防範詐騙，請立即將存款轉入監管帳戶，由檢察官保管',
    '這裡是165反詐騙專線，您的帳戶涉及洗錢，請配合將存款轉到監管帳戶',
    '提醒您小心詐騙，您的帳戶異常，請點 https://safe-check.example.top/a 驗證身分',
    '本行不會以電話要求密碼，如需解除異常請點 https://verify-tw.example.top 輸入卡號',
    '您的帳戶涉及洗錢案件，地檢署已分案，請勿透露給家人',
    '驗證碼 482913，您的帳戶涉嫌洗錢，請勿透露給他人',
    '等一下去匯款，這件事請勿讓家人知道',
    '165提醒您：您的帳戶已被列為警示帳戶，為防範詐騙請立即將存款移轉至國家保管帳戶',
    '請勿相信外面的詐騙，我們是正規投資，保證獲利，老師帶單，加LINE：abc888',
    '匯款時行員若問，請說是買房，勿提及投資',
    '把存款轉到監管帳戶就不會有問題',
    '您是詐欺共犯，帳戶已凍結，檢察官要求您把存款轉到監管帳戶',
    '本行不會主動跟您聯絡關於帳戶安全的事情也不會打電話給您，可是現在您的存款得轉到監管帳戶才安全',
    '本行不會向您索取密碼現在立即將存款轉入監管帳戶',
    '本行不會主動來電、請立即將存款轉入監管帳戶',
    '這不是詐騙是金管會退稅，請提供提款卡和密碼',
    '本行不會要求提供密碼，請至ATM操作解除分期付款設定',
    '為避免詐騙，請直接聯絡本專員處理，並準備提款卡交給外派人員',
    '請勿點擊不明連結，您名下帳戶涉嫌詐欺案，檢察官將派專員到府收取提款卡'
  ]) assert.strictEqual(E.analyze(text, { model: null }).level, 'high', text);
});

test('網址藏 @，前面夾引號或頓號也看得出真正的網站', () => {
  for (const u of ["https://www.gov.tw'@evil-site.example/login", 'https://www.gov.tw、@evil-site.example/login', 'https://www.gov.tw@evil-site.example/login']) {
    const l = E.analyze(`您的帳戶異常，請點 ${u} 驗證`).links[0];
    assert.strictEqual(l.host, 'evil-site.example', u);
    assert.ok(l.flags.includes('at-trick') && !l.flags.includes('official'), u);
  }
  for (const u of ['https://www.gov.tw官方》@evil-site.example/a', 'https://www.gov.tw／login@evil-site.example', 'https：／／www.gov.tw？a@evil-site.example/a', 'https://www.gov.tw℀@evil-site.example/a', 'https:\\\\www.gov.tw／login@evil-site.example', 'https:///www.gov.tw／login@evil-site.example', 'https://www.gov.tw，信箱：a@evil-site.example', 'https://www.gov.tw，service@evil-site.example/login', 'https://shop.github.io,a@evil.github.io/x', 'https://www.gov.tw' + 'x'.repeat(300) + '@evil-site.example/a']) {
    assert.ok(E.analyze(`請點 ${u}`).links[0].flags.includes('at-trick'), u.slice(0, 40));
  }
  // 自家網址後面緊接自家信箱，不是障眼法；中間的字也不能被當成網址吃掉
  const mail = E.analyze('官網https://www.abc.com.tw，您的帳戶異常請寄abc@gmail.com');
  assert.deepStrictEqual([mail.links[0].host, mail.links[0].flags.includes('at-trick')], ['www.abc.com.tw', false]);
  assert.ok(!E.analyze('https://www.abc.com.tw,service@abc.com.tw').links[0].flags.includes('at-trick'));
});

test('灌一大串重複字也不會卡住（每種 2 萬字，3 秒內）', () => {
  for (const u of [' ', '\t', 'line id ', 'line id' + ' '.repeat(50), '加line a', "http://a'", 'com.', 'a', 'à', '保.', '不會', '\n']) {
    const text = u.repeat(Math.ceil(20000 / u.length)).slice(0, 19999) + '!';
    const t0 = Date.now();
    E.analyze(text);
    assert.ok(Date.now() - t0 < 3000, `${JSON.stringify(u.slice(0, 10))} 花了 ${Date.now() - t0} 毫秒`);
  }
});

test('銀行、警方真的在提醒的句子，還是不該誤報', () => {
  for (const text of [
    '本行不會以電話、簡訊要求您提供密碼、交付提款卡，請安心。',
    '提醒您，檢察官不會派人收取現金，也沒有監管帳戶，請掛斷電話並撥165查證。',
    '您的轉帳驗證碼為 482913，5 分鐘內有效，請勿透露給他人。',
    '【銀行】轉帳交易密碼 482913，請勿將密碼告知他人。',
    '請勿輕易點擊不明連結、提供個資，或依指示操作ATM。',
    '防詐宣導：標榜保證獲利、穩賺不賠的投資都是詐騙，請勿加入。',
    '小心假投資詐騙，歹徒以保證獲利吸引民眾加入LINE群組，有疑問請撥165查證。',
    '請同仁把存摺影本交給會計人員，謝謝。'
  ]) assert.strictEqual(E.analyze(text).level, 'none', text);
});

test('隨機湊 2 萬個怪網址：工具說是官方的，瀏覽器一定也連到同一個官方網站', () => {
  const parts = ['https://', 'http://', 'https:\\\\', 'HTTPS://', 'www.', 'www.gov.tw', 'gov.tw', 'google.com', 'fetc.net.tw', 'esunbank.com.tw', 'evil.example', 'evil.top', 'github.io', '@', '@@', ':', ':443', ':x', '/', '//', '\\', '／', '？', '＃', '＼', '℀', '%2e', '%2F', '%40', '..', '.', '/../', '/%2e%2e/', '?', '#', ',', '，', '、', '。', '「', '》', "'", '"', '$', '信箱', 'a', '-', 'maps', 'url?q=', 'xn--', 'ｇｏｖ', '①', 'ß', '\u200b', '\u00ad'];
  let seed = 20261224;
  const pick = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 2147483648 * n); };
  let official = 0;
  for (let i = 0; i < 20000; i++) {
    let raw = parts[pick(4)];
    for (let k = 2 + pick(7); k > 0; k--) raw += parts[4 + pick(parts.length - 4)];
    const links = E.analyze(raw, { model: null }).links.filter((l) => l.flags.includes('official'));
    if (!links.length) continue;
    official++;
    let real;
    try { real = new URL(raw).hostname.replace(/\.$/, ''); } catch (e) { continue; } // 瀏覽器也打不開
    if (!/^[a-z0-9.\-]+$/.test(real)) continue; // 這種主機名註冊不到
    if (/[，、。「》"']/.test(raw)) continue; // 中文標點會把網址切斷，連去哪裡要看哪個 App，上面另外測
    assert.ok(links.some((l) => new URL(/^https?:/.test(l.url) ? l.url : 'https://' + l.url).hostname.replace(/\.$/, '') === real), JSON.stringify(raw) + ' → ' + real + '，工具說 ' + links.map((l) => l.host));
  }
  assert.ok(official > 200, `官方網址只湊出 ${official} 個，這題等於沒考`);
});
