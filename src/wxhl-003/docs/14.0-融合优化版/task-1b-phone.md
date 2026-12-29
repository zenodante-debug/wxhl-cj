# Phase 1B 任务单：小手机 14.0 融合优化版（规则同步 + 安全瘦身 + 单测构建打包）

请完成第一期的仓库源码改动、单测补齐与回归、生产构建及小手机脚本打包，输出 `13.1-攻防重构/07-融合优化版/酒馆助手脚本-小手机14.0-融合优化版.json` 与验收报告 `13.1-攻防重构/07-融合优化版/1b-小手机验收报告.txt`。

## 硬红线（务必逐条遵守）
1. **并发隔离**：另一独立进程正在生成世界书 `13.1-攻防重构/07-融合优化版/13.1-融合优化版.json` 与 `1a-世界书验收报告.txt`，**你严禁读取、修改或删除 `1a-*` 与世界书 JSON 文件**；仅允许修改 `src/wxhl-003/**`、`webpack.config.ts`，构建 `dist/`，并产出 `13.1-攻防重构/07-融合优化版/酒馆助手脚本-小手机14.0-融合优化版.json` 与 `1b-小手机验收报告.txt`。
2. **绝不修改 6 个只读保护基线文件**（完工必须验算全部 6 个 SHA256）：
   - `C:\Users\zero\Downloads\13.1.json` (`7431bca225adcf2dc99be17f70895da3855dda45c9fc7e50ede188313ff7f927`)
   - `13.1-攻防重构/13.1-攻防重构版.json` (`8b0817714c176384ec4bb1989924245e610b16ededb66d994aa52d55c5a20cf7`)
   - `13.1-攻防重构/酒馆助手脚本-小手机14.0-攻防配套版.json` (`445b311881f4c7c482255f99d8f592905d3c17f91ede78665859de7ca74216cb7`)
   - `13.1-攻防重构/05-等级成长版/13.1-攻防与等级成长版.json` (`2d41488be9d3155bd3bc12a66d06eb5323b575a5b9791793f4d3da66e30f95f0`)
   - `13.1-攻防重构/05-等级成长版/酒馆助手脚本-小手机14.0-攻防与等级成长版.json` (`ad707ef7087518be29930585d2bd5a09c2333563a978f45d63038e33bddf54b0`)
   - `13.1-攻防重构/06-联合优化版/酒馆助手脚本-小手机14.0-攻防成长联合优化版.json` (`8e38bea68bcda393a0a8626d5aaff6ccdef48ebb718d6b779c27d6e0de7fd12e`)
3. **保留分支上无关未提交改动**：严禁 `git checkout` / `git reset` / `git stash`；**严禁使用 `pnpm`**（测试一律 `npx vitest run`，构建一律 `npm run build`）。
4. **12.0 变量结构零改动**：严禁增删 `stat_data` 字段；**严禁引入**朋友 A 的全局 `__wxhlSchedulePersist` 持久化防抖。
5. **工坊 DC 公式不改**（`src/wxhl-003/crafting/craft.ts` 留待第二期）与 **自由市场代码不改**（`src/wxhl-003/market/*` 留待第三期）。
6. **10 张压缩 WebP 已由调度脚本预先就位**于 `src/wxhl-003/statusbar/assets/`（4 张）与 `src/wxhl-003/map/assets/`（6 张），直接参与构建即可（核验文件大小已压缩至 ~833 KB 总计）。

## 第一部分：规则同步改动

### 1. 结算 UP 改为二次阶位系数 K（`src/wxhl-003/settlementRules.ts`）
- 检查 `settlementRules.ts`（约第 222 行）及同文件内 UP/EXP 公式计算与展示说明：
  - `最终EXP` 维持乘算 `位阶修正`（一至五阶 = `1, 2, 3, 4, 5`）；
  - `最终UP` 改为乘算阶位系数 `K = 位阶修正 ** 2`（一至五阶 = `1, 4, 9, 16, 25`，超脱按既有口径妥善处理）；
- 同步检查并更新相关测试（如 `settlementRules.test.ts` / `settlementGen.test.ts` / `settlementStore.test.ts`）。

