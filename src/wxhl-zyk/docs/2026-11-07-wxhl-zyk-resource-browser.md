# 无限回廊资源库浏览器（wxhl-zyk）实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 做一个酒馆助手脚本：酒馆页面上的「资源库」浮动入口按钮点开新野兽派悬浮窗，浏览当前角色卡绑定世界书中全部 `资源·` 条目（载体分类 / 构筑基底筛选 / 全文搜索 / 详情渲染），桌面+手机双形态。

**Architecture:** 纯脚本项目（无 index.html）。入口按钮挂在酒馆页面 DOM；悬浮窗是 `createScriptIdIframe()` 创建的 iframe，Vue 3 应用挂载进 iframe body，`teleportStyle` 把 tailwind/组件样式复制进 iframe head。数据运行时从 `getCharWorldbookNames('current')` + `getWorldbook()` 读取，纯函数解析成结构化资源列表。手机适配补丁 `mobile-compat.js` 由 webpack 外壳机制自动注入产物尾部。

**Tech Stack:** TypeScript + Vue 3 SFC + tailwind v4（`@tailwindcss/postcss`）+ vitest。运行时依赖只有酒馆全局的 Vue/jQuery/lodash（**不用 pinia**——无变量双向同步需求，plain `reactive()` store 更稳、省去 cdn-loader 复杂度）。

**Spec:** [2026-11-07-wxhl-resource-browser-design.md](./2026-11-07-wxhl-resource-browser-design.md)（视觉契约：[neo-brutalist-style-kit.md](./neo-brutalist-style-kit.md)）

## Global Constraints

- 项目目录 `src/wxhl-zyk/`，仅 `index.ts` 入口（脚本项目），产物 `dist/wxhl-zyk/index.js`
- TypeScript；禁用 nodejs 库；测试命令 `npx vitest run src/wxhl-zyk`；构建命令 `pnpm build`（本仓库包管理器是 pnpm）
- 禁 `DOMContentLoaded`；加载用 `$(() => {…})`，卸载用 `$(window).on('pagehide', …)`
- vue API 依赖 auto-import（`createApp`、`ref`、`computed` 等免 import）；lodash 是全局 `_`；`@util/script` 提供 `createScriptIdIframe` / `createScriptIdDiv` / `teleportStyle`
- 视觉必须遵守 neo-brutalist style kit：直角、纯黑边框 `border-black`、硬阴影 `shadow-[Xpx_Xpx_0_0_#000]`、hover 背景硬切禁渐变/opacity 过渡、active 位移量=阴影像素值、标题 font-black、正文 font-mono、响应式 md: 前缀
- 数据只从酒馆世界书运行时读取，禁止把资源 JSON 打包进产物
- tailwind 接入：项目内 `index.css` 写 `@import 'tailwindcss';` 后 `import './index.css'`（根目录 `tailwind.css` 仅语法高亮用，禁止引用）
- 新野兽派风格下 tailwind 任意值阴影写成 `shadow-[6px_6px_0_0_#000]` 形式

## Review Focus

以下输入类别 spec 未逐一覆盖，最易咬人，已在所属任务中钉测试：

1. **无阶位表/无属性加成的条目**（称号、物品类，约 416 条）→ 构筑标签必须为 `['通用']`，不得抛错（Task 2）
2. **分支表格单元格缺失或行数不齐**（手写世界书常见）→ 跳过坏行继续解析，不得抛错（Task 2）
3. **全角加号 `＋` 与属性名前后空格**（如 `PER＋7`、`STR + 6`）→ 必须同样识别（Task 2）
4. **主书与独立资源库同时绑定导致同名条目重复** → 按条目名去重，保留先读到的（Task 4）
5. **角色卡未绑定任何世界书 / 绑定书里没有任何 `资源·` 条目** → 返回空数组，UI 显示空态提示而非白屏（Task 4 + Task 6）
6. **markdown 正文里的表格单元格含未转义竖线或残缺行** → 渲染器跳过坏行不崩（Task 3）

---

### Task 1: 资源条目解析器（元数据 + 摘要）

**Files:**
- Create: `src/wxhl-zyk/resource.ts`
- Test: `src/wxhl-zyk/__tests__/resource.test.ts`

