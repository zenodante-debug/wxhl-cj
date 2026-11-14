# 状态栏 · 衍生战斗属性 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在状态栏把 5 个新衍生战斗属性（减伤率/暴击率/暴击倍率/行动次数/韧性）算出来、落库、并显示到个人面板与实体卡。

**Architecture:** 新增一个纯函数模块 `statusbar/derivedCombat.ts` 承载全部新公式（可单测），在 `core.ts` 的 `applyAutoLevelAndDerivedStats` 内算完防御后调用它并写回 `衍生属性`（该函数被 `recalcAllEntities` 对契约者与全部实体统一调用，故一处改动全卡覆盖）。显示层：个人面板改 `template.html` + `populateCharacterData`，实体卡改 `renderEntityCard`。schema 侧：给 Downloads 的 `酒馆助手脚本-变量结构-10.5.json` 的 `衍生属性Schema` 补 10 个键（否则 MVU 校验剥离新键、存不住）。

**Tech Stack:** TypeScript + Vitest（纯函数单测）+ webpack（`npm run build`）。

**Spec:** `docs/superpowers/specs/2026-11-15-statusbar-derived-combat-design.md`（键名/公式/精度已定稿，与本计划同源）。

## Global Constraints

- 键名固定（`衍生属性` 下）：`减伤率/减伤率额外加成`、`暴击率/暴击率额外加成`、`暴击倍率/暴击倍率额外加成`、`行动次数/行动次数额外加成`、`韧性/韧性额外加成`。**不得改名**（甲方已确认短名 `行动次数`）。
- 减伤率**累乘**：`减伤率 = [1 − (1 − 防御/(防御+100)) × (1 − 减伤率额外加成/100)] × 100`，结果 `Math.round(v*10)/10` 保留 1 位小数。
- 暴击率用**实际**AGI：`5 + min(floor(实际AGI/10)*5, 25) + 暴击率额外加成`。
- 暴击倍率/行动次数用**裸基础**AGI：分别 `1.5 + floor(基础AGI/20)*0.5 + …`、`1 + floor(基础AGI/20) + …`。
- 韧性用**裸基础**CON：`floor(基础CON/20)*10 + 韧性额外加成`。
- 额外加成由 AI 写、脚本只读不猜来源；可为 0/负，原样参与、不钳制。
- **负重保持实际 STR×5 不动**；现有 HP/MP/耐力/防御/闪避/移距/负重内联逻辑不重构。
- 「基础 AGI/CON」= `属性.基础.X`（玩家封顶写回之后读取）；「实际 AGI」= `属性.实际.AGI`。
- 铭牌与底部 HUD 不加这 5 项。
- 测试命令 `npm run test`（vitest run）；构建命令 `npm run build`（webpack production）。**不用 pnpm 跑构建/测试**（用 npm / npx）。

## Review Focus

1. **减伤率累乘而非累加**：防御 100 + 额外 50% 应得 75%（`(1-(1-.5)(1-.5))`），不是 100%。→ Task 1 测试锁定。
2. **暴击率 AGI 封顶**：实际 AGI≥50 时 AGI 贡献封顶 +25（总基础 30%），但额外加成不受顶（30 + 额外 10 = 40）。→ Task 1 测试锁定。
3. **基础 vs 实际 混用**：暴击倍率/行动次数用基础 AGI、暴击率用实际 AGI——基础≠实际时结果必须分别对。→ Task 1 测试锁定。
4. **减伤率 1 位小数**：防御 10 → 防御减伤率 10/110≈9.09 → 显示 9.1。→ Task 1 测试锁定。
5. **schema 未开 catchall**：不补键则脚本写回被剥离、界面恒为 0。→ Task 3 校验脚本确认 10 键存在。

---

### Task 1: 纯计算模块 `derivedCombat.ts` + 单测

**Files:**
- Create: `src/wxhl-003/statusbar/derivedCombat.ts`
- Test: `src/wxhl-003/__tests__/statusbarDerivedCombat.test.ts`

**Interfaces:**
- Consumes: 无（纯函数，零依赖）。
- Produces:
  ```ts
  export interface 战斗衍生输入 {
    实际AGI: number; 基础AGI: number; 基础CON: number; 防御: number;
    减伤率额外加成: number; 暴击率额外加成: number; 暴击倍率额外加成: number;
    行动次数额外加成: number; 韧性额外加成: number;
  }
  export interface 战斗衍生结果 {
    减伤率: number; 暴击率: number; 暴击倍率: number; 行动次数: number; 韧性: number;
  }
  export function 计算战斗衍生(输入: 战斗衍生输入): 战斗衍生结果;
  ```

