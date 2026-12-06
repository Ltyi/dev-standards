/* 外部依賴 */
import js from '@eslint/js';
import stylistic from '@stylistic/eslint-plugin';
import { defineConfig } from 'eslint/config';
import prettierRecommended from 'eslint-plugin-prettier/recommended';
import vue from 'eslint-plugin-vue';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/* --------------------------------------------------------------------------
 * 常數 Constants
 * -------------------------------------------------------------------------- */

const declarations = ['const', 'let', 'var'];
const singleLineDeclarations = ['singleline-const', 'singleline-let', 'singleline-var'];

// export 與 type 另外列出：const 等類型不包含 export const、export type。
const multiLineDeclarations = [
  'multiline-const',
  'multiline-let',
  'multiline-var',
  'multiline-export',
  'multiline-type'
];

/**
 * 語句之間的空行（程式碼風格「格式與閱讀節奏」）。同一組語句符合多條時以最後一條為準，所以例外寫在通則後面。
 * Prettier 只保留空行、不會補上，分段靠這條規則；依語意再分組（例如 ref 與 composable 分開）仍要手動。
 */
const statementPadding = [
  { blankLine: 'always', prev: '*', next: 'return' },
  { blankLine: 'always', prev: declarations, next: '*' },
  { blankLine: 'any', prev: singleLineDeclarations, next: singleLineDeclarations },
  { blankLine: 'always', prev: '*', next: multiLineDeclarations },
  { blankLine: 'always', prev: multiLineDeclarations, next: '*' },
  { blankLine: 'always', prev: '*', next: ['if', 'for', 'while', 'do', 'switch', 'try'] },
  { blankLine: 'always', prev: 'if', next: '*' },
  // 連續的單行 guard 可以相連。
  { blankLine: 'any', prev: 'if', next: 'if' },
  { blankLine: 'always', prev: '*', next: 'multiline-block-like' },
  { blankLine: 'always', prev: 'multiline-block-like', next: '*' }
];

// 建置產物與工具產生的檔案。
const generatedFiles = ['**/dist/**', '**/coverage/**', '**/.output/**', '**/.nuxt/**', '**/.wrangler/**'];

/* --------------------------------------------------------------------------
 * 公開介面 Public API
 * -------------------------------------------------------------------------- */

export { globals };

/** 關掉帶型別檢查的規則。給不屬於任何 tsconfig 的檔案用，例如 `{ files: [...], extends: [disableTypeChecked] }`。 */
export const disableTypeChecked = tseslint.configs.disableTypeChecked;

/**
 * 產生共用的 ESLint 設定。
 *
 * 順序是共用的基礎規則、專案自己的設定、Prettier：專案可以覆寫共用的規則，Prettier 最後關掉與排版衝突的規則。
 * 專案的設定可以使用 `extends`。
 *
 * @param {object} options
 * @param {string} options.tsconfigRootDir 專案根目錄，傳 `import.meta.dirname`；帶型別檢查的規則從這裡找各檔案所屬的 tsconfig。
 * @param {string[]} [options.ignores] 專案另外要略過的路徑，建置產物與工具產生的檔案已經略過。
 * @param {...object} configs 專案自己的設定
 */
export function defineStandardConfig({ tsconfigRootDir, ignores = [] }, ...configs) {
  return defineConfig(
    { name: 'dev-standards/ignores', ignores: [...generatedFiles, ...ignores] },
    js.configs.recommended,
    tseslint.configs.recommendedTypeChecked,
    vue.configs['flat/recommended'],
    {
      name: 'dev-standards/type-checked',
      languageOptions: {
        parserOptions: { projectService: true, tsconfigRootDir, extraFileExtensions: ['.vue'] }
      }
    },
    {
      name: 'dev-standards/vue',
      files: ['**/*.vue'],
      languageOptions: { parserOptions: { parser: tseslint.parser } },
      rules: {
        'vue/block-order': ['error', { order: ['template', 'script', 'style'] }],
        // Vue 單檔元件的型別要靠 vue-tsc 推導，ESLint 用的 TypeScript 看不到，元件與 template ref 都會變成 any。
        // 和 @vue/eslint-config-typescript 的 allowComponentTypeUnsafety 一樣，在 .vue 檔關掉 no-unsafe-*。
        '@typescript-eslint/no-unsafe-argument': 'off',
        '@typescript-eslint/no-unsafe-assignment': 'off',
        '@typescript-eslint/no-unsafe-call': 'off',
        '@typescript-eslint/no-unsafe-member-access': 'off',
        '@typescript-eslint/no-unsafe-return': 'off',
        // 同樣的原因，以元件推導的型別（例如 InstanceType<typeof 元件>）在 ESLint 看來是 any。
        '@typescript-eslint/no-redundant-type-constituents': 'off'
      }
    },
    {
      // 以底線開頭的名稱表示刻意不用，例如框架規定的參數、解構時要排除的屬性。
      name: 'dev-standards/unused-vars',
      rules: {
        '@typescript-eslint/no-unused-vars': [
          'error',
          {
            argsIgnorePattern: '^_',
            varsIgnorePattern: '^_',
            caughtErrorsIgnorePattern: '^_',
            destructuredArrayIgnorePattern: '^_',
            ignoreRestSiblings: true
          }
        ]
      }
    },
    {
      // 純 JavaScript 的腳本、測試與設定檔不在 tsconfig 裡，不做型別檢查。
      name: 'dev-standards/javascript',
      files: ['**/*.{js,mjs,cjs}'],
      extends: [tseslint.configs.disableTypeChecked]
    },
    {
      name: 'dev-standards/commonjs',
      files: ['**/*.cjs'],
      rules: { '@typescript-eslint/no-require-imports': 'off' }
    },
    {
      name: 'dev-standards/statement-padding',
      plugins: { '@stylistic': stylistic },
      rules: { '@stylistic/padding-line-between-statements': ['error', ...statementPadding] }
    },
    ...configs,
    // 排版以 Prettier 為準：差異由 prettier/prettier 回報，並關掉與 Prettier 衝突的規則（含 eslint-config-prettier）。
    prettierRecommended
  );
}