**Interfaces:**
- Produces（后续任务依赖）:
  ```ts
  export interface ResourceEntry {
    id: string;              // 世界书名 + '::' + 条目名
    name: string;            // '鬼剑士（含四分支）'
    category: string;        // '血统'（11 大类之一）
    quality: string;         // '白 → 蓝 → 金 → 紫 → 银'，缺省 ''
    tiers: string;           // '一阶 → 五阶'，缺省 ''
    acquire: string;         // 获取方式，缺省 ''
    summary: string;         // 元数据之后第一行有效文本，截 70 字
    tags: string[];          // 构筑基底名列表或 ['通用']（Task 2 填充）
    branches: Record<string, string> | null; // 分支名 → 构筑基底（Task 2 填充）
    content: string;         // 条目正文原文
  }
  export const RESOURCE_PREFIX = '资源·';
  export function isResourceName(name: string): boolean; // name.startsWith(RESOURCE_PREFIX)
  export function parseResourceName(name: string): { category: string; name: string } | null; // '资源·血统｜鬼剑士' → {category:'血统', name:'鬼剑士'}；不匹配返回 null
  export function parseMetadata(content: string): { quality: string; tiers: string; acquire: string };
  export function extractSummary(content: string, maxLen?: number): string;
  ```

- [ ] **Step 1: 写失败测试**

测试数据直接读真实世界书样本，避免手造数据与真实格式漂移：

```ts
// src/wxhl-zyk/__tests__/resource.test.ts
import fs from 'node:fs';
import path from 'node:path';

function loadSamples() {
  const book = JSON.parse(
    fs.readFileSync(path.join(__dirname, '../../wxhl-sjs/无限回廊10.0版.json'), 'utf8'),
  );
  return (Object.values(book.entries) as any[]).filter(e => /^资源·/.test(e.comment));
}

// 断言点：
// - loadSamples() 长度 > 1000（真实库规模兜底）
// - parseResourceName('资源·血统｜鬼剑士（含四分支）') → { category: '血统', name: '鬼剑士（含四分支）' }
// - parseResourceName('资源库·血统目录') → null；parseResourceName('[mvu_plot]构筑设计思路') → null
// - parseMetadata(鬼剑士条目 content) → quality 含 '白' 与 '银'，tiers 含 '一阶'，acquire 非空
// - extractSummary(鬼剑士 content) 非空、长度 ≤ 70、不含 '#'、'|'、'<' 开头的残渣
// - 全量样本 parseMetadata 不抛错
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npx vitest run src/wxhl-zyk/__tests__/resource.test.ts`
Expected: FAIL（模块不存在）

- [ ] **Step 3: 实现 `src/wxhl-zyk/resource.ts`**

`parseMetadata`：用 `## 元数据` 到下一个 `## `（或文末）之间的块，按行匹配 `字段名: 值`（兼容全角冒号）。`extractSummary`：去掉元数据块后取第一行「非标题、非表格行、非 `<标签>` 行、长度>4」的文本，去掉 markdown 记号后截断。tags/branches 字段先留空占位（`tags: []`、`branches: null`），Task 2 填充。

- [ ] **Step 4: 跑测试确认通过**

Run: `npx vitest run src/wxhl-zyk/__tests__/resource.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/wxhl-zyk/resource.ts src/wxhl-zyk/__tests__/resource.test.ts
git commit -m "feat(wxhl-zyk): 资源条目元数据与摘要解析器"
```

---

### Task 2: 构筑基底标签推断（分支感知，1:N）

**Files:**
- Modify: `src/wxhl-zyk/resource.ts`
- Test: `src/wxhl-zyk/__tests__/build-tags.test.ts`

**Interfaces:**
- Consumes: Task 1 的 `ResourceEntry`
- Produces:
  ```ts
  export const BUILD_BASES: ReadonlyArray<{ key: string; name: string; primary: string; secondary: string }>;
  // 16 项，key 形如 'STR_CON'，name 如 '重装堡垒'；顺序固定（STR 主导 → CON → AGI → PER）
  export const GENERIC_TAG = '通用';
  export function inferBuildTags(content: string): { tags: string[]; branches: Record<string, string> | null };
  ```

16 基底表（硬编码，来自本体世界书 `[mvu_plot]构筑设计思路`）：STR_STR 极道力士 / STR_CON 重装堡垒 / STR_AGI 突击尖刀 / STR_PER 魔能战技 / CON_CON 不灭图腾 / CON_STR 反制先锋 / CON_AGI 游走诱饵 / CON_PER 生命转换 / AGI_AGI 神速暗影 / AGI_STR 游击猎手 / AGI_CON 坚韧行者 / AGI_PER 诡变射手 / PER_PER 奥源主宰 / PER_STR 战地法师 / PER_AGI 高频法核 / PER_CON 源血法师。

