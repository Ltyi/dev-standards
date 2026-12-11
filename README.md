# dev-standards

共用的開發規範：ESLint、Prettier、TypeScript 的設定，以及同步進使用它的專案的文件與設定檔。設定由安裝的套件提供；AGENTS.md 與程式碼風格這類要放在專案裡的檔案，由 `sync` 指令複製進去，`check` 指令檢查有沒有被改。

## 內容

| 路徑 | 用途 |
| --- | --- |
| `eslint/index.mjs` | ESLint 的共用設定 `defineStandardConfig` |
| `prettier/index.mjs` | Prettier 設定，專案在 `package.json` 寫 `"prettier": "dev-standards/prettier"` |
| `tsconfig/base.json` | tsconfig 的嚴格度：`strict`、`noUncheckedIndexedAccess`、`verbatimModuleSyntax`，編譯目標 ES2023 |
| `files/` | 同步進專案的檔案，見下表 |
| `bin/dev-standards.mjs` | `sync` 與 `check` 指令 |

`sync` 寫入的檔案：

| 專案裡的檔案 | 管理的範圍 |
| --- | --- |
| `.editorconfig`、`.node-version`、`.vscode/settings.json` | 整份 |
| `AGENTS.md`、`docs/05-coding-style.md` | `<!-- dev-standards:start -->` 與 `<!-- dev-standards:end -->` 之間；檔案不存在時以整份範本建立 |
| `.prettierignore`、`.gitattributes` | `# dev-standards:start` 與 `# dev-standards:end` 之間 |
| 根目錄的 `package.json` | `packageManager`、`engines.node`、`prettier`、五項檢查、排版與簡易、完整檢查的指令（`lint`、`format`、`format:check`、`type-check`、`test`、`build`、`check`、`check:full`），以及 ESLint、Prettier、TypeScript、vue-tsc 的版本 |

`check` 另外檢查：各套件的 ESLint、Prettier、TypeScript、vue-tsc、vitest 版本與這一版相同，沒有會蓋過共用設定的 Prettier 設定檔，以及所有套件都寫確切版本（不用 `^`、`~`）。`pnpm lint` 會一併執行。

## 版本

| 工具 | 版本 |
| --- | --- |
| Node | 26.14.0（`.node-version`；`engines` 為 `>=26.14.0`） |
| pnpm | 12.26.0（寫在 `package.json` 的 `devStandards`，`pnpm pack` 會拿掉 `packageManager` 欄位） |
| ESLint | 10.16.0 |
| Prettier | 3.10.2 |
| TypeScript | 6.0.3（typescript-eslint 8.74 只支援到 6.0，所以還不升 7） |
| vue-tsc | 3.4.0 |
| vitest | 5.1.2（測試一律用 vitest；裝了才檢查版本） |

ESLint 的外掛（`@eslint/js`、`typescript-eslint`、`eslint-plugin-vue`、`@stylistic/eslint-plugin`、`eslint-config-prettier`、`eslint-plugin-prettier`、`globals`）是這個套件的相依套件，專案不必另外安裝。

## 在專案裡使用

1. 安裝：`pnpm add -D -E github:Ltyi/dev-standards#v1.0.0`。
2. `eslint.config.mjs`：

   ```js
   import { defineStandardConfig, globals } from 'dev-standards/eslint';

   export default defineStandardConfig(
     { tsconfigRootDir: import.meta.dirname, ignores: ['**/data/**'] },
     { files: ['packages/web/src/**'], languageOptions: { globals: globals.browser } }
   );
   ```

   專案的設定接在共用設定之後、Prettier 之前，可以覆寫共用的規則，也可以用 `extends`。不在任何 tsconfig 裡的 TypeScript 檔，用 `{ files: [...], extends: [disableTypeChecked] }` 關掉型別檢查。Nuxt 專案先 `await createConfigForNuxt({ features: { standalone: false } })`，把結果接在共用設定之後。
