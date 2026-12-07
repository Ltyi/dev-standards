# 程式碼風格

<!-- dev-standards:start -->
適用於本專案前端、後端與共用套件的排版、命名與 TypeScript 寫法。「[專案特例](#專案特例)」之前的內容由 [dev-standards](https://github.com/Ltyi/dev-standards) 同步，使用 dev-standards 的專案都相同，要修改時回到 dev-standards；只適用於本專案的設定與規則寫在最後的專案特例。

- 新增或修改的程式碼須符合本規範；不以既有尚未整理的寫法作為依據，也不因此擴大修改未涉及的程式碼。
- 規則與實際設定檔衝突時，以設定檔為準，並回頭修正本文件。
- 專案特例依序寫：開頭一句技術組合與相關文件的連結；設定檔、不回頭修改的範圍、Import、TypeScript、檢查等條列；再來是「前端」「後端」「樣式」小節。沒有內容的項目省略，領域慣例也寫在對應的小節，不另開前端或後端的文件。

## 格式與閱讀節奏

- 排版基準：UTF-8、LF、兩個空白縮排、行寬以 120 字元為基準、結尾換行並移除行尾空白（Markdown 的語意換行除外）。
- TypeScript 使用分號、單引號、不加尾端逗號、物件大括號內留空白，arrow function 的參數保留括號。HTML／Vue 多行標籤的結尾 `>` 另起一行，排版不依賴標籤間空白；對應 Prettier 的 `bracketSameLine: false` 與 `htmlWhitespaceSensitivity: 'ignore'`。
- 因為格式化時可能在文字與標籤之間換行，**需要緊貼的文字與元素，要用元素把文字包起來**，例如 `<span>編輯帳號</span><strong>…</strong>`，不要寫成 `編輯帳號<strong>…</strong>`。Vue 會移除兩個元素之間只含換行的空白，但不會移除文字結尾的空白。文字與元素之間需要空白時，把空白寫成 `&#32;` 放進包住文字的元素，例如 `<span>方案&#32;</span><strong>A</strong>`；Prettier 不會改動它。
- 實際格式由 dev-standards 提供的 `.editorconfig`、Prettier 設定（根目錄 `package.json` 的 `prettier` 欄位）與 ESLint 共用設定（`eslint.config.mjs` 的 `defineStandardConfig`）管理；VS Code 的工作區設定（`.vscode/settings.json`）讓新檔案使用 LF。排版以 Prettier 為準，並由 ESLint 一併檢查：`eslint-plugin-prettier` 把與 Prettier 不同之處回報為 `prettier/prettier`，同時關掉與 Prettier 衝突的規則（`eslint-config-prettier`），所以 `eslint --fix` 與編輯器的 ESLint 修正會一起排版。ESLint 另以 `vue/block-order` 檢查單檔元件的區塊順序，以 `@stylistic/padding-line-between-statements` 檢查語句之間的空行（見下兩條）；基礎規則集是 `@eslint/js` 的 recommended、`typescript-eslint` 帶型別檢查的 recommended（`recommendedTypeChecked`）與 `eslint-plugin-vue` 的 recommended，不在任何 tsconfig 裡的 JS 檔不做型別檢查。Vue 單檔元件的型別要靠 vue-tsc 推導，ESLint 用的 TypeScript 看不到，所以 `.vue` 檔關掉 `no-unsafe-*`；元件以外的型別不要寫在 `.vue` 裡給別的檔案匯入，`.ts` 檔要匯入 `.vue` 時，前端要有 `*.vue` 的模組宣告（Vite 專案寫在 `src/env.d.ts`）。ESLint 只檢查 JS、TS 與 Vue，JSON、CSS 等其他檔案由 `pnpm format:check` 檢查。Markdown 不經 Prettier（見 `.prettierignore`），以免中文表格被補齊空白。
- 以語意群組留一個空行：宣告、衍生值、操作與副作用分開；同一組單行宣告可相連。頂層獨立函式、computed 與多行宣告（含 `export`、`type`）各自成段。
- 函式內按步驟分段：一組宣告之後、`return` 之前、`if`／迴圈／`switch`／`try` 的前後，以及多行區塊（多行的 `if`、函式等）的前後都空一行；連續的單行 `if`（例如一串 guard）可以相連。
- 上面兩條的結構部分由 ESLint 檢查，`eslint --fix` 會自動補上空行；依語意再分組（例如一組 `ref` 與 composable 之間）工具分辨不出來，要手動留空行。Prettier 只保留空行（連續多行合併成一行），不會補上。
- 註解貼近對應程式，前方空一行；只有三個以上需獨立掃讀的群組時使用分區，小檔案以空行區分。分區順序見下方「[分區順序](#分區順序)」，省略空分區。

## Import 與註解格式

Import 依下列順序分組，只有存在的群組才加標題：

1. `/* 外部依賴 */`：第三方套件、framework、平台、Node.js 內建模組（`node:*`）與外掛提供的虛擬模組（例如 `virtual:uno.css`）的 runtime import。
2. `/* 內部依賴 */`：workspace 套件、alias 與相對路徑的 runtime import。
3. `/* 型別引入 */`：所有 `import type`，不再依來源拆組。

- 同一個來源同時匯入值與型別時，把型別拆成獨立的 `import type`，放進型別引入群組。
- 群組之間空一行；群組內的先後不強制，但副作用 import（例如 `reflect-metadata`、全域樣式）要保留它們需要的載入順序。
- CommonJS 的 `require` 依同樣的規則分組。
- workspace 套件的名稱是 `@<專案>/<套件>`；`packages/common` 只匯出型別時，一律放在型別引入群組。

分區標題格式：

```ts
/* --------------------------------------------------------------------------
 * 型別 Types
 * -------------------------------------------------------------------------- */
```

- 註解使用繁體中文，補充意圖、限制、ownership 或非直觀行為；避免重述名稱與程式流程。程式碼識別字、指令與錯誤代碼維持原文。
- 程式註解、介面文字、錯誤訊息與文件的標點跟著句子的語言：中文句子用全形標點（，。、：；（）「」），完整的句子句尾加「。」，標籤、按鈕與標題不加；全形標點前後不空格。英文句子用半形標點。中文句子裡的英文詞、程式碼與數字照原樣，和中文之間空一格；其中屬於程式碼或英文片語的標點也照原樣，例如時間 `10:30`。註解的例子：`// 串流轉送，避免在授權檢查前把 body 讀進記憶體（決策 D007）。`、`// 與語言清單的 ORDER BY position, locale 一致。`。使用者輸入與資料照原樣，不轉換。
- 引用決策寫「決策 D046」，多筆寫「決策 D009、D012」。
- `/** ... */` 用於需要說明的公開契約與非直觀邏輯，不加 `@param`、`@returns`、`@throws`；`//` 用於局部提示。
- `TODO`／`FIXME` 寫明原因與完成條件；技術例外在相關程式旁說明。

## 命名與控制流程

- 名稱直接表達用途；acronym 視為一般單字，如 `apiUrl`、`userId`。Boolean／predicate 使用 `is`、`has`、`can`、`should` 等正向名稱。
- 數值上限、時間長度、重試次數與固定訊息等純量常數使用 `UPPER_SNAKE_CASE`，如 `MAX_PAGE_SIZE`、`SESSION_TTL_MS`；查表物件、陣列與 SQL 片段（`xxxSql`）使用 camelCase。
- 操作用動詞命名；`onXxx` 留給事件轉接，不因綁定 `@click` 增加單步 wrapper。
- 檔名：Vue 元件與頁面用 PascalCase（`EntryDrawer.vue`），composable 用 `useXxx.ts`，其餘模組與腳本用 camelCase（`searchHighlight.ts`、`scripts/buildDev.mjs`）。NestJS 的 controller、module、service、guard、filter、middleware、interceptor、pipe、decorator 與 dto 以點後綴標示角色，主檔名同樣用 camelCase，例如 `entryEdits.service.ts`、`auth.controller.ts`、`app.module.ts`。測試檔是 `<對象>.test.ts`。framework 規定的檔名（例如 Nuxt 的 `[...path].ts`、各種 `*.config.ts`）優先。
- 刻意不用的參數、解構時要排除的屬性以底線開頭，例如框架規定的 `_execution`、`const { avatarKey: _key, ...profile } = current`；ESLint 不回報這些名稱。
- 函式使用 `const` arrow function；framework 約定、class method、declaration signature，以及需要 `this`、generator 或多載的函式除外。
- `const` 不會提升，**被呼叫的函式要在第一次執行到呼叫之前定義**。特別注意 setup 當下就會執行的回呼，例如 `watch(…, { immediate: true })`、`watchEffect` 與模組層級的初始化。
- Guard 優先處理無效狀態；單一簡短 return／continue／break 使用無大括號單行，多個動作使用區塊。
- Ternary 限單層二選一；複雜條件與多分支使用具名值、if 或 mapping，副作用不用短路運算串接。

## TypeScript 寫法

- 共用的嚴格度由 dev-standards 的 `tsconfig/base.json` 提供：`strict`、`noUncheckedIndexedAccess`、`verbatimModuleSyntax`、檔名大小寫檢查，編譯目標 ES2023。根目錄的 `tsconfig.base.json` 延伸它，各套件再延伸根目錄的設定、依執行環境補上模組設定；完整檢查透過各套件的 `type-check` 指令執行。專案的編譯目標與模組設定見專案特例。
- 後端開啟 `experimentalDecorators` 以支援 Nest；注入一律以 `@Inject(…)` 明確指定，不依賴 `emitDecoratorMetadata`。前端與共用契約不引入 Nest decorator。
- 可命名的物件契約使用 `interface`；union、tuple、function、mapped／conditional type 與型別組合使用 `type`。
- 函式參數、options 與跨檔案契約明確標型別；區域變數、callback 與一般回傳值交給推導，穩定公開契約或遞迴再標註回傳型別。
- 三個以上參數、難辨識的同型別參數或多個 boolean／optional 使用具名 options object；framework／平台規定的 callback、decorator 注入參數與 variadic API 沿用其契約。
- 外部未知值用 `unknown` 並 narrowing；`null`／`undefined` 跟隨來源契約。Assertion、non-null assertion、`any` 與 suppression 僅限有明確 runtime 依據的必要位置。
- 優先 named export；framework 約定（例如 Vue 單檔元件、設定檔）或唯一主體才用 default export。Barrel 僅放套件或 feature 的穩定公開 API。
- 重複、需調校、帶單位或代表業務規則的 literal 提煉為具名常數，一次性明顯值留在使用點。

## Vue 單檔元件與樣式

- 使用 Composition API 與 `<script setup lang="ts">`。單檔元件的區塊順序一律為 `<template>`、`<script>`、`<style>`；同時有一般 `<script>` 與 `<script setup>` 時，兩者相鄰並維持原本的先後。
- `defineProps` 與 `defineEmits` 一律先宣告具名的 `interface Props`、`interface Emits`，再交給 macro；只有用到該 macro 才定義對應的 interface。例如：

  ```ts
  interface Props {
    title: string;
  }

  interface Emits {
    selected: [id: string];
  }

  const props = defineProps<Props>();
  const emit = defineEmits<Emits>();
  ```

- Script 以 `props.x` 讀取，不解構 props，保留來源；只有 template 用到 props 時可以不接回傳值。可選 props 的預設值用 `withDefaults`。

- 樣式優先寫成 UnoCSS 的工具類別，直接寫在 template。`<style scoped>` 只在下列情況使用，並在區塊開頭用一行註解說明原因：
  - 覆寫 UI 元件庫元件內部的結構或狀態。
  - 工具類別寫不出來的規則，例如以最大寬度判斷的容器查詢、`::-webkit-scrollbar` 這類瀏覽器專屬的偽元素、`@supports` 與 keyframes。
  - 全站的基礎樣式與所有元件共用的覆寫，集中在專案指定的全域樣式（見專案特例）。
- 工具類別的寫法：
  - 尺寸與字級直接寫 px，例如 `p-24px`、`gap-12px`、`text-14px`、`leading-20px`，與設計稿和規格的數值一致。不用 `p-6`、`text-sm` 這類級距，`text-sm` 會連行高一起設定。沒有對應的類別時才用 `[...]` 寫任意值，例如 `w-[min(100%,15rem)]`。
  - 顏色用主題色的類別名稱，不寫死色碼；主題色定義在前端的 theme 檔，`uno.config.ts` 依同一份名稱產生類別。
  - 同一個元素不要同時掛兩個設定同一屬性的類別，例如 `font-600` 與 `font-400`。生效的是 CSS 產生順序較後的那一個，與 class 的書寫順序無關。依狀態切換時用 `:class` 二選一。
  - 工具類別只從 `.vue` 檔掃描。類別名稱的字串寫在元件裡，不要放在 composable 或其他 `.ts` 檔，否則不會產生對應的 CSS。
  - 重複出現的長串類別，用 `v-for` 產生元素，或在 script 宣告成常數再以 `:class` 套用。需要緊貼文字的行內元素（例如 `<mark>`）也這樣做，避免格式化把內文換行，多出空白。
  - 跨檔案重複、有狀態或有變體的控制項才抽成元件；只在一個檔案出現的純版面容器（面板、欄位、標題列）直接寫工具類別，不另外包成元件。
  - 區塊與欄位的排版優先用父層的 `grid` 或 `flex` 搭配 `gap`，由容器統一管理子元素的間距；非必要不用 margin 或 `space-*` 堆疊間距。
  - 只寫實際影響排版或呈現的類別：不重複全域 reset、元件預設或父層已經提供的樣式，也不用額外的高度、padding 或 wrapper 補出 `gap` 就能表達的間距。
  - 高度預設由內容與容器決定。非必要不用 `h-[calc(100vh-160px)]` 這類扣掉固定像素的視窗高度，也不在多層重複限制高度、建立捲動區；需要固定的可視範圍時，由擁有可用高度的容器管理，內層依需要加 `min-h-0` 與 overflow。必要的高度計算要有明確的尺寸來源。
  - 視窗寬度的斷點在 template 用變體（例如 `md:text-16px`），`<style>` 裡用原生的 `@media`。
  - 外層要調整本專案的子元件時，用子元件的 props 或它公開的 CSS 變數（說明寫在子元件 script 的 `Props` 上方），不從外層以 `[&_.x]:` 蓋過子元件自己的類別。元件庫的元件不在此限。
  - 不用 UnoCSS 的 Attributify 與 variant group。
  - 靜態的類別放 `class`，執行期的條件放 `:class`；單一 boolean 用 object 寫法，互斥的一組類別才用 ternary 或 computed。
  - `v-show` 的元素不要放 `grid`、`flex` 這類顯示類別，否則可能蓋過 `display: none`；改成只在顯示時加上。
  - `:style` 只用於執行期才知道的值，不寫靜態的 style，也不用 `@apply`。
  - 元件 template 的最外層不放註解：建置後會保留註解，元件變成多個根節點，外層傳入的 class 套不上去。
- 數值與外觀只寫在介面風格（`docs/03-design-system.md`）：斷點的數值、間距參數的大小與用途、主題色的用途、元件的外觀與文案。程式碼風格只寫程式上的用法：主題色與斷點的類別名稱、以名稱使用的間距參數、元件庫的用法，以及工具類別與元件庫樣式的優先順序與衝突的處理，寫在專案特例的「樣式」小節，數值連到介面風格。還沒有介面風格文件的專案，要記錄數值時再建立。

## 前端的結構與資料

- 資料夾：只有一個功能使用的程式放 `src/features/<功能>/`，底下依類型分 `components/`（元件）、`composables/`（`useXxx`）、`model/`（不依賴 Vue 的函式、型別、常數與資料轉換，含 DOM 的輔助函式）與 `pages/`（路由對應的頁面），只建立用得到的子資料夾。Nuxt 的檔案式路由頁面仍放 `src/pages/`。
- 兩個以上功能共用的元件放 `src/components/`，composable 放 `src/composables/`，其他共用模組依用途放在 `src/` 底下的資料夾（例如 `src/utils/`）。應用層的入口與設定（`main.ts`、`App.vue`、路由與路由守衛、主題）留在 `src/`。另外建置的入口（例如獨立的登入頁）可以維持自己的資料夾。
- 功能之間不互相匯入；頁面、layout 與路由可以匯入任何功能。某個功能的檔案第二個功能也要用時，移到共用資料夾。
- 有獨立的 template 責任，或有不同的生命週期、I/O 與狀態 owner 時，才抽出元件或 composable；不建只轉手的 wrapper。
- State 放在最窄的 owner；只保存來源，衍生值用 computed，副作用放在 watcher 或操作函式。
- Props 與巢狀資料維持唯讀，以 emit 請父層變更；元件透過 props 與 emits 表達依賴。
- 管理狀態的 composable 回傳具名物件，內部狀態預設 readonly，透過 actions 修改。
- Template 只放呈現與簡單的條件；格式化、多步判斷、HTTP 與狀態轉換移到 script 或 composable。
- 錯誤在能處理它的那一層集中處理，頁面與 layout 不重複攔截同一個錯誤。
- Listener、timer、observer、subscription 與可取消的工作隨 owner 清理；依賴 DOM 的副作用放在 `onMounted` 之後。
- 非同步結果與確認對話框綁定頁面與帳號的生命週期：換頁、關閉或被新的操作取代後，晚到的結果要丟棄。
- 彈窗關閉時，進行中的操作、相關的確認框與晚到的回應立刻失效；還看得到的內容（撐開尺寸的資料、草稿與提示）等退場動畫結束或下次開啟時才重設，不在關閉的當下清空。換頁時一併關閉這一頁的彈窗。
- 編輯以開啟表單時的資料版本送出；背景更新不改變要送出的版本，以免用舊的輸入蓋掉新的資料。
- 輸入、API 回應與 storage 在進入 app 的邊界驗證與正規化，之後依契約使用。
- 無障礙：載入狀態用 `role="status"`、錯誤用 `role="alert"`，圖示按鈕要有 `aria-label`，表格以 `<caption>` 提供名稱、表頭寫 `scope`。
- 效能調整要有量測或具體的瓶頸。
- 不為單一功能新增套件；需要時先在決策紀錄寫明理由。

## 後端（NestJS）

- 程式依功能放在各自的資料夾，複雜的功能才再拆層，以實際用途為界；不建空資料夾，也不建只有 re-export 的層級。
- Controller 處理路徑、輸入的解析、狀態碼與 headers，把解析後的具名契約交給 service；service 不接收原始的 request 或 body，也不依賴 Express 的 request 與 response。
- Service 的公開方法對應一個 use case 或查詢，負責前置條件、執行順序與狀態轉換。HTTP、命令列與排程要做同一件事時，共用同一個 use case，由入口傳入資料庫等 adapter，不綁定特定的傳輸方式。
- Module 只組合 controller 與 providers。不依賴 Nest、HTTP 或資料庫的純規則與計算獨立成函式；前後端共用的放 `packages/common`。
- 資料存取集中在資料層，提供有業務語意的操作；同一筆資料只有一個負責寫入的地方。多個寫入要一起成功時，用 transaction 或 batch。並發相關的權限、版本與容量檢查放在寫入的 SQL 裡，不拆成先查再寫。
- 請求內容在邊界驗證一次：最上層的未知欄位一律拒絕（`400`），之後依契約傳遞；匯入的檔案另外驗證格式與版本。授權檢查先於讀取 body 與資料。
- 狀態碼的意思固定：`400` 輸入錯誤、`401` 未登入、`403` 沒有權限、`404` 找不到、`409` 版本衝突。回應裡的錯誤代碼保持穩定，前端依代碼判斷；錯誤訊息用繁體中文。
- 預期的錯誤丟出有語意的例外（Nest 的 `HttpException` 或專案自己的錯誤類別），由統一的邊界轉成回應，不在各處自己組錯誤回應。
- 無效的設定與違反的不變式立刻失敗；`catch` 只用於恢復、補充資訊、轉換錯誤或清理。未知錯誤的細節只留在伺服器的 log。Best-effort 的失敗要有明確的 fallback 與回報的去向。
- 外部請求設逾時，重試有上限、退避與錯誤分類；fire-and-forget 的 Promise 要有 owner 與錯誤去向。
- Secret 放在 Git 忽略的環境檔或 secret manager；回應與 log 不含 secret、stack、絕對路徑或上游的原始內容。外部網址限制 protocol、host、path 與 redirect，body、陣列、分頁與上游回應都有上限。
- 已套用的遷移檔一律不改，結構變更寫新的遷移。
- 產生或匯入資料的命令列工具：以固定種子產生可重現的資料；會寫入資料庫的工具預設只試跑並印出報告，加上 `--apply` 才寫入。多餘或無法辨識的參數一律拒絕；結束碼的意義寫在入口的註解並有測試；輸出介面可以替換，測試不必攔截 console。

## Cloudflare Workers

只適用於後端跑在 Cloudflare Workers 的專案，其他專案略過這一節。

- Worker 入口以 `cloudflare:node` 把請求交給 Nest；每個 isolate 只初始化一次 Nest，模組載入時不做外部 I/O。
- 每個請求的 bindings 以 `AsyncLocalStorage` 隔開，目前的使用者與請求的 bindings 不存進共用的變數。
- 資料存放用 D1、R2 等 bindings，不依賴本機的檔案系統。
- 後端的整合測試在 workerd（Miniflare）上執行，不只用 Node 或 Express 的替身判定相容；測試用的 Worker 與正式版用同一支打包腳本。

## 測試

- 測試一律寫成 TypeScript（`<對象>.test.ts`），用 vitest 執行，版本由 dev-standards 管理。測試放在套件的 `test/`，每個套件的測試都在它的 tsconfig 裡，和程式一樣受型別檢查與帶型別的 lint。
- 整合測試共用的設定（啟動伺服器、套用遷移、準備資料、檢查回應）放在 `test-support/`，測試檔不重寫。
- 純規則用單元測試，傳輸契約用整合測試，主要流程少量端對端；補足受影響的失敗、競態與不可信的輸入。
- 測試只用暫存的資料或測試專用的資料庫，不讀寫開發用的資料。
- vitest 的設定檔是 `vitest.config.ts`，CommonJS 的套件用 `vitest.config.mts`。清理寫在 `onTestFinished` 或 `afterAll`；`onTestFinished` 後登記的先執行。
- 測試資料可以只填受測函式會讀到的欄位，以型別斷言交給函式，並在旁邊註明。

## 分區順序

只有三個以上需獨立掃讀的群組時才加分區標題；相鄰的小群組可合併。

- **Vue 單檔元件的 `<script setup>`**：型別、常數、Props／Emits、Composables、狀態、計算狀態、輔助方法、事件處理／操作、監聽／副作用、生命週期、公開介面。
- **後端模組**：型別、常數、模組狀態、輔助方法、公開介面。
- **後端 class**：欄位、constructor、公開方法、私有方法；依賴先於使用。

## 檢查指令

| 指令 | 用途 |
| --- | --- |
| `pnpm check` | 簡易檢查：依序執行 `pnpm lint`、`pnpm format:check`、`pnpm type-check`，前一項失敗就停止。每次完成任務都跑 |
| `pnpm check:full` | 完整檢查：`pnpm check` 之後再執行 `pnpm test`、`pnpm build`。推送前與使用者要求時跑 |
| `pnpm lint` | ESLint，含 JS、TS 與 Vue 的 Prettier 排版與空行；再以 `dev-standards check` 檢查共用檔案、工具版本與版本寫法。不修改檔案 |
| `pnpm format:check` | Prettier 檢查所有檔案（含 ESLint 不檢查的 JSON、CSS 等），不修改檔案 |
| `pnpm type-check` | 各套件的型別檢查 |
| `pnpm test` | 各套件的測試（vitest） |
| `pnpm build` | 各套件的建置 |
| `pnpm format` | 以 Prettier 改寫格式，執行後檢查 diff |
| `pnpm exec eslint --fix <路徑>` | 修正可自動修正的 lint 問題，包含 Prettier 排版與缺少的空行 |
| `pnpm exec dev-standards sync` | 把安裝的 dev-standards 的共用檔案與 `package.json` 欄位寫進專案，升級 dev-standards 後執行 |

`pnpm dev` 與 `pnpm build` 不執行 lint 與格式檢查。何時跑簡易與完整檢查見 AGENTS.md 的完成定義；本專案的其他指令見專案特例。
<!-- dev-standards:end -->

## 專案特例

以下只適用於本專案。
