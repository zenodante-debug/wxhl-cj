# 开场捏人界面 × 资源库结合（wxhl-nr）实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把开场捏人正则重建为可维护的 Vue 工程 `src/wxhl-nr`，捏人表单新增血统/天赋/装备/职业四个资源库选取槽位（初始形态），契约文本写入真实条目并附「档案调阅」触发词行。

**Architecture:** 共享解析层在 `src/wxhl-zyk/resource.ts`/`worldbook.ts` 上扩展（向后兼容）；纯逻辑（槽位筛选、契约生成）放 wxhl-nr 的 `picker.ts`/`contract.ts` 并以 vitest 驱动；UI 按原压缩 bundle 逐字重建为 6 个 Vue SFC；webpack 产物经 `scripts/wxhl-nr/pack-regex.mjs` 注入正则模板生成最终 JSON。

**Tech Stack:** TypeScript、Vue 3 SFC + vue-router（memory history，无 pinia）、gsap（webpack 自动 CDN ESM 外链）、vitest、webpack（不动 webpack.config.ts）。

**Spec:** [2026-11-09-wxhl-nr-creator-design.md](./2026-11-09-wxhl-nr-creator-design.md)

## Global Constraints

- 只用 typescript；UI 用 Vue SFC；路由必须 `createMemoryHistory()`；加载时机用 `$(() => ...)`，禁 `DOMContentLoaded`。
- 不改 `webpack.config.ts`：externals 已默认把 `vue`→`Vue`、`vue-router`→`VueRouter`、`jquery`→`$` 映射为全局变量，其余依赖（gsap 等）自动外链 jsdelivr `+esm`。
- 网络依赖不超现状：CDN 脚本标签仅 jquery / vue.global.prod.js / vue-router.global.prod.js 三个（原正则同款 URL），字体沿用原 Google Fonts `@import`。
- 测试命令 `npx vitest run <路径>`（禁 pnpm）；构建 `npm run build`（webpack 会构建全部项目，属正常）；正则打包 `node scripts/wxhl-nr/pack-regex.mjs`。
- 共享模块（wxhl-zyk）扩展必须向后兼容：只加字段/函数，不改既有行为；完工时 wxhl-zyk 既有测试全绿。
- 响亮失败：世界书读取失败、Vue 全局缺失、条目失效都必须有可见错误态，禁止静默空壳。
- 美术保留暗黑血肉回廊风；CSS 从原正则样式块移植，并修掉 `.door-black .door-glow` 的无效渐变规则（保留后写的有效重复规则）。
- 预设开局（PresetSelect / swipe 跳转）逐字重建，行为不变。

## Review Focus

1. **楼层 iframe 里 `getWorldbook` 可能不在裸全局里** → 界面空库静默失败。Task 1 的 WorldbookSource 双路径（裸函数 → `window.parent.TavernHelper.*`）+ Task 4 用户实测门兜底；Task 1 测试只覆盖纯函数部分。
2. **「前置」误报**：条目里「直接获取，无前置」这类行含「前置」二字但语义相反。`extractPrerequisites` 必须剔除匹配 `/无前置/` 的行——Task 1 有对应测试。
3. **触发词行失效**：RegExp 类型 key 无法写成文本，空 keys 条目会导致档案调阅行缺词。Task 1 只收 `typeof k === 'string'` 的 key；Task 3 测试断言触发行内容。
4. **localStorage 旧档缺槽位字段**：`cc_form_v1` 旧存档没有 bloodline/talent 等字段，直接 Object.assign 会留下 undefined 导致渲染异常。Task 5 的 `migrateForm` 纯函数补默认值，有测试。
5. **CDN vendor 加载失败/顺序错误** → 白屏无提示。Task 4 启动时检查 `window.Vue`/`window.VueRouter`，缺失则向 `#app` 写入血红错误文案（不靠 Vue 渲染）。

---

### Task 0: 工作树整理

**Files:** 无（仅 git 操作）

- [ ] **Step 1: 提交 wxhl-sjs 10.3 世界书改动**

当前工作树有 wxhl-sjs 10.0→10.3 的未提交改动（删 10.0 两个 JSON、新增 10.3 两个 JSON 与 scripts/wxhl-sjs/ 三个文件）。与用户确认后单独提交，使 wxhl-nr 工作在干净树上：

