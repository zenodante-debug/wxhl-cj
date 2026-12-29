import { rollDie, 归一位阶, 晋升奖励前缀 } from './dice';
import { CR区间 } from './crTable';
import type { 结算场次 } from './sessionLock';
import {
  DropItemSchema, checkExistingDrops, dropDisplayText, dropWrites,
} from './settlementValidation';

/** 奖励文本里的三个数值 */
export interface RewardNumbers { UP: number; EXP: number; RP: number }

const 空奖励: RewardNumbers = { UP: 0, EXP: 0, RP: 0 };

/**
 * 解析变量里 `奖励` 字段的文本。
 *
 * 格式由 dice.ts:composeRewardText 固定生成。**格式非法时抛错, 绝不静默当 0** ——
 * 静默当 0 会让玩家少拿奖励而无人察觉, 与本模块「宁可难看也不圆上」的口径一致。
 * 合法的「没有数值奖励」共三种: 「无」、空串、以及以 `晋升奖励前缀` 开头的晋升奖励
 * （它给的是「等级上限+20」这类不可用数值表达的东西, 见下方分支）。
 */
export function parseRewardText(文本: string): RewardNumbers {
  const t = (文本 ?? '').trim();
  if (t === '' || t === '无') return { ...空奖励 };
  // 非数值奖励（晋升试炼）: **前缀即契约, 不解析后缀** —— 它给的是「等级上限+20」这类
  // 无法用 UP/EXP 表达的东西。返回零奖励是**合法**表示「这条任务没有数值奖励」,
  // 与下面的「非法格式抛错」不冲突: 那一条针对的是**看起来像数值奖励却写坏了**的文本。
  if (t.startsWith(晋升奖励前缀)) return { ...空奖励 };
  // 按 ' + ' 切段后逐段判形状。**不要用单条大正则** —— 末段的 `.+` 是贪婪的,
  // 会把「物品名 + 尾巴」整段吃掉, 于是非法输入被当成合法(见 ledger Ruling 1)。
  const 段 = t.split(' + ');
  const m1 = /^(\d+) UP$/.exec(段[0] ?? '');
  const m2 = /^(\d+) EXP$/.exec(段[1] ?? '');
  if (!m1 || !m2) throw new Error('奖励文本格式无法解析: ' + t);
  let i = 2;
  let RP = 0;
  const m3 = /^(\d+) RP$/.exec(段[i] ?? '');
  if (m3) { RP = Number(m3[1]); i++; }
  if (i < 段.length) {
    // 至多还剩一段物品段
    if (i !== 段.length - 1 || !/^【[^】]*】[^：]*：.+$/.test(段[i])) {
      throw new Error('奖励文本格式无法解析: ' + t);
    }
  }
  return { UP: Number(m1[1]), EXP: Number(m2[1]), RP };
}

const 击杀Schema = z.object({
  精英: z.coerce.number().int().min(0).prefault(0),
  BOSS: z.coerce.number().int().min(0).prefault(0),
  隐藏BOSS: z.coerce.number().int().min(0).prefault(0),
}).prefault({});

/** 掉落物品的一格。同名聚合由 `聚合掉落物品` 负责, 这里只管单条的形状。
 *  v9 起升级为「装备（完整字段）/ 普通物品」二选一 —— 装备掉落会带齐数值字段入包,
 *  归一与硬校验（残缺/投影、属性自洽、数量写法）见 settlementValidation.ts。 */
const 掉落物品条目Schema = DropItemSchema;

/** 掉落物品清单（**同名不合并** —— 聚合在 `聚合掉落物品` 一处做, 免得两条口径打架） */
export const 掉落物品Schema = z.array(掉落物品条目Schema).prefault([]);

export const SettlementGenResultSchema = z.object({
  评价等级: z.enum(['S', 'A', 'B', 'C', 'D', 'F']),
  评价依据: z.string().prefault(''),
  击杀: 击杀Schema,
  濒死次数: z.coerce.number().int().min(0).prefault(0),
  副本天数: z.coerce.number().int().min(0).prefault(0),
  完成的支线: z.array(z.string()).prefault([]),
  完成的隐藏任务: z.array(z.string()).prefault([]),
  达成的成就: z.array(z.string()).prefault([]),
  职业专属支线条数: z.coerce.number().int().min(0).prefault(0),
  天赋试炼次数: z.coerce.number().int().min(0).prefault(0),
  掉落物品: 掉落物品Schema,
  称号: z.object({
    名称: z.string().prefault(''),
    效果: z.record(z.string(), z.string()).prefault({}),
  }).nullable().prefault(null),
  史诗记录: z.string().prefault(''),
});

export type SettlementGenResult = z.output<typeof SettlementGenResultSchema>;

/**
 * 结算里 **AI 唯一还负责**的东西：掉落物品（2026-09-25 改）。
 *
 * 评价 / 完成名单 / 击杀 / 称号 / 史诗记录都不再由 AI 产出（评价见 `判定评价等级`,
 * 完成名单见 store 的 `组装完成清单`, 称号与副本经历见 `buildSettlementEnterPrompt`）,
 * 所以喂给 AI 的 json_schema 也从整份 `SettlementGenResultSchema` 收窄到这一个字段。
 *
 * `.prefault([])` 是关键: 「AI 没给掉落物品」= 空数组, **不是**整次结算失败 —— 物品是锦上添花,
 * 让一次没给物品的回复把已算好的评价与数值一起废掉, 代价与收益完全不成比例。
 */