算法：定位 `## 阶位表`（标题行可能带括号说明）到下一个 `## ` 之间的管道表格；表头含「分支」→ 逐分支（首列单元格为分支名）汇总该行内所有 `(STR|AGI|CON|PER)\s*[+＋]\s*\d+` 数值，分别映射基底；否则整表汇总映射单基底。映射规则：加成总值第一为主属性，第二>0 则取第二为副属性、否则主=副；总值全 0 → 该分支/条目无标签。条目最终 `tags` = 分支标签去重集合，空集 → `[GENERIC_TAG]`。无分支时 `branches` 为 null。

- [ ] **Step 1: 写失败测试**

```ts
// 断言点（数据同 Task 1 的 loadSamples）：
// - 鬼剑士（有分支表）→ branches 含 '鬼泣'、'狂战士' 等键；branches['狂战士'] === '重装堡垒'（STR_CON）；tags 为分支标签去重集合且不含 '通用'
// - 血族（无分支、有属性加成）→ branches === null，tags 长度 1 且 ∈ 16 基底名
// - 高斯手枪系列（物品、无加成）→ tags 为 ['通用']，branches === null
// - 全量样本：inferBuildTags 不抛错；每条 tags 非空
// - 全角与空格：inferBuildTags('## 阶位表\n| 阶 | 加成 |\n| --- | --- |\n| 一阶 | STR＋7 / CON ＋ 5 |') 识别出 STR/CON
// - 残缺行（单元格为空、只有表头）不抛错且跳过：inferBuildTags('## 阶位表\n| 分支 | 一阶 |\n| --- | --- |\n| 残血 |  |') 返回 tags ['通用']
// - BUILD_BASES 长度 16，key 覆盖 STR/AGI/CON/PER 全排列
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npx vitest run src/wxhl-zyk/__tests__/build-tags.test.ts`
Expected: FAIL（BUILD_BASES/inferBuildTags 未定义）

- [ ] **Step 3: 实现 `inferBuildTags` 与 `BUILD_BASES`**

写入 `resource.ts`。同时在 Task 1 留的占位处接上：解析条目时 tags/branches 由 `inferBuildTags(content)` 填充。

- [ ] **Step 4: 跑测试确认通过**

Run: `npx vitest run src/wxhl-zyk`
Expected: PASS（含 Task 1 测试）

- [ ] **Step 5: Commit**

```bash
git add src/wxhl-zyk/
git commit -m "feat(wxhl-zyk): 构筑基底标签推断（分支感知 1:N）"
```

---

### Task 3: markdown 轻量渲染器

**Files:**
- Create: `src/wxhl-zyk/markdown.ts`
- Test: `src/wxhl-zyk/__tests__/markdown.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export function renderResourceMarkdown(content: string): string; // 返回 HTML 字符串，供 v-html
  ```

支持的语法（与真实资源正文对齐）：`##`/`###` 标题 → `<h3>`/`<h4>`；连续管道行 → `<table>`（首行表头，跳过分隔行）；连续 `- ` 行 → `<ul><li>`；整行 `<标签名>` → `<div class="md-tagline">`；`**粗体**` 行内；其余非空行 → `<p>`。**所有文本先 HTML 转义再插标签**。坏行（表格行单元格数与表头不符、残缺的 `|` 行）跳过不渲染。

- [ ] **Step 1: 写失败测试**

```ts
// 断言点：
// - 鬼剑士全文渲染：输出含 '<table'、含 '鬼泣'、含 '<h3>'；不含未转义的 '<鬼剑士>'（应被包进 .md-tagline 或转义文本）
// - 转义：renderResourceMarkdown('<script>alert(1)</script>') 不含 '<script>'
// - 残缺表格行（列数不符）被跳过且不抛错
// - 全量样本（同 Task 1 loadSamples）渲染全部不抛错、输出非空
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npx vitest run src/wxhl-zyk/__tests__/markdown.test.ts`
Expected: FAIL

- [ ] **Step 3: 实现 `renderResourceMarkdown`**

逐行状态机：表格块 / 列表块 / 标题 / 标签行 / 段落。转义函数 `escapeHtml` 最先应用。

- [ ] **Step 4: 跑测试确认通过**