```bash
git add src/wxhl-sjs scripts/wxhl-sjs
git commit -m "feat(wxhl-sjs): 无限回廊 10.3 世界书与资源库"
```

- [ ] **Step 2: 确认分支**

留在 `feat/wxhl-zyk-resource-browser`（wxhl-nr 依赖本分支的 wxhl-zyk 模块，不分新支）。

---

### Task 1: 共享模块扩展——keys 携带与载体/初始形态/前置/门槛解析

**Files:**
- Modify: `src/wxhl-zyk/resource.ts`
- Modify: `src/wxhl-zyk/worldbook.ts`
- Modify: `src/wxhl-zyk/index.ts`（tavernSource 一处）
- Test: `src/wxhl-zyk/__tests__/resource-slots.test.ts`（新建）

**Interfaces:**
- Consumes: 现有 `parseMetadata`、`splitTableRows` 风格的块内解析约定；`getWorldbook()` 返回的 `WorldbookEntry.strategy.keys: (string | RegExp)[]`（见 `@types/function/worldbook.d.ts:80`）。
- Produces:
  - `ResourceEntry` 新增字段 `keys: string[]`（仅字符串触发词）。
  - `export type AttrKey = 'STR' | 'AGI' | 'CON' | 'PER'`（导出既有的内部类型）。
  - `export function parseCarrier(content: string): string` — 仅解析 `## 元数据` 块内的 `载体:` 字段；缺省 `''`。
  - `export function parseInitialForm(content: string): { quality: string; tier: string }` — 品质序列取 `→` 第一段；无序列则取单值 `品质:`；阶位同理。缺省 `''`。
  - `export function extractPrerequisites(content: string): string[]` — 全文含「前置」的行，剔除匹配 `/无前置/` 的行，去重，每行截断 80 字。
  - `export function parseAttrGates(text: string): Partial<Record<AttrKey, number>>` — 解析 `STR≥8，AGI≥8` / `STR >= 50` 形式。
  - `export function extractAttrGates(content: string): { gates: Partial<Record<AttrKey, number>>; source: string }` — 优先元数据块的 `穿戴门槛:`/`属性要求:` 字段；否则取 `## 阶位表` 首个数据行里的门槛；`source` 为提取到的原文（用于警告展示），无则 `''`。

- [ ] **Step 1: 写失败测试** `src/wxhl-zyk/__tests__/resource-slots.test.ts`

fixture 复用 `__tests__/samples.ts` 的风格自造条目文本。断言：
- `parseCarrier` 提取元数据块内载体；正文含「### 载体拆分」表格但元数据块无载体字段时返回 `''`（防污染）。
- `parseInitialForm`：`品质序列: 白 → 蓝 → 金` → `{quality:'白', tier:'一阶'}`；单值 `品质: 蓝` + `阶位: 一阶` → `{quality:'蓝', tier:'一阶'}`；都没有 → `{quality:'', tier:''}`。
- `extractPrerequisites`：含「前置：静默之舞」的行被提取；「直接获取，无前置」被剔除。
- `parseAttrGates('STR≥8，AGI≥8')` → `{STR:8, AGI:8}`；`'STR >= 50'` → `{STR:50}`。
- `extractAttrGates`：元数据有 `穿戴门槛: STR≥8，AGI≥8` 时取之；无则取阶位表首个数据行的门槛文本。
- `buildEntries` 输出条目带 `keys`（传 `{keys:['查看鬼剑士']}` 的源条目 → 输出 `keys:['查看鬼剑士]']` 缺省 `[]`）。

- [ ] **Step 2: 跑测试确认失败**

Run: `npx vitest run src/wxhl-zyk/__tests__/resource-slots.test.ts`
Expected: FAIL（函数未定义 / 类型错误）

- [ ] **Step 3: 实现 resource.ts 扩展与 worldbook.ts/index.ts 的 keys 透传**

- `resource.ts`：`ResourceEntry` 加 `keys: string[]`；按上面签名实现五个函数（复用 `## 元数据` 块提取的正则套路，与 `parseMetadata` 一致）。
- `worldbook.ts`：`WorldbookSource.getWorldbook` 返回类型改 `Promise<Array<{ name: string; content: string; keys?: string[] }>>`；`buildEntries` 填 `keys: entry.keys ?? []`。
- `index.ts` 的 `tavernSource.getWorldbook` 改为 `async name => (await getWorldbook(name)).map(e => ({ name: e.name, content: e.content, keys: e.strategy.keys.filter((k): k is string => typeof k === 'string') }))`。

