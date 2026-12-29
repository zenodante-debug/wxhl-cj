// ================================================================
// CR 表（回廊态度 / 生机评估 / 基准等级偏移 / 封顶 / 结算倍率）
//
// 纯模块: 零酒馆依赖（不碰 z / ref / _ / toastr）, 可单测。
//
// **本文件是全项目 CR 分档的唯一来源** —— 结算（settlementRules）与
// 副本/敌人生成（dungeonRules / store）都从这里取, 任何地方都不得再写第二份
// 态度字符串, 也不得再用 `Math.floor(CR)` 去分档。
//
// 11.1 版世界书（uid62-72 CR难度_* 条目 / uid137 §四）的 7 档模型:
// 敌人等级 = round(保底等级 × 类型系数[0.6/0.9/1.2]) + CR偏移,
// 保底等级 = max(玩家等级, 20×位阶T−19), 最终等级按档封顶。
// EJS 控制器对所有副本（不分有/无标签）统一注入该模块, 故两模式共用本表。
// ================================================================

import { 归一位阶 } from './dice';

/** 一档 CR 的全部口径 */
export interface CR档 {
  /** 区间下界（含） */
  下界: number;
  /** 区间上界（含） */
  上界: number;
  /**
   * 回廊态度 —— 结算面板的 `## CR态度` / `## 回廊态度` 与存档 `头部.回廊态度`
   * 写的就是它。两个「期待」子档同为 '期待'（结算面板口径不变）。
   */
  态度: string;
  /** 生机评估 —— 注入副本生成 prompt 的难度氛围上下文（给 AI 看的, 不进任何数值） */
  生机评估: string;
  /** 基准等级偏移 —— 敌人等级 = round(保底 × 类型系数) + 它 */
  基准等级偏移: number;
  /** 敌人等级封顶档位：本阶 20T / 本阶+10 / 下一阶满级 20(T+1) / 下两阶 20(T+2) */
  封顶类型: '本阶' | '本阶+10' | '下一阶' | '下两阶';
  /** 结算倍率 —— 最终 EXP / UP 的 CR 乘数 */
  结算倍率: number;
}

/**
 * CR 表（权威，11.1 七档）。
 *
 * | CR 区间 | 态度 | 生机评估 | 偏移 | 封顶 | 结算倍率 |
 * |---|---|---|---|---|---|
 * | 1.0 ~ 2.9 | 漠视 | 正常运转 | +0 | 本阶 20T | 100% |
 * | 3.0 ~ 4.0 | 观察 | 略有风险 | +2 | 本阶 20T | 120% |
 * | 4.1 ~ 6.0 | 关注 | 危机四伏 | +4 | 本阶 20T | 150% |
 * | 6.1 ~ 8.0 | 重视 | 险象环生 | +8 | 本阶 20T | 300% |
 * | 8.1 ~ 9.0 | 期待 | 九死一生 | +12 | 本阶+10 20T+10 | 600% |
 * | 9.1 ~ 9.9 | 期待 | 九死一生·极危 | +20 | 下一阶 20(T+1) | 600% |
 * | 10.0      | 炼狱 | 十死无生 | +35 | 下两阶 20(T+2) | 1500% |
 *
 * ⚠️ **必须按区间判, 不能 `Math.floor(CR)`** —— 见原表注释（floor 会在 4.x/6.x/8.x/9.x
 * 落低一档）。CR 实际取值是 0.1 的整数倍。
 */
export const CR表: readonly CR档[] = [
  { 下界: 1.0,  上界: 2.9,  态度: '漠视', 生机评估: '正常运转',     基准等级偏移: 0,  封顶类型: '本阶',   结算倍率: 1.0 },
  { 下界: 3.0,  上界: 4.0,  态度: '观察', 生机评估: '略有风险',     基准等级偏移: 2,  封顶类型: '本阶',   结算倍率: 1.2 },
  { 下界: 4.1,  上界: 6.0,  态度: '关注', 生机评估: '危机四伏',     基准等级偏移: 4,  封顶类型: '本阶',   结算倍率: 1.5 },
  { 下界: 6.1,  上界: 8.0,  态度: '重视', 生机评估: '险象环生',     基准等级偏移: 8,  封顶类型: '本阶',   结算倍率: 3.0 },
  { 下界: 8.1,  上界: 9.0,  态度: '期待', 生机评估: '九死一生',     基准等级偏移: 12, 封顶类型: '本阶+10', 结算倍率: 6.0 },
  { 下界: 9.1,  上界: 9.9,  态度: '期待', 生机评估: '九死一生·极危', 基准等级偏移: 20, 封顶类型: '下一阶',  结算倍率: 6.0 },
  { 下界: 10.0, 上界: 10.0, 态度: '炼狱', 生机评估: '十死无生',     基准等级偏移: 35, 封顶类型: '下两阶',  结算倍率: 15.0 },
];