- [ ] **Step 1: 写失败测试** `src/wxhl-003/__tests__/statusbarDerivedCombat.test.ts`

```ts
import { describe, expect, it } from 'vitest';
import { 计算战斗衍生 } from '../statusbar/derivedCombat';

const 基准 = {
  实际AGI: 5, 基础AGI: 5, 基础CON: 5, 防御: 0,
  减伤率额外加成: 0, 暴击率额外加成: 0, 暴击倍率额外加成: 0,
  行动次数额外加成: 0, 韧性额外加成: 0,
};

describe('计算战斗衍生', () => {
  it('减伤率：累乘而非累加（防御100+额外50% → 75%）', () => {
    expect(计算战斗衍生({ ...基准, 防御: 100, 减伤率额外加成: 50 }).减伤率).toBe(75);
  });
  it('减伤率：防御0 且额外0 → 0；防御10 → 9.1（1 位小数）', () => {
    expect(计算战斗衍生({ ...基准, 防御: 0 }).减伤率).toBe(0);
    expect(计算战斗衍生({ ...基准, 防御: 10 }).减伤率).toBe(9.1);
  });
  it('暴击率：实际AGI 30 → 5+15=20；≥50 封顶 30', () => {
    expect(计算战斗衍生({ ...基准, 实际AGI: 30 }).暴击率).toBe(20);
    expect(计算战斗衍生({ ...基准, 实际AGI: 100 }).暴击率).toBe(30);
  });
  it('暴击率：额外加成不受 AGI 封顶（30 + 10 = 40）', () => {
    expect(计算战斗衍生({ ...基准, 实际AGI: 100, 暴击率额外加成: 10 }).暴击率).toBe(40);
  });
  it('暴击倍率/行动次数用裸基础 AGI：基础40 → ×2.5、3 次', () => {
    const r = 计算战斗衍生({ ...基准, 实际AGI: 999, 基础AGI: 40 });
    expect(r.暴击倍率).toBe(2.5);
    expect(r.行动次数).toBe(3);
  });
  it('韧性用裸基础 CON：基础40 → 20', () => {
    expect(计算战斗衍生({ ...基准, 基础CON: 40 }).韧性).toBe(20);
  });
  it('默认全 5：暴击率5、暴击倍率1.5、行动1、韧性0、减伤率0', () => {
    expect(计算战斗衍生(基准)).toEqual({ 减伤率: 0, 暴击率: 5, 暴击倍率: 1.5, 行动次数: 1, 韧性: 0 });
  });
  it('额外加成原样叠加（含负）', () => {
    const r = 计算战斗衍生({ ...基准, 暴击倍率额外加成: -0.5, 行动次数额外加成: 2, 韧性额外加成: 5 });
    expect(r.暴击倍率).toBe(1);
    expect(r.行动次数).toBe(3);
    expect(r.韧性).toBe(5);
  });
});
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npx vitest run src/wxhl-003/__tests__/statusbarDerivedCombat.test.ts`
Expected: FAIL（`计算战斗衍生` 未导出 / 模块不存在）

- [ ] **Step 3: 实现 `计算战斗衍生`**（`src/wxhl-003/statusbar/derivedCombat.ts`）

按 Global Constraints 的 5 条公式实现；`防御减伤率 = 防御/(防御+100)`；减伤率结果 `Math.round(v*10)/10`；其余直接求和。纯函数、不读全局。

- [ ] **Step 4: 跑测试确认通过**

Run: `npx vitest run src/wxhl-003/__tests__/statusbarDerivedCombat.test.ts`
Expected: PASS（8 条全绿）

- [ ] **Step 5: Commit**

```bash
git add src/wxhl-003/statusbar/derivedCombat.ts src/wxhl-003/__tests__/statusbarDerivedCombat.test.ts
git commit -m "feat(wxhl-003): 衍生战斗属性纯计算模块（减伤率/暴击率/暴击倍率/行动次数/韧性）"
```

---

### Task 2: 接入 `applyAutoLevelAndDerivedStats`，写回 5 项

**Files:**
- Modify: `src/wxhl-003/statusbar/core.ts`（约 385-391 行读取额外加成区、439-483 行派生计算区、顶部 import 区）