- [ ] **Step 4: 跑测试确认通过 + 回归**

Run: `npx vitest run src/wxhl-zyk`
Expected: 新测试 PASS；既有 build-tags/drag/filter/markdown/resource/worldbook 测试全绿。

- [ ] **Step 5: Commit**

```bash
git add src/wxhl-zyk
git commit -m "feat(wxhl-zyk): 资源条目携带触发词 keys，新增载体/初始形态/前置/属性门槛解析"
```

---

### Task 2: picker.ts——槽位定义与候选筛选

**Files:**
- Create: `src/wxhl-nr/picker.ts`
- Test: `src/wxhl-nr/__tests__/picker.test.ts`

**Interfaces:**
- Consumes: Task 1 的 `ResourceEntry`、`parseCarrier`、`parseInitialForm`、`extractAttrGates`、`AttrKey`。
- Produces:
  - `export type SlotId = 'bloodline' | 'talent' | 'gear' | 'profession'`
  - `export interface SlotDef { id: SlotId; label: string; optional: boolean; match(entry: ResourceEntry): boolean; initialForm(entry: ResourceEntry): string }`
  - `export const SLOTS: Record<SlotId, SlotDef>` — 规则（spec 槽位规则表）：
    - `bloodline`（血统，可空）：`parseCarrier(content)` 以 `血统` 开头 且 `parseInitialForm(content).quality === '白'`；`initialForm` = `quality·tier`。
    - `talent`（天赋，可空）：载体 === `天赋` 且白起始；同上。
    - `gear`（装备，必填）：`category === '物品'` 且载体以 `装备` 开头 且 `quality ∈ {'白','蓝'}`；同上。
    - `profession`（职业，必填）：载体含 `职业` 或 `道途`；`initialForm` 恒为 `'0 转'`。
  - `export function slotCandidates(entries: ResourceEntry[], slot: SlotId): ResourceEntry[]`
  - `export interface SlotSelection { mode: 'free' | 'pick'; freeText: string; pickedId: string | null; pickedName: string }`；`export function emptySlot(): SlotSelection`
  - `export function slotContractText(slot: SlotDef, sel: SlotSelection, entries: ResourceEntry[], emptyText: string): string` — pick 且命中：`${name}（${initialForm}，回廊初始形态）`；pick 但 pickedId 在 entries 里找不到：`${pickedName}（⚠条目已变更，请重新确认）`；free 非空：原文；其余：`emptyText`。

- [ ] **Step 1: 写失败测试** `src/wxhl-nr/__tests__/picker.test.ts`

fixture：手写 6 条 ResourceEntry 风格对象——鬼剑士（血统/白）、赛亚人金起始（血统/金，应被排除）、能量池强化（专长/载体天赋/白）、高斯手枪（物品/装备/白）、蓝起始步枪（物品/装备/蓝，应入选）、八卦掌（流派/载体副本职业，无品质序列）。断言四槽候选名单、`initialForm` 标注、`slotContractText` 的四种分支（命中/失效/自由/留空）。

- [ ] **Step 2: 跑测试确认失败**

Run: `npx vitest run src/wxhl-nr/__tests__/picker.test.ts`
Expected: FAIL（模块不存在）

- [ ] **Step 3: 实现 picker.ts**

按 Interfaces 逐一实现；`match`/`initialForm` 内部调 Task 1 的解析函数。

- [ ] **Step 4: 跑测试确认通过**

Run: `npx vitest run src/wxhl-nr/__tests__/picker.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/wxhl-nr/picker.ts src/wxhl-nr/__tests__
git commit -m "feat(wxhl-nr): 四资源槽位定义与候选筛选"
```

---

### Task 3: contract.ts——契约文本生成与档案调阅触发词行

**Files:**
- Create: `src/wxhl-nr/contract.ts`
- Test: `src/wxhl-nr/__tests__/contract.test.ts`