3. 根目錄的 `tsconfig.base.json` 寫 `"extends": "dev-standards/tsconfig/base.json"`，各套件再延伸它、補上模組設定。Vite 的 Vue 前端要有 `src/env.d.ts` 宣告 `*.vue` 模組。
4. 在 `AGENTS.md`、`docs/05-coding-style.md`、`.prettierignore`、`.gitattributes` 要放共用段的位置加上標記（新的專案可以不建，`sync` 會以範本建立），刪掉原本的 Prettier 設定檔。
5. 執行 `pnpm exec dev-standards sync`、`pnpm install`，再跑 `pnpm check:full`。

## 開發這個 repo

`pnpm install` 之後，`pnpm lint` 用自己的共用設定檢查 `bin`、`eslint`、`prettier` 的程式，`pnpm format:check` 檢查格式。這個 repo 不加 `prepare` 或 `postinstall`，使用它的專案從 git 安裝時才不會被建置政策擋下。

## 修改共用規則

不要在專案裡直接改共用段或設定，`check` 會擋下來。

1. 在這裡修改，照下面的規則改 `package.json` 的 `version`，並在最後的版本紀錄寫下改了什麼。
2. 提交、打 tag（例如 `v1.1.0`）並推送。
3. 到要升級的專案，把 `package.json` 裡的 tag 改成新的，執行 `pnpm install`、`pnpm exec dev-standards sync`、`pnpm install`，再跑 `pnpm check`。專案自己的文件有和新規則衝突的內容時一併移除。使用它的專案可以分開升級，`check` 只對照專案安裝的那一版。

版本號：要改程式才能通過的變更（規則變嚴、工具升大版本）升主版本；不影響既有程式的新規則或檔案升次版本；只改文字升修訂版本。

## 設計上的決定

- **不提使用它的 repo**：這個 repo 的文件、程式與提交訊息不寫使用它的 repo 名稱或數量，共用規則寫出實際的理由。同步進專案的 AGENTS.md 也有同一條，使用它的專案只引用 dev-standards。
- **`.vue` 檔關掉 `no-unsafe-*` 與 `no-redundant-type-constituents`**：Vue 單檔元件的型別要靠 vue-tsc 推導，ESLint 用的 TypeScript 看不到，元件、template ref 與以元件推導的型別都會變成 any。做法和官方 `@vue/eslint-config-typescript` 的 `allowComponentTypeUnsafety` 相同。
- **純 JavaScript 檔不做型別檢查**：它們不在 tsconfig 裡。
- **以底線開頭的名稱不回報沒用到**：框架規定的參數、解構時要排除的屬性。
- **Prettier 的 HTML 空白用 `ignore`**：排版時會把文字和元素拆成多行，需要緊貼的文字要用元素包起來，需要的空白寫成 `&#32;`（見程式碼風格）。

## 版本紀錄

- **v1.5.0**：AGENTS.md 加上「一律在使用者目前的分支上開發，不主動提交」，以及「不主動跑完整檢查與瀏覽器檢查，可以在交付訊息的最後詢問」；拿掉「檢查不取代針對修改風險的驗證與瀏覽器上的 UI 驗收」。簡易檢查與推送前的完整檢查照舊。
- **v1.4.0**：AGENTS.md 拿掉「直接在 `main` 上開發與提交，不開分支或 PR」，提交訊息的寫法照留；何時提交、要不要開分支由使用者決定。
- **v1.3.0**：根目錄的指令加上簡易檢查 `check`（lint、format:check、type-check）與完整檢查 `check:full`（再加上 test、build），`check` 會檢查這兩個指令；完成定義改成每次完成任務跑簡易檢查，推送前與使用者要求時跑完整檢查。共通段與 README 的「所有專案」「各專案」改成指使用 dev-standards 的專案。
- **v1.2.0**：程式碼風格補上專案特例的順序、介面風格與程式碼風格的分界（數值與外觀寫在介面風格）、前端與後端的新規則，以及只適用於 Cloudflare Workers 專案的一節；AGENTS.md 補上不提其他 repo 的規則，文件表寫明介面風格與程式碼風格的內容。
- **v1.1.0**：程式碼風格補上檔名、註解、介面文字與文件的標點、決策的引用寫法、前端的結構與資料、後端（NestJS）與測試的章節；AGENTS.md 補上 `packages/common`、介面風格、資料庫備份與本機開發的規則；vitest 的版本由這裡管理。這個 repo 本身加上 lint 與格式檢查。
- **v1.0.0**：第一版。