### 2. 移动距离新公式 + 超重 10% Bug 修复 + 灵魂绑定双负重 + 特质破限免截断
涉及 `src/wxhl-003/statusbar/autoCalc.ts` 与 `src/wxhl-003/enemyRules.ts`：
- **新移动距离公式**（`autoCalc.ts:307` 与 `enemyRules.ts:438` 两处同步）：
  - 阶位机动表：`一阶=0, 二阶=5, 三阶=15, 四阶=30, 五阶及超脱=50`（用 `位阶档位` / `Math.min(4, tierIdx)` 查 `[0, 5, 15, 30, 50]`）；
  - 公式：`move = eqWeight > 1.5 * maxLoad ? 1 : (5 + Math.floor(aAgi / 5) + 阶位机动 + extraMove) * over`（注意 `enemyRules.ts` 中须取敌人自身实际 AGI 与敌人自身位阶机动，不再用 `5 + AGI修正`）。
- **修复仓库原有 P1 超重 Bug**（`autoCalc.ts:305` 与 `enemyRules.ts:392` 两处同步）：
  - 世界书 `UID 360058` 规定每超出 `负重上限 × 10%` 扣 15% 闪避与移动（原代码错误地除以固定 `10` kg）；
  - 统一改为：`const overSteps = eqWeight > maxLoad ? Math.ceil((eqWeight - maxLoad) / Math.max(maxLoad * 0.1, 1)) : 0; const over = Math.max(0, 1 - 0.15 * overSteps);`（`maxLoad <= 0` 且 `eqWeight > 0` 时安全保底不 NaN/Infinity）。
- **灵魂绑定保留重装势能**（`autoCalc.ts:186-197, 324`）：
  - 遍历 7 槽装备时区分 `eqWeight`（实际负重，灵魂绑定为 0kg，用于 `负重_当前` 与超重惩罚）和 `momentumWeight`（用于传给 `计算战斗衍生({ 负重kg: momentumWeight })`）；
  - 解析规则：若装备 `描述` 或 `效果` 文本包含 `/【灵魂绑定[·•.\s]*原重\s*(\d+(?:\.\d+)?)\s*kg】/i`，且当前 `负重` 小于该原重（通常为 0），则 `momentumWeight` 累加上该原重数字，否则累加 `Number(eq.负重) || 0`。
- **特质破限免软上限截断**（`autoCalc.ts:263-266`）：
  - 读取 `entity.特殊资源?.特质`（兼容对象键值或字符串）及 `entity.构筑`；若特质文本含破限标记（如 `破限` / `无视软上限` / `无视属性软上限` / `突破软上限` / `凌驾规则`）：
    - 若文本限定了特定属性（如含 `STR` / `力量` 且不含全属性/其余属性），仅豁免对应属性；若为泛破限或未限定单属性，则豁免该实体的四维基础属性软上限截断（不再强制把 `属性.基础.{attr}` 压回 `softCapOf(rankStr)`）；
    - 无破限特质时严格保持原软上限截断逻辑不变。

### 3. 副本生成提示词补强（`src/wxhl-003/dungeonGen.ts`）
- 在副本生成提示词中补充两条精炼约束（不改动 `DungeonGenResultSchema` 长度与 12.0 schema）：
  1. **职业专属支线自然嵌入**：若玩家已持有职业（读取当前职业名非空且非“无”），在既有的 3 条支线中自然将 1 条写成带本职标签与 `50~100 PEXP` 奖励导向的职业专属支线（若本场触发晋升试炼占第 3 条，则放在第 1 或第 2 条）；
  2. **新手周期主线 BOSS 防具上限**：新手副本生成提示中注明主线 BOSS 防具上限 ≤ 2 件且防闪按精英级封顶（避免 Lv.1 新手命中率死局）。

### 4. 工坊装备基准表同步（`src/wxhl-003/crafting/equipTables.ts`）
- 读取 `13.1-攻防重构/05-等级成长版/13.1-攻防与等级成长版.json` 中的 `UID 377745`（装备与消耗品系统），将 `equipTables.ts` 的品质类型（补齐 `'绿色'`）、`WEAPON_TABLE`、`ARMOR_BASE`、`ATTR_BONUS`、`wearThreshold` 对齐 05/07 新版表（保持 `craft.ts` DC 算法不动，同步检查 `src/wxhl-003/crafting/` 内引用 `equipTables.ts` 的代码与测试确保类型与单测全绿）。