export const SettlementItemsSchema = z.object({ 掉落物品: 掉落物品Schema });
export type SettlementItems = z.output<typeof SettlementItemsSchema>;

/** 算术的全部输入（评价等级 / 完成数 / 星数 / 快照字段都由调用方备好 —— 2026-09-25 改后全部来自脚本读变量） */
export interface SettlementInputs {
  评价等级: 'S' | 'A' | 'B' | 'C' | 'D' | 'F';
  击杀: { 精英: number; BOSS: number; 隐藏BOSS: number };
  副本天数: number;
  基础EXP汇总: number;
  基础UP汇总: number;
  /** 本次完成的支线任务数（= 变量里 `状态` 为 `已完成` 的支线条数, 由 store 数出来）—— 资格分的「支线+5/条」用它, **不是**职业专属支线条数 */
  完成的支线数: number;
  /** 完成的**隐藏任务**数 —— 只计变量（`快照.隐藏任务清单`）里真的存在的那些（`存在条目数` 的产物） */
  隐藏任务数: number;
  /** 每个已达成成就的星数（★=1 … ★★★★★★=6）—— 只含变量里真的存在的成就, 由 `成就星数` 产出; 它的**和**同时决定评价等级 */
  成就星数: number[];
  /** 用户定稿「天赋试炼直接无视」: 恒传 0, 这一项不再有来源 */
  天赋试炼次数: number;
  /** 用户定稿「职业专属支线直接无视」: 恒传 0（只用于第六步 PEXP 的「掷 50~100 × 条数」） */
  职业专属支线条数: number;
  /** 实时 CR 用于本次变动。进本锁定值决定倍率及炼狱回调资格。 */
  CR: number;
  进本CR?: number;
  主线完成?: boolean;
  跨季?: boolean;
  /** 玩家的阶位, 一阶~五阶 */
  阶位: string;
  /** 日历周期，发奖和滞留均不推进。 */
  旧周期: number;
  旧资格分: number;
  /** 锁定在任务/成就奖励原文里的 RP 汇总（存在时直接使用，不再二次随机掷骰） */
  锁定RP汇总?: number;
  /** 奖励原文中是否出现过锁定 RP */
  使用锁定RP?: boolean;
  /** 入场后冻结，实际离本时才折算。 */
  现实日期: string;
  现实时间?: string;
}

/** 算术的全部产物（面板与写入清单都只读它） */
export interface SettlementComputed {
  评价等级: SettlementInputs['评价等级'];
  评价倍率: number;
  CR态度: string;
  CR奖励倍率: number;
  位阶修正: number;
  基础EXP汇总: number;
  基础UP汇总: number;
  最终EXP: number;
  最终UP: number;
  RP: number;
  PEXP: number;
  资格分_评价: number;
  资格分_击杀: number;
  资格分_任务: number;
  资格分_本次: number;
  CR变动: number;
  更新后CR: number;
  更新后回廊态度: string;
  新周期: number;
  新资格分: number;
  新现实日期: string;
}

/** 评价倍率（规则第四步） */
const 评价倍率表: Record<string, number> = { S: 2.0, A: 1.5, B: 1.2, C: 1.0, D: 0.7, F: 0 };

/**
 * 阶位 → 阶数（一阶1 … 五阶5, 即规则第四步的「位阶修正={{user}}阶数」）。
 *
 * 归一走 `dice.ts` 的共享 `归一位阶`（汉字 / `N阶` / 裸数字 `N` / 前导「第」/ 全角 / 繁体「階」…都认,
 * 且它内部已去空白）。**归一后仍不认识就抛错** ——
 * 这与 `enemyRules.ts` 的「印 `—`」是**不同的失败策略, 刻意的**: 那边的后果是面板局部降级,
 * 这边是**整次结算被挡住** —— 同样的宽容度在两种后果下不是同一个取舍。
 *
 * 绝不 `?? 1` 静默按一阶算 —— 五阶 EXP ×5、UP ×25，按 ×1 会少发奖励，
 * 而玩家拿到的是一个「像真的」的数。
 */
function 阶数(阶位: string): number {
  const n = 归一位阶(阶位);
  if (n === undefined) {
    throw new Error(
      '阶位无法识别, 不能结算（契约者.头部.阶位 请写成 一阶~五阶 / 1阶~5阶 / 1~5）: ' + JSON.stringify(阶位),
    );
  }
  return n + 1;
}

/** 从主线说明中解析【战绩 精英X 首领Y 隐藏Z】 */
export function parseBattleRecord(desc: unknown): { 精英: number; BOSS: number; 隐藏BOSS: number } {
  const text = String(desc ?? '');
  const block = /【\s*战绩([^】]+)】/.exec(text)?.[1] ?? '';
  const hidden = block.match(/隐藏(?:BOSS|首领)?\s*[:：x×]?\s*(\d+)/i);
  const rest = block.replace(/隐藏(?:BOSS|首领)?\s*[:：x×]?\s*\d+/gi, '');
  const elite = rest.match(/精英\s*[:：x×]?\s*(\d+)/);
  const boss = rest.match(/(?:首领|常规BOSS|BOSS)\s*[:：x×]?\s*(\d+)/i);
  return {
    精英: elite ? Math.max(0, Number(elite[1]) || 0) : 0,
    BOSS: boss ? Math.max(0, Number(boss[1]) || 0) : 0,
    隐藏BOSS: hidden ? Math.max(0, Number(hidden[1]) || 0) : 0,
  };
}

