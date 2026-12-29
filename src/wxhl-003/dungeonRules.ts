import type { BuildRoll, RewardRoll, RewardSet } from './dice';
import { composeRewardText, 归一位阶, 晋升奖励前缀 } from './dice';
import { 基准等级偏移 } from './crTable';
import { 入场锁档, 拆分说明 } from './sessionLock';
import { dungeonRuleTimeText } from './dungeonTagged';
import type { SameSessionTarget } from './dungeonTarget';

// ================================================================
// 副本生成 · AI 输出校验与变量映射
// 纯函数, 无副作用, 不触碰酒馆接口
// ================================================================

/** 成就梯度档位名, 顺序必须与 dice.ts 的 成就梯度 一致 */
const 成就档位 = [
  '★ 探索级',
  '★★ 挑战级',
  '★★★ 破局级',
  '★★★★ 史诗级',
  '★★★★★ 传说级',
  '★★★★★★ 世界天花板',
] as const;

import { 剥离成就前缀 } from './achievementText';
export { 剥离成就前缀 } from './achievementText';

/** 固有角色位阶枚举（用户的 schema 里 `位阶` 是自由字符串，此处收紧为固定集合） */
export const 固有角色位阶枚举 = ['凡人极限', '一阶', '二阶', '三阶', '四阶', '五阶', '超脱'] as const;

/** 固有角色「位阶 → 等级区间」，依据 <固有角色锚定与战力表现> 的锚定表 */
export const 固有角色阶位区间: Record<(typeof 固有角色位阶枚举)[number], readonly [number, number]> = {
  凡人极限: [1, 1],
  一阶: [1, 20],
  二阶: [21, 40],
  三阶: [41, 60],
  四阶: [61, 80],
  五阶: [81, 100],
  超脱: [101, 99999],
};

/** 把等级夹进该阶位的区间；未知阶位原样返回（schema 的 enum 已拦住未知值） */
export function clamp固有角色等级(位阶: string, 等级: number): number {
  const 区间 = 固有角色阶位区间[位阶 as (typeof 固有角色位阶枚举)[number]];
  if (!区间) return 等级;
  return Math.min(Math.max(等级, 区间[0]), 区间[1]);
}

/**
 * 晋升试炼奖励原文（逐字照 `<晋升试炼>` 文档, 下标 = `归一位阶(阶位)` 的返回值 0..3）。
 * 五阶不在表内 —— 用户 2026-09-25 拍板「五阶 Lv.100 不触发」。
 */
export const 晋升奖励表 = [
  '一阶→二阶: 等级上限+20，+3自由属性点，天赋品质强制提升1级。',
  '二阶→三阶: 等级上限+20，+5自由属性点，天赋品质强制提升1级。',
  '三阶→四阶: 等级上限+20，+5自由属性点，天赋品质强制提升1级。',
  '四阶→五阶: 等级上限+20，+8自由属性点，天赋进入完全体形态。',
] as const;

/**
 * 本次该发的晋升奖励原文（含前缀）; `undefined` = 不触发晋升试炼。
 *
 * **唯一一份谓词**: 变量映射与面板文本都调它。分开写就会出现「存档说晋升、复制出去的面板印数值」
 * 的两份打架事实 —— prompt 刚告诉过 AI「你不要输出 UP / EXP / RP 相关文字」。
 *
 * 阶位认不出（`undefined`）与五阶（下标 4, 不在表内）一律不触发 —— 用户 2026-09-25 拍板
 * 「五阶 Lv.100 不触发」。
 */
export function 晋升奖励Of(player: PlayerBrief): string | undefined {
  if (!player.晋升试炼) return undefined;
  const 下标 = 归一位阶(player.阶位);
  if (下标 === undefined || 下标 > 3) return undefined;
  return 晋升奖励前缀 + 晋升奖励表[下标];
}

/**
 * 第 3 条（下标 2）支线的奖励文本。
 *
 * 「**恰好是第 3 条**」是这个功能契约本身（prompt 里也写着「且**恰好是第 3 条**（不改条数）」），
 * 故这个下标判断只在这里写一次 —— 变量映射与面板文本都调它, 两处不可能漂移。
 */
