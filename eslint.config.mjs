/* 內部依賴 */
import { defineStandardConfig, globals } from './eslint/index.mjs';

// dev-standards 自己也照共用規則檢查; 這裡的程式都是在 Node 執行的 JavaScript.
export default defineStandardConfig(
  { tsconfigRootDir: import.meta.dirname },
  { languageOptions: { globals: globals.node } }
);