/** 全部算术（对齐世界书 uid=64《副本结算》规则） */
export function computeSettlement(
  输入: SettlementInputs,
  掷: (面数: number) => number = rollDie,
): SettlementComputed {
  if (输入.评价等级 === 'F') throw new Error('主线失败 = 抹杀，不进入结算流程');

  // ── 资格分（规则第二步，S/A 评价 75 分保底）──────────────────────────
  const 评价分表: Record<string, number> = { S: 50, A: 35, B: 20, C: 10, D: 0, F: 0 };
  let 资格分_评价 = 评价分表[输入.评价等级] ?? 0;
  const 资格分_击杀 =
    输入.击杀.精英 * 5 + 输入.击杀.BOSS * 15 + 输入.击杀.隐藏BOSS * 30;
  const 资格分_任务 =
    输入.完成的支线数 * 5 + 输入.隐藏任务数 * 20 + 输入.成就星数.length * 10;
  let 资格分_本次 = 资格分_评价 + 资格分_击杀 + 资格分_任务;
  if ((输入.评价等级 === 'S' || 输入.评价等级 === 'A') && 资格分_本次 < 75) {
    资格分_评价 += 75 - 资格分_本次;
    资格分_本次 = 75;
  }

  // ── 倍率（规则第三、四步）────────────────────────────────────────────
  const 评价倍率 = 评价倍率表[输入.评价等级] ?? 0;
  const 进本CR = 输入.进本CR ?? 输入.CR;
  const 档 = CR区间(进本CR);
  const 位阶修正 = 阶数(输入.阶位);

  const 最终EXP = Math.round(输入.基础EXP汇总 * 评价倍率 * 档.结算倍率 * 位阶修正);
  const K = 位阶修正 ** 2;
  const 最终UP = Math.round(输入.基础UP汇总 * 评价倍率 * 档.结算倍率 * K);

  // ── RP（规则第五步：S+4/A+2/B+1；优先采用锁定 RP；隐藏 BOSS 当场发放不重加）
  let RP = 0;
  RP += ({ S: 4, A: 2, B: 1, C: 0, D: 0, F: 0 } as Record<string, number>)[输入.评价等级] ?? 0;
  if (typeof 输入.锁定RP汇总 === 'number' && (输入.使用锁定RP || 输入.锁定RP汇总 > 0)) {
    RP += 输入.锁定RP汇总;
  } else {
    RP += 输入.隐藏任务数 * 掷(3);
    RP += 输入.成就星数.reduce((和, 星) => 和 + 星, 0);
  }
  RP += 2 * 输入.天赋试炼次数;
  if (进本CR >= 10 && 输入.主线完成 !== false) RP += 掷(3);

  // ── PEXP（规则第六步：Math.floor((100 + 支线PEXP) * 评价倍率)）──────
  let 支线PEXP = 0;
  for (let i = 0; i < 输入.职业专属支线条数; i++) 支线PEXP += 50 + 掷(51) - 1;
  const PEXP = Math.floor((100 + 支线PEXP) * 评价倍率);

  // ── CR 变动（规则第十步：C:-0.5 / D:-1.0；进本即 CR>=10 通关炼狱才回调至 3.0）
  const CR变动表: Record<string, number> = { S: 0.5, A: 0.3, B: 0, C: -0.5, D: -1, F: 0 };
  const CR变动 = CR变动表[输入.评价等级] ?? 0;
  const 更新后CR =
    进本CR >= 10 && 输入.主线完成 !== false
      ? 3
      : Math.min(10, Math.max(1, Math.round(10 * (输入.CR + CR变动)) / 10));
  const 更新后回廊态度 = CR区间(更新后CR).态度;

  // ── 周期 / 时间 / 资格分累加（规则第十一步）──────────────────────────
  if (!Number.isInteger(输入.旧周期) || 输入.旧周期 < 1 || 输入.旧周期 > 10) {
    throw new Error(
      '副本周期无法识别, 不能结算（赛季信息.当前副本周期 请写成 1~10 的整数）: ' + JSON.stringify(输入.旧周期),
    );
  }
  return {
    评价等级: 输入.评价等级,
    评价倍率,
    CR态度: 档.态度,
    CR奖励倍率: 档.结算倍率,
    位阶修正,
    基础EXP汇总: 输入.基础EXP汇总,
    基础UP汇总: 输入.基础UP汇总,
    最终EXP,
    最终UP,
    RP,
    PEXP,
    资格分_评价,
    资格分_击杀,
    资格分_任务,
    资格分_本次,
    CR变动,
    更新后CR,
    更新后回廊态度,
    新周期: 输入.旧周期,
    新资格分: 输入.旧资格分 + (输入.跨季 ? 0 : 资格分_本次),
    新现实日期: 输入.现实日期,
  };
}

// ================================================================
// 输出层: 面板拼装 + 写入清单
// 同样是纯函数 —— 只读 SettlementComputed / AI 判定 / 快照, 不碰 MVU
// ================================================================