function 支线奖励文本(下标: number, 晋升奖励: string | undefined, roll: RewardRoll, 物品名: string): string {
  return 下标 === 2 && 晋升奖励 ? 晋升奖励 : composeRewardText(roll, 物品名);
}

const 主线任务Schema = z.object({ 名称: z.string(), 说明: z.string() });
const 支线任务Schema = z.object({ 名称: z.string(), 说明: z.string(), 物品名: z.string().prefault('') });
const 隐藏任务Schema = z.object({ 名称: z.string(), 说明: z.string(), 物品名: z.string().prefault('') });
const 世界事件Schema = z.object({ 名称: z.string(), 说明: z.string(), 影响: z.string() });
const 成就Schema = z.object({
  名称: z.string(),
  说明: z.string(),
  难度: z.string(),
  物品名: z.string().prefault(''),
});

/**
 * AI 返回内容的校验 schema。
 * 数组长度用 length 精确约束 —— 状态栏与正则都依赖「3 支线 / 2 隐藏 / 2 世界事件 / 6 成就」这个固定结构。
 */
export const DungeonGenResultSchema = z.object({
  副本名称: z.string().min(1),
  副本来源: z.string().min(1),
  副本背景: z.string().min(1),
  日常调和说明: z.string().prefault(''),
  /** AI 按军衔指引分配的初始身份（如「荒坂公司底层雇员」）; 旧记录没有该字段 → '' */
  初始身份: z.string().prefault(''),
  主线任务: 主线任务Schema,
  支线任务: z.array(支线任务Schema).length(3),
  世界事件: z.array(世界事件Schema).length(2),
  隐藏任务: z.array(隐藏任务Schema).length(2),
  副本成就: z.array(成就Schema).length(6),
  固有角色: z.array(
    z.object({ 名称: z.string().min(1), 位阶: z.enum(固有角色位阶枚举), 等级: z.coerce.number().int().min(1).max(99999) }),
  ),
  其他契约者: z.array(
    z.object({ 真名: z.string().min(1), 称号: z.string(), 等级: z.coerce.number().int().min(1).max(200), 阵营: z.string() }),
  ),
  /**
   * 本次生效的动态事件**强制要求在场**的人物（真名, 逐字）。
   * 由 AI 复述 —— 事件正文是自然语言, 从散文里正则抠名字必然漏（`{{user}}`、称号、全名/简称混用）。
   * `.prefault([])`: 不开事件、或 AI 不回这个字段时都不报错。
   */
  事件点名角色: z.array(z.string()).prefault([]),
});

export type DungeonGenResult = z.output<typeof DungeonGenResultSchema>;

/** 途径二·三选一 AI 返回的候选世界简报校验 schema */
export const ThreeChoiceResultSchema = z.object({
  候选: z
    .array(
      z.object({
        编号: z.coerce.number().int().min(1).max(3),
        世界观名: z.string().min(1),
        副本来源: z.string().min(1),
        背景梗概: z.string().min(1),
        切入时段: z.string().min(1),
      }),
    )
    .length(3),
});

export type ThreeChoiceCandidate = z.output<typeof ThreeChoiceResultSchema>['候选'][number];

/** 副本生成 14.0 五种入口模式 */
export type DungeonRouteKey = 'random' | 'threeChoice' | 'oldDungeon' | 'freeText' | 'custom';

/** 途径元数据快照，写入 RolledDungeon 供生成提示词、开场提示词与 UI 展示共用 */
export interface RouteMetaInfo {
  途径键: DungeonRouteKey;
  途径名: string;
  费用说明: string;
  三选一简报?: {
    切入时段: string;
    背景梗概: string;
    副本来源?: string;
  };
  旧本信息?: {
    原副本名: string;
    原评价?: string;
    原简要说明?: string;
    切入说明?: string;
  };
  纯文本模式?: boolean;
  自由文本?: string;
  /** 同场指定互动对象（名称 + 互动关系倾向，供途径三/四与自选透传至生成与开场提示词） */
  同场目标?: SameSessionTarget;
}