**Interfaces:**
- Consumes: Task 2 的 `SLOTS`、`SlotSelection`、`slotContractText`；Task 1 的 `ResourceEntry`。
- Produces:
  - `export interface ContractInput { name: string; trait: string; attrs: { str: number; agi: number; con: number; per: number }; question: string; bloodline: SlotSelection; talent: SlotSelection; gear: SlotSelection; profession: SlotSelection }`
  - `export function buildContract(input: ContractInput, entries: ResourceEntry[]): string`
  - `export function triggerLine(picked: ResourceEntry[]): string` — 拼接全部字符串 keys 去重，`、`连接；无则 `''`。

契约模板（段落编号重排为七段，指令交叉引用同步改号——设计文档已定为设计者决定）：

```text
【无限回廊 · 玩家契约登录档案】
落款真名：${name 或 '无名者'}

壹 · 生前核心特质
${trait 或 '无突出执念'}

贰 · 血统溯源
${slotContractText(bloodline, '凡人之躯（无血统）')}

叁 · 四维基因分配（凡人均值5，极值无上限）
[ STR:${str} | AGI:${agi} | CON:${con} | PER:${per} ]

肆 · 初始具现装备
${slotContractText(gear, '赤手空拳')}

伍 · 初始天赋
${slotContractText(talent, '由灵魂特质凝结，待回廊赐予')}

陆 · 虚空刺探（玩家疑问）
${question 或 '无言步入深渊'}

柒 · 职业取向
${slotContractText(profession, '无明确取向')}

【档案调阅】            ← 仅当 triggerLine 非空
${triggerLine(...)}

【系统契约接入指令】
请将以上信息作为玩家的唯一生存底牌写入无限回廊设定。
对于贰/肆/伍/柒中标注了「回廊初始形态」的资源，它们是回廊资源库中的真实条目，其数据已随【档案调阅】调出，请严格按条目数据的初始形态登记，不得自行改写或拔高。
若「伍 · 初始天赋」为待凝结状态，依据"壹 · 生前核心特质"，为其构建一项合理的【初始天赋】（严格限定为白色品质，参照天赋生成条目）。
请以"温柔的新人引导者"的身份与口吻作出正式回应：
1， 若玩家在陆提出了问询，请耐心解答回廊规则与危机情报；
2，引导玩家完成契约刻印，指引其前往回廊广场领取具现装备（库选装备按初始形态具现；自由描述的具现装备至多为蓝色品质）；
3， 依据"柒 · 职业取向"，为其发放一本符合要求的【白色职业书】，并引导其学习获取基础职业；
4， 正式宣布玩家成为契约者，并指引其在回廊广场开启副本传送；
5，作为开场，引导者需要声明契约者在现实中由于种种原因死亡，成为契约者后会被复活；
6，引导者不得对玩家的构筑和装备选择做出任何点评，只给予成长路线的建议（装备生成、天赋生成、职业生成）；
```

- [ ] **Step 1: 写失败测试** `src/wxhl-nr/__tests__/contract.test.ts`

断言：全自由/全空输入 → 七段标题齐全、默认值正确、无「档案调阅」；库选装备+血统 → 对应段含 `（蓝·一阶，回廊初始形态）`/`（白·一阶，回廊初始形态）`、出现【档案调阅】且含全部 keys；职业库选 → `（0 转，回廊初始形态）`；天赋留空 → 「由灵魂特质凝结」；指令中问询引用「陆」、职业引用「柒」。

- [ ] **Step 2: 跑测试确认失败**

Run: `npx vitest run src/wxhl-nr/__tests__/contract.test.ts`
Expected: FAIL

- [ ] **Step 3: 实现 contract.ts**

模板如上；`buildContract` 收集四槽 picked 条目（pickedId 在 entries 中命中者）交给 `triggerLine`。

- [ ] **Step 4: 跑测试确认通过**

Run: `npx vitest run src/wxhl-nr/__tests__/contract.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/wxhl-nr/contract.ts src/wxhl-nr/__tests__/contract.test.ts
git commit -m "feat(wxhl-nr): 契约文本生成（七段重排 + 档案调阅触发词行）"
```

---

### Task 4: 脚手架、pack-regex 与酒馆实测门

