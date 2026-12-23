/*
 * tw-scam-guard 判斷引擎（台灣繁體中文詐騙訊息規則）
 * Copyright 2026 林其衞 (Larry) — Apache License 2.0
 * 純 JavaScript、沒有外部套件、不連網；node 與瀏覽器共用。
 */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) {
    var lists = null;
    try { lists = require('./lists.js'); } catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e; }
    var model = null;
    try { model = require('./model.js'); } catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e; }
    module.exports = factory(lists, model);
  } else {
    root.TWSG = factory(root.TWSG_LISTS || null, root.TWSG_MODEL || null);
  }
})(typeof self !== 'undefined' ? self : this, function (defaultLists, defaultModel) {
  'use strict';

  var MAX_INPUT = 20000;

  /* ---------- 1. 正規化 ---------- */

  // 只收詐騙訊息常見字的簡→繁對照，每組兩個字
  var PAIRS = '账帳 帐帳 链鏈 证證 监監 户戶 银銀 网網 络絡 码碼 验驗 认認 资資 货貨 单單 签簽 条條 结結 冻凍 费費 缴繳 过過 奖獎 ' +
    '领領 机機 关關 联聯 点點 击擊 汇匯 录錄 设設 备備 应應 时時 间間 个個 们們 这這 请請 输輸 异異 错錯 误誤 续續 订訂 购購 买買 ' +
    '卖賣 场場 库庫 风風 险險 师師 带帶 获獲 稳穩 赚賺 赔賠 亏虧 内內 线線 群群 组組 载載 软軟 体體 连連 电電 话話 询詢 问問 题題 ' +
    '处處 协協 议議 则則 号號 换換 坏壞 丢丟 钱錢 转轉 紧緊 帮幫 军軍 医醫 长長 国國 际際 运運 递遞 邮郵 达達 宝寶 贷貸 额額 审審 ' +
    '办辦 务務 员員 检檢 调調 扣扣 还還 区區 台台 湾灣 车車 税稅 补補 贴貼 厂廠 职職 业業 满滿 优優 质質 发發 现現 开開 启啟 闭閉 ' +
    '确確 实實 书書 报報 财財 经經 济濟 价價 币幣 矿礦 头頭 为為 从從 东東 两兩 严嚴 临臨 义義 习習 亲親 仓倉 众眾 会會 传傳 伪偽 ' +
    '侦偵 债債 储儲 党黨 兰蘭 写寫 冲沖 决決 况況 凭憑 划劃 刘劉 创創 删刪 别別 剂劑 剧劇 劝勸 动動 励勵 劳勞 势勢 华華 卫衛 厅廳 ' +
    '历歷 压壓 县縣 参參 双雙 变變 叶葉 后後 吓嚇 吕呂 听聽 响響 团團 园園 围圍 图圖 圆圓 块塊 坚堅 够夠 夺奪 妇婦 妈媽 孙孫 学學 ' +
    '宁寧 宠寵 宫宮 宽寬 宾賓 对對 寻尋 导導 寿壽 将將 尔爾 层層 届屆 属屬 岁歲 岛島 帅帥 帜幟 帧幀 并並 广廣 庄莊 庆慶 庙廟 废廢 ' +
    '弃棄 张張 弹彈 强強 归歸 当當 彦彥 彻徹 径徑 忆憶 忧憂 怀懷 态態 总總 恋戀 恶惡 恼惱 悬懸 惊驚 惧懼 惨慘 愿願 戏戲 战戰 扑撲 ' +
    '执執 扩擴 扫掃 扬揚 扰擾 抚撫 抛拋 抢搶 护護 担擔 拟擬 拥擁 拦攔 拨撥 择擇 挂掛 挡擋 挤擠 挥揮 捞撈 损損 捡撿 据據 掷擲 揽攬 ' +
    '搀攙 搁擱 搅攪 携攜 摄攝 摆擺 摇搖 敌敵 数數 断斷 无無 旧舊 显顯 晒曬 晓曉 暂暫 术術 杂雜 权權 来來 杨楊 极極 构構 枪槍 柜櫃 ' +
    '标標 栏欄 树樹 样樣 档檔 桥橋 梦夢 楼樓 欢歡 欧歐 残殘 毕畢 汉漢 汤湯 沟溝 没沒 沪滬 泪淚 泽澤 洁潔 洒灑 浅淺 浊濁 测測 浓濃 ' +
    '涛濤 润潤 涨漲 渐漸 渔漁 温溫 游遊 湿濕 滚滾 滤濾 滨濱 滩灘 潜潛 灭滅 灯燈 灵靈 灾災 炉爐 烁爍 烂爛 烛燭 烟煙 烦煩 烧燒 烫燙 ' +
    '热熱 爱愛 爷爺 状狀 犹猶 独獨 狱獄 猪豬 猫貓 献獻 环環 画畫 畅暢 疗療 疯瘋 盐鹽 盖蓋 盗盜 盘盤 着著 矫矯 砖磚 础礎 硕碩 碍礙 ' +
    '礼禮 祸禍 离離 种種 积積 称稱 穷窮 窃竊 窝窩 竞競 笔筆 笼籠 筑築 筛篩 简簡 篮籃 类類 粮糧 纠糾 红紅 约約 级級 纪紀 纯純 纱紗 ' +
    '纲綱 纳納 纵縱 纷紛 纸紙 纹紋 纺紡 纽紐 练練 绅紳 细細 织織 终終 绍紹 绑綁 绒絨 绕繞 绘繪 给給 绝絕 绞絞 统統 绢絹 绣繡 继繼 ' +
    '绩績 绪緒 绳繩 维維 绵綿 综綜 绿綠 缆纜 缉緝 缓緩 缔締 缕縷 编編 缘緣 缚縛 缝縫 缠纏 缩縮 罗羅 罚罰 罢罷 职職 联聯 聪聰 肃肅 ' +
    '肠腸 肤膚 肿腫 胀脹 胁脅 胆膽 胜勝 胶膠 脉脈 脏髒 脑腦 脚腳 脱脫 脸臉 腾騰 舰艦 舱艙 艰艱 艳艷 艺藝 节節 苏蘇 苹蘋 范範 荐薦 ' +
    '荡蕩 荣榮 药藥 莱萊 莲蓮 营營 萧蕭 萨薩 蒋蔣 蓝藍 虏虜 虑慮 虚虛 虫蟲 虽雖 虾蝦 蚀蝕 蚁蟻 蚂螞 蛮蠻 补補 衬襯 袜襪 装裝 裤褲 ' +
    '见見 观觀 规規 视視 览覽 觉覺 触觸 誉譽 计計 认認 讥譏 讨討 让讓 训訓 议議 讯訊 记記 讲講 讳諱 许許 论論 讼訟 讽諷 访訪 诀訣 ' +
    '评評 识識 诈詐 诉訴 诊診 词詞 诏詔 译譯 试試 诗詩 诚誠 诞誕 诡詭 该該 详詳 诫誡 诬誣 语語 诱誘 诲誨 说說 诵誦 诸諸 诺諾 读讀 ' +
    '课課 谁誰 谅諒 谈談 谊誼 谋謀 谍諜 谎謊 谐諧 谓謂 谢謝 谣謠 谤謗 谦謙 谨謹 谭譚 谱譜 贝貝 贞貞 负負 贡貢 责責 贤賢 败敗 贩販 ' +
    '贪貪 贫貧 贬貶 贮貯 贯貫 贰貳 贱賤 贵貴 贸貿 贺賀 贼賊 贾賈 贿賄 赁賃 赂賂 赃贓 赈賑 赊賒 赋賦 赌賭 赎贖 赏賞 赐賜 赖賴 赘贅 ' +
    '赛賽 赞贊 赠贈 赢贏 赵趙 赶趕 趋趨 跃躍 践踐 踪蹤 轧軋 轨軌 轩軒 轮輪 轰轟 轻輕 较較 辅輔 辆輛 辈輩 辉輝 辑輯 辖轄 辞辭 辩辯 ' +
    '边邊 辽遼 迁遷 迈邁 远遠 违違 迟遲 迹跡 适適 选選 逊遜 逻邏 遗遺 邓鄧 邹鄒 邻鄰 郑鄭 酱醬 酿釀 释釋 里裡 鉴鑒 针針 钉釘 钓釣 ' +
    '钝鈍 钞鈔 钟鐘 钠鈉 钢鋼 钥鑰 钦欽 钩鉤 钮鈕 钳鉗 钻鑽 铁鐵 铃鈴 铅鉛 铜銅 铝鋁 铭銘 铲鏟 铺鋪 销銷 锁鎖 锅鍋 锈鏽 锋鋒 锐銳 ' +
    '锚錨 锡錫 锣鑼 锤錘 锦錦 键鍵 锯鋸 锻鍛 镀鍍 镇鎮 镜鏡 门門 闪閃 闯闖 闲閒 闷悶 闸閘 闹鬧 闻聞 阀閥 阁閣 阅閱 阐闡 阔闊 队隊 ' +
    '阳陽 阴陰 阵陣 阶階 陆陸 陈陳 陕陝 陨隕 随隨 隐隱 隶隸 难難 雾霧 静靜 韦韋 韧韌 韩韓 页頁 顶頂 顷頃 项項 顺順 须須 顽頑 顾顧 ' +
    '顿頓 颁頒 颂頌 预預 颅顱 颇頗 颈頸 频頻 颗顆 颜顏 飘飄 飞飛 饥飢 饭飯 饮飲 饰飾 饱飽 饲飼 饵餌 饶饒 饺餃 饼餅 饿餓 馆館 馈饋 ' +
    '马馬 驭馭 驮馱 驯馴 驰馳 驱驅 驳駁 驴驢 驶駛 驻駐 驼駝 驾駕 骂罵 骄驕 骆駱 骇駭 骑騎 骗騙 骚騷 鱼魚 鲁魯 鲜鮮 鸟鳥 鸡雞 鸣鳴 ' +
    '鸭鴨 鸿鴻 鹅鵝 鹤鶴 鹰鷹 麦麥 黄黃 齐齊 齿齒 龄齡 龙龍 龟龜';
  var SIMP = {};
  PAIRS.split(' ').forEach(function (p) { if (p.length === 2 && p[0] !== p[1]) SIMP[p[0]] = p[1]; });

  function baseNormalize(text) {
    var t = String(text == null ? '' : text).slice(0, MAX_INPUT);
    t = t.replace(/[\u200B-\u200F\u2060\uFEFF\u00AD\uFE0F\u20E3]/g, '');
    // 瀏覽器把 https:\\、https:/// 都當成 https://
    t = t.replace(/[hｈ][tｔ][tｔ][pｐ]([sｓ]?)[:：][\\\/／＼]{2,}/gi, function (_, sec) { return (sec ? 'https' : 'http') + '://'; });
    // 「https://www.gov.tw／login@壞網站」：瀏覽器不把全形的／？＃當分隔，真正連去的是 @ 後面；
    // 凡是轉成半形會變出分隔符號的字，先換成 - 才看得出來
    t = t.replace(/(https?:\/\/)([^\s\/?#\\]*)(?=@)/g, function (_, head, user) {
      return head + user.replace(/[^\x00-\x7f]/g, function (c) { return /[\/?#\\@:]/.test(c.normalize('NFKC')) ? '-' : c; });
    });
    t = t.normalize('NFKC').replace(/[\u200B-\u200F\u2060\uFEFF\u00AD\uFE0F\u20E3]/g, '').toLowerCase();
    t = t.replace(/[^\S\n]{2,}/g, ' ').replace(/\n{3,}/g, '\n\n'); // 一長串空白先縮短，後面的比對才不會卡住
    t = t.replace(/hxxp/g, 'http').replace(/\[\.\]|\(\.\)|\[dot\]/g, '.');
    t = t.replace(/(\/\/[a-z0-9\-]+|[a-z0-9\-]{2,})。(com|tw|net|cc|top|shop|xyz|ly|me)(?![a-z])/g, '$1.$2');
    return t;
  }

  function compact(t) {
    var out = '';
    for (var ch of t) out += SIMP[ch] || ch;
    out = out.replace(/臺/g, '台').replace(/賬/g, '帳').replace(/滙|彙款/g, '匯款');
    out = out.replace(/匯款款/g, '匯款').replace(/\p{Extended_Pictographic}/gu, '');
    // 中文字之間插符號或空白（例：保.證.獲.利、匯 款）
    out = out.replace(/(?<=\p{Script=Han})[ \t*_·•・‧.~^|=+\-\/\\'"`]+(?=\p{Script=Han})/gu, '');
    // LINE 的各種寫法
    out = out.replace(/(?<![a-z])l[ \t*_·•・.\-]*[i1|l][ \t*_·•・.\-]*n[ \t*_·•・.\-]*[e3](?![a-z])/g, 'line');
    out = out.replace(/ㄌ[ \t]*ㄞ[ \t]*ˋ?/g, 'line').replace(/籟/g, '賴').replace(/瀨(?=群|id)/g, '賴').replace(/賴(?=id|群|好友)/g, 'line');
    out = out.replace(/(加|私|密|我的|官方|專員|老師|助理)[ \t]*賴(?![帳皮著以床])/g, '$1line');
    out = out.replace(/賴(?=[ \t]*[:：])/g, 'line');
    out = out.replace(/(?<=\p{Script=Han})[ \t]+|[ \t]+(?=\p{Script=Han})/gu, '');
    out = out.replace(/a[ \t.\-]*t[ \t.\-]*m(?![a-z])/g, 'atm');
    return out;
  }

  /* ---------- 2. 連結 ---------- */

  var TLDS = 'com|net|org|tw|cc|top|shop|xyz|vip|icu|site|store|online|info|app|io|me|ly|co|is|gl|ee|do|at|gd|cn|hk|jp|kr|us|uk|ru|in|biz|club|live|life|fun|work|click|link|buzz|lat|cyou|cfd|sbs|bond|asia|pro|tv|ws|pw|tk|ml|ga|cf|gq|mobi|tech|space|world|today|win|bid|loan|monster|quest|rest|help|support|page|dev|sh|st|to|im|vc|la|ai|gov|edu';
  var URL_RE = new RegExp(
    // 「https://看起來的網站@真正連去的網站」：@ 前面不管夾什麼都要一起讀，不能讀到標點就停（夾中文的最多看 40 字）
    '(?:https?:\\/\\/(?:[^\\s\\/?#\\\\\\u3400-\\u9fff]*|[^\\s\\/?#\\\\]{1,40})@[a-z0-9\\u00e0-\\u024f\\u0370-\\u04ff][^\\s<>"\'，。！？、；「」『』（）【】《》\\u3000]*)' +
    '|(?:https?:\\/\\/[^\\s<>"\'，。！？、；「」『』（）【】《》\\u3000]+)' +
    '|(?<![a-z0-9@._\\-\\u00e0-\\u024f\\u0370-\\u04ff])(?:[a-z0-9\\u00e0-\\u024f\\u0370-\\u04ff][a-z0-9\\u00e0-\\u024f\\u0370-\\u04ff\\-]*\\.)+(?:(?:' + TLDS + ')(?![a-z0-9\\-@])|xn--[a-z0-9\\-]+)(?:[\\/?#:][a-z0-9\\-._~:\\/?#\\[\\]@!$&()*+,;=%]*)?', 'g');

  var TWO_LEVEL = /\.(com|net|org|gov|edu|idv|game|ebiz|club|mil)\.tw$|\.(com|net|org|gov)\.(cn|hk)$|\.(co|or|ne|go)\.(jp|kr|uk)$|\.com\.(au|sg|my)$/;
  var SHARED_SUFFIX = ['github.io', 'pages.dev', 'workers.dev', 'netlify.app', 'vercel.app', 'web.app', 'firebaseapp.com', 'blogspot.com', 'weebly.com', 'wixsite.com', 'cloudfront.net', 'cloudflare.net', 'herokuapp.com', 'eu.cc', 'it.com', 'sites.google.com', 'trycloudflare.com', 'ngrok.io', 'ngrok-free.app', 'r2.dev'];
  var SHORTENERS = ['bit.ly', 'reurl.cc', 'pse.is', 'lihi.cc', 'lihi1.com', 'lihi2.com', 'lihi3.com', 'lihi.tv', 'tinyurl.com', 'ppt.cc', 't.ly', 'is.gd', 'goo.gl', 'rb.gy', 'cutt.ly', 'shorturl.at', 'ow.ly', 'buff.ly', 't.co', 's.id', 'rebrand.ly', '0rz.tw', 'myppt.cc', 'supr.link', 'maac.io', 'picsee.io', 'psee.io', 'tiny.cc', 'v.gd', 'gg.gg', 'lurl.cc'];
  var ODD_TLD = /\.(top|shop|xyz|vip|icu|cyou|cfd|sbs|bond|click|buzz|lat|monster|quest|rest|cc|tk|ml|ga|cf|gq|loan|win|bid|pw|site|store|online|live|fun|work)$/;
  var OFFICIAL = ['gov.tw', 'edu.tw', 'bot.com.tw', 'landbank.com.tw', 'tcb-bank.com.tw', 'firstbank.com.tw', 'hncb.com.tw', 'bankchb.com', 'chb.com.tw', 'megabank.com.tw', 'cathaybk.com.tw', 'cathaylife.com.tw', 'cathay-ins.com.tw', 'cathaysec.com.tw', 'ctbcbank.com', 'esunbank.com', 'esunbank.com.tw', 'taishinbank.com.tw', 'fubon.com', 'sinopac.com', 'feib.com.tw', 'scsb.com.tw', 'linebank.com.tw', 'skbank.com.tw', 'ubot.com.tw', 'yuantabank.com.tw', 'yuanta.com.tw', 'kgibank.com.tw', 'rakuten-bank.com.tw', 'nextbank.com.tw', 't-cat.com.tw', 'hct.com.tw', 'ecan.com.tw', '7-11.com.tw', '7-eleven.com.tw', 'family.com.tw', 'fetc.net.tw', 'cht.com.tw', 'emome.net', 'taiwanmobile.com', 'fetnet.net', 'taipower.com.tw', 'thsrc.com.tw', 'shopee.tw', 'momoshop.com.tw', 'pchome.com.tw', 'books.com.tw', 'ruten.com.tw', 'apple.com', '104.com.tw', '1111.com.tw', '591.com.tw'];
  // 這幾家只認下面列的主機名：同一個網域底下也有任何人都能放東西的地方
  var OFFICIAL_HOST = ['google.com', 'myaccount.google.com', 'support.google.com', 'maps.google.com', 'play.google.com', 'pay.google.com', 'maps.app.goo.gl', 'hinet.net', 'microsoft.com', 'account.microsoft.com', 'support.microsoft.com', 'store.line.me', 'access.line.me', 'help.line.me', 'terms.line.me'];
  // 大家都能建表單、檔案、粉專、影片的平台：網域是真的，內容是誰放的不知道
  var USER_PAGE = ['google.com', 'forms.gle', 'youtube.com', 'youtu.be', 'facebook.com', 'fb.me', 'instagram.com', 'forms.office.com', 'forms.microsoft.com', 'onedrive.live.com', '1drv.ms', 'line.me', 'hinet.net'];
  var GOOGLE_OK = /^\/*(maps(\/|$)|$)/; // google.com 的搜尋、登入等頁都能轉去別的網站，只有首頁和地圖算官方
  var MAIL_HOST = ['gmail.com', 'yahoo.com', 'yahoo.com.tw', 'hotmail.com', 'outlook.com', 'live.com', 'icloud.com', 'msn.com', 'msa.hinet.net', 'proton.me'];
  var FRIEND_LINK = /^(https?:\/\/)?((page\.)?line\.me|lin\.ee)\//;
  // 品牌字樣出現在網域裡、但網域不是官方 → 假冒嫌疑。ANY 是子字串比對，PART 要整段相同
  var BRAND_ANY = ['cathaybk', 'ctbc', 'esunbank', 'fubon', 'taishin', 'sinopac', 'megabank', 'firstbank', 'linebank', 'shopee', 'fetc', 'taipower', 't-cat', 'tcat', 'momoshop', 'pchome', 'thsrc', 'chunghwa', 'twpost', 'etax'];
  var BRAND_PART = ['post', 'esun', 'cathay', 'line', 'cht', 'hct', 'apple', 'google', 'facebook', 'nhi', 'npa', 'fsc', 'moj', 'mvdis'];

  function endsWithDomain(host, d) { return host === d || host.endsWith('.' + d); }

  function registrable(host) {
    for (var s of SHARED_SUFFIX) {
      if (host.endsWith('.' + s)) return host.slice(0, -s.length - 1).split('.').pop() + '.' + s;
    }
    var p = host.split('.');
    return p.slice(TWO_LEVEL.test(host) ? -3 : -2).join('.');
  }

  // 瀏覽器實際會連去的主機名和路徑（../、%2e、大小寫、全形都照瀏覽器的規則）；解不開就回 null
  function browserView(url) {
    try {
      var u = new URL(/^https?:/.test(url) ? url : 'https://' + url);
      var path = u.pathname;
      try { path = decodeURIComponent(path); } catch (e) { /* 壞掉的編碼就看原字 */ }
      return { host: u.hostname.replace(/^www\./, '').replace(/\.$/, ''), path: path, plain: !u.username && !u.password };
    } catch (e) { return null; }
  }

  // 「https://店家網址,信箱:service@店家網址」：只是網址後面接信箱。
  // 信箱後面不能再有東西，而且要是同一個網站或 Gmail 這類信箱
  function isMailAfter(front, authority, rest) {
    if (front.indexOf('.') < 0 || rest !== authority || authority.split('@').length !== 2) return false;
    var gap = authority.slice(front.length).split('@')[0], back = authority.split('@')[1].replace(/\.+$/, '');
    if (!/^[,;、。:\u3400-\u9fff]/.test(gap) || !/^[a-z0-9.\-]+$/.test(back)) return false;
    return back === front.replace(/^www\./, '') || MAIL_HOST.indexOf(back) >= 0;
  }

  function parseLink(raw) {
    var url = raw.replace(/[.,;:!?)\]]+$/, '');
    var rest = url.replace(/^https?:\/\//, '');
    var authority = rest.split(/[\/?#\\]/)[0];
    var hasAt = authority.indexOf('@') >= 0;
    var front = (authority.match(/^[a-z0-9.\-]+/) || [''])[0].replace(/[.\-]+$/, '');
    if (hasAt && isMailAfter(front, authority, rest)) {
      url = url.slice(0, url.indexOf(authority) + front.length);
      rest = authority = front;
      hasAt = false;
    }
    var host = authority.split('@').pop().replace(/:\d*$/, '').replace(/^\.+|\.+$/g, '');
    if (!host || host.indexOf('.') < 0) return null;
    var bare = host.replace(/^www\./, '');
    var isIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(host);
    var domain = isIp ? host : registrable(bare);
    var flags = [];
    var shared = SHARED_SUFFIX.some(function (s) { return endsWithDomain(bare, s); });
    var friend = !hasAt && FRIEND_LINK.test(url);
    var real = browserView(url);
    // google.com/url?q=… 會轉去別的網站
    var redirect = endsWithDomain(bare, 'google.com') && (!real || /^\/+(url|amp)\b/.test(real.path));
    var official = !hasAt && !shared && !friend && !redirect && !!real && real.plain && real.host === bare &&
      ((OFFICIAL_HOST.indexOf(bare) >= 0 && (bare !== 'google.com' || GOOGLE_OK.test(real.path))) || OFFICIAL.some(function (d) { return endsWithDomain(bare, d); }));
    var userPage = !official && !friend && USER_PAGE.some(function (d) { return endsWithDomain(bare, d); });
    if (official) flags.push('official');
    if (friend) flags.push('friend');
    if (userPage) flags.push('user-page');
    if (redirect || (!official && SHORTENERS.indexOf(domain) >= 0)) flags.push('short');
    if (hasAt) flags.push('at-trick');
    if (!official && !friend) {
      if (isIp) flags.push('ip');
      if (/(^|\.)xn--/.test(host) || /[^\x00-\x7f]/.test(host)) flags.push('punycode');
      if (!isIp && ODD_TLD.test(domain) && flags.indexOf('short') < 0) flags.push('odd-tld');
      if (shared) flags.push('free-host');
      if (!isIp && !userPage && flags.indexOf('short') < 0) {
        var parts = bare.split(/[.\-]/);
        var govLike = /(^|[.\-])gov([.\-]|$)|gov-?tw/.test(bare) && !/\.gov$/.test(bare);
        var brand = BRAND_ANY.some(function (b) { return bare.indexOf(b) >= 0; }) ||
          BRAND_PART.some(function (b) { return parts.indexOf(b) >= 0; });
        if (govLike) flags.push('fake-gov'); else if (brand) flags.push('lookalike');
      }
    }
    return { url: url, host: host, domain: domain, flags: flags };
  }

  function extractLinks(t) {
    var found = t.match(URL_RE) || [];
    var seen = {}, out = [];
    for (var f of found) {
      var l = parseLink(f);
      if (l && !seen[l.url]) { seen[l.url] = 1; out.push(l); }
      if (out.length >= 30) break;
    }
    return out;
  }

  /* ---------- 3. 名單（雜湊前綴） ---------- */

  var K = [];
  (function () {
    for (var n = 2; K.length < 64; n++) {
      var prime = true;
      for (var d = 2; d * d <= n; d++) if (n % d === 0) { prime = false; break; }
      if (prime) K.push((Math.pow(n, 1 / 3) * 4294967296) >>> 0);
    }
  })();

  function sha256(str) {
    var bytes = new TextEncoder().encode(str);
    var len = ((bytes.length + 9 + 63) >> 6) << 6;
    var buf = new Uint8Array(len);
    buf.set(bytes); buf[bytes.length] = 0x80;
    var dv = new DataView(buf.buffer);
    dv.setUint32(len - 4, bytes.length * 8);
    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    var W = new Int32Array(64);
    function r(x, n) { return (x >>> n) | (x << (32 - n)); }
    for (var off = 0; off < len; off += 64) {
      for (var i = 0; i < 16; i++) W[i] = dv.getInt32(off + i * 4);
      for (i = 16; i < 64; i++) {
        var a0 = W[i - 15], a1 = W[i - 2];
        W[i] = (W[i - 16] + (r(a0, 7) ^ r(a0, 18) ^ (a0 >>> 3)) + W[i - 7] + (r(a1, 17) ^ r(a1, 19) ^ (a1 >>> 10))) | 0;
      }
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (i = 0; i < 64; i++) {
        var t1 = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + W[i]) | 0;
        var t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      [a, b, c, d, e, f, g, h].forEach(function (v, j) { H[j] = (H[j] + v) | 0; });
    }
    return H.map(function (v) { return (v >>> 0).toString(16).padStart(8, '0'); }).join('');
  }

  var decoded = new WeakMap();
  function listBytes(lists) {
    var b = decoded.get(lists);
    if (!b) {
      var bin = atob(lists.data);
      b = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
      decoded.set(lists, b);
    }
    return b;
  }

  function inList(host, lists) {
    var bytes = listBytes(lists), n = lists.prefixBytes;
    var want = sha256(host).slice(0, n * 2);
    var lo = 0, hi = bytes.length / n - 1;
    while (lo <= hi) {
      var mid = (lo + hi) >> 1, hex = '';
      for (var i = 0; i < n; i++) hex += (bytes[mid * n + i] < 16 ? '0' : '') + bytes[mid * n + i].toString(16);
      if (hex === want) return true;
      if (hex < want) lo = mid + 1; else hi = mid - 1;
    }
    return false;
  }

  // 比對完整主機名，再往上比到主網域為止（不做子字串比對，也不比共用平台的根網域）
  function isListed(link, lists) {
    if (!lists) return false;
    var p = link.host.replace(/^www\./, '').split('.');
    var min = link.domain.split('.').length;
    for (var i = 0; p.length - i >= min; i++) {
      if (inList(p.slice(i).join('.'), lists)) return true;
    }
    return false;
  }

  /* ---------- 4. 特徵 ---------- */

  var SIG = {
    guarantee: /保證(獲利|賺|收益|中籤)|穩賺|包賺|只賺不賠|不賠錢|零風險.{0,6}(獲利|投資|報酬)|(獲利|報酬率?|收益|日賺).{0,6}(\d{2,}%|翻倍)|保本保息|高報酬低風險/,
    stock: /飆股|(投資|股票|存股|理財|當沖|操盤|選股)(秘笈|祕笈|群組?|社團|老師|班|教學|助理|分享|獲利|計畫|計劃|機器人|app)|持股(健檢|診斷)|老師帶(單|你|操作)|帶單|內(線|部)消息|內線|教(你|妳)(買|投資|操作)(虛擬|股|外匯|黃金)|申購(新股|抽籤)|漲停|虛擬(貨)?幣.{0,8}(投資|獲利|套利)|明牌|usdt|泰達幣|挖礦|礦機|資金盤|財富自由/,
    investWord: /投資|股票|股市|虛擬幣|虛擬貨幣|比特幣|外匯|黃金期貨/,
    clickLink: /(點|按|開啟|打開|進入|複製|登入|戳)[^。!?\n]{0,8}(連結|鏈接|網址|此處|這裡|下方|下面)|(連結|鏈接|網址)[^。!?\n]{0,8}(查詢|查看|查閱|繳|領|登入|兌換|認證|驗證|更新|申請|確認|辦理|填寫|完成)|(點|戳)(我|此)|掃(描)?[^。!?\n]{0,4}(qr|條碼|二維碼|碼)|(釣魚)?網址\)/,
    addLine: /(加|\+)(入|一下|個|我(的)?|老師|助理|專員|客服)?(的)?(官方)?line|line.{0,4}(id|群|好友|帳號|:)|加(入)?(群組?|好友|社團)|掃(描)?(qr|條碼)|私訊(我|助理|老師)|telegram|飛機軟體|whatsapp/,
    installApp: /下載.{0,10}(app|軟體|程式)|安裝.{0,8}(app|軟體)|\.apk/,
    withdraw: /出金|提領(獲利|收益|獎金|資金)?|領回(本金|獲利)|帳戶解凍|解凍帳戶/,
    feeFirst: /(繳|付|匯|支付|存入|儲值|先收|收取|需|須)[^。!?\n]{0,10}(稅金|所得稅|保證金|擔保金|手續費|風險金|驗證金|認證金|解凍金|服務費|工本費|押金|扣押金|風控金|滯留金|自證金|核實金|公證費|律師費|保險費|開辦費|代辦費)|(稅金|保證金|擔保金|解凍金|手續費).{0,6}(才能|方可|後才|即可).{0,6}(出金|提領|領|撥款|放款)/,
    install: /分期(付款)?(設定)?|重複(扣款|扣繳|訂單|下單|購買)|連續扣款|多扣(款|了)|誤(設|刷|植|扣)|多(刷|收)了|刷(錯|成兩)|自動(續訂|續約|扣款)|升級.{0,4}(vip|會員)|高級會員|批發商|經銷商(身分|資格)|訂單(設定)?(錯誤|異常)/,
    bankOp: /atm|自動(櫃員|提款)機|網(路)?銀(行)?|行動銀行/,
    undo: /解除|取消|退款|退費|認證|驗證|更正|停止扣款|關閉/,
    bankStep: /(依|照|按|聽從|配合)[^。!?\n]{0,8}(指示|步驟|指引)|操作/,
    points: /(遊戲)?點數(卡)?|mycard|gash|apple.{0,3}卡|禮物卡|蘋果卡/,
    askBuy: /(幫|替)我?.{0,6}(買|代購|儲值|刷)|(買|購買).{0,8}(拍照|序號|傳給)|代買|代購/,
    callCs: /客服(人員|專員)?.{0,8}(來電|聯繫|聯絡|協助|指示)|線上客服|銀行專員|金融專員/,
    authority: /偵查隊|檢察(官|署)|地檢署|法院|警察|警官|警局|分局|偵查佐|刑事(警察)?局|調查局|書記官|健保(署|局)|戶政(事務所)?|金管會|國稅局|監理站|電信警察|165專員/,
    caseWord: /涉(嫌|及|案|入)|洗錢|詐欺案|人頭帳戶|冒用|盜用|盜刷|拿(你|您)的(證件|身分證)|傳票|拘提|通緝|收押|羈押|分案|案件|扣押|凍結/,
    escrow: /監管(帳戶|科)|(帳戶|資金|存款|財產).{0,6}(監管|公證|清查|控管)|安全(帳戶|戶頭|專戶)|保管(帳戶|專戶)|國家(帳戶|專戶)|分案(申請|調查)|公證帳戶/,
    secrecy: /偵查不公開|不(可|得|能|要|准)(以?任何方式)?(跟|向|對)?(他人|別人|任何人|家人|行員|警衛)?(透露|告訴|告知|說|提起|洩漏)|(請|要)?(務必)?保密|(別|不要)(跟|告訴|讓)(家人|爸爸?|媽媽?|別人|任何人|老公|老婆)(說|講|知道)?|勿告(知|訴)|勿(透露|洩漏?|讓|跟|向)[^。,!?\n]{0,8}(家人|家屬|他人|別人|任何人|第三[人者]|親友|行員|旁人)|行員[^。!?\n]{0,6}(問|關心)[^。!?\n]{0,8}(就|請|你|妳|您|要|記得|可以)(跟他|回答|回)?(說|講|答)|勿提(及|到)[^。,!?\n]{0,6}(投資|匯款|我們|公司|平台)/,
    transfer: /(幫(你|您)|替(你|您))?(轉接|轉給)(給)?(警|檢|偵)|(幫(你|您))報案/,
    handOver: /(交給|面交|派(人|專員)).{0,12}(現金|款|提款卡|存摺|金條|黃金)|(現金|提款卡|存摺|金條|黃金).{0,10}(交給|面交|收取|取件)|(派|由)(人|專員|外派).{0,8}(收|取)|(專員|人員|警員|書記官)[^。!?\n]{0,4}(到府|上門|到(你|妳|您)家)[^。!?\n]{0,6}(收|取|拿)/,
    newNumber: /換(了)?(新)?(的)?(手機)?(號碼|門號|電話|line)|(這|那)是我(的)?新(的)?(號碼|門號|電話|line|帳號)|(手機|電話)(壞|掉|摔|遺失|不見|進水).{0,25}(號|line|加)|舊(的)?(號碼|line|帳號).{0,8}(不用|停|沒)|猜猜我是誰|還記得我(嗎|是誰)|(重新)?(加|存)(一下)?我(的)?(新)?(line|號碼|電話)/,
    borrow: /借(我|一下|點)?.{0,8}(錢|\d{3,}|[一二兩三四五六七八九十]+[千萬])|借我|(手頭|最近|現在).{0,3}(緊|不方便)|周轉|週轉|(幫|替)我(先)?(匯|轉|墊|付)(?!的)|先(幫我)?墊|(支票|票款).{0,6}(到期|跳票)/,
    urgent: /急(用|需|著|件|事)?|馬上|立(即|刻)|趕快|盡(快|速)|限(時|今|本日|\d+)|今(天|日)(內|之內|前|到期|截止)|(\d+|二十四)小時內|最後(通知|機會|期限|一天)|逾期(未|將|即|不)|否則|以免|將(被)?(停(用|權|話|水|電)|扣款|凍結|註銷|取消|失效|退回|罰)/,
    money: /匯款?|轉帳|付款|支付|儲值|刷卡|入金|打款|繳(費|款|納)|匯到|轉到|轉給/,
    otherAccount: /(朋友|廠商|客戶|同事|會計|別人|另一個|指定)(的)?(帳戶|帳號)/,
    vote: /(幫|請).{0,8}(投(個|一下)?票|按讚|點讚|助力|砍價)|投(我|他)一票|參賽.{0,10}投票/,
    otp: /(驗證|認證|動態|簡訊|手機)(密)?碼|otp/,
    giveMe: /(傳|給|告訴|提供|截圖|發|貼|念|報)(給)?(我|客服|專員)|(幫我)(收|接收).{0,8}(碼|簡訊)|(回傳|回覆).{0,6}(碼|簡訊)/,
    seller: /賣場|賣家|賣貨便|蝦皮|旋轉(拍賣)?|好賣\+?|露天|下(單|標)|訂單|託運|黑貓|交貨便|商品/,
    certify: /未(簽署|簽約|認證|完成|開通|升級)|簽署.{0,10}(條例|條款|協定|協議|聲明|保障)|(誠信|實名|金流|三方|第三方|賣家|帳戶).{0,4}(認證|驗證|協定|協議|保障)|(訂單|帳(號|戶)|款項|賣場).{0,8}(被)?(凍結|攔截|限制|禁售)/,
    cantBuy: /(無法|沒辦法|不能)(下單|結帳|付款|匯款|購買)|(顯示|跳出).{0,10}(凍結|未認證|異常)/,
    prize: /中(獎|了)|抽中|得獎|獲(得|贈).{0,10}(獎|禮金|現金|iphone)|恭喜(您|你)?.{0,8}(獲|中|被選)|幸運(用戶|得主|顧客)|免費(領|送|抽)|領取.{0,4}(獎|禮金|紅包|補助|普發|津貼|現金)/,
    shareScreen: /(分享|共享)(手機)?(螢幕|畫面)|螢幕(分享|共享)|遠端(操作|協助|控制)|anydesk|teamviewer/,
    bill: /停車費|過路費|通行費|etc(?![a-z])|電信費|電話費|水費|電費|瓦斯費|罰單|罰鍰|違規|稅款|健保費|帳單|月費|會員費|運費|關稅/,
    overdue: /未(繳|付|結清)|欠(費|款|繳)|逾(期|時)|滯納|尚(有|未).{0,8}(繳|款|費)|扣款失敗|繳費失敗|停(用|話|水|電)/,
    parcel: /(包裹|貨件|快遞|物流|郵件).{0,14}(失敗|無法|異常|滯留|退回|暫(停|扣|存)|地址(錯|不)|有誤|不(完整|正確|詳))|(地址|門牌).{0,6}(錯誤|有誤|不完整).{0,20}(配送|包裹|派送)|(重新)?(填寫|確認|更新)(收件|配送)(地址|資訊|資料)/,
    account: /(帳(號|戶)|信用卡|會員|網銀|服務|電子支付).{0,12}(異常|凍結|停用|鎖定|暫停|限制|風險|盜用|盜刷|失效|到期|註銷)|(異常|不明|可疑)(登入|交易|消費)|(點數|積分|里程).{0,14}(到期|失效|清零|歸零|兌換)|退稅|普發|(補助|津貼).{0,8}(領取|申請|登記)|更新.{0,6}(載具|資料|認證|綁定)/,
    credential: /(登入|登錄)[^。!?\n]{0,6}(網(路)?銀(行)?|信用卡)[^。!?\n]{0,6}(認證|驗證|解除)|(輸入|填寫|提供|更新|確認|核對|驗證).{0,12}(卡號|信用卡|安全碼|cvv|密碼|身分證|驗證碼|個人資料|帳戶資料|銀行帳(號|戶))|(身分|身份|信用卡|帳戶)(驗證|認證|核實)/,
    giveCard: /(提款卡|金融卡|存(摺|簿)(?!影本|封面|照))[^。!?\n]{0,8}(交(給|付|出)|拿給)[^。!?\n]{0,6}(專員|人員|外派|警|檢|書記|快遞|司機|客服|對方)|(提款卡|金融卡|存(摺|簿))[^。!?\n]{0,10}(代為保管|代管|裝(進|在)?信封)|(寄|交(付|給|出)?|提供|出租|出借|(?<![房月繳收付])租(?![金屋房客約])|借|收購|放(到|在|入|置))[^。!?\n]{0,14}(提款卡|金融卡|存(摺|簿)|網(路)?銀(行)?(帳(號|密)|密碼)|帳戶|sim卡|門號卡)|(提款卡|金融卡|存(摺|簿)|卡片)[^。!?\n]{0,14}(寄(到|出|給|至|過來)|置物櫃|空軍一號|補貼|租金)|(帳戶|帳本|本子|卡片)(出租|租借|收購)|約定(轉帳)?帳(戶|號).{0,12}(設定|綁定)|(設定|綁定).{0,6}約定(轉帳)?帳/,
    job: /(家庭|手工)代工|在家(工作|兼職|賺)|兼職|打工|高薪|日(薪|領|入|賺)|月(入|薪|領)\d|免經驗|打字員|刷單|刷評|按讚(賺|任務)|任務(返|賺)|出國工作|柬埔寨|緬甸|杜拜.{0,6}(工作|高薪)/,
    easyPay: /(日(薪|領|入|賺)|時薪|一天)(賺)?\$?\d[\d,]{3,}|月(入|薪|領)\$?([1-9]\d{5}|[1-9]\d?萬)|輕鬆(賺|月入|日領|兼職)|(躺|動手指)(著)?賺|(無需|不用|免)(出門|經驗|學歷).{0,20}(賺|薪|領)/,
    romance: /軍醫|機長|戰地|維和|聯合國|石油(工程師|鑽井)|海外(工程師|醫生|工作)|(人在|派駐)國外|(在|派駐)(敘利亞|葉門|阿富汗|伊拉克)/,
    parcelAbroad: /包裹|行李|禮物|箱子|黃金|美金|遺產|關稅|清關|海關|運費|機票|醫藥費|退伍|休假(申請)?/,
    sweet: /親愛的|寶貝|想你|愛你|緣分|未來(一起|我們)|結婚/,
    rent: /租(屋|房|金|客)?|套房|雅房|整層|房東|看房|看屋/,
    deposit: /付訂(?!單|閱|購)|訂金|定金|斡旋金|保留金|押金|意向金/,
    payFirst: /先(付|匯|繳|轉|收|支付)|(付|匯|繳).{0,10}(才|後)(能|可|可以)?.{0,4}(看|保留|簽)|預付/,
    noView: /(看(房|屋)|簽約)(之)?前|不(方便|能|開放)(看(房|屋))|(人|目前)在(國外|外地|外島|出差)|沒辦法(帶看|讓你看)|很多人(在)?(排隊|詢問|要看|要租)|排(隊|看)|晚了就(沒|被)|寄鑰匙/,
    gamePoints: /遊戲點數|點數卡|mycard|gash|蘋果卡|禮物卡/,
    photoBait: /(相簿|照片|相片|影片)[^。!?\n]{0,10}(是不是(你|妳)|有(拍到)?(你|妳)|是(你|妳)嗎)/,
    lineLogin: /(用|以|透過)line(帳號)?登入|登入line(帳號)?(即可|就可以|才能)/,
    noMeet: /(無法|不能|沒辦法|不方便)面交/,
    passport: /護照[^。!?\n]{0,12}(保管|代管|扣留)/,
    askDocs: /(回傳|傳送|傳給|拍照傳|寄給|提供)[^。!?\n]{0,16}(身分證|健保卡|存(摺|簿))[^。!?\n]{0,4}(照|正反|封面|影本)/,
    skipProc: /(請款單|單據|簽呈|發票|手續)[^。!?\n]{0,8}(明天|之後|事後|晚點|改天)[^。!?\n]{0,4}補/,
    newPayee: /新(的)?(廠商|供應商|帳戶|帳號)/,
    funds: /(帳上|公司帳戶|公司戶頭)[^。!?\n]{0,8}(可動用|餘額|資金|多少錢)/,
    loan: /貸款|借款|信貸|融資|放款/,
    loanBait: /保證(過件|核貸|撥款)|(必|包)過|免(照會|審核|聯徵|保人|抵押)|信用(瑕疵|不良|空白).{0,8}(可|也|能|都)|絕對過件|警示戶.{0,6}(可|能|都)|超低利|秒(撥|放)款|做(金流|流水)|美化(帳戶|金流)/,
    cheap: /(超低|破盤|跳樓|出清)價|滯銷[^。!?\n]{0,8}(出清|拋售|特賣)|含淚(出清|拋售)|比行情(低|便宜)|限量.{0,6}(搶購|特價)|私下(交易|匯款)|line.{0,6}(下單|交易|購買|算你)|先(匯款|付款|轉帳).{0,8}(保留|出貨|寄)/
  };

  var CONFIRMED = /(確認|問)過(了)?.{0,6}(是)?(本人|他|她|弟|哥|姊|姐|妹|爸|媽)|(已|剛)(經)?(打電話|當面|視訊).{0,12}(確認|問過)|(打電話|當面|視訊)(跟他|跟她)?確認(過|了)/;

  // 銀行、警方、公司的「提醒你不要…」句子：「不會要求…」「請勿點…」後面講的是反話，不算詐騙特徵；前面的照看
  var ADV_NEG = /(不會|絕不|絕無|從不)(以|用|透過|主動|要求|打電話|來電|傳|請您?|叫|指示|通知|派|向|跟|索|收取|有監管)|沒有(監管|所謂)|(請勿|切勿|勿|切記不)(任意|輕易|隨意)?(點|按|開啟|提供|交付|輸入|匯款給?陌生|依[^。]{0,6}指示|聽信|相信|轉傳|(透露|洩)[^。,]{0,10}(密碼|驗證碼|帳號|帳戶|卡號|個人?資|身分證|信用卡))/;
  // 「…都是詐騙」：前面講的是別人的手法。「這不是詐騙」不算
  var ADV_FAKE = /(?<!不)(都是|就是|一定是|即是|必是|是)(詐騙|詐欺|騙人)(?!共犯|犯|案|罪|嫌|所得|款)/;
  // 反話後面又接著叫你做事，就不是反話了
  var ORDER = /請(?!勿)|須|務必|配合|〔|但|而是|只要|直接|不過|然而|現在|目前|所以|因此/;
  // 只提到「小心詐騙」不夠：歹徒也會用這句開頭。同一句還要教你掛斷、查證，才算宣導
  var ADV_TOPIC = /(防詐|反詐|謹防|慎防|小心|提防|當心|嚴防|防範)[^。]{0,14}(詐|騙)|(詐騙|詐欺|防詐)[^。]{0,8}(提醒|宣導|手法|猖獗|頻傳)|(提醒|宣導|呼籲)[^。]{0,20}(詐騙|詐欺)/;
  var ADV_TELL = /(撥|打|電洽|洽詢?)(打|電話)?165|165(查證|諮詢|求證)|掛(斷|掉)|查證|求證|報警|不要|別(理|點|信|給|急)|勿/;
  // 有連結、有加 LINE，或叫你「請立即轉帳、點、輸入」的，就算夾了宣導的話，也只略過宣導那一小段
  var LURE = /〔連結〕|〔平台〕|加line好友|請(您|你)?(立即|立刻|馬上|儘速|盡速|盡快|儘快|務必|先)?(至|到|前往|用|使用)[^。,!?\n]{0,8}(atm|提款機|櫃員機|網(路)?銀(行)?|超商|便利商店)|請(您|你)?(立即|立刻|馬上|儘速|盡速|盡快|儘快|務必|先|於[^,。]{0,8}前)?(將|把|依照|配合|點|輸入|匯|轉|存入|繳|操作)/;

  var NEGATED_PAY = /(不用|不需要?|無需|不必)(先)?(匯|付|繳|轉)(款|錢|費)?(任何)?(款項|費用|訂金)?/g;

  // 正常往來也會用到的講法，先拿掉再看特徵：把錢匯進「您提供的帳戶」、新卡會寄給你、還以前借的錢
  var NORMAL_USE = {
    giveCard: /(匯|退|撥|存|轉|入帳)[^。!?\n]{0,12}(您|你|妳)?(所)?(提供|登記|指定|設定|綁定|約定)的?(銀行|郵局)?(帳戶|帳號)|(確認|核對)[^。!?\n]{0,4}提供的(帳戶|帳號)|新卡[^。!?\n]{0,12}寄(出|送|達|到)/g,
    borrow: /(上次|上個月|上週|上禮拜|之前|先前|前幾天|那天|昨天)[^。!?\n]{0,6}(借|墊)[^。!?\n]{0,14}|還(你|妳|您)[^。!?\n]{0,8}(錢|借|\d{3,})[^。!?\n]{0,8}/g,
    guarantee: /(沒有|不(會|能|可能|可|要|是)|無法|別相信|不要相信|不要信|哪有|並非|非)[^。!?\n]{0,8}(保證(獲利|賺|收益)|穩賺|包賺|只賺不賠|零風險)[^。!?\n]{0,6}/g
  };

  // 「驗證碼 482913，請勿透露給他人」是銀行的正常提醒，和歹徒的「不能告訴家人」不同
  var KEEP_CODE = /(驗證碼|認證碼|動態密碼|簡訊密碼|交易密碼|密碼|安全碼|卡號|otp)[^。!?\n]{0,40}(勿|不要|不可|別)(將|把)?[^。,!?\n]{0,6}(透露|洩漏?|告知|告訴|提供)[^。,!?\n]{0,4}(他人|別人|任何人|第三[人者])?|(勿|不要|不可|別)(將|把)?[^。,!?\n]{0,8}(驗證碼|認證碼|密碼|安全碼|卡號|otp)[^。,!?\n]{0,8}(透露|洩漏?|告知|告訴|提供)[^。,!?\n]{0,4}(他人|別人|任何人|第三[人者])?/g;

  // 監管帳戶、派人來收、交提款卡、先繳費、涉案：宣導句裡剩下的話還有這些，就不能整句略過
  var NARRATED = /歹徒|詐騙集團|詐團|騙徒|車手|民眾|被害人|受害者|假冒|冒充|佯稱|謊稱|聲稱|宣稱|號稱|標榜|話術|手法|名義|凡是|遇到|看到|聽到/; // 在說「歹徒會怎麼騙」
  function hasHardSign(t) {
    if (!NARRATED.test(t) && (SIG.guarantee.test(t) || (SIG.stock.test(t) && SIG.addLine.test(t)))) return true;
    return SIG.escrow.test(t) || SIG.handOver.test(t) || SIG.giveCard.test(t) || SIG.feeFirst.test(t) || (SIG.authority.test(t) && SIG.caseWord.test(t));
  }

  function withoutAdvisory(text) {
    return text.split(/(?<=[。!?\n;])/).map(function (s) {
      var topic = ADV_TOPIC.test(s);
      if (!topic && !ADV_NEG.test(s) && !ADV_FAKE.test(s)) return s;
      var inList = false, wasNeg = false, rest = '';
      s.split(/(?<=[,、:])/).forEach(function (c) {
        var neg = c.match(ADV_NEG);
        inList = inList || (wasNeg && /^(或|及|以及|和|與)/.test(c)); // 「請勿點連結、提供個資,或依指示操作atm」
        if (neg && !ORDER.test(c.slice(neg.index + neg[0].length))) {
          rest += c.slice(0, neg.index) + c.slice(neg.index + neg[0].length + 25); // 反話最多略過 25 個字
          wasNeg = true;
          inList = c.slice(-1) === '、';
        } else if (inList && c.length <= 14 && !ORDER.test(c) && !/您的|你的|將|把/.test(c)) {
          inList = c.slice(-1) === '、'; // 「不會要求您提供密碼、交付提款卡」：頓號接著列的，也是反話
        } else {
          inList = wasNeg = false;
          if (LURE.test(c) || (!ADV_FAKE.test(c) && !ADV_TOPIC.test(c))) rest += c; // 「為防範詐騙請立即將存款…」是在催你，不是宣導
        }
      });
      return topic && ADV_TELL.test(s) && !LURE.test(s) && !hasHardSign(rest) ? '' : rest;
    }).join('');
  }

  function detect(text) {
    var hit = {};
    var active = withoutAdvisory(text);
    for (var name in SIG) {
      var src = name === 'secrecy' ? text : active;
      // 「不用先匯款」這種否定句不算要錢
      if (name === 'money' || name === 'payFirst' || name === 'deposit') src = src.replace(NEGATED_PAY, '');
      if (NORMAL_USE[name]) src = src.replace(NORMAL_USE[name], ' ');
      if (name === 'secrecy' && !hasHardSign(text) && !SIG.caseWord.test(text)) src = src.replace(KEEP_CODE, ' ');
      var m = SIG[name].exec(src);
      if (m) hit[name] = m[0].trim();
    }
    return hit;
  }

  /* ---------- 5. 組合規則 ---------- */

  // [代碼, 等級, 分類, 需要的特徵（每組擇一，全部組都要中）, 白話理由, 'confirmable'=已向本人確認過就不提]
  var RULES = [
    ['INVEST_GUARANTEE', 'high', 'invest', [['guarantee']], '投資不可能「保證獲利、穩賺不賠」，講這種話的幾乎都是詐騙。'],
    ['INVEST_GROUP', 'high', 'invest', [['stock'], ['addLine', 'installApp']], '用股票、投資話題叫你加 LINE、進群組或裝 App，是假投資最常見的開頭。'],
    ['INVEST_ADD', 'high', 'invest', [['investWord'], ['addLine', 'installApp'], ['easyPay', 'prize', 'urgent', 'sweet']], '一邊談投資、一邊拉你加好友或裝 App，很像假投資。'],
    ['WITHDRAW_FEE', 'high', 'invest', [['withdraw'], ['feeFirst']], '要你先繳錢才能把錢領出來，這筆錢繳了也拿不回來。'],
    ['ATM_UNDO', 'high', 'atm', [['bankOp'], ['install', 'undo'], ['install', 'bankStep', 'callCs', 'account', 'urgent']], 'ATM 和網路銀行不能「解除分期」或「取消訂單」，叫你這樣做的就是詐騙。'],
    ['INSTALLMENT', 'high', 'atm', [['install'], ['bankOp', 'undo', 'callCs', 'points']], '「訂單設錯、重複扣款，要你配合解除」是假客服的老招。'],
    ['POINTS', 'high', 'friend', [['points'], ['askBuy', 'install', 'authority', 'feeFirst']], '叫你買點數卡、把序號傳過去，錢就回不來了。'],
    ['ESCROW', 'high', 'police', [['escrow']], '政府沒有「監管帳戶」，檢察官和警察不會叫你把錢交給他們保管。'],
    ['POLICE', 'high', 'police', [['authority'], ['caseWord'], ['secrecy', 'transfer', 'addLine', 'money', 'handOver', 'bankOp', 'urgent', 'giveCard']], '自稱檢警或公務員、說你涉案，又要你配合，是假檢警詐騙。'],
    ['POLICE_SECRET', 'high', 'police', [['secrecy'], ['authority', 'caseWord']], '叫你「保密、不能告訴家人」，是怕有人提醒你。'],
    ['HAND_OVER', 'high', 'police', [['handOver'], ['authority', 'caseWord', 'investWord', 'stock', 'withdraw', 'urgent']], '派人來收現金、提款卡或黃金，是詐騙集團的車手。'],
    ['SECRET_MONEY', 'high', 'police', [['secrecy'], ['money', 'handOver', 'borrow']], '要你匯款又要你不能跟別人說，非常危險。'],
    ['NEW_NUMBER_MONEY', 'high', 'friend', [['newNumber'], ['borrow', 'money']], '「我換號碼了」接著要錢，是假裝親友的常見手法。'],
    ['BORROW_OTHER', 'high', 'friend', [['borrow'], ['otherAccount']], '借錢卻要匯到別人的帳戶，很可能對方帳號被盜或是假冒的。', 'confirmable'],
    ['OTP_ASK', 'high', 'friend', [['otp'], ['giveMe']], '跟你要簡訊驗證碼，是要盜你的帳號或刷你的卡。'],
    ['VOTE_LINK', 'high', 'friend', [['vote'], ['anyLink', 'otp']], '「幫忙投票」的連結常用來盜 LINE 帳號。'],
    ['SELLER_VERIFY', 'high', 'seller', [['seller'], ['certify'], ['anyLink', 'callCs', 'addLine', 'bankOp', 'cantBuy']], '「賣場沒認證、訂單被凍結，要你找客服簽署」是騙賣家的手法，沒有這種認證。'],
    ['PRIZE_FEE', 'high', 'prize', [['prize'], ['feeFirst', 'bankOp', 'shareScreen', 'giveCard', 'credential', 'badLink']], '中獎卻要你先付錢、給資料或點怪連結，是假中獎。'],
    ['SCREEN_SHARE', 'high', 'atm', [['shareScreen'], ['bankOp', 'money', 'account', 'callCs', 'investWord', 'authority', 'installApp']], '叫你分享手機畫面或遠端操作，對方能看到你的密碼。'],
    ['GIVE_CARD', 'high', 'card', [['giveCard']], '要你交出提款卡、存摺或帳戶：帳戶會被拿去洗錢，你自己可能變成被告。'],
    ['JOB_BAIT', 'high', 'card', [['job'], ['easyPay'], ['addLine', 'anyLink']], '工作很輕鬆、錢很多、叫你先加 LINE，常是假求職。'],
    ['ROMANCE', 'high', 'romance', [['romance'], ['parcelAbroad', 'money', 'investWord']], '沒見過面的「海外軍醫、機長」談到包裹、關稅或錢，是假交友。'],
    ['ROMANCE_INVEST', 'high', 'romance', [['sweet'], ['stock', 'feeFirst']], '感情話題接著談投資或要錢，要非常小心。'],
    ['RENT_DEPOSIT', 'high', 'rent', [['rent'], ['deposit'], ['payFirst', 'money'], ['noView']], '還沒看到房子、沒簽約就要你先匯訂金，是假租屋常見手法。'],
    ['LOAN_BAIT', 'high', 'loan', [['loan'], ['loanBait'], ['addLine', 'feeFirst', 'anyLink']], '「保證過件、免審核」的貸款，常是騙手續費或騙帳戶。'],
    ['LOAN_FEE', 'high', 'loan', [['loan'], ['feeFirst']], '貸款還沒下來就要先繳錢，不要付。'],
    ['BILL_LINK', 'high', 'phish', [['bill'], ['overdue'], ['badLink']], '說你有費用沒繳，附的卻不是官方網址，很可能是釣魚簡訊。'],
    ['PARCEL_LINK', 'high', 'phish', [['parcel'], ['badLink']], '說包裹送不到，要你點連結填資料，是常見的釣魚簡訊。'],
    ['ACCOUNT_LINK', 'high', 'phish', [['account'], ['badLink']], '用「帳戶異常、點數到期、退稅」催你點非官方網址，是在騙帳號和卡號。'],
    ['CRED_LINK', 'high', 'phish', [['credential'], ['badLink']], '要你在非官方網址輸入卡號、密碼或個資，不要填。'],

    ['POINTS_REFUND', 'high', 'atm', [['gamePoints'], ['undo', 'bankStep']], '退款、解除設定都不需要買點數卡，這是詐騙。'],
    ['LINE_LOGIN', 'high', 'friend', [['lineLogin'], ['badLink']], '要你在不明網址用 LINE 登入，帳號可能被盜走。'],
    ['PHOTO_LINK', 'high', 'friend', [['photoBait'], ['badLink']], '「這照片是不是你」配上不明網址，常是盜帳號或放惡意程式。'],
    ['JOB_PASSPORT', 'high', 'card', [['job', 'easyPay'], ['passport']], '工作要扣你的護照，可能是人口販運，不要出發。'],
    ['RENT_LINK', 'high', 'rent', [['rent'], ['deposit'], ['badLink']], '要你在不明網址付訂金，看屋、確認屋主前不要付。'],
    ['DOCS_OTP', 'high', 'card', [['askDocs'], ['otp']], '同時要證件或存摺照片和簡訊驗證碼，帳號和身分都會被盜用。'],
    ['FUNDS_SECRET', 'high', 'boss', [['funds'], ['secrecy']], '要你回報公司可動用資金又要保密，常是假冒老闆。'],
    ['BOSS_RUSH', 'high', 'boss', [['money'], ['skipProc'], ['urgent', 'newPayee']], '催你跳過手續先匯款，請當面或打原本的電話向主管確認。'],

    ['C_BOSS', 'caution', 'boss', [['money'], ['skipProc']], '手續還沒補就要你匯款，請先當面或打電話確認。', 'confirmable'],
    ['C_FUNDS', 'caution', 'boss', [['funds'], ['giveMe']], '跟你要公司帳戶資金資料，先確認對方是誰。'],
    ['C_DOCS', 'caution', 'loan', [['askDocs'], ['loan', 'prize', 'job']], '先確認是正派單位，再決定要不要給證件或存摺照片。'],
    ['C_NOMEET', 'caution', 'seller', [['noMeet'], ['money']], '不能面交又要你先匯款，容易收不到貨。'],
    ['C_STOCK', 'caution', 'invest', [['stock']], '訊息在推投資，先不要跟著做。'],
    ['C_FEE', 'caution', 'invest', [['feeFirst'], ['withdraw', 'addLine', 'anyLink', 'clickLink', 'urgent', 'prize']], '要你先付一筆名目費用，請先向正式單位查證。'],
    ['C_NEW_NUMBER', 'caution', 'friend', [['newNumber']], '有人說換了號碼或要你重新加好友，請用舊號碼打給本人確認。'],
    ['C_BORROW', 'caution', 'friend', [['borrow']], '訊息在借錢或要你代墊，先打電話聽到本人聲音再說。', 'confirmable'],
    ['C_BUY_POINTS', 'caution', 'friend', [['points'], ['giveMe', 'askBuy']], '提到買點數或序號，要先確認對方是誰。'],
    ['C_OTHER_ACCOUNT', 'caution', 'friend', [['money'], ['otherAccount']], '要你匯到別人的帳戶，匯之前先用電話確認。', 'confirmable'],
    ['C_AUTHORITY', 'caution', 'police', [['authority'], ['caseWord']], '自稱公務機關談案件，請自己查電話打回去問。'],
    ['C_INSTALL', 'caution', 'atm', [['install'], ['urgent', 'anyLink', 'clickLink']], '提到扣款或訂單出錯，請自己打原店家的電話查。'],
    ['C_SELLER', 'caution', 'seller', [['seller'], ['certify', 'cantBuy']], '提到訂單認證或凍結，只能在官方 App 裡查，不要照對方給的連結。'],
    ['C_PRIZE', 'caution', 'prize', [['prize'], ['anyLink', 'clickLink', 'addLine', 'urgent']], '通知你中獎或可領錢，先別急著點。'],
    ['C_JOB', 'caution', 'card', [['job', 'easyPay'], ['addLine', 'anyLink', 'clickLink']], '招兼職或代工卻只留 LINE 或連結，先查公司是否真的存在。'],
    ['C_RENT', 'caution', 'rent', [['deposit'], ['payFirst'], ['rent']], '付訂金前，先親自看屋並確認對方是所有權人。'],
    ['C_CHEAP', 'caution', 'seller', [['cheap']], '價格太甜或要私下匯款，容易收不到貨。'],
    ['C_LOAN', 'caution', 'loan', [['loan'], ['loanBait']], '貸款廣告講得太容易，不要給帳戶資料或先付錢。'],
    ['C_BILL', 'caution', 'phish', [['bill'], ['overdue'], ['anyLink', 'clickLink']], '催繳訊息帶連結，請自己打開官方 App 或官網查。'],
    ['C_PARCEL', 'caution', 'phish', [['parcel']], '說包裹有問題，請自己向物流公司查單號。'],
    ['C_ACCOUNT', 'caution', 'phish', [['account'], ['anyLink', 'clickLink', 'addLine', 'urgent']], '說你的帳戶有狀況，請自己打卡片背面的客服電話查。'],
    ['C_CRED_LINK', 'caution', 'phish', [['credential'], ['anyLink', 'clickLink']], '要你輸入重要資料，確認網址是官方的再說。']
  ];

  var LINK_RULES = [
    ['at-trick', 'high', '網址裡藏了「@」，真正連去的地方和看起來的不一樣。'],
    ['fake-gov', 'high', '這個網址裝成政府網站，但不是真正的 .gov.tw。'],
    ['punycode', 'high', '網址混了長得很像英文字母的特殊字，常用來假冒。'],
    ['lookalike', 'caution', '網址裡有銀行或大公司的名字，但不是我們認得的官方網址。'],
    ['ip', 'caution', '網址是一串數字，正式單位很少這樣寄。'],
    ['short', 'caution', '這是縮網址，看不出真正會連去哪裡。'],
    ['odd-tld', 'caution', '網址結尾少見，詐騙網站常用。'],
    ['free-host', 'caution', '網址架在任何人都能免費申請的平台上。']
  ];

  var ASK = {
    invest: '不要加群組、不要裝 App、不要匯款或交現金。',
    atm: '掛掉電話，不要去 ATM，也不要照著按網路銀行。',
    police: '掛掉電話、停止回覆，自己查那個單位的電話打去問。',
    friend: '先用你本來就有的號碼打給本人，確認前不要匯款。',
    seller: '不要點對方給的連結或客服，只在官方 App 裡查訂單。',
    prize: '不要付任何費用，不要給卡號或驗證碼。',
    card: '提款卡、存摺、密碼，一樣都不要交出去。',
    romance: '沒見過面的人要錢或邀投資，一律不給。',
    rent: '沒親自看屋、沒確認屋主前，一毛都不要匯。',
    loan: '不要先付費用，不要寄出卡片或存摺。',
    phish: '不要點連結，自己打開官方 App 或官網查。',
    boss: '先不要匯款，用你原本知道的電話向主管本人確認。',
    link: '不要點這個網址，自己打開官方 App 或官網查。'
  };

  function actionsFor(level, cats) {
    if (level === 'none') return ['沒看到常見詐騙特徵，不代表安全。', '要你付錢、給資料前，先問家人或撥 165。'];
    var first = ASK[cats[0]] || '先不要回覆、不要點連結、不要匯款。';
    return level === 'high'
      ? [first, '撥 165 反詐騙專線，把訊息內容唸給他們聽。', '已經匯款或給了卡號：馬上打 165 和你的銀行。']
      : [first, '拿不定主意就撥 165，或先給家人看。'];
  }

  function extractLineIds(t) {
    var out = [], m;
    t = t.replace(/\s+/g, ' ');
    var re = /line ?id ?(?:是|為|:|=|搜尋)? ?:? ?(@?[a-z0-9][a-z0-9._\-]{2,19})(?![a-z0-9._\-\/])|(?:加(?:我|入)?的? ?line|line) ?(?:帳號)? ?(?:是|為|:|=|搜尋) ?(@?[a-z0-9][a-z0-9._\-]{2,19})(?![a-z0-9._\-\/])|加(?:我|入)?的? ?line ?(@[a-z0-9._\-]{3,19}|[a-z][a-z._\-]{0,30}\d[a-z0-9._\-]{0,30})|line\.me\/(?:r\/)?ti\/p\/(~?@?[a-z0-9._\-]{1,40})/g;
    while ((m = re.exec(t)) !== null) {
      var id = (m[1] || m[2] || m[3] || m[4]).replace(/^~/, '');
      if (!/^https?$/.test(id) && out.indexOf(id) < 0) out.push(id);
    }
    return out;
  }

  /* ---------- 6. 小模型：一張「兩個字 → 分數」的表，補規則沒寫到的講法 ---------- */

  // 中文一字、英文一詞、一串數字都算一個單位；連結只留記號；標點和空白是斷點
  var UNIT = /〔連結〕|〔官網〕|〔平台〕|[a-z]+|\d[\d,.]*|[%$]|[\p{Script=Han}\p{Script=Bopomofo}]|[^]/gu;
  var KEEP = /^(〔連結〕|〔官網〕|〔平台〕|[%$]|[\p{Script=Han}\p{Script=Bopomofo}])$/u;
  var HAN = /^\p{Script=Han}$/u;
  var WIN = 45;

  function segments(text) {
    var out = [], cur = null;
    (text.match(UNIT) || []).forEach(function (raw) {
      var u = /^\d/.test(raw) ? '0' : /^[a-z]/.test(raw) ? raw.slice(0, 12) : KEEP.test(raw) ? raw : '';
      if (!u) { cur = null; return; }
      if (!cur) { cur = { u: [], raw: [] }; out.push(cur); }
      cur.u.push(u); cur.raw.push(raw);
    });
    return out;
  }

  // 相鄰兩個單位的組合，加上英文、數字、連結這類單獨就有意思的單位；同一則裡重複的只算一次
  function grams(segs) {
    var seen = Object.create(null), out = [];
    function add(g) { if (!seen[g]) { seen[g] = 1; out.push(g); } }
    segs.forEach(function (s) {
      s.u.forEach(function (x, i) {
        if (!HAN.test(x)) add(x);
        if (i + 1 < s.u.length) add(x + s.u[i + 1]);
      });
    });
    return out;
  }

  function has(link, flag) { return link.flags.indexOf(flag) >= 0; }
  function mark(link) { return has(link, 'friend') ? ' 加line好友 ' : has(link, 'official') ? ' 〔官網〕 ' : ' 〔連結〕 '; }
  function isExternal(link) { return !has(link, 'official') && !has(link, 'friend'); }

  function modelText(base, links) {
    var t = base;
    links.slice().sort(function (a, b) { return b.url.length - a.url.length; }).forEach(function (l) {
      // 表單、影片這類平台連結給中性的記號：正常人也常貼，不該因為有連結就加分
      t = t.split(l.url).join(has(l, 'user-page') && l.flags.length === 1 ? ' 〔平台〕 ' : mark(l));
    });
    return withoutAdvisory(compact(t));
  }

  // 整則看一次；貼上一長串對話時，騙人的可能只有幾句，再每 WIN 個單位看一次
  function windows(text) {
    var segs = segments(text), size = 0, out = [segs];
    segs.forEach(function (s) { size += s.u.length; });
    if (size > WIN * 1.5) {
      for (var i = 0; i < segs.length; i++) {
        var part = [], n = 0;
        for (var j = i; j < segs.length && n < WIN; j++) { part.push(segs[j]); n += segs[j].u.length; }
        if (n < WIN && i > 0) break;
        out.push(part);
      }
    }
    return out;
  }

  function score(text, m) {
    var best = null;
    windows(text).forEach(function (segs) {
      var gs = grams(segs), sum = 0;
      gs.forEach(function (g) { sum += m.w[g] || 0; });
      var z = m.bias + (gs.length ? sum / Math.sqrt(gs.length) : 0);
      if (!best || z > best.z) best = { z: z, segs: segs };
    });
    // 把連在一起、都偏像詐騙的字接成一段，挑最關鍵的兩段給人看
    var runs = [];
    best.segs.forEach(function (s) {
      var cur = null;
      for (var i = 0; i + 1 < s.u.length; i++) {
        var w = m.w[s.u[i] + s.u[i + 1]] || 0;
        if (w <= 0) { cur = null; continue; }
        if (!cur) { cur = { from: i, to: i, w: 0, s: s }; runs.push(cur); }
        cur.to = i + 1; cur.w += w;
      }
    });
    var words = runs.sort(function (a, b) { return b.w - a.w; }).slice(0, 2).map(function (r) {
      return r.s.raw.slice(r.from, r.to + 1).join('').replace(/[〔〕]/g, '').slice(0, 16);
    });
    return { z: best.z, p: 1 / (1 + Math.exp(-best.z)), words: words };
  }

  function plainText(base, links) {
    var t = base;
    links.slice().sort(function (a, b) { return b.url.length - a.url.length; }).forEach(function (l) {
      // 加好友連結換成「加 LINE」特徵，其他網址移掉，避免網址裡的字干擾判斷
      t = t.split(l.url).join(mark(l));
    });
    return compact(t);
  }

  function signals(base, links, lists) {
    var sig = detect(plainText(base, links));
    var external = links.filter(isExternal);
    links.forEach(function (l) { l.listed = isListed(l, lists); });
    // .com.tw 這類要公司資料才能註冊的網域，沒有其他疑點時只列「要小心」
    var bad = external.filter(function (l) { return l.listed || l.flags.length > 0 || !/\.(com|org|net)\.tw$/.test(l.domain); });
    if (external.length) sig.anyLink = external[0].host;
    if (bad.length) sig.badLink = bad[0].host;
    var official = links.filter(function (l) { return has(l, 'official'); });
    if (official.length) sig.officialLink = 'official';
    if (official.length && official.length === links.length) delete sig.clickLink; // 只附了官方網址，叫你點也正常
    return sig;
  }

  function analyze(input, options) {
    var lists = options && 'lists' in options ? options.lists : defaultLists;
    var base = baseNormalize(input);
    var links = extractLinks(base);
    var text = plainText(base, links);
    var sig = signals(base, links, lists);
    var lineIds = extractLineIds(compact(base));

    var reasons = [];
    var confirmed = CONFIRMED.test(text);

    links.forEach(function (l) {
      if (l.listed) reasons.push({ level: 'high', cat: 'link', code: 'LIST_MATCH', text: '這個網址和官方通報名單相符，請再確認。', evidence: l.host });
    });

    RULES.forEach(function (r) {
      if (r[5] === 'confirmable' && confirmed) return;
      var ev = [];
      var ok = r[3].every(function (group) {
        var key = group.find(function (k) { return sig[k]; });
        if (!key) return false;
        if (ev.indexOf(sig[key]) < 0) ev.push(sig[key]);
        return true;
      });
      if (ok) reasons.push({ level: r[1], cat: r[2], code: r[0], text: r[4], evidence: ev.join(' ＋ ').slice(0, 80) });
    });

    LINK_RULES.forEach(function (r) {
      var l = links.find(function (x) { return x.flags.indexOf(r[0]) >= 0; });
      if (!l) return;
      var level = r[1];
      // 假冒網址再加上催促、金流或帳戶話題 → 升為高風險
      if (r[0] === 'lookalike' && (sig.urgent || sig.account || sig.bill || sig.credential || sig.money || sig.prize || sig.parcel)) level = 'high';
      reasons.push({ level: level, cat: 'link', code: 'LINK_' + r[0].toUpperCase().replace('-', '_'), text: r[2], evidence: l.host });
    });

    reasons.sort(function (a, b) { return (a.level === 'high' ? 0 : 1) - (b.level === 'high' ? 0 : 1); });
    var level = reasons.length === 0 ? 'none' : reasons[0].level;
    var model = options && 'model' in options ? options.model : defaultModel;
    var s = model ? score(modelText(base, links), model) : null;
    // 小模型只能多提醒，不能取消規則的提醒。只有它覺得像，最多說「要小心」；規則也有疑點、它又很確定，才升到「很可能是詐騙」
    if (s && level !== 'high' && s.z >= model.caution) {
      // 只有網址看起來怪、內容沒別的疑點，不升級
      if (level === 'caution' && s.z >= model.high && reasons.some(function (r) { return r.cat !== 'link'; })) level = 'high';
      reasons.push({ level: level === 'high' ? 'high' : 'caution', cat: 'model', code: 'MODEL', text: '整段話的講法，跟常見的詐騙訊息很像。', evidence: s.words.join('、') || '整段話' });
      if (level === 'none') level = 'caution';
    }
    if (level === 'high') reasons = reasons.filter(function (r) { return r.level === 'high' || r.cat === 'link'; });
    var first = reasons.find(function (r) { return r.cat !== 'link'; });
    var cats = first ? [first.cat] : (reasons.length ? ['link'] : []);

    return {
      level: level,
      reasons: reasons.map(function (r) { return { code: r.code, text: r.text, evidence: r.evidence }; }),
      actions: actionsFor(level, cats),
      links: links.map(function (l) { return { url: l.url, host: l.host, domain: l.domain, flags: l.listed ? l.flags.concat('listed') : l.flags }; }),
      lineIds: lineIds,
      score: s ? Math.round(s.p * 100) / 100 : null
    };
  }

  return {
    analyze: analyze,
    sha256: sha256,
    normalize: function (t) { return compact(baseNormalize(t)); },
    lists: defaultLists ? defaultLists.meta : null,
    modelInfo: defaultModel ? defaultModel.meta : null,
    // 給 train/ 用：練習時和判斷時用同一套切字方法
    features: function (t) { var b = baseNormalize(t); return windows(modelText(b, extractLinks(b))).map(grams); },
    MAX_INPUT: MAX_INPUT
  };
});
