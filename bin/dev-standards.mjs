#!/usr/bin/env node
/**
 * dev-standards 的同步與檢查指令，在專案根目錄執行（`pnpm exec dev-standards <指令>`）。
 *
 * - sync：把共用的檔案、標記之間的共用段與 package.json 的共用欄位寫進專案。
 * - check：檢查上述內容與安裝的這一版相同，並檢查套件版本都寫成確切版本。
 */

/* 外部依賴 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/* --------------------------------------------------------------------------
 * 常數 Constants
 * -------------------------------------------------------------------------- */

const PACKAGE_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PROJECT_ROOT = process.cwd();
// pnpm pack 會拿掉 packageManager 欄位，所以專案要用的 pnpm 版本寫在 devStandards。
const standards = JSON.parse(readFileSync(join(PACKAGE_ROOT, 'package.json'), 'utf8'));

/** 整份由 dev-standards 管理的檔案。 */
const WHOLE_FILES = [
  { target: '.editorconfig', source: 'editorconfig' },
  { target: '.node-version', source: 'node-version' },
  { target: '.vscode/settings.json', source: 'vscode-settings.json' }
];

/** 只管理標記之間那一段的檔案；專案不存在這個檔案時，以整份範本建立。 */
const BLOCK_FILES = [
  { target: 'AGENTS.md', source: 'AGENTS.md', markers: 'html' },
  { target: 'docs/05-coding-style.md', source: 'coding-style.md', markers: 'html' },
  { target: '.prettierignore', source: 'prettierignore', markers: 'hash' },
  { target: '.gitattributes', source: 'gitattributes', markers: 'hash' }
];

const MARKERS = {
  html: ['<!-- dev-standards:start -->', '<!-- dev-standards:end -->'],
  hash: ['# dev-standards:start', '# dev-standards:end']
};

/**
 * 根目錄的五項檢查、排版，以及簡易與完整檢查的指令。專案特有的前置步驟放在各套件的同名指令或 postinstall。
 * check 與 check:full 以 && 串接，前一項失敗就停止。
 */
const ROOT_SCRIPTS = {
  lint: 'eslint . && dev-standards check',
  format: 'prettier --write .',
  'format:check': 'prettier --check .',
  'type-check': 'pnpm -r run type-check',
  test: 'pnpm -r run test',
  build: 'pnpm -r run build',
  check: 'pnpm lint && pnpm format:check && pnpm type-check',
  'check:full': 'pnpm check && pnpm test && pnpm build'
};

/** 根目錄一定要安裝的開發工具；vue-tsc 與 vitest 只檢查有安裝的套件。 */
const ROOT_TOOLS = ['eslint', 'prettier', 'typescript'];
const TOOL_VERSIONS = standards.peerDependencies;
const PRETTIER_CONFIG = 'dev-standards/prettier';

// 會蓋過 package.json 的 prettier 欄位的設定檔。
const PRETTIER_CONFIG_FILES = [
  '.prettierrc',
  '.prettierrc.json',
  '.prettierrc.yaml',
  '.prettierrc.yml',
  '.prettierrc.json5',
  '.prettierrc.js',
  '.prettierrc.mjs',
  '.prettierrc.cjs',
  '.prettierrc.ts',
  '.prettierrc.toml',
  'prettier.config.js',
  'prettier.config.mjs',
  'prettier.config.cjs',
  'prettier.config.ts'
];

const DEPENDENCY_FIELDS = ['dependencies', 'devDependencies', 'optionalDependencies'];
const EXACT_VERSION = /^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/;
const PROTOCOL = /^(workspace|github|git\+https|git\+ssh|https|file|link|npm|catalog):/;

/* --------------------------------------------------------------------------
 * 輔助方法 Helpers
 * -------------------------------------------------------------------------- */

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));

const writeJson = (path, value) => writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);

const readTemplate = (source) => readFileSync(join(PACKAGE_ROOT, 'files', source), 'utf8');

const writeProjectFile = (target, content) => {
  const path = join(PROJECT_ROOT, target);

  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
};

/** 取出標記之間（含標記）的內容；沒有完整的一組標記時回傳 null。 */
const extractBlock = (text, [start, end]) => {
  const from = text.indexOf(start);
  const to = from < 0 ? -1 : text.indexOf(end, from);

  if (to < 0) return null;

  return text.slice(from, to + end.length);
};

/** 依 pnpm-workspace.yaml 的 packages 列出各套件的資料夾，只支援 `資料夾/*` 與單一資料夾。 */
const listWorkspacePackages = () => {
  const path = join(PROJECT_ROOT, 'pnpm-workspace.yaml');

  if (!existsSync(path)) return [];

  const section = readFileSync(path, 'utf8').match(/^packages:\n((?:\s+-.*\n?)+)/m);

  if (!section) return [];

  const patterns = [...section[1].matchAll(/-\s*['"]?([^'"\n]+)['"]?/g)].map((match) => match[1].trim());

  return patterns.flatMap((pattern) => {
    if (!pattern.endsWith('/*')) return [pattern];

    const parent = pattern.slice(0, -2);
    const parentPath = join(PROJECT_ROOT, parent);

    if (!existsSync(parentPath)) return [];

    return readdirSync(parentPath, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => `${parent}/${entry.name}`);
  });
};

/** 根目錄與各套件的 package.json，路徑相對於專案根目錄。 */
const listManifests = () => {
  const packages = listWorkspacePackages()
    .map((dir) => `${dir}/package.json`)
    .filter((path) => existsSync(join(PROJECT_ROOT, path)));

  return ['package.json', ...packages];
};

