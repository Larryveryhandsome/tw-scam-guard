# 防詐小幫手 tw-scam-guard

把 LINE 訊息或簡訊貼進去，馬上用大字告訴你：**很可能是詐騙／要小心／沒看到詐騙特徵（不代表安全）**、為什麼、現在該做什麼（撥 165）。判斷全部在你的手機或電腦上做，內容不會傳出去。

**線上試用：https://larryveryhandsome.github.io/tw-scam-guard/** （打開就能用，內容不會傳出去）

[English below](#english)

## 做什麼
- **兩層判斷，都在你的裝置上**：看得懂的規則＋一個很小的模型（約 1 萬個「兩個字」的分數表，105 KB，用機器學習練出來的）。規則說明為什麼、該做什麼；模型補規則沒寫到的講法。模型只能多提醒，不能取消規則的提醒。
- 規則找「組合」，例如：保證獲利＋加 LINE、解除分期＋ATM／網銀、檢警＋監管帳戶或保密、付訂金＋沒看屋、費用逾期＋可疑連結。
- 處理全形半形、常見簡體字、「賴／加籟／L I N E／ㄌㄞˋ」、中文字中間插符號。
- 看網址：主網域、縮網址、假冒政府或大公司、`@` 詐術、punycode、少見結尾。
- 比對官方通報名單（只存雜湊前綴）。撞到時只說「和官方通報名單相符，請再確認」。
- 單一網頁 `index.html`，可離線；架在 https 網站上可「加到主畫面」。Android 安裝後可從其他 App 用「分享」把文字送進來（iPhone 不支援；尚未在實體手機實測）。

## 不做什麼
- 不會自動讀你的訊息，要自己貼（或分享）進來。
- 不辨識來電、語音、圖片、截圖。
- 小模型不是聊天機器人：它只認得字詞的講法像不像詐騙，看不懂前後文和真假。
- 不連網送出內容、不收集資料、沒有廣告、沒有帳號。

## 怎麼在本機打開
1. 下載整個資料夾，用瀏覽器打開 `index.html` 即可（不用安裝、不用網路）。
2. 要測「加到主畫面／離線快取／分享進來」，需要用本機伺服器或 https：
   ```
   python -m http.server 8000 --bind 127.0.0.1
   ```
   然後開 `http://127.0.0.1:8000/`。

## 檔案
| 檔案 | 內容 |
|---|---|
| `engine.js` | 判斷引擎（node 與瀏覽器共用，無外部套件） |
| `model.js` | 小模型：字詞分數表（程式產生，打開就看得到每個字詞幾分） |
| `lists.js` | 官方名單的雜湊前綴與來源、日期（程式產生） |
| `src/index.template.html` | 畫面原始碼 |
| `index.html` | 打包後的單一檔（程式產生） |
| `manifest.webmanifest`、`sw.js`、`icons/` | 加到主畫面與離線 |
| `tools/` | 重做名單、打包、畫圖示 |
| `train/` | 練習訊息與訓練程式，見 `train/README.md` |
| `eval/` | 考題、成績、限制，見 `eval/README.md` |
| `tests/` | `node --test` |

## 開發
需要 Node.js（開發時用 24），重做名單需要 Python 3，重練小模型另外需要 numpy、scipy、scikit-learn。
```
node tools/build_html.js      # 改完 engine.js、model.js、lists.js 或畫面後一定要跑
node --test tests/*.test.js
```
程式裡呼叫：
```js
const { analyze } = require('./engine.js');
analyze('老師帶單保證獲利，加賴');
// { level: 'high'|'caution'|'none', reasons: [{code,text,evidence}], actions: [], links: [], lineIds: [], score: 0～1 }
```

## 名單來源與授權
名單下載日期 2026-12-23，共 136,852 個不重複主機名。

| 資料集 | 提供機關 | 資料期間 |
|---|---|---|
| [遭停止解析涉詐網站（176455）](https://data.gov.tw/dataset/176455) | 內政部警政署 | 民國 11412～11511 |
| [假投資（博弈）網站（160055）](https://data.gov.tw/dataset/160055) | 內政部警政署 | 統計只到 2025-12-31 |
| [停止解析詐騙網址清單（165027）](https://data.gov.tw/dataset/165027) | 數位發展部數位產業署 | 停止解析日 2023-06-29～2026-10-08 |

三者皆依[政府資料開放授權條款－第1版](https://data.gov.tw/license)使用，標示見 `NOTICE`。

重做名單：自己下載三個檔案後執行
```
python -I tools/build_lists.py --blocked 176455.csv --invest 160055.csv --moda 165027.json --downloaded YYYY-MM-DD
node tools/build_html.js
```

### 隱私與誤撞
- 只放每個主機名 SHA-256 的前 40 位元，不散布原始名單。這不是加密：拿一個已知網址來試，仍可得知它在不在名單上。
- 查詢在本機做，沒有任何查詢送出。
- 不在名單上的主機名被誤判為「相符」的機率，每次查詢約 136,852 ÷ 2^40，大約 800 萬分之 1。一個網址會查完整主機名與上層網域（通常 1～3 次）。
- 共用大站（例如 `play.google.com`、`github.io` 根網域）與 `.gov.tw`、`.edu.tw` 不列入。名單本身是否誤收正常網站，我們沒有查證。

## 限制（請一定要看）
- **會漏判，也會誤判。「沒看到詐騙特徵」不代表安全。**
- 不能取代 165 反詐騙專線、銀行或警察的判斷。
- 規則和小模型都只看文字表面，換個說法就可能看不出來；主要是繁體中文，英文或其他語言的詐騙大多抓不到。
- 「不會要求…」「請勿…」後面那一段、「…都是詐騙」那一段會被略過（避免誤報銀行和警方的提醒）；有心人可能利用這一點。看文字判斷的工具一定有繞得過去的寫法，所以「沒看到詐騙特徵」永遠不等於安全。
- 官方網址清單是人工列的，不完整；沒列到的正派網站可能被說要小心。
- 名單是下載當天的快照，不會自動更新。
- `tests/` 的訊息是作者自己編的，通過測試不代表實際準確率。
- 用沒參與改規則、也沒參與練習的考題測（2026-12-24）：

  | 考題 | 詐騙有提醒：只有規則 → 加小模型 | 正常被誤提醒：只有規則 → 加小模型 |
  |---|---|---|
  | 政府網站引用的真實訊息 59 則 | 6/34（18%）→ **20/34（59%）** | 0/25 → 0/25 |
  | AI 出題、另一位出題者 240 則 | 55/120（46%）→ **84/120（70%）** | 12/120 → 15/120 |
  | AI 出題、原考題留下的一半 80 則 | 26/40（65%）→ **35/40（88%）** | 4/40 → 4/40 |

  **真實訊息大約每 10 則會漏 4 則。**真實訊息的正常題大多是災防告警，量不出一般簡訊會不會被誤報。詳見 `eval/results.md`。
- 故意避開關鍵字就很難抓到：自編的 10 則刁鑽詐騙漏 6 則，例如叫你把錢匯到「屋主太太的戶頭」、「不小心把六位數字傳到你手機，唸給我」、假醫院要你到指定窗口繳款、假住宿業者說「等一下銀行的人打給你，照他說的做」、親友私下拉投資。
- 防詐宣導文章裡有很多詐騙用語，常被說很像詐騙（考題裡 6 則錯 4 則）。
- 正常訊息也可能被說要小心，例如家人真的換號碼、朋友之間還錢。
- 尚未在實體手機、iPhone Safari 或螢幕報讀軟體上測試。

## 用了多少 AI
程式大量由 AI 助手協助撰寫；練習訊息和兩份考題也是 AI 寫的（真實訊息那份不是）。考題沒過的地方照實列在上面。

## 怎麼貢獻新案例
看 [CONTRIBUTING.md](CONTRIBUTING.md)。請先把姓名、電話、帳號、卡號等個資全部拿掉。

---

## English

**Live demo: https://larryveryhandsome.github.io/tw-scam-guard/** (open the "English" section at the bottom of the page and tap an example)

**tw-scam-guard** is an on-device scam checker for Traditional Chinese messages as seen in Taiwan. Paste a LINE message or SMS and it answers in large text: *very likely a scam*, *be careful*, or *no scam signs found (this does not mean safe)*, with reasons and what to do next (call 165, Taiwan's anti-fraud hotline).

**What it does:** two layers, both on the device. Readable rules look for combinations of signals and explain why; a very small machine-learning model (logistic regression, a readable table of about 10,000 character pairs, 105 KB) catches wording the rules never listed. The model can add a warning but can never remove one. Also: normalisation of full-width, common Simplified characters and obfuscated spellings of "LINE"; URL checks (registrable domain, shorteners, look-alike government or brand domains, punycode); a local lookup against Taiwanese government blocklists stored as 40-bit SHA-256 prefixes (about 1 in 8 million false match per lookup). One self-contained `index.html` that works offline.

**What it does not do:** it does not read messages automatically, screen calls, or analyse images or audio. The model is not a chatbot and does not understand context. It never sends your content over the network and collects nothing.

**Run it:** open `index.html` in a browser. Tests: `node --test tests/*.test.js`. Rebuild after changes: `node tools/build_html.js`.

**Limitations:** it will miss scams and will raise false alarms. Tested on messages never used for rules or training: real messages quoted on Taiwanese government websites, scams flagged 6 of 34 with rules alone and **20 of 34 (59%)** with the model, normal messages wrongly flagged 0 of 25 (mostly disaster alerts); AI-written messages by a separate writer, 55 of 120 and **84 of 120 (70%)**, wrongly flagged 12 and 15 of 120; the held-out half of the first AI-written set, 26 of 40 and **35 of 40 (88%)**, wrongly flagged 4 of 40 both times. Wording that avoids keywords still gets through, and anti-fraud advice articles are often flagged by mistake. Unit-test messages were written by the author, so passing them says nothing about real-world accuracy. Not yet tested on physical phones or iPhone Safari. It is not a substitute for the 165 hotline, your bank or the police.

**Use of AI:** the code was written with heavy help from AI coding assistants. The practice messages and two of the three test sets were written by AI; the set of real messages was not.

**Licence:** Apache-2.0. Blocklist-derived data is used under Taiwan's Open Government Data License v1.0; see `NOTICE`.

Author: 林其衞 (Larry)