/**
 * store 从 MVU 变量里摘出来的只读视图（纯函数不去碰 MVU）。
 *
 * **字段名必须与 store 的 `readSettlementSnapshot` 逐字一致** —— 名字对不上不会报错,
 * 只会让这里读到 `undefined`, 而单测因为 fixture 是手写的照样绿。
 */
export interface SettlementSnapshot {
  副本名称: string;
  /** 预览专用，不新增 MVU 字段。 */
  场次?: ReturnType<typeof 结算场次>;
  当前EXP: number;
  当前UP: number;
  当前RP: number;
  当前PEXP: number;
  军衔: string;
  职业等级: number;
  PEXP_升级所需: number;
  当前CR: number;
  /** 在场及滞留期间的现实日期快照。 */
  当前现实日期: string;
  /**
   * 当前时刻（卡的 `当前时间.现实时间`, 格式 `凌晨00:01`）。
   * **只做面板 `## 现实时间` 的后缀**（`新现实日期 + ' ' + 当前现实时间`）, 不参与任何算术。
   */
  当前现实时间: string;
  /**
   * 结算前的赛季资格分（卡的 `资格分`）。写进存档的是「它 + 本次」= `computed.新资格分` ——
   * 所以它是 `buildSettlementWrites` 入口必查的字段之一: 读漏了会被静默当成 0,
   * 写进去等于**把玩家的赛季累计清零**。
   */
  旧资格分: number;
  /**
   * 任务名 → 该任务的 `奖励` 原文。旧快照没有分类奖励时使用。
   * 必须包含主线（键名固定为 `主线`）、全部支线、全部隐藏任务、全部成就
   * —— 由 `readSettlementSnapshot` 从 `当前副本任务` 的四个容器摊平而来。
   * 世界事件**不放进来**（它的 `奖励` 字段存的是「影响」文本, 不是数值）。
   */
  任务奖励: Record<string, string>;
  分类奖励?: Record<string, Record<string, string>>;
  /**
   * 背包里**已有**物品的数量（物品名 → 数量）。
   * ⚠️ 掉落写入必须**累加**到它上面, 不能覆盖 —— 否则玩家原有的同名物品会被结算冲掉。
   */
  已有背包: Record<string, number>;
  /** 背包完整快照（同名装备覆盖检查用; 旧调用方不提供时退化为只查数量） */
  已有背包物品?: Record<string, any>;
  /**
   * 当前副本任务里的**全部**成就（含未达成的）—— 规则第九步要求公示「本次错过的成就达成条件」。
   * `状态` 是变量里的**原文**（`已达成` / `未达成`）: 2026-09-25 改后**完成与否只看它**,
   * 不再由 AI 报名单（`成就星数` 与 panel 的名单都由 store 从它推出来）。
   */
  成就清单: { 名称: string; 说明: string; 难度: string; 奖励: string; 状态: string }[];
  /** 当前副本任务里的**全部**隐藏任务（含未触发的）—— 同上, 完成与否看 `状态`（`已完成` / `未触发`） */
  隐藏任务清单: { 名称: string; 说明: string; 奖励: string; 状态: string }[];
  /**
   * 当前副本任务里的**全部**支线（含未完成的）—— 与上面两张同款, 完成与否看 `状态`（`已完成`）。
   * 它同时是「完成支线数」（评价判定与资格分第二步的「支线+5/条」）的来源。
   */
  支线清单: { 名称: string; 奖励: string; 状态: string }[];
  /**
   * 主线任务的 `状态` 原文（卡的 `当前副本任务.主线任务.状态`: `已完成` / `进行中` / `失败`）。
   *
   * 日常收束和普通失败分别由 `评定通关` 判定。
   */
  主线状态: string;
  小队成员: { 名称: string; 当前EXP: number; 当前UP: number }[];
}

/** `汇总基础奖励` 的产物。`未找到` 是 AI 报告了、但变量里没有的键名 */
export interface 基础奖励汇总 { EXP: number; UP: number; RP: number; 有锁定RP: boolean; 未找到: string[] }

export function 汇总基础奖励(快照: SettlementSnapshot, ai: SettlementGenResult): 基础奖励汇总 {
  const 表 = 快照.任务奖励 ?? {};
  const 计入: [string, string][] = [];
  if (快照.主线状态 === undefined || 快照.主线状态 === '已完成') 计入.push(['主线', '主线']);
  for (const [类别, 名单] of [
    ['支线任务', ai.完成的支线], ['隐藏任务', ai.完成的隐藏任务], ['副本成就', ai.达成的成就],
  ] as const) {
    for (const 名 of new Set(名单 ?? [])) 计入.push([类别, 名]);
  }
  const 未找到: string[] = [];
  let EXP = 0;
  let UP = 0;
  let RP = 0;
  let 有锁定RP = false;
  for (const [类别, 名] of 计入) {
    const 原文 = 快照.分类奖励 ? 快照.分类奖励[类别]?.[名] : 表[名];
    if (原文 === undefined) { 未找到.push(名); continue; }
    const 数 = (() => {
      try { return parseRewardText(原文); }
      catch (e: any) {
        throw new Error(`任务「${名}」的奖励文本无法解析: ${e?.message ?? e}`);
      }
    })();
    EXP += 数.EXP;
    UP += 数.UP;
    RP += 数.RP;
    if (数.RP > 0) 有锁定RP = true;
  }
  return { EXP, UP, RP, 有锁定RP, 未找到 };
}