/** 从存档 stat_data.契约者.副本经历 提取的过往副本记录 */
export interface PastDungeonRecord {
  名称: string;
  评价等级: string;
  简要说明: string;
}

/** 兼容数组与对象两种存档格式的「副本经历」提取器 */
export function parsePastDungeons(raw: unknown): PastDungeonRecord[] {
  if (!raw) return [];
  const out: PastDungeonRecord[] = [];
  const seen = new Set<string>();
  const pushItem = (名称: string, 评价等级: string, 简要说明: string) => {
    const n = 名称.trim();
    if (!n || seen.has(n)) return;
    seen.add(n);
    out.push({ 名称: n, 评价等级: 评价等级.trim(), 简要说明: 简要说明.trim() });
  };
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (typeof item === 'string') {
        pushItem(item, '', '');
      } else if (item && typeof item === 'object') {
        const o = item as Record<string, unknown>;
        pushItem(
          String(o.名称 ?? o.副本名称 ?? ''),
          String(o.评价等级 ?? o.评价 ?? ''),
          String(o.简要说明 ?? o.说明 ?? o.摘要 ?? o.结果 ?? ''),
        );
      }
    }
    return out;
  }
  if (typeof raw === 'object') {
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      if (!k || k.startsWith('$') || k.startsWith('_')) continue;
      if (typeof v === 'string') {
        pushItem(k, '', v);
      } else if (v && typeof v === 'object') {
        const o = v as Record<string, unknown>;
        pushItem(
          String(o.名称 ?? o.副本名称 ?? k),
          String(o.评价等级 ?? o.评价 ?? ''),
          String(o.简要说明 ?? o.说明 ?? o.摘要 ?? o.结果 ?? ''),
        );
      }
    }
  }
  return out;
}

/** 阵营九宫格（玩家阵营偏向; 副本生成的任务派发与阵营分配按它指导） */
export const ALIGNMENTS = [
  '守序善良',
  '中立善良',
  '混乱善良',
  '守序中立',
  '绝对中立',
  '混乱中立',
  '守序邪恶',
  '中立邪恶',
  '混乱邪恶',
] as const;

export type Alignment = (typeof ALIGNMENTS)[number];

/** 默认偏向（未选）: 绝对中立 —— 此值不注入 prompt（等价于没有该约束） */
export const 默认阵营偏向: Alignment = '绝对中立';

/** UP → 副本通用货币的兑换比例（100 UP = 1 货币, 单向） */
export const CURRENCY_PER_UP = 100;

/** 副本通用货币的背包物品名: 按副本名区分, 避免不同副本的货币合并堆叠 */
export function currencyItemName(副本名称: string): string {
  return `通用货币（${副本名称}）`;
}

/** 军衔档位序列（与世界书《军衔系统》一致）: 下标+1 即档位（列兵=1 … 元帅=8） */
export const RANK_TIERS = ['列兵', '上士', '少尉', '少校', '上校', '准将', '中将', '元帅'] as const;

/** 军衔 → 档位（1..8）; 认不出返回 undefined —— 调用方必须显式处理, 不得静默当列兵 */
export function 军衔档位(军衔: unknown): number | undefined {
  const idx = (RANK_TIERS as readonly string[]).indexOf(String(军衔 ?? ''));
  return idx < 0 ? undefined : idx + 1;
}

export interface PlayerBrief {
  姓名: string;
  等级: number;
  阶位: string;
  CR: number;
  /** 军衔（契约者.头部.军衔）, 缺失按列兵 —— 与 store.ts:2111 的既有口径一致 */
  军衔: string;
  /** 是否触发晋升试炼（等级满了当前位阶上限）。由 `readPlayerBrief` 算好, 见 store.ts */
  晋升试炼: boolean;
}

/**
 * 事件点名了、但名单里找不到的人。
 *
 * 只在 `其他契约者` 与 `固有角色` **两边都找不到**时才算缺席 ——
 * 事件可能点名契约者（如塞拉菲娜、弗尔弗尔）, 也可能点名副本世界的固有角色, 两种都合法。
 *
 * **只报警、不阻断**（由 store 写进 lastError）: AI 的输出仍是最终结果,
 * 照本项目「宁可难看也不圆上」的一贯口径 —— 不静默吞掉, 也不替 AI 改名单。
 */