**Files:**
- Create: `src/wxhl-nr/index.html`、`src/wxhl-nr/index.ts`、`src/wxhl-nr/App.vue`（本任务为探针态，Task 5 换全量）、`src/wxhl-nr/store.ts`、`src/wxhl-nr/index.css`
- Create: `src/wxhl-nr/worldbookSource.ts`
- Create: `scripts/wxhl-nr/pack-regex.mjs`
- Create: `src/wxhl-nr/regex-捏人界面.template.json`（由用户的 `C:\Users\zero\Downloads\regex-捏人界面.json` 复制，`replaceString` 替换为占位符 `__PACKED_HTML__`）

**Interfaces:**
- Produces:
  - `worldbookSource.ts` 默认导出 `nrSource: WorldbookSource`（Task 1 的类型）：`charWorldbookNames` 与 `getWorldbook` 双路径——优先裸全局函数，`typeof xxx !== 'function'` 时回退 `(window.parent as any).TavernHelper.xxx`；两条路径都没有则 throw 带明确文案的 Error。
  - `store.ts` 导出 `store = reactive({ entries: [] as ResourceEntry[], loading: true, error: '', form: ..., output: '' })` 与 `migrateForm(raw: unknown): FormState`（本任务先建壳，表单字段 Task 5 补全）。
  - `pack-regex.mjs`：读模板 JSON 与 `dist/wxhl-nr/index.html`，断言模板含 `__PACKED_HTML__`，输出 `dist/wxhl-nr/regex-捏人界面.json`，`replaceString` = `'\`\`\`html\n' + html + '\n\`\`\`'`；保留模板其余字段（id `8105c384-bd73-4004-9799-382aa9a8fde7` 等）逐字不动。

- [ ] **Step 1: index.html——刻意偏离模板规则的三标签**

```html
<head>
  <!-- 刻意偏离「index.html 不引外部依赖」规则：本项目产物是酒馆正则内嵌 HTML，
       运行在消息楼层 iframe（宿主无 Vue 全局），vendor 必须随页面加载；
       webpack externals 已把 vue/vue-router/jquery 映射为全局变量，URL 与原正则一致 -->
  <script src="https://testingcf.jsdelivr.net/npm/jquery"></script>
  <script src="https://unpkg.com/vue@3/dist/vue.global.prod.js"></script>
  <script src="https://unpkg.com/vue-router@4/dist/vue-router.global.prod.js"></script>
</head>
<body>
  <div id="app"></div>
</body>
```

- [ ] **Step 2: worldbookSource.ts / store.ts / index.ts / App.vue（探针态）/ index.css**

- `index.ts`：`$(() => errorCatched(boot)())`；boot 先检查 `window.Vue && window.VueRouter && window.$`，缺失则 `document.getElementById('app')!.innerHTML = '<div style="...血红错误文案...">CDN 依赖加载失败…</div>'` 并 return；再 `createApp(App).mount('#app')`，并 `void fillResources()`（调 `loadResources(nrSource)` 写入 store，失败写 `store.error`）。
- `App.vue` 探针态：暗黑底 + 标题「无限回廊 · 资源探针」+ 显示 `loading / entries.length / error`。
- `index.css`：顶部保留原正则的 Google Fonts `@import url(...)`（css-loader 对绝对 URL 原样保留），加暗黑底色与字号基准。

- [ ] **Step 3: pack-regex.mjs 与模板 JSON**

模板 JSON 由用户文件复制后把 `replaceString` 改成 `__PACKED_HTML__`（其余字段原样）。脚本断言占位符存在、dist HTML 存在，写产物并 `console.info` 产物体积（KB）。

- [ ] **Step 4: 构建 + 打包**

Run: `npm run build` 然后 `node scripts/wxhl-nr/pack-regex.mjs`
Expected: `dist/wxhl-nr/index.html` 与 `dist/wxhl-nr/regex-捏人界面.json` 生成；JSON 体积报告（预期 ≤100KB 量级）；产物 HTML 中三 vendor 标签在 `<head>`、字体 `@import` 保留。

- [ ] **Step 5: 【用户实测门】酒馆验证三要素**

请用户把 `dist/wxhl-nr/regex-捏人界面.json` 导入酒馆正则，让 AI 消息含 `<捏人233>`，确认：
1. 楼层里渲染出探针界面（不是白屏、不是代码文本）；
2. 资源条目数 > 0（证明楼层 iframe 里世界书双路径至少一条通）；
3. 若显示错误文案，把文案/控制台截图带回——据此决定回退路径。
**未通过此门不进 Task 5。**