**Interfaces:**
- Consumes: Task 1 的 `计算战斗衍生` / `战斗衍生输入`。
- Produces: 对每个实体写 `衍生属性.减伤率 / 暴击率 / 暴击倍率 / 行动次数 / 韧性`（供 Task 3/4 显示与 AI 读取）。

- [ ] **Step 1: 顶部 import**

在 `core.ts` 现有 `from './tier'` 等 import 附近加：
`import { 计算战斗衍生 } from './derivedCombat';`

- [ ] **Step 2: 读取 5 个额外加成 + 基础 AGI/CON**

- 在约 388-391 行（读 `extraDef…extraLoad` 处）后追加读：`extraReduce`（`衍生属性.减伤率额外加成`）、`extraCritRate`、`extraCritMult`、`extraActions`（`衍生属性.行动次数额外加成`）、`extraTenacity`，各 `Number(_.get(entity,'衍生属性.X额外加成',0))||0`。
- 在约 451-454 行（读 `aCon/aPer/aAgi/aStr` 处，**此时基础已封顶写回**）后追加：`const bAgi = Number(_.get(entity,'属性.基础.AGI',5))||5;` 与 `const bCon = Number(_.get(entity,'属性.基础.CON',5))||5;`

- [ ] **Step 3: 算完防御后调用并写回**

在约 474 行算出 `def`、483 行写完 `负重_当前` 之后，调用 `计算战斗衍生({ 实际AGI: aAgi, 基础AGI: bAgi, 基础CON: bCon, 防御: def, 减伤率额外加成: extraReduce, 暴击率额外加成: extraCritRate, 暴击倍率额外加成: extraCritMult, 行动次数额外加成: extraActions, 韧性额外加成: extraTenacity })`，把 5 个结果分别 `_.set(entity,'衍生属性.减伤率', …)` 等。放在 `衍生快照` 比对（约 514 行）之前，确保被判定为变更。

- [ ] **Step 4: 构建 + 全量测试**

Run: `npm run build` 与 `npm run test`
Expected: 构建无 TS/webpack 错误；既有全部测试仍绿（新逻辑不改旧输出）。

- [ ] **Step 5: Commit**

```bash
git add src/wxhl-003/statusbar/core.ts
git commit -m "feat(wxhl-003): 状态栏派生计算写回 5 项战斗衍生属性（玩家+全实体）"
```

---

### Task 3: schema 补 10 键（Downloads 的 10.5 JSON）

**Files:**
- Modify: `C:\Users\zero\Downloads\酒馆助手脚本-变量结构-10.5.json`（`衍生属性Schema`，在 `负重额外加成` 行后插入）
- Create（临时脚本，用完即删）: `scripts/_migrate-derived-keys.mjs`

**Interfaces:**
- Consumes: 无。
- Produces: `衍生属性Schema` 新增 `减伤率/减伤率额外加成/暴击率/暴击率额外加成/暴击倍率/暴击倍率额外加成/行动次数/行动次数额外加成/韧性/韧性额外加成`，各 `z.coerce.number().prefault(0)`。

- [ ] **Step 1: 写迁移脚本** `scripts/_migrate-derived-keys.mjs`

读取并 `JSON.parse` 该文件，在 `data.content` 字符串里定位唯一锚点 `负重额外加成: z.coerce.number().prefault(0),` 后随 `\n}).prefault({});`（**真实换行**，因 parse 后 content 含真实换行），断言出现次数 === 1；在其后插入 10 行（2 空格缩进、真实换行）：`减伤率/减伤率额外加成/暴击率/暴击率额外加成/暴击倍率/暴击倍率额外加成/行动次数/行动次数额外加成/韧性/韧性额外加成`，各 `z.coerce.number().prefault(0),`。`JSON.stringify(data,null,2)` 写回。

- [ ] **Step 2: 跑脚本 + 校验**

Run: `node scripts/_migrate-derived-keys.mjs`
随后用 node 重新 `JSON.parse` 该文件，断言 `data.content` 含 `减伤率额外加成: z.coerce.number().prefault(0)` 且 `行动次数: z.coerce.number().prefault(0)`，且 JSON 合法。
Expected: 校验通过；`衍生属性Schema` 含全部 10 个新键。

- [ ] **Step 3: 删除临时脚本**