export function 点名缺席者(result: DungeonGenResult): string[] {
  const 在场 = new Set<string>([
    ...result.其他契约者.map(c => c.真名),
    ...result.固有角色.map(r => r.名称),
  ]);
  return result.事件点名角色.filter(名 => !在场.has(名));
}

/**
 * 把 AI 结果 + 已锁定骰值映射成 `契约者` 下的变量字段。
 * 返回的键名与 schema 中 `契约者` 的子字段同名, 调用方负责逐条 _.set。
 */
export function mapToVariables(
  result: DungeonGenResult,
  build: BuildRoll,
  rewards: RewardSet,
  player: PlayerBrief,
  contractor?: any,
): Record<string, unknown> {
  const { 锁, 说明, 同场 } = 入场锁档(contractor, player, result.主线任务.说明);
  // 已结滞留只能重写说明正文。保留战斗后的任务进度、名单及角色生死。
  if (同场 && 锁.状态 === '已结') {
    const 任务 = contractor.当前副本任务;
    return { 当前副本任务: { ...任务, 主线任务: { ...任务.主线任务, 说明 } } };
  }
  const 当前副本元数据 = {
    副本名称: result.副本名称,
    副本来源: result.副本来源,
    副本类型: build.副本类型,
    // 时间限制是已锁定的骰值 (1d12+2), 不从 AI 结果取, 否则 AI 的措辞会让它与骰值不一致
    时间限制: dungeonRuleTimeText(build),
    基准等级: 锁.保底 + 基准等级偏移(锁.CR),
  };

  // 晋升试炼: 第 3 条支线的奖励**替换**为晋升奖励原文（用户 2026-09-25 拍板「替换掉第 3 条」）。
  // 前缀由 dice.ts 定义, 结算侧 parseRewardText 靠它识别「非数值奖励」。
  // 谓词与下标判断都收在 `晋升奖励Of` / `支线奖励文本` 里, 与 `assemblePanelText` 同源。
  const 晋升奖励 = 晋升奖励Of(player);

  const 支线任务: Record<string, unknown> = {};
  result.支线任务.forEach((t, i) => {
    支线任务[t.名称] = {
      说明: t.说明,
      奖励: 支线奖励文本(i, 晋升奖励, rewards.支线[i], t.物品名),
      状态: '进行中',
    };
  });

  const 世界事件: Record<string, unknown> = {};
  result.世界事件.forEach(e => {
    // 变量里世界事件只有「奖励」字段, 规则给的是「影响」, 故把影响文本落在奖励字段
    世界事件[e.名称] = { 说明: e.说明, 奖励: e.影响, 状态: '进行中' };
  });

  const 隐藏任务: Record<string, unknown> = {};
  result.隐藏任务.forEach((t, i) => {
    隐藏任务[t.名称] = {
      说明: t.说明,
      奖励: composeRewardText(rewards.隐藏[i], t.物品名),
      状态: '未触发',
    };
  });

  const 副本成就: Record<string, unknown> = {};
  result.副本成就.forEach((a, i) => {
    // AI 偶尔把「★ 探索级」重复写进名称/难度 —— 剥离后再落档, 避免面板叠字
    副本成就[剥离成就前缀(a.名称)] = {
      说明: a.说明,
      难度: `${成就档位[i]} · ${剥离成就前缀(a.难度)}`,
      奖励: composeRewardText(rewards.成就[i], a.物品名),
      状态: '未达成',
    };
  });

  const 固有角色名单: Record<string, unknown> = {};
  result.固有角色.forEach(r => {
    固有角色名单[r.名称] = { 位阶: r.位阶, 等级: clamp固有角色等级(r.位阶, r.等级), 状态: '存活' };
  });

  const 其他契约者名单: Record<string, unknown> = {};
  result.其他契约者.forEach(c => {
    其他契约者名单[c.真名] = {
      称号: c.称号 === '无' || c.称号 === '' ? '无称号' : c.称号,
      等级: c.等级,
      阵营: c.阵营,
      状态: '存活',
    };
  });

  const 主线 = result.主线任务;
  return {
    当前副本元数据,
    当前副本任务: {
      主线任务: {
        名称: 主线.名称,
        说明,
        奖励: composeRewardText(rewards.主线, ''),
        状态: 同场 ? contractor?.当前副本任务?.主线任务?.状态 ?? '进行中' : '进行中',
      },
      支线任务,
      世界事件,
      隐藏任务,
      副本成就,
    },
    固有角色名单,
    其他契约者名单,
  };
}