Run: `npx vitest run src/wxhl-zyk`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/wxhl-zyk/
git commit -m "feat(wxhl-zyk): 资源正文 markdown 轻量渲染器"
```

---

### Task 4: 世界书数据加载

**Files:**
- Create: `src/wxhl-zyk/worldbook.ts`
- Test: `src/wxhl-zyk/__tests__/worldbook.test.ts`

**Interfaces:**
- Consumes: Task 1-2 的 `ResourceEntry`、`isResourceName`、`parseResourceName`、`parseMetadata`、`extractSummary`、`inferBuildTags`
- Produces:
  ```ts
  export interface WorldbookSource {
    charWorldbookNames(): { primary: string | null; additional: string[] };
    getWorldbook(name: string): Promise<Array<{ name: string; content: string }>>;
  }
  export function buildEntries(books: Array<{ book: string; entries: Array<{ name: string; content: string }> }>): ResourceEntry[];
  // 纯函数：过滤 资源· 前缀 → 解析 → 按条目 name 去重（保留先出现的）
  export async function loadResources(source: WorldbookSource): Promise<ResourceEntry[]>;
  // 读 primary + additional 全部世界书（null 跳过、单本读取失败 console.warn 后继续），合并给 buildEntries
  ```

真实酒馆环境的 `source` 适配器在 `index.ts` 里写（包一层 `getCharWorldbookNames('current')` / `getWorldbook`），本任务只测纯逻辑。

- [ ] **Step 1: 写失败测试**

```ts
// 断言点：
// - buildEntries：传入两本书含同名条目 '资源·血统｜血族' → 结果只有 1 条血族；非 资源· 前缀条目被过滤；id 含书名
// - loadResources：mock source 返回 primary=null、additional=[] → 返回 [] 不抛错
// - loadResources：mock source 某本 getWorldbook reject → 其余书仍返回（console.warn 静默掉）
// - loadResources：正常路径返回的 ResourceEntry 字段完整（tags 已填充）
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npx vitest run src/wxhl-zyk/__tests__/worldbook.test.ts`
Expected: FAIL

- [ ] **Step 3: 实现 `worldbook.ts`**

- [ ] **Step 4: 跑测试确认通过**

Run: `npx vitest run src/wxhl-zyk`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/wxhl-zyk/
git commit -m "feat(wxhl-zyk): 世界书运行时读取与资源列表构建"
```

---

### Task 5: 脚本骨架（入口按钮 + iframe 悬浮窗 + 挂载/卸载）

**Files:**
- Create: `src/wxhl-zyk/index.ts`
- Create: `src/wxhl-zyk/index.css`
- Create: `src/wxhl-zyk/App.vue`（本任务只写外壳：标题栏 + 空内容区 + 字体缩放按钮 + 关闭按钮）
- Create: `src/wxhl-zyk/store.ts`

**Interfaces:**
- Produces:
  ```ts
  // store.ts —— plain reactive 单例，不用 pinia
  export const store = reactive({
    open: false as boolean,
    loading: false as boolean,
    error: '' as string,          // 空态/错误文案；'' 表示正常
    entries: [] as ResourceEntry[],
    fontScale: 1 as number,    // 0.8 ~ 1.5，步进 0.1
    view: 'list' as 'list' | 'detail',
    selected: null as ResourceEntry | null,
  });
  export function applyFontScale(): void; // 把 fontScale 写到悬浮窗 iframe 的 documentElement.style.fontSize（16px 基准）
  ```
- `index.ts` 挂载序列（参照 `src/wxhl-003/index.ts` 的可重入 mount 模式）：
  1. 原生 DOM「资源库」入口按钮（orb）：内联样式的新野兽派方块（白底、3px 黑边、硬阴影 `4px 4px 0 #000`、`font-weight:900`），`position:fixed` 右下，z-index 2147483640；点击 → `openWindow()`
  2. `openWindow()`：`createScriptIdIframe()` append 到 `body`，iframe load 后 `teleportStyle(iframe.contentDocument.head)` + `createApp(App).mount(iframe.contentDocument.body)`；iframe 尺寸/定位由 index.css 类控制（桌面：居中 880×620；手机交给 mobile-compat.js）
  3. **桌面端窗口拖动**：iframe 内部标题栏无法拖 iframe 本身，由 `index.ts` 在 iframe 上覆一个透明拖拽条不可行（遮挡点击）——改为标题栏拖动事件通过 `window.parent` postMessage 发给脚本？过于复杂。**采用更简单的方案**：桌面端拖动由 mobile-compat.js 同款 pointer 逻辑在**宿主页面**完成——iframe 标题栏 mousedown 时 `parent.postMessage`，宿主机脚本收到后接管 pointermove 拖动 iframe 元素本身。实现要点：iframe 内标题栏监听 pointerdown → `window.parent.postMessage({type:'wxhl-zyk-drag-start', x, y}, '*')`；index.ts 监听 message，记录偏移后绑 window 的 pointermove/pointerup 移动 iframe（pointer 在 iframe 外移动时事件在宿主 window 上，天然解决出界问题）
  4. 关窗：卸载 vue app、移除 iframe、orb 重新出现
  5. 原生 DOM「↻」重载按钮（参照 wxhl-003：先于 vue 挂载就位，即使 vue 崩了也能点）
  6. `$(window).on('pagehide', …)` 完整清理
  7. 字体缩放持久化：localStorage key `wxhl-zyk-font-scale`