/**
 * 已达成成就名 → 星数数组（★=1 … ★★★★★★=6）。
 *
 * 口径: **只算变量（`快照.成就清单`）里真的存在的成就** —— 名单里多报的名字**整个不进来**
 * （不是记 0 占位）, 否则资格分的 `成就星数.length × 10` 会给一个不存在的成就记分,
 * 而同一份名单在 `汇总基础奖励` 那边是按 0 计、UI 还明说「按 0 计」。
 *
 * 星数只数 `难度` **开头连续**的 `★`: 格式由 `dungeonRules.ts` 固定为
 * `${成就档位} · <AI 写的难度描述>`。**不能全串数** —— AI 在描述里再写一个 `★`
 * （如「★★★ 噩梦 · 比 ★ 更难」）就会虚增星数, 而星数直接决定写进存档的 RP 与资格分
 * 以及评价等级。
 */
export function 成就星数(快照: SettlementSnapshot, 已达成名: string[]): number[] {
  const 难度表 = new Map((快照.成就清单 ?? []).map(a => [a.名称, a.难度]));
  const 星: number[] = [];
  for (const 名 of 已达成名 ?? []) {
    const 难度 = 难度表.get(名);
    if (难度 === undefined) continue;
    星.push((/^★+/.exec(String(难度).trim())?.[0] ?? '').length);
  }
  return 星;
}

/** 通用结算依世界书的先后顺序取首个满足档。 */
export function 评定通关(快照: SettlementSnapshot, 说明: string) {
  const 完成 = 快照.主线状态 === '已完成';
  const 日常 = 说明.includes('【日常结算】');
  if (!完成 && !日常 && !['失败', '已失败'].includes(快照.主线状态)) {
    throw new Error('主线尚未完成，且未记录日常收束，暂不能结算');
  }
  const 普通 = 快照.支线清单.filter(t => !t.奖励.trim().startsWith(晋升奖励前缀));
  const 完成支线数 = 普通.filter(t => t.状态 === '已完成').length;
  const 隐藏 = 快照.隐藏任务清单.filter(t => t.状态 === '已完成').length;
  const 名单 = 快照.成就清单.filter(t => t.状态 === '已达成').map(t => t.名称);
  const 星数 = 成就星数(快照, [...new Set(名单)]);
  const 合计 = Math.min(21, 星数.reduce((sum, n) => sum + n, 0));
  const 濒死 = Number(/【战绩[^】]*?濒死[：:\s]*(\d+)/.exec(说明)?.[1] ?? 0);
  const 完美 = 说明.includes('【主线完美】');
  const 优异 = 说明.includes('【表现优异】');
  const 损失 = 说明.includes('【重大损失】');
  let 评价等级: 'S' | 'A' | 'B' | 'C' | 'D' | 'F';
  if (!完成) 评价等级 = 日常 ? 'D' : 'F';
  else if (完美 && 完成支线数 === 普通.length && 隐藏 === 快照.隐藏任务清单.length && !濒死 && 合计 >= 15) 评价等级 = 'S';
  else if (完成支线数 * 2 > 普通.length && (完美 || 优异) && !濒死 && 合计 >= 10) 评价等级 = 'A';
  else if (濒死 || 损失) 评价等级 = 'D';
  else if (完成支线数 && 合计 >= 1) 评价等级 = 'B';
  else 评价等级 = 'C';
  const 评价依据 = [
    !完成 ? (日常 ? '日常收束未达标，主线奖励为零' : '主线失败') : 完美 ? '主线完美' : 优异 ? '表现优异' : '主线完成',
    '普通支线 ' + 完成支线数 + '/' + 普通.length, '隐藏任务 ' + 隐藏 + '/' + 快照.隐藏任务清单.length,
    '濒死 ' + 濒死 + ' 次', 损失 ? '重大损失' : '无重大损失',
    '成就 ' + (星数.length > 1 ? 星数.join('+') + '=' : '') + 合计 + '★',
  ].join(' · ') + ' → ' + 评价等级;
  return { 评价等级, 评价依据, 完成支线数, 星数 };
}

/**
 * `名单` 里**变量中确实存在**的条目数 —— 供资格分的「隐藏任务 +20/条」用。
 *
 * 与 `汇总基础奖励` 同一口径（名单里的名字必须真的在变量里, 才给奖励与记分）。
 * 2026-09-25 改后名单来自变量的 `状态`, 于是它天然恒等 —— **留着是因为它仍是那道闸门**:
 * 将来若名单又从哪里读回来, 这一层会替我们挡住「变量里没有的条目」。
 */
export function 存在条目数(清单: { 名称: string }[] | undefined, 名单: string[]): number {
  const 名集 = new Set((清单 ?? []).map(x => x.名称));
  return (名单 ?? []).filter(名 => 名集.has(名)).length;
}

/**
 * 面板展示用的数字：整数不带小数点, 小数保留一位。
 * `0.1 + 0.2` 那类浮点尾巴不该印给玩家看（CR 是 ±0.5/±0.3 的累加）。
 */
function 显示数字(x: number): string {
  return String(Math.round(x * 10) / 10);
}