`scripts/_migrate-derived-keys.mjs` 用完删除（一次性迁移）。**此文件在 Downloads、不在 git 仓库内，故本任务无 commit；改为口头向甲方交付「已改 schema，请重新导入酒馆」。**

---

### Task 4: 个人面板显示（template.html + populateCharacterData）

**Files:**
- Modify: `src/wxhl-003/statusbar/template.html`（约 252-265 行 衍生属性 `grid-2` 之后）
- Modify: `src/wxhl-003/statusbar/core.ts`（`populateCharacterData` 约 1881-1937 行 der-* 区）

**Interfaces:**
- Consumes: Task 2 写入的 `衍生属性.减伤率/暴击率/暴击倍率/行动次数/韧性` 及对应 `…额外加成`。
- Produces: DOM id `der-reduce / der-critrate / der-critmult / der-actions / der-tenacity`。

- [ ] **Step 1: template.html 加第二组 grid-2**

在约 264 行负重 `row` 所在的 `grid-2` 结束后，新增一个 `grid-2`（`margin-top:2px`），含 5 行：`减伤率(#der-reduce, 默认0%)`、`暴击率(#der-critrate, 默认5%)`、`暴击倍率(#der-critmult, 默认×1.5)`、`行动次数(#der-actions, 默认1)`、`韧性(#der-tenacity, 默认0%)`，结构复用现有 `<div class="row"><span class="label">…</span><span class="value-dim" id="…">…</span></div>`。

- [ ] **Step 2: populateCharacterData 读值并填充**

在约 1899 行（读 `extraLoad`）后追加读 5 个计算值与 5 个额外加成；在约 1937 行（`#der-load` 填充）后追加 5 段 `$c.find('#der-…').html(...)`：减伤率/暴击率/韧性 以 `值 + '%'` 显示、暴击倍率以 `'×' + 值`、行动次数直接数值；各自额外加成非 0 时追加只读 `(+额外)`（减伤率/暴击率/韧性 的额外带 `%`）。全部只读、不用 `editSpan`（计算值无可手调的「当前值」）。

- [ ] **Step 3: 构建**

Run: `npm run build`
Expected: 无错误；模板 id 与 populate 选择器一一对应。

- [ ] **Step 4: Commit**

```bash
git add src/wxhl-003/statusbar/template.html src/wxhl-003/statusbar/core.ts
git commit -m "feat(wxhl-003): 个人面板衍生属性区显示 5 项战斗衍生属性"
```

---

### Task 5: 实体卡显示（renderEntityCard）

**Files:**
- Modify: `src/wxhl-003/statusbar/core.ts`（`renderEntityCard` 约 1126-1137 行读 der 区、1431-1442 行 grid-2 区）

**Interfaces:**
- Consumes: Task 2 写入实体的同 5 键。
- Produces: 实体卡 防御/闪避/移距/负重 之后追加一组 5 项战斗衍生（所有实体模式都显示，含敌人）。

- [ ] **Step 1: 读值**

在约 1137 行（读 `loadMax`）后，从 `der`（`衍生属性`）追加读 `减伤率/暴击率/暴击倍率/行动次数/韧性`（默认 0 / 5 / 1.5 / 1 / 0）。

- [ ] **Step 2: 追加显示**

在约 1442 行 `grid-2` 结束后追加一个 `grid-2`：减伤率 `值%`、暴击率 `值%`、暴击倍率 `×值`、行动 `值`、韧性 `值%`，复用现有 `row/label/value-dim` 结构。

- [ ] **Step 3: 构建 + 全量测试**

Run: `npm run build` 与 `npm run test`
Expected: 构建无错；全部测试绿。

- [ ] **Step 4: Commit**

```bash
git add src/wxhl-003/statusbar/core.ts
git commit -m "feat(wxhl-003): 实体卡补 5 项战斗衍生属性显示"
```

---

## Self-Review 记录

- **Spec 覆盖**：5 键公式（Task 1）→ 写回（Task 2）→ schema（Task 3）→ 个人面板（Task 4）→ 实体卡（Task 5）。负重不动、旧内联不重构已在约束写明，无需任务。
- **类型一致**：`战斗衍生输入/结果`、`计算战斗衍生`、DOM id、schema 键名在 Task 1-5 间一致（`行动次数` 统一短名）。
- **Review Focus**：5 条失败模式均由 Task 1 测试或 Task 3 校验覆盖。
- **比例**：以签名 + 断言 + 关键时机说明为主，未转录函数体。