- [ ] **Step 6: Commit**

```bash
git add src/wxhl-nr scripts/wxhl-nr
git commit -m "feat(wxhl-nr): 捏人工程脚手架 + 正则打包脚本 + 世界书探针"
```

---

### Task 5: 全量界面重建（六组件 + 样式 + 表单逻辑）

**Files:**
- Create: `src/wxhl-nr/components/CorridorTunnel.vue`、`EmberParticles.vue`、`TitleScreen.vue`、`NewGame.vue`、`CharacterCreation.vue`、`PresetSelect.vue`、`MainGame.vue`
- Rewrite: `src/wxhl-nr/App.vue`（路由出口 + 转场）、`src/wxhl-nr/index.css`（移植原样式全文）
- Modify: `src/wxhl-nr/store.ts`（表单全字段 + localStorage 持久化 + `migrateForm`）
- Test: `src/wxhl-nr/__tests__/store.test.ts`

**Interfaces:**
- Consumes: Task 3 `buildContract`；Task 4 store 壳。
- Produces:
  - `store.ts`：`FormState = { name, trait, attrs: {str,agi,con,per}, question, bloodline: SlotSelection, talent: SlotSelection, gear: SlotSelection, profession: SlotSelection }`；`migrateForm(raw: unknown): FormState`（旧档缺槽位补 `emptySlot()`）；`store.depth`（800/500，`pushDeeper()`/`pullBack()`，替代原 pinia game store）；localStorage 键沿用 `cc_form_v1`/`cc_output_v1`。
  - `CharacterCreation.vue` emit `complete`；对外无其他接口。
  - 预设数据逐字用原 12 项（01 记忆覆写 swipeId 1 / 02 陪玩选择 2 / 03 古武传人 3 / 04 专业杀手 4 / 05 国际雇佣兵 5 / 06 退伍兵王 6 / 07 私家侦探 7 / 08 科研工作者 8 / 09 神秘学爱好者 9 / 10 道士下山 10 / 11 特管局预备役 11(blue) / 12 黑帮少爷 12），跳转逻辑 `setChatMessages([{ message_id: 0, swipe_id }])` + `triggerSlash('/echo …')` + 淡出 `#app`。
  - 发送逻辑：`window.parent` 找 `send_textarea`/`send_but`，优先 `w.$` 填值触发 input 后 150ms 点击；兜底 `triggerSlash('/send ' + text.replace(/\n/g, ' '))`。

- [ ] **Step 1: 写 migrateForm 失败测试** `src/wxhl-nr/__tests__/store.test.ts`

断言：空对象 → 全默认；旧版存档（仅 name/trait/gear/notes 等平面字段）→ 四槽位补 `emptySlot()`，且旧 `gear`/`notes` 字符串落入对应槽位的 `freeText`；attrs 缺键补 5。

- [ ] **Step 2: 跑测试确认失败 → 实现 store.ts → 跑通**

Run: `npx vitest run src/wxhl-nr/__tests__/store.test.ts`

- [ ] **Step 3: 移植六个组件与样式**

从原 bundle 逐字重建（结构、文案、gsap 时序、属性点 15 点逻辑、火星粒子、双门 hover/窄屏媒体查询）。`index.css` 移植原 `<style>` 全文并删除那条无效 `.door-black .door-glow` 渐变规则。表单各资源段先以自由文本呈现（picker 在 Task 6 接入），「缔结契约」已调 `buildContract`。

- [ ] **Step 4: 构建 + 静态检查**

Run: `npm run build`；`npx eslint src/wxhl-nr src/wxhl-zyk`
Expected: 构建通过、eslint 无 error。

- [ ] **Step 5: 打包并快速实测（可选但推荐）**

`node scripts/wxhl-nr/pack-regex.mjs` 后请用户在酒馆走一遍 标题→双门→表单→缔结契约→拓印发送，确认流程与原版一致。

- [ ] **Step 6: Commit**

```bash
git add src/wxhl-nr
git commit -m "feat(wxhl-nr): 捏人界面全量重建（标题/双门/表单/预设，暗黑回廊样式移植）"
```

---

### Task 6: ResourcePicker 组件与四槽位接入