/** `ai.称号.效果` → 一行文本（`嗜血：击杀回血`） */
function 称号效果文本(效果: Record<string, string> | undefined): string {
  if (!效果) return '';
  return Object.entries(效果).map(([k, v]) => `${k}：${v}`).join('；');
}

/** 把非空片段用 `｜` 连起来（空片段丢掉, 免得印出 `｜｜`） */
function 连接(...段: string[]): string {
  return 段.filter(s => s !== '').join('｜');
}

/** `标签: 值`；值为空时返回空串（整段随后被 连接 丢掉） */
function 标注(标签: string, 值: string): string {
  return 值 === '' ? '' : `${标签}: ${值}`;
}

/** 空串 / undefined 都算「没写」, 一律换成显式占位 */
function 或占位(值: string | undefined, 占位: string): string {
  const v = 值 ?? '';
  return v === '' ? 占位 : v;
}

/**
 * `说明` 为空时的显式占位。**不能让整段消失** —— 「本次错过的成就达成条件」正是规则第九步
 * 要公示的东西, 静默降级成「只剩名字与奖励」时玩家最需要的那半句就没了
 * （与本模块「宁可难看也不圆上」的口径一致）。
 */
const 无达成条件 = '（变量中未记录达成条件）';
/** `隐藏任务清单` 的 `说明` 为空时的占位（它不是「达成条件」, 用更中性的措辞） */
const 无说明 = '（变量中未记录说明）';

/** 聚合后的掉落：物品名 → { 数量(已相加), 品质, 属性, 效果 } */
type 聚合掉落 = Map<string, any>;

/**
 * 掉落按**物品名**聚合（数量相加）。
 *
 * 面板与写入清单必须同源：AI 报两条同名掉落时, 逐条写会留下两行、而 `_.set` 只有一条路径 ——
 * 后写的那条静默覆盖前一条（1 把 + 2 把 变成 2 把）。先聚合再写, 才是「本次掉落了 3 把」。
 * 同名不同属性的冲突由 `groupDrops` 在生成/写入两侧响亮拒绝, 这里只做展示聚合。
 */
function 聚合掉落物品(掉落物品: SettlementGenResult['掉落物品']): 聚合掉落 {
  const 合: 聚合掉落 = new Map();
  for (const d of 掉落物品 as any[]) {
    const 旧 = 合.get(d.名称);
    if (旧) 旧.数量 += d.数量;
    else 合.set(d.名称, { ...d });
  }
  return 合;
}

/**
 * 严格按规则原文的 `<Settlement Beautification>` 逐行拼装（`## 名称: 值`）。
 *
 * 数值一律取 `computed` —— 这是把面板从 AI 手里拿走的唯一理由：
 * 画面上的数字与写进存档的数字必然同源, 不会出现「画面写 +50 RP、存档写 +30」。
 * 逐项资格分（评价分 / 击杀分 / 任务分）**不在这里** —— 规则模板没有这三行, 由 UI 侧展示。
 */