/**
 * CR → 它所在的那一档。
 *
 * 判法是「**取第一个 `上界 >= cr` 的档**」, 不是 floor、也不是两头判
 * （后者会让区间**缝隙**落空; 缝隙 `2.95`/`4.05`/`6.05`/`8.05`/`9.05`/`9.95`
 * 归下一档（保守侧）。CR 实际是 0.1 整数倍, 这些值不可达, 但行为必须定义）。
 * `0` / 负数 → 首档; `NaN` → 首档（显式挡, 否则 NaN 会穿到末档=炼狱）; 绝不抛错。
 */
export function CR区间(cr: number): CR档 {
  if (Number.isNaN(cr)) return CR表[0];
  for (const 档 of CR表) if (cr <= 档.上界) return 档;
  // ±∞ 之外不可达（10 已是表的上界顶）; 留着只为让返回值恒为 CR档 而非 undefined
  return CR表[CR表.length - 1];
}

/** CR → 回廊态度（漠视/观察/关注/重视/期待/炼狱） */
export function 回廊态度(cr: number): string {
  return CR区间(cr).态度;
}

/** CR → 生机评估 */
export function 生机评估(cr: number): string {
  return CR区间(cr).生机评估;
}

/** CR → 基准等级偏移（0 / 2 / 4 / 8 / 12 / 20 / 35） */
export function 基准等级偏移(cr: number): number {
  return CR区间(cr).基准等级偏移;
}

/** CR → 结算倍率（1.0 / 1.2 / 1.5 / 3.0 / 6.0 / 6.0 / 15.0） */
export function 结算倍率(cr: number): number {
  return CR区间(cr).结算倍率;
}

/** 位阶字符串 → 位阶档 T（1~5）。认不出按一阶（与 `buildMatchPool` 的 `?? 0` 同款失败策略） */
export function 位阶档(位阶: string): number {
  const idx = 归一位阶(位阶);
  return idx === undefined ? 1 : idx + 1;
}

/** 保底等级 = max(玩家等级, 20×位阶T − 19)，即不低于本阶起始级 */
export function 保底等级(玩家等级: number, 位阶: string): number {
  const T = 位阶档(位阶);
  return Math.max(Number(玩家等级) || 1, 20 * T - 19);
}

/** 敌人等级封顶：本阶 20T / 本阶+10 / 下一阶 20(T+1)（五阶等效150） / 下两阶 20(T+2)（四阶等效150、五阶等效300） */
export function 敌人等级上限(位阶: string, cr: number): number {
  const T = 位阶档(位阶);
  const 封顶 = CR区间(cr).封顶类型;
  if (封顶 === '本阶+10') return 20 * T + 10;
  if (封顶 === '下一阶') return T === 5 ? 150 : 20 * (T + 1);
  if (封顶 === '下两阶') return T === 5 ? 300 : T === 4 ? 150 : 20 * (T + 2);
  return 20 * T;
}

/** CR 偏移对应的副本角色裸值增幅（%）：+4→10 / +8→20 / +12→25 / +20→30，其余 0 */
export function CR裸值增幅(偏移: number): number {
  return ({ 4: 10, 8: 20, 12: 25, 20: 30 } as Record<number, number>)[偏移] || 0;
}

/** 场次锁定信息：从当前副本主线说明提取锁定赛季/周期/CR/位阶/等级，并判定是否为 S49 C1 新手本 */
export interface 场次锁定信息 {
  新手: boolean;
  锁定: [number, string, number] | null;
}

export interface 场次 {
  赛季: number;
  周期: number;
  类型: '普通' | '战争' | '中期' | '终期';
  路线: number;
}

export interface 本场 extends 场次 {
  CR: number;
  阶数: number;
  保底: number;
  状态: '在场' | '已结';
}

// UID 190371 的控制器按剧情日期生效。12.0 缺省的 21 对应 2025 开局第 49 季。
export function 日历赛季(c: any): number {
  const n = Number(c?.赛季信息?.当前赛季);
  const d = String(c?.当前时间?.现实日期 ?? '').match(/(\d{4})[-年/.](\d{1,2})[-月/.](\d{1,2})/);
  // 只迁移 2025 开局对应的旧编号。历史档有明确早期剧情日期时保留原赛季。
  if (Number.isInteger(n) && n > 0) {
    if (n < 20 || n > 23 || (d && +d[1] < 2025)) return n;
    if (n !== 21 || !d) return n + 28;
  }
  if (!d) return 49;
  const ms = Date.UTC(+d[1], +d[2] - 1, +d[3]);
  return 49 + Math.max(0, Math.floor((ms - Date.UTC(2025, 4, 10)) / (94 * 86400000)));
}

export function 场次合法(s: 场次): boolean {
  if (!Number.isSafeInteger(s.赛季) || s.赛季 <= 0 || !Number.isInteger(s.路线) ||
      !Number.isInteger(s.周期) || s.周期 < 1 || s.周期 > 10) return false;
  if (s.类型 === '中期' || s.类型 === '终期') {
    return s.周期 === (s.类型 === '中期' ? 5 : 10) && s.路线 >= 1 && s.路线 <= 15;
  }
  return s.路线 === 0 && (s.类型 === '普通' || (s.类型 === '战争' && (s.周期 === 4 || s.周期 === 9)));
}