**Files:**
- Create: `src/wxhl-nr/components/ResourcePicker.vue`
- Modify: `src/wxhl-nr/components/CharacterCreation.vue`

**Interfaces:**
- Consumes: Task 2 `SLOTS`/`SlotSelection`/`slotCandidates`；Task 1 `extractPrerequisites`/`extractAttrGates`；store 的 `entries`/`loading`/`error` 与 `form.attrs`。
- Produces:
  - `ResourcePicker.vue`：props `{ slot: SlotDef; attrs: { str: number; agi: number; con: number; per: number } }`，`v-model` 为 `SlotSelection`。UI：段头右侧切换「自由输入 ↔ 库选取」；pick 态为搜索输入框（按 `entry.name` 过滤，最多渲染 50 条）+ 选项列表（条目名 + 载体 chip + 初始形态 chip）；选中后显示条目名、`extractPrerequisites` 的血红警告条、`extractAttrGates` 与当前四维比对的不足警告（如 `STR 8/5 不足`）；底部固定提示「详细数据请在酒馆助手脚本「资源库图鉴」中查看」。世界书 error/空库时 pick 态显示错误并引导回自由输入。

- [ ] **Step 1: CharacterCreation 接入四槽位**

段落顺序与契约一致：壹真名 → 贰灵魂特质 → 贰点五·血统槽 → 叁基因重组 → 肆装备槽 → 伍天赋槽 → 陆虚空刺探 → 柒职业槽（具体段序文案由实现者按界面节奏微调，契约段落编号不变）。属性点调整实时影响 ResourcePicker 的门槛警告。

- [ ] **Step 2: 构建 + 静态检查 + 全量测试**

Run: `npm run build`；`npx eslint src/wxhl-nr`；`npx vitest run src/wxhl-nr src/wxhl-zyk`
Expected: 全绿。

- [ ] **Step 3: Commit**

```bash
git add src/wxhl-nr
git commit -m "feat(wxhl-nr): 资源选取器组件，四槽位接入捏人表单"
```

---

### Task 7: 最终集成、打包与验收

- [ ] **Step 1: 全量验证**

Run: `npx vitest run src/wxhl-nr src/wxhl-zyk`；`npx eslint src/wxhl-nr src/wxhl-zyk`；`npm run build`；`node scripts/wxhl-nr/pack-regex.mjs`
Expected: 测试全绿；eslint 无 error；产物 JSON 生成且体积 ≤ ~120KB（超出则报告用户定夺）。

- [ ] **Step 2: 产物字段核对**

脚本或手工比对产物 JSON 与原 regex：id / scriptName / findRegex `<捏人233>` / placement `[2]` / markdownOnly / runOnEdit 一致。

- [ ] **Step 3: 【用户验收】**

用户在酒馆实测：
1. 标题→自主捏人→四槽位各试一次库选取（血统可留空）；
2. 缔结契约，检查契约文本含真实条目名 + 初始形态 + 【档案调阅】行；
3. 拓印发送后，AI 回应引用了条目真实数据（证明触发词生效）；
4. 预设开局 swipe 跳转正常；
5. 旧 localStorage 存档（若曾用原版）打开不炸。

- [ ] **Step 4: Commit + 归档实施记录**

```bash
git add src/wxhl-nr scripts/wxhl-nr
git commit -m "feat(wxhl-nr): 开场捏人×资源库结合上线（四槽位选取 + 档案调阅触发）"
```

在 `src/wxhl-nr/docs/` 补一份实施记录（决策、实测结果、遗留项）。

---

## Self-Review 记录

- **Spec 覆盖**：槽位规则→Task 2；触发词机制→Task 1(keys)+3(行)+4(双路径)；自包含/依赖→Task 4；契约重排→Task 3；UI 重建与 CSS 修复→Task 5；选取器与警告→Task 6；测试与验收→各 Task + Task 7。无非目标被误纳入（预设不改行为、无详情页、图鉴 UI 不动）。
- **类型一致性**：`SlotSelection`/`SlotDef`/`ContractInput`/`migrateForm` 在 Task 2/3/5/6 间签名一致；`AttrKey` 由 Task 1 导出、Task 2/6 复用。
- **比例**：模板原文（契约、预设数据）是 spec 固定的逐字内容，其余只给签名与断言。