export function assembleSettlementPanel(
  c: SettlementComputed,
  ai: SettlementGenResult,
  快照: SettlementSnapshot,
): string {
  const 聚合 = 聚合掉落物品(ai.掉落物品);
  const 掉落清单 = 聚合.size ? [...聚合].map(([, d]) => dropDisplayText(d)).join('；') : '无';

  // 完成与否拿 `ai` 的名单去比对 `快照` 里**全部**的成就/隐藏任务 —— 缺清单时退化为空, 不假装有
  const 已达成名 = new Set(ai.达成的成就 ?? []);
  const 已完成隐藏 = new Set(ai.完成的隐藏任务 ?? []);
  const 成就清单 = 快照.成就清单 ?? [];
  const 隐藏任务清单 = 快照.隐藏任务清单 ?? [];
  // 已达成: 名称 + 难度 + **说明(完成描述)** + 奖励；未达成: 名称 + **说明(达成条件)** + 奖励
  // —— 规则第九步两边都要「明文展示」，与 未达成 行同构（`标注` 拼法一致）
  const 已达成 = 成就清单.filter(a => 已达成名.has(a.名称))
    .map(a => `${a.名称}（${连接(a.难度, 标注('完成描述', 或占位(a.说明, 无说明)), 标注('奖励', a.奖励))}）`).join('；') || '无';
  const 未达成 = 成就清单.filter(a => !已达成名.has(a.名称))
    .map(a => `${a.名称}（${连接(标注('达成条件', 或占位(a.说明, 无达成条件)), 标注('奖励', a.奖励))}）`).join('；') || '无';
  const 隐藏公示 = 隐藏任务清单
    .map(t => `${t.名称}（${连接(已完成隐藏.has(t.名称) ? '已完成' : '未触发', 或占位(t.说明, 无说明), 标注('奖励', t.奖励))}）`)
    .join('；') || '无';
  // 规则第七步「未达 A 级直接跳过」: 模块这一侧兜一道 A/S 守卫 —— 否则一份带着称号的判定
  // 会让 B 级的称号印在面板上。**2026-09-25 改后 store 传进来的 `ai.称号` 恒为 null**
  // （称号改由正文 AI 按 prompt 补写）, 于是这两行恒留空（模板本来就写着「无则留空」）;
  // 守卫留着: 它管的是「面板不许出现低级称号」, 与谁提供称号无关。
  const 称号 = (c.评价等级 === 'S' || c.评价等级 === 'A') ? ai.称号 : null;
  const 现实时间 = [快照.当前现实日期, 快照.当前现实时间].filter(Boolean).join(' ') || '未记录';
  const 锁 = 快照.场次?.锁;
  const 滞留 = 锁 && (快照.场次?.跨季 || 锁.周期 !== c.新周期) ? `（本场 S${锁.赛季} C${锁.周期}）` : '';

  const L: string[] = [];
  L.push('<Settlement Beautification>');
  L.push('<基础结算奖励>');
  // 规则原文是 `[评价等级]+[资格分（）]` —— `（）` 是占位符, 输出形如 `S+185`
  L.push(`## 最终评价: ${c.评价等级}+${c.资格分_本次}`);
  L.push(`## 评价倍率: ×${显示数字(c.评价倍率)}`);
  L.push(`## CR态度: ${c.CR态度}`);
  L.push(`## CR奖励倍率: ×${Math.round(c.CR奖励倍率 * 100)}%`);
  L.push(`## 位阶修正: ×${c.位阶修正}（EXP） / 阶位系数 K: ×${c.位阶修正 ** 2}（UP）`);
  L.push(`## 基础EXP汇总: ${c.基础EXP汇总}`);
  L.push(`## 基础UP汇总: ${c.基础UP汇总}`);
  L.push(`## 最终EXP: ${c.最终EXP}`);
  L.push(`## 最终UP: ${c.最终UP}`);
  L.push(`## RP获得: ${c.RP}`);
  L.push(`## 当前RP余额: ${快照.当前RP + c.RP}`);
  L.push(`## 军衔状态: ${快照.军衔}`);
  L.push('</基础结算奖励>');
  L.push('<特殊结算奖励>');
  L.push(`## PEXP获得: ${c.PEXP}`);
  // 与 `## 当前RP余额` 同口径: 模板里「获得」行的配对行是**结算后的余额**（旧值 + 本次获得）。
  // 印旧值会让「获得 600 / 当前 100」与写进存档的 700 打架。
  L.push(`## 当前PEXP: ${快照.当前PEXP + c.PEXP}`);
  L.push(`## 职业进度: ${快照.职业等级}/${快照.PEXP_升级所需}`);
  L.push(`## 称号获得: ${称号?.名称 ?? ''}`);
  L.push(`## 称号效果: ${称号效果文本(称号?.效果)}`);
  L.push('## 称号选择: 待聊天中决定');
  L.push(`## 掉落清单: ${掉落清单}`);
  L.push(`## 副本成就已达成: ${已达成}`);
  L.push(`## 副本成就未达成: ${未达成}`);
  L.push(`## 隐藏任务公示: ${隐藏公示}`);
  L.push(`## CR变动: ${c.CR变动 === 0 ? '不变' : (c.CR变动 > 0 ? '+' : '') + 显示数字(c.CR变动)}`);
  L.push(`## 更新后CR: ${c.更新后CR.toFixed(1)}`);
  L.push(`## 回廊态度: ${c.更新后回廊态度}`);
  L.push(`## 史诗记录: ${快照.场次?.前缀 ?? ''}${快照.副本名称} · ${c.评价等级}${ai.史诗记录 ? ' · ' + ai.史诗记录 : ''}`);
  L.push(`## 副本周期: ${c.新周期}${滞留}`);
  L.push(`## 现实时间: ${现实时间}`);
  L.push('</特殊结算奖励>');
  // 规则原文的「结算后流程」一节。模块**不做**这两条流程, 只把选项摆出来由聊天接手;
  // 放在闭合标签之前, 玩家整段复制给聊天时两个选项才会一起被读到。
  L.push('结算后流程（强制二选一, 请在聊天中告知你的选择）:');
  L.push('1. 实际离本，按固定日历进入休息周期，离本时一次性折算本场及滞留时间。');
  L.push('2. 花费UP延长副本滞留（50 UP/天，上不封顶）。');
  L.push('</Settlement Beautification>');
  return L.map(line => line.replace(/[\r\n\u2028\u2029]+/g, ' ')).join('\n');
}

/** 一条写入：路径相对 `stat_data.契约者`。路径用**数组**, 因为名字可能含「.」（如 J.K.罗琳） */
export interface SettlementWrite { 路径: string[]; 值: unknown }

/**
 * 结算的写入清单（路径相对 `stat_data.契约者`）。
 *
 * **只返回清单, 不碰 MVU** —— 由 store 逐条 `_.set` 后 `Mvu.replaceMvuData` 并回读校验。
 * 增量一律写成「旧值 + 增量」的**绝对值**（store 拿到的快照就是结算前的快照）,
 * 因为通道是 `_.set` 而不是自增语义, 写成增量会把存档里的余额覆盖成「本次获得」。
 */
