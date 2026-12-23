# 小模型怎麼練的

`model.js` 是邏輯迴歸：把訊息切成「相鄰兩個字」，每個組合有一個分數，加起來超過門檻就提醒。打開檔案就看得到每個字詞幾分。

## 練習資料
| 來源 | 則數 | 說明 |
|---|---|---|
| `parts/*.txt` | 4,224（去掉重複後） | AI 寫的假訊息（Anthropic Claude Haiku，2026-12-24），165 個小主題，詐騙和正常成對出題。沒有真人的訊息，電話、帳號、LINE ID、網址都是 `{代號}` |
| `eval/dev_ai.txt` | 80 | 第一份考題裡，本來就拿來改規則的那一半 |
| `eval/dev_real.txt` | 41 | 政府網站引用的真實訊息裡，拿來開發的那一半（同一個網頁的題目不會分到兩邊） |

格式：一行 `# scam|主題` 或 `# legit|主題`，下面每行一則；訊息裡換行寫 `⏎`；網址寫 `{網址}`，官方網站寫 `{官網}`，其他用 `{電話}`、`{帳號}`、`{LINE帳號}`。

## 重跑
```
node train/features.mjs feats.jsonl
node train/extra.mjs eval/cases.jsonl dev_ai.jsonl --ids=eval/dev_ai.txt
node train/extra.mjs eval/real_gov.jsonl dev_real.jsonl --ids=eval/dev_real.txt
python -X utf8 train/train.py feats.jsonl --dev dev_ai.jsonl dev_real.jsonl
node tools/build_html.js
```

## 門檻怎麼定
把「整類手法」輪流留下來當考題（122 類、8 折、重複 3 次），規則加小模型合計把正常訊息誤提醒的比例壓在 7%。這時沒練過的手法，抓到率從只有規則的 42.8% 變成 79.1%。這是練習資料裡的估計，不是成績；成績看 `eval/results.md`。

長訊息會每 45 個字看一次，取最像詐騙的那一段；這樣貼上一長串聊天、中間只夾一句時才看得到（自編 36 題：每 90 字看一次只抓到 14 題，改成 45 字抓到 34 題，正常長聊天 12 題都沒誤報）。

試過但沒採用：把規則訊號也放進模型（真實訊息那半反而變差）、三字與四字組合（檔案變大、沒有變準）、讓模型取消規則的提醒（為了安全不做）。

---
**English:** `model.js` is a logistic regression over adjacent character pairs. Practice data: 4,224 AI-written messages (Claude Haiku), plus the development halves of the two evaluation sets (80 AI-written, 41 real quotes from government web pages). The threshold was set by leaving whole scam types out (122 types), capping false alarms at 7% on practice data. Test halves were never used for training.