- `index.css`：`@import 'tailwindcss';` + style kit 的 CSS 变量（--ink/--paper/5 个强调色）+ `.md-tagline` 等渲染器输出元素的样式 + iframe 窗口桌面定位类

**注意**：orb 与重载按钮是**酒馆页面 DOM**（不是 iframe 内），只能用内联样式，不能用 tailwind 类（样式隔离规则）；iframe 内部全部用 tailwind。

- [ ] **Step 1: 实现 `store.ts`、`App.vue` 外壳、`index.css`、`index.ts`**

App.vue 外壳：黑色标题栏（「资源库图鉴」+ A-/A+ + ✕），内容区根据 `store.loading/error` 显示「读取世界书中…」/ 空态提示（"未在当前角色卡绑定的世界书中找到资源条目，请确认已导入《无限回廊》世界书"）/ 占位列表区。打开窗口时调 `loadResources`（Task 4 接口 + 真实 source 适配器）填充 `store.entries`。

- [ ] **Step 2: 构建验证**

Run: `pnpm build`
Expected: 产物 `dist/wxhl-zyk/index.js` 生成；`node -e "const s=require('fs').readFileSync('dist/wxhl-zyk/index.js','utf8'); if(!s.includes('font-black')) throw new Error('tailwind 未生效'); console.log('tailwind OK')"` 通过（tailwind 类被生成进产物）

- [ ] **Step 3: Commit**

```bash
git add src/wxhl-zyk/
git commit -m "feat(wxhl-zyk): 脚本骨架——入口按钮、iframe 悬浮窗、挂载卸载"
```

---

### Task 6: 列表态（搜索 + 双维筛选 + 卡片分页网格）

**Files:**
- Create: `src/wxhl-zyk/FilterBar.vue`
- Create: `src/wxhl-zyk/ResourceCard.vue`
- Modify: `src/wxhl-zyk/App.vue`
- Modify: `src/wxhl-zyk/store.ts`

**Interfaces:**
- Consumes: Task 5 的 `store`
- Produces（store 增补）:
  ```ts
  // store 增补字段
  search: '' as string,
  filterCategory: '全部' as string,
  filterBase: '全部' as string,      // 构筑基底名 / '通用' / '全部'
  page: 1 as number,
  // store 增补计算（写在 store.ts 用 computed 包，或 App.vue 内 computed）
  // CATEGORIES: ['全部','血统','改造','瞳术','称号','流派','技艺','修真','魔导书','能量池','物品','专长'] 常量
  // filteredEntries: ResourceEntry[] —— 分类 ∩ 构筑（命中 tags 含 filterBase；'通用'类资源在任意构筑筛选下保留）∩ 搜索（name+content 小写包含）
  ```

- 筛选条两行：「载体」chips（自动换行）、「构筑」chips（横向滚动，18 项：全部 + 通用 + 16 基底）
- 卡片：名称（font-black）+ 大类 chip（11 类各配一个 style kit 强调色）+ 品质序列/阶位序列两行小字 + 摘要（2 行截断）+ 构筑 tag 行；`filterBase` 不是「全部」且条目有 branches 时，显示「命中: 分支名」chip
- **分页**：每页 48 条，底部页码条（上一页/下一页 + 当前/总页数）；筛选或搜索变化时 page 归 1
- 卡片交互按 style kit：hover 硬切 `bg-[#ffff00]` + 阴影增大变粉 + 左上偏移；active 压平
- 点卡片 → `store.selected = entry; store.view = 'detail'`

- [ ] **Step 1: 实现 FilterBar.vue / ResourceCard.vue / App.vue 列表态 / store 增补**

- [ ] **Step 2: 构建验证**

Run: `pnpm build`
Expected: 构建成功无 TS 错误

- [ ] **Step 3: Commit**

