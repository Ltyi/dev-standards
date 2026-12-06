# 程式碼風格

<!-- dev-standards:start -->
適用於本專案前端、後端與共用套件的排版、命名與 TypeScript 寫法。「[專案特例](#專案特例)」之前的內容由 [dev-standards](https://github.com/Ltyi/dev-standards) 同步，所有專案相同，要修改時回到 dev-standards；只適用於本專案的設定與規則寫在最後的專案特例。

- 新增或修改的程式碼須符合本規範；不以既有尚未整理的寫法作為依據，也不因此擴大修改未涉及的程式碼。
- 規則與實際設定檔衝突時，以設定檔為準，並回頭修正本文件。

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

1. `/* 外部依賴 */`：第三方套件、framework、平台與 Node.js 內建模組（`node:*`）的 runtime import。
2. `/* 內部依賴 */`：workspace 套件、alias 與相對路徑的 runtime import。
3. `/* 型別引入 */`：所有 `import type`，不再依來源拆組。

- 同一個來源同時匯入值與型別時，把型別拆成獨立的 `import type`，放進型別引入群組。
- 群組之間空一行；群組內的先後不強制，但副作用 import（例如 `reflect-metadata`、全域樣式）要保留它們需要的載入順序。
- CommonJS 的 `require` 依同樣的規則分組。

分區標題格式：

```ts
/* --------------------------------------------------------------------------
 * 型別 Types
 * -------------------------------------------------------------------------- */
```

- 註解使用繁體中文，補充意圖、限制、ownership 或非直觀行為；避免重述名稱與程式流程。程式碼識別字、指令與錯誤代碼維持原文。註解使用的標點見專案特例。
- `/** ... */` 用於需要說明的公開契約與非直觀邏輯，不加 `@param`、`@returns`、`@throws`；`//` 用於局部提示。
- `TODO`／`FIXME` 寫明原因與完成條件；技術例外在相關程式旁說明。

## 命名與控制流程

- 名稱直接表達用途；acronym 視為一般單字，如 `apiUrl`、`userId`。Boolean／predicate 使用 `is`、`has`、`can`、`should` 等正向名稱。
- 數值上限、時間長度、重試次數與固定訊息等純量常數使用 `UPPER_SNAKE_CASE`，如 `MAX_PAGE_SIZE`、`SESSION_TTL_MS`；查表物件、陣列與 SQL 片段（`xxxSql`）使用 camelCase。
- 操作用動詞命名；`onXxx` 留給事件轉接，不因綁定 `@click` 增加單步 wrapper。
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
- 主題色的名稱、斷點、以名稱使用的間距參數，以及工具類別與元件庫樣式的優先順序，依各專案的技術組合，見專案特例。

## 分區順序

只有三個以上需獨立掃讀的群組時才加分區標題；相鄰的小群組可合併。

- **Vue 單檔元件的 `<script setup>`**：型別、常數、Props／Emits、Composables、狀態、計算狀態、輔助方法、事件處理／操作、監聽／副作用、生命週期、公開介面。
- **後端模組**：型別、常數、模組狀態、輔助方法、公開介面。
- **後端 class**：欄位、constructor、公開方法、私有方法；依賴先於使用。

## 檢查指令

| 指令 | 用途 |
| --- | --- |
| `pnpm lint` | ESLint，含 JS、TS 與 Vue 的 Prettier 排版與空行；再以 `dev-standards check` 檢查共用檔案、工具版本與版本寫法。不修改檔案 |
| `pnpm format:check` | Prettier 檢查所有檔案（含 ESLint 不檢查的 JSON、CSS 等），不修改檔案 |
| `pnpm type-check` | 各套件的型別檢查 |
| `pnpm test` | 各套件的測試 |
| `pnpm build` | 各套件的建置 |
| `pnpm format` | 以 Prettier 改寫格式，執行後檢查 diff |
| `pnpm exec eslint --fix <路徑>` | 修正可自動修正的 lint 問題，包含 Prettier 排版與缺少的空行 |
| `pnpm exec dev-standards sync` | 把安裝的 dev-standards 的共用檔案與 `package.json` 欄位寫進專案，升級 dev-standards 後執行 |

`pnpm dev` 與 `pnpm build` 不執行 lint 與格式檢查。每個開發步驟完成時，上表前五項都要通過（完成定義見 AGENTS.md）；各專案的其他指令見專案特例。
<!-- dev-standards:end -->

## 專案特例

以下只適用於本專案。
