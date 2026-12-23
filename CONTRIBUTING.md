# 怎麼貢獻

歡迎兩種回報：**漏掉的詐騙**和**被誤報的正常訊息**。兩種一樣重要。

## 回報案例
1. 先去識別化：拿掉姓名、電話、地址、身分證號、帳號、卡號、訂單編號、LINE ID。公開回報裡不要放可以點的詐騙網址（寫成 `example[.]top`）。
2. 附上：訊息文字、你認為應該是哪一級（high／caution／none）、工具實際回答什麼。

## 改規則
1. 先在 `tests/engine.test.js` 加一則案例（自己改寫，不要貼真實個資）。
2. 改 `engine.js`：`SIG` 是特徵、`RULES` 是組合。新規則要看「組合」，不要只靠一個常見詞。
3. 每加一條抓詐騙的規則，想一則長得像但正常的訊息，一起放進「不該誤報」。
4. 小模型不要手改 `model.js`：把改寫過的練習訊息加進 `train/parts/`（格式見 `train/README.md`），重跑訓練。`eval/` 裡標「考試」的題目不能拿來練。
5. 執行：
   ```
   node tools/build_html.js
   node --test tests/*.test.js
   ```

## 不收的東西
- 任何會把使用者內容送出裝置的程式（含分析、錯誤回報、外部字型或指令碼）。隱私測試會擋。
- 廣告、店家聯絡方式、追蹤碼。
- 沒有授權的資料。新名單要附來源、授權與日期。

送出貢獻即表示你同意以 Apache-2.0 授權。

## English
Report missed scams and false alarms, with all personal data removed. Add a test first, then edit `SIG` / `RULES` in `engine.js`, rebuild and run the tests. Do not edit `model.js` by hand: add practice messages under `train/parts/` and retrain; never train on the test files in `eval/`. Changes that send user content off the device are not accepted. Contributions are licensed under Apache-2.0.