```bash
git add src/wxhl-zyk/
git commit -m "feat(wxhl-zyk): 列表态——搜索、载体/构筑双筛选、分页卡片网格"
```

---

### Task 7: 详情态

**Files:**
- Create: `src/wxhl-zyk/DetailView.vue`
- Modify: `src/wxhl-zyk/App.vue`

**Interfaces:**
- Consumes: `store.selected`、`store.view`；Task 3 的 `renderResourceMarkdown`

- 详情栏：「← 返回」粉色按钮 + 「大类｜名称」标题
- 正文区：`v-html="renderResourceMarkdown(selected.content)"`，独立滚动
- 表格包一层 `overflow-x: auto` 容器（渲染器已输出 `.tbl-wrap` 类或在 DetailView 用 CSS 选择器包）
- 详情态表格样式：黑底白字表头、斑马纹、2px 黑边（style kit 内）

- [ ] **Step 1: 实现 DetailView.vue 并接入 App.vue**

- [ ] **Step 2: 构建验证**

Run: `pnpm build`
Expected: 构建成功

- [ ] **Step 3: Commit**

```bash
git add src/wxhl-zyk/
git commit -m "feat(wxhl-zyk): 详情态 markdown 渲染视图"
```

---

### Task 8: 手机端适配补丁（mobile-compat.js）

**Files:**
- Create: `src/wxhl-zyk/mobile-compat.js`

**Interfaces:**
- Consumes: 酒馆宿主页面 DOM（iframe 元素选择器 `iframe[script_id]` 按 `getScriptId` 对应关系——补丁里通过遍历 `document.querySelectorAll('iframe[script_id]')` 找尺寸异常的 iframe 不可行；改为 `index.ts` 给 iframe 加固定 id `wxhl-zyk-win`、orb 加 id `wxhl-zyk-orb`，补丁按 id 选择）

参照 `src/wxhl-003/mobile-compat.js` 的结构（IIFE + runtimeKey 防重 + pagehide 清理），功能：

1. `isPhone()`：`pointer: coarse` / `hover: none` / 视口宽 ≤ 768
2. `placeAtViewport(el, left, top)`：fixed 包含块自校正（先设 left/top，再 getBoundingClientRect 量偏差抵消）
3. orb 触摸拖动：pointer capture、5px 阈值区分点按/拖动、拖后 500ms 抑制 click、位置存宿主 localStorage `wxhl-zyk-orb-pos`
4. 手机端悬浮窗 iframe：贴满可视视口（visualViewport 四边留 6px），桌面端不干预
5. 监听 visualViewport resize/scroll + 700ms 轮询兜底（同 wxhl-003）
6. 补丁内所有 id/日志前缀用 `wxhl-zyk`，不得复用 wxhl-003 的 runtimeKey/localStorage key

- [ ] **Step 1: 实现 mobile-compat.js，并在 index.ts 给 orb/iframe 补固定 id**

- [ ] **Step 2: 构建验证外壳注入**

Run: `pnpm build`
Expected: 构建日志出现 `[wxhl_wrapper] 已注入外壳: 手机端补丁`；产物尾部含 `wxhl-zyk-orb-pos`

- [ ] **Step 3: Commit**

```bash
git add src/wxhl-zyk/
git commit -m "feat(wxhl-zyk): 手机端适配补丁（视口自校正/触摸拖动/贴满视口）"
```

---

### Task 9: 酒馆实测（chrome-devtools MCP）

**Files:**
- Modify: 按实测结果修补

- [ ] **Step 1: 确认酒馆热重载链路**

按 `.cursor/rules/mcp.mdc`：chrome-devtools 连酒馆页面，确认「酒馆助手-实时监听-允许监听」已开（否则先 `pnpm watch` 并让用户开开关）。

- [ ] **Step 2: 桌面端实测**

- orb 出现、点开窗口、1087 条加载（数量与预期核对：11 大类计数 141/146/31/154/30/211/17/24/56/221/56）
- 搜索「暴击」有结果；构筑筛选「源血法师」下鬼剑士出现且标注命中分支
- 详情页表格渲染、A-/A+ 生效且刷新后保持

- [ ] **Step 3: 手机端实测**（chrome-devtools 设备模拟 375px + touch）

- orb 可拖动不丢、开窗贴满视口、列表单列、分页可点

- [ ] **Step 4: 修问题并提交**

```bash
git add src/wxhl-zyk/
git commit -m "fix(wxhl-zyk): 酒馆实测问题修补"
```