export function buildSettlementWrites(
  c: SettlementComputed,
  ai: SettlementGenResult,
  快照: SettlementSnapshot,
  /** 写入时的实时背包（可选）。提供时用它做同名漂移/装备逐字段检查, 以及数量累加基数 ——
   *  结算预览后背包若被其他流程改过, 冻结的快照数量会把中途变化静默抹掉。 */
  当前背包?: Record<string, any>,
): SettlementWrite[] {
  const W: SettlementWrite[] = [];
  const 记 = (路径: string[], 值: unknown) => { W.push({ 路径, 值 }); };

  // 「快照整体没给 `已有背包`」（= 接线漏了, 是 bug）与「该物品不在背包里」（= 正常, 就是 0）是两件事。
  // 前者静默当 0 会让掉落写入把玩家原有的同名物品冲掉, 而且既有的 `数量 === 1` 断言在
  // `0 + 1 === 覆盖写 1` 下照样绿 —— 所以必须在入口挡住。`{}` 是合法的空背包, 只有 `undefined` 才是 bug。
  if (快照.已有背包 === undefined) {
    throw new Error(
      '快照缺少 `已有背包`（物品名 → 已有数量）: 掉落数量会覆盖玩家原有物品, 请检查 readSettlementSnapshot 的接线',
    );
  }

  // ── 入口守卫: 快照字段缺失 = 接线 bug, 不是 0 ─────────────────────────
  // 本函数写的是「旧值 + 增量」的**绝对值**, 而这些字段在 store 侧都经 `取数字()` ——
  // 一旦漏读, 它静默变 0, 写入就成了「0 + 本次获得」= **把玩家的余额清掉, 还弹「写入成功」**。
  // 与 `已有背包` 同款: 只挡 `undefined`（`null` 与 0 在卡里都是合法值, 放行）, 缺失时点名是哪个字段。
  const 必查数字: [string, unknown][] = [
    ['当前EXP', 快照.当前EXP],
    ['当前UP', 快照.当前UP],
    ['当前RP', 快照.当前RP],
    ['当前PEXP', 快照.当前PEXP],
    // `资格分` 的旧值藏在 computed.新资格分 里（= 旧资格分 + 本次）, 读漏同样会把赛季累计清零
    ['旧资格分', 快照.旧资格分],
  ];
  for (const [名, 值] of 必查数字) {
    if (值 === undefined) {
      throw new Error(
        `快照缺少 \`${名}\`: 写入是「旧值 + 增量」, 静默当 0 会把玩家余额清成「本次获得」, 请检查 readSettlementSnapshot 的接线`,
      );
    }
  }
  for (const 成员 of 快照.小队成员 ?? []) {
    for (const 名 of ['当前EXP', '当前UP'] as const) {
      if (成员[名] === undefined) {
        throw new Error(
          `快照的小队成员「${成员.名称}」缺少 \`${名}\`: 同上, 队友的余额会被静默清零`,
        );
      }
    }
  }

  // ── 四个增量（旧值 + 增量）────────────────────────────────────────────
  记(['头部', 'EXP_当前'], 快照.当前EXP + c.最终EXP);
  记(['经济', 'UP'], 快照.当前UP + c.最终UP);
  记(['头部', 'RP_当前'], 快照.当前RP + c.RP);
  记(['职业', 'PEXP_当前'], 快照.当前PEXP + c.PEXP);

  // 首次发奖、已结标记和赛果必须同批写入。跨季迟结只归档旧季得分。
  if (!快照.场次?.跨季) 记(['资格分'], c.新资格分);
  记(['头部', 'CR'], c.更新后CR);
  记(['头部', '回廊态度'], c.更新后回廊态度);
  if (快照.场次) {
    const { 说明, 前缀, 经历键 } = 快照.场次;
    记(['当前副本任务', '主线任务', '说明'], 说明);
    记(['副本经历', 经历键], {
      评价等级: c.评价等级,
      简要说明: `${前缀}${快照.副本名称}结算，资格分+${c.资格分_本次}，CR ${c.更新后CR.toFixed(1)}。`,
    });
  }

  // ── 队友：位阶修正统一用玩家的, 拿到与玩家**完全相同**的最终 EXP / UP ──
  for (const 成员 of 快照.小队成员) {
    记(['小队', '成员', 成员.名称, '头部', 'EXP_当前'], 成员.当前EXP + c.最终EXP);
    // 实体 schema 没有 `经济` 字段, 队友的 UP 落在背包的「现金UP」条目上
    记(['小队', '成员', 成员.名称, '背包', '现金UP', '数量'], 成员.当前UP + c.最终UP);
  }

  // ── 掉落（规则第八步）────────────────────────────────────────────────
  // 同名掉落**先聚合再写**, 且累加到背包里已有的数量上 —— `_.set` 是覆盖语义:
  // 直接写本次数量会把玩家原有的同名物品冲掉（原有 3 把 + 掉落 1 把 应得 4 把, 不是 1 把）。
  // 写整件物品（v9 口径: 装备的数值字段也要入包, 而不是只剩一行描述）;
  // 同名装备与背包已有那件逐字段不一致时拒绝覆盖（checkExistingDrops）。
  const 掉落 = ai.掉落物品 as unknown;
  // 实时背包优先（写入时读到的才是真的）; 缺席时退回快照（旧调用方/测试）
  const 现有背包 = 当前背包 ?? 快照.已有背包物品;
  const 现有数量 =
    当前背包 !== undefined
      ? Object.fromEntries(
          Object.entries(当前背包).map(([名, 条目]) => [名, Number((条目 as any)?.数量) || 0]),
        )
      : 快照.已有背包;
  if (现有背包 !== undefined) checkExistingDrops(掉落, 现有背包, 快照.已有背包);
  for (const write of dropWrites(掉落, 现有数量)) 记(write.路径, write.值);

  return W;
}