/** 只读首行。旧档允许省略类型、R 号和状态，单位数 CR 是原值。 */
export function 解析本场(说明: unknown): 本场 | null {
  const line = String(说明 ?? '').trim().split(/[\r\n]/, 1)[0].replace(/[ \t　]+/g, ' ');
  const m = /^【本场 S(\d+) C(10|[1-9]) (?:(普通|战争|中期|终期) R(\d+) )?CR(\d+(?:\.\d+)?) T([1-5]) L(?:v\.? *)?(\d+)(?: (在场|已结))?】/.exec(line);
  if (!m) return null;
  const cr = m[5].includes('.') || m[5].length === 1 ? +m[5] : +m[5] / 10;
  const s: 本场 = {
    赛季: +m[1], 周期: +m[2], 类型: (m[3] || '普通') as 场次['类型'], 路线: Number(m[4] || 0),
    CR: Math.round(cr * 10) / 10, 阶数: +m[6], 保底: +m[7], 状态: m[8] === '已结' ? '已结' : '在场',
  };
  return 场次合法(s) && cr >= 1 && cr <= 10 && s.保底 > 0 ? s : null;
}

export function 解析成长场次(contractor: any): 场次锁定信息 {
  const s = 解析本场(contractor?.当前副本任务?.主线任务?.说明);
  return {
    新手: (s?.赛季 ?? 日历赛季(contractor)) === 49 && (s?.周期 ?? Number(contractor?.赛季信息?.当前副本周期)) === 1,
    锁定: s ? [s.保底, '一二三四五'[s.阶数 - 1] + '阶', s.CR] : null,
  };
}

/**
 * **基准等级 = 保底等级 + CR 偏移**（落库锚点，未封顶）。
 *
 * 这是「同源」的**唯一实现**。两处调用点都必须经它/同组函数:
 * - `dungeonRules.mapToVariables` → 写进 `当前副本元数据.基准等级`
 * - `store.generateEnemies` → 经 `敌人锚定` 传给 `buildEnemyPrompt`
 * 同组输入必得同一结果；各写一遍就会漂移（本轮 11.1 改型正是要防这个）。
 */
export function 基准等级(玩家等级: number, 位阶: string, cr: number): number {
  return 保底等级(玩家等级, 位阶) + 基准等级偏移(cr);
}

/** 敌人生成的全部锚定值（等级已按档封顶） */
export interface 敌人锚定 {
  保底: number;
  偏移: number;
  上限: number;
  态度: string;
  生机评估: string;
  杂兵: number;
  精英: number;
  BOSS: number;
}

/**
 * 敌人生成锚定：等级 = min(round(保底 × 类型系数) + 偏移, 上限)。
 *
 * 注: 偏移加在 `round(保底×系数)` **之后**（11.1 世界书公式原文:
 * `round(基础保底等级 × 类型系数) + 偏移`），不是乘进去。
 */
export function 敌人锚定(玩家等级: number, 位阶: string, cr: number): 敌人锚定 {
  const 档 = CR区间(cr);
  const 保底 = 保底等级(玩家等级, 位阶);
  const 上限 = 敌人等级上限(位阶, cr);
  const lv = (系数: number) => Math.min(Math.round(保底 * 系数) + 档.基准等级偏移, 上限);
  return {
    保底,
    偏移: 档.基准等级偏移,
    上限,
    态度: 档.态度,
    生机评估: 档.生机评估,
    杂兵: lv(0.6),
    精英: lv(0.9),
    BOSS: lv(1.2),
  };
}

/** 敌人生成锚定（含 05 场次锁定、连胜偏移、CR 裸值增幅与新手标记） */
export interface 敌人成长锚定 extends 敌人锚定 {
  新手: boolean;
  连胜: number;
  连胜偏移: number;
  增幅: number;
}

/** 05 成长定级：优先读取进本锁定场次，叠加末尾连续 S/A 连胜偏移（2连+1 / ≥3连+2）并按上限截断 */
export function 成长定级(
  contractor: any,
  fallback: { 等级: number; 阶位: string; CR: number },
  records?: ReadonlyArray<{ 评价等级?: string }>,
): 敌人成长锚定 {
  const { 锁定, 新手 } = 解析成长场次(contractor);
  const [lv, tier, cr] = 锁定 ?? [fallback.等级, fallback.阶位, fallback.CR];
  const base = 敌人锚定(lv, tier, cr);
  let streak = 0;
  for (const r of [...(records || [])].reverse()) {
    if (!/^[SA]$/i.test(String(r?.评价等级 ?? ''))) break;
    streak++;
  }
  const 连胜偏移 = streak >= 3 ? 2 : streak >= 2 ? 1 : 0;
  return {
    ...base,
    杂兵: Math.min(base.杂兵 + 连胜偏移, base.上限),
    精英: Math.min(base.精英 + 连胜偏移, base.上限),
    BOSS: Math.min(base.BOSS + 连胜偏移, base.上限),
    新手,
    连胜: streak,
    连胜偏移,
    增幅: CR裸值增幅(base.偏移),
  };
}