/** 组装 <Panel Enhancement> 面板文本, 仅用于存档与复制, 不填入输入框 */
export function assemblePanelText(
  result: DungeonGenResult,
  build: BuildRoll,
  rewards: RewardSet,
  player: PlayerBrief,
): string {
  const L: string[] = [];
  // 与 `mapToVariables` 共用同一份晋升谓词与同一条「第 3 条」下标判断 ——
  // 两处若各写一份, 复制出去的面板就会给晋升支线印上数值奖励, 与存档打架。
  const 晋升奖励 = 晋升奖励Of(player);
  L.push('<Panel Enhancement>');
  L.push('<副本任务>');
  L.push(`## 副本名称: ${result.副本名称}`);
  L.push(`## 副本背景: ${result.副本背景}`);
  L.push(`## 副本来源: ${result.副本来源}`);
  L.push(`## 副本类型: 【${build.副本类型}】`);
  L.push(`## 时间限制: ${dungeonRuleTimeText(build)}`);
  L.push('## 主线任务');
  L.push(`名称: ${result.主线任务.名称}`);
  L.push(`描述: ${result.主线任务.说明}`);
  L.push(`奖励: ${composeRewardText(rewards.主线, '')}`);
  L.push('惩罚: 抹杀');
  result.支线任务.forEach((t, i) => {
    L.push(`## 支线任务${i + 1}`);
    L.push(`名称: ${t.名称}`);
    L.push(`描述: ${t.说明}`);
    L.push(`奖励: ${支线奖励文本(i, 晋升奖励, rewards.支线[i], t.物品名)}`);
  });
  result.隐藏任务.forEach((t, i) => {
    L.push(`## 隐藏任务${i + 1}`);
    L.push(`名称: ${t.名称}`);
    L.push(`描述: ${t.说明}`);
    L.push(`奖励: ${composeRewardText(rewards.隐藏[i], t.物品名)}`);
  });
  L.push('</副本任务>');
  L.push('<副本世界事件和成就列表>');
  result.世界事件.forEach((e, i) => {
    L.push(`## 世界事件${i + 1}`);
    L.push(`名称: ${e.名称}`);
    L.push(`描述: ${e.说明}`);
    L.push(`影响: ${e.影响}`);
  });
  L.push('## 副本成就奖励梯度');
  result.副本成就.forEach((a, i) => {
    L.push(`${成就档位[i]}：${剥离成就前缀(a.难度)} | ${composeRewardText(rewards.成就[i], a.物品名)}`);
  });
  L.push('</副本世界事件和成就列表>');
  L.push('<副本人物生成>');
  L.push('## 契约者名单');
  const 契约者 = [
    `[契约者]${player.姓名} Lv.${player.等级}`,
    ...result.其他契约者.map(c => `[${c.称号 === '无' || c.称号 === '' ? '无称号' : c.称号}]${c.真名} Lv.${c.等级}`),
  ];
  L.push(`契约者: ${契约者.join('，')}`);
  L.push('## 固有角色');
  L.push(`角色列表: ${result.固有角色.map(r => `${r.名称} (Lv.${clamp固有角色等级(r.位阶, r.等级)} | ${r.位阶})`).join('，')}`);
  L.push('</副本人物生成>');
  L.push('</Panel Enhancement>');
  return L.map(line => 拆分说明(line).正文.replace(/[\r\n\u2028\u2029]+/g, ' ')).join('\n');
}