/** 這個套件應有的開發工具版本：根目錄一定要有 ROOT_TOOLS，其他只檢查已經列出的。 */
const expectedTools = (manifestPath, manifest) => {
  const isRoot = manifestPath === 'package.json';
  const listed = (name) => DEPENDENCY_FIELDS.some((field) => manifest[field]?.[name]);

  return Object.keys(TOOL_VERSIONS).filter((name) => (isRoot && ROOT_TOOLS.includes(name)) || listed(name));
};

/* --------------------------------------------------------------------------
 * 操作 Actions
 * -------------------------------------------------------------------------- */

const sync = () => {
  for (const { target, source } of WHOLE_FILES) writeProjectFile(target, readTemplate(source));

  for (const { target, source, markers } of BLOCK_FILES) {
    const template = readTemplate(source);
    const path = join(PROJECT_ROOT, target);

    if (!existsSync(path)) {
      writeProjectFile(target, template);
      continue;
    }

    const current = readFileSync(path, 'utf8');
    const block = extractBlock(current, MARKERS[markers]);

    if (!block) {
      throw new Error(
        `${target} 沒有 dev-standards 的標記，先在要放共用段的位置加上 ${MARKERS[markers].join(' 與 ')}。`
      );
    }

    writeFileSync(
      path,
      current.replace(block, () => extractBlock(template, MARKERS[markers]))
    );
  }

  for (const manifestPath of listManifests()) {
    const path = join(PROJECT_ROOT, manifestPath);
    const manifest = readJson(path);

    if (manifestPath === 'package.json') {
      manifest.packageManager = standards.devStandards.packageManager;
      manifest.engines = { ...manifest.engines, node: standards.engines.node };
      manifest.scripts = { ...manifest.scripts, ...ROOT_SCRIPTS };
      manifest.prettier = PRETTIER_CONFIG;
      manifest.devDependencies ??= {};
    }

    for (const name of expectedTools(manifestPath, manifest)) {
      const field = DEPENDENCY_FIELDS.find((key) => manifest[key]?.[name]) ?? 'devDependencies';

      manifest[field][name] = TOOL_VERSIONS[name];
    }

    writeJson(path, manifest);
  }

  console.log(`已同步 dev-standards ${standards.version}。執行 pnpm install 後，再跑 pnpm check:full。`);
};

const check = () => {
  const problems = [];

  for (const { target, source } of WHOLE_FILES) {
    const path = join(PROJECT_ROOT, target);

    if (!existsSync(path)) problems.push(`${target} 不存在`);
    else if (readFileSync(path, 'utf8') !== readTemplate(source))
      problems.push(`${target} 和 dev-standards 的版本不同`);
  }

  for (const { target, source, markers } of BLOCK_FILES) {
    const path = join(PROJECT_ROOT, target);

    if (!existsSync(path)) {
      problems.push(`${target} 不存在`);
      continue;
    }

    const block = extractBlock(readFileSync(path, 'utf8'), MARKERS[markers]);

    if (!block) problems.push(`${target} 沒有 dev-standards 的標記`);
    else if (block !== extractBlock(readTemplate(source), MARKERS[markers])) problems.push(`${target} 的共用段被改過`);
  }

  for (const file of PRETTIER_CONFIG_FILES) {
    if (existsSync(join(PROJECT_ROOT, file))) problems.push(`${file} 會蓋過共用的 Prettier 設定，請移除`);
  }

  for (const manifestPath of listManifests()) {
    const manifest = readJson(join(PROJECT_ROOT, manifestPath));

    if (manifestPath === 'package.json') {
      const { packageManager } = standards.devStandards;

      if (manifest.packageManager !== packageManager)
        problems.push(`package.json 的 packageManager 應為 ${packageManager}`);
      if (manifest.engines?.node !== standards.engines.node)
        problems.push(`package.json 的 engines.node 應為 ${standards.engines.node}`);
      if (manifest.prettier !== PRETTIER_CONFIG) problems.push(`package.json 的 prettier 應為 ${PRETTIER_CONFIG}`);

      for (const [name, command] of Object.entries(ROOT_SCRIPTS)) {
        if (manifest.scripts?.[name] !== command) problems.push(`package.json 的 scripts.${name} 應為「${command}」`);
      }
    }

    for (const name of expectedTools(manifestPath, manifest)) {
      const version = DEPENDENCY_FIELDS.map((field) => manifest[field]?.[name]).find(Boolean);

      if (version !== TOOL_VERSIONS[name]) problems.push(`${manifestPath} 的 ${name} 應為 ${TOOL_VERSIONS[name]}`);
    }

    for (const field of DEPENDENCY_FIELDS) {
      for (const [name, version] of Object.entries(manifest[field] ?? {})) {
        if (!EXACT_VERSION.test(version) && !PROTOCOL.test(version))
          problems.push(`${manifestPath} 的 ${name} 要寫確切版本（目前是 ${version}）`);
      }
    }
  }

  if (problems.length) {
    console.error(`dev-standards ${standards.version} 檢查沒有通過：`);

    for (const problem of problems) console.error(`- ${problem}`);

    console.error('共用的部分請到 dev-standards 修改；要套用目前安裝的版本，執行 pnpm exec dev-standards sync。');
    process.exitCode = 1;

    return;
  }

  console.log(`dev-standards ${standards.version} 檢查通過。`);
};

/* --------------------------------------------------------------------------
 * 進入點 Entry
 * -------------------------------------------------------------------------- */

const commands = { sync, check };
const command = commands[process.argv[2]];

if (command) command();
else {
  console.error('用法：dev-standards sync | check');
  process.exitCode = 1;
}