## 第二部分：朋友 A 安全瘦身与性能优化（7 项，严禁全局持久化防抖）
1. **`webpack.config.ts`**：为生产环境（`argv.mode === 'production'`）的所有 `css-loader` 选项显式加上 `sourceMap: false`（清除 ~296 KB 内联 CSS sourcemap）。
2. **10 张 WebP**：已预先替换为压缩版，确认未损坏且打包进 `dist/wxhl-003/index.js` 后总包体积大幅下降（目标 ~2.7~3.0 MB）。
3. **`src/wxhl-003/cdn-loader.js`**：将 Vue / Pinia / klona 三个 CDN 模块改为 `Promise.all` 并行加载，解析后立即挂 `globalThis.Vue = __wxhlVue`（保留全部备用镜像与错误提示逻辑）。
4. **`src/wxhl-003/mobile-compat.js`**：
   - 为 `positionKey`（`wxhl-mobile-orb-position-v2`）加 `posRaw` / `posCached` 缓存（参照 `settingsRaw`），拖动落盘与 `storage` 事件同步刷新缓存；
   - `hostObserver.observe(...)` 改为仅监听 `{ childList: true }`（移除 `attributes` 与 `attributeFilter`）；
   - 定期/在 `update()` 中清理 `!el.isConnected` 的 `bindings` 防止泄漏。
5. **`src/wxhl-003/map/runtime.js`**：
   - 第 703 行帧间隔节流 `now - last < 33` 改为 `now - last < 42`；
   - 第 711 行 `Math.min(2, devicePixelRatio)` 改为 `Math.min(1.5, devicePixelRatio)`。
6. **`src/wxhl-003/App.vue`**：
   - 约 3172、3175 行背景监听（`subscribeAutoCalc` 回调与 `MESSAGE_RECEIVED` 回调）中，当 `!expanded.value` 时跳过 `refreshIdle()`（`syncMvuAutoCalc` 仍在后台照常执行；面板展开时既有 `watch(expanded, v => { if (v) refreshIdle(); })` 会立即刷新）。
7. **`src/wxhl-003/EditableObject.vue`**：
   - 对 `local` → `emit('update:value', ...)` 增加 150ms 防抖，并在 `props.value` 重同步时清理挂起定时器；
   - 必须在 `onBeforeUnmount` 中立即 flush 未发出的变更，确保快速编辑后关闭弹窗零丢改。

## 第三部分：单测、构建、打包与强制落盘核验
1. **补齐单测**（更新受影响的旧断言 + 新增回归测试）：
   - 结算 UP `×K`（1/4/9/16/25）与 EXP `×阶位`（1..5）；
   - `autoCalc.ts` & `enemyRules.ts` 新移动距离公式 + 10% 超重阶梯修复 + `>1.5×maxLoad` 锁 1m/0 闪避；
   - 灵魂绑定双负重（`负重_当前=0` 无超重，重装势能仍吃 `【灵魂绑定·原重Xkg】`）；
   - 特质破限豁免软上限截断（含全破限/单属性破限/无破限对照）；
   - `equipTables.ts` 绿色品质与新版基准表；
   - `dungeonGen.ts` 职业专属支线与新手 BOSS 防具上限提示词；
   - `EditableObject.vue` 防抖与卸载刷盘（若无 vue 挂载环境则做纯逻辑/源码级或组件单测）。
2. **全量运行验证**（在 PowerShell 中执行）：
   - `npx vitest run`：必须全部通过（0 failed）；
   - `npm run build`：必须 exit 0；
   - `node --check dist/wxhl-003/index.js`：必须 exit 0，记录 `dist/wxhl-003/index.js` 字节数（核验显著瘦身至 ~2.7~3.0 MB）。
3. **打包小手机脚本 JSON**：
   - 参照 `13.1-攻防重构/06-联合优化版/酒馆助手脚本-小手机14.0-攻防成长联合优化版.json` 结构，生成 `13.1-攻防重构/07-融合优化版/酒馆助手脚本-小手机14.0-融合优化版.json`；
   - 名称：`小手机14.0-融合优化版`，生成全新 UUID（不与 01/05/06 冲突），`content` 与 `dist/wxhl-003/index.js` 逐字符一致。
4. **输出验收报告** `13.1-攻防重构/07-融合优化版/1b-小手机验收报告.txt`，内含：
   - 修改/新增文件列表与 `git status --short -- src/wxhl-003 webpack.config.ts` 原始输出；
   - `npx vitest run` 完整通过汇总、`npm run build` 输出与产物字节数/SHA256、JSON 与 `dist/wxhl-003/index.js` 逐字符一致性核验、关键运行时标记命中核验；
   - 6 个受保护基线文件的实时 SHA256 校验（6/6 MATCH）。
