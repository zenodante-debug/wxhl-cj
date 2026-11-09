// ================================================================
// 敌人生成（副本角色）· AI 输出校验与变量映射
// 纯函数, 无副作用, 不触碰酒馆接口
//
// 铁律（用户规则原文）: AI 严禁写入
//   属性.加成 / 属性.实际 / 属性.属性修正值
//   衍生属性的 HP_最大 / MP_最大 / 耐力_最大 / 防御 / 闪避值 / 移动距离 / 负重_上限
//   任何 *_当前
// 这些全部由用户卡里的前端脚本代算（MVU 的 schema 会用 prefault 自动补 0）。
// 因此 mapEnemyToVariables 返回的对象里, 这些被禁的键一个都不出现。
// ================================================================

import { 归一位阶 } from './dice';

/** 副本角色的三个固定类型, 顺序即生成顺序（杂兵 → 精英 → BOSS） */
export const ENEMY_KINDS = ['杂兵', '精英', 'BOSS'] as const;

export type EnemyKind = (typeof ENEMY_KINDS)[number];

/** 四维属性基础值 */
const 四维Schema = z.object({
  STR: z.coerce.number().min(0),
  AGI: z.coerce.number().min(0),
  CON: z.coerce.number().min(0),
  PER: z.coerce.number().min(0),
});

/** 剧情性加成（用户规则原文：「属性.自定义加成（剧情性加成，默认0）」）—— 缺省或漏写一律按 0 处理 */
const 自定义加成Schema = z.object({
  STR: z.coerce.number().prefault(0),
  AGI: z.coerce.number().prefault(0),
  CON: z.coerce.number().prefault(0),
  PER: z.coerce.number().prefault(0),
}).prefault({});

/**
 * 衍生属性的 7 个「额外加成」字段 —— **只有这 7 个白名单字段允许 AI 写入**。
 * HP_最大 / MP_最大 / 耐力_最大 / 防御 / 闪避值 / 移动距离 / 负重_上限 一律不在此列（前端代算）。
 */
const 衍生额外加成Schema = z.object({
  HP额外加成: z.coerce.number().prefault(0),
  MP额外加成: z.coerce.number().prefault(0),
  耐力额外加成: z.coerce.number().prefault(0),
  防御额外加成: z.coerce.number().prefault(0),
  闪避额外加成: z.coerce.number().prefault(0),
  移动距离额外加成: z.coerce.number().prefault(0),
  负重额外加成: z.coerce.number().prefault(0),
});

/**
 * 单个副本角色。装备槽位多、结构深, 本模块**只做透传与字段白名单, 不逐字段校验**
 * —— 装备防御/装备闪避的绝对值公式由 prompt 交给 AI 算好。
 */
const 敌人Schema = z.object({
  名称: z.string().min(1),
  类型: z.enum(ENEMY_KINDS),
  外貌: z.string().prefault('无'),
  构筑: z.string().prefault('无'),
  等级: z.coerce.number().int().min(1).max(999),
  阶位: z.string().prefault('无'),
  // 玩家视角下的威胁评估（如「极低单体，集群麻烦」）—— 只用于 <enemy> 面板, 不写进变量
  威胁: z.string().prefault(''),
  天赋: z.record(z.string(), z.any()).prefault({}),
  血统: z.record(z.string(), z.any()).prefault({}),
  称号: z.record(z.string(), z.any()).prefault({}),
  属性基础: 四维Schema,
  属性自定义加成: 自定义加成Schema,
  衍生额外加成: 衍生额外加成Schema.prefault({}),
  通用技能: z.record(z.string(), z.any()).prefault({}),
  装备: z.record(z.string(), z.any()).prefault({}),
  特殊状态: z.record(z.string(), z.any()).prefault({}),
  背包: z.record(z.string(), z.any()).prefault({}),
  职业: z.record(z.string(), z.any()).optional(),
});

/**
 * AI 返回内容的校验 schema。
 * `<副本角色生成规则>` 规定每次固定生成 3 个（1 杂兵 + 1 精英 + 1 BOSS）, 故长度精确约束为 3。
 */
export const EnemyGenResultSchema = z.object({
  敌人: z.array(敌人Schema).length(3),
});

export type EnemyGenResult = z.output<typeof EnemyGenResultSchema>;

/** 单个副本角色的解析后类型 */
export type GeneratedEnemy = EnemyGenResult['敌人'][number];

/** 装备的七个槽位, 顺序即面板里的展示顺序 */
const 装备槽顺序 = ['头部', '躯干', '手部', '下装', '饰品', '主武器', '副武器'] as const;

/**
 * 衍生属性的 7 个「额外加成」白名单键 —— **从 schema 派生**, 不再手工双写。
 *
 * 手工维护两份 7 键清单只靠注释维系: 将来给 schema 加了第 8 个键而漏改清单,
 * `mapEnemyToVariables` 的白名单重建会**静默丢弃**该字段（变量少一项、前端加不上）, 且测试不会红。
 * 派生自 `Object.keys(schema.shape)` 后, 加键自动生效, 漂移不可能发生。
 */
const 衍生额外加成键 = Object.keys(衍生额外加成Schema.shape) as (keyof z.output<typeof 衍生额外加成Schema>)[];

/**
 * 把单个副本角色映射成 `契约者.副本角色.<名称>` 的实体对象（键名对齐用户 schema 的 `实体Schema`）。
 *
 * **只挑白名单顶层键组装** —— AI 多给的字段（尤其 `属性.实际` 之类被禁字段）一律不透传。
 * 被禁的 `属性.加成` / `属性.实际` / `属性.属性修正值`、衍生属性的最大值/当前值
 * 与任何 `*_当前` 都不会出现在返回值里, 由 MVU schema 的 prefault 代算补 0。
 */
export function mapEnemyToVariables(e: GeneratedEnemy): Record<string, unknown> {
  const 称号 = e.称号 && typeof e.称号 === 'object' && Object.keys(e.称号).length > 0 ? e.称号 : { 名称: '无', 效果: {} };

  return {
    外貌: e.外貌 ?? '无',
    类型: e.类型,
    构筑: e.构筑 ?? '无',
    好感度: 0,
    头部: {
      等级: e.等级,
      阶位: e.阶位,
      天赋: e.天赋 ?? {},
      血统: e.血统 ?? {},
      称号: {
        当前称号: 称号,
        '备用称号（只记录不生效）': { 名称: '无', 效果: {} },
      },
    },
    // 只写 基础 与 自定义加成; 加成 / 实际 / 属性修正值 由前端代算, 严禁写入
    属性: {
      基础: e.属性基础 ?? { STR: 0, AGI: 0, CON: 0, PER: 0 },
      自定义加成: e.属性自定义加成 ?? { STR: 0, AGI: 0, CON: 0, PER: 0 },
    },
    // 只写 7 个额外加成（按白名单键重建, 绝不直接展开 AI 给的对象 —— 防止未校验数据里
    // 混入 HP_最大 之类被禁字段）; 最大值 / 当前值 由前端代算, 严禁写入
    衍生属性: 衍生额外加成键.reduce<Record<string, number>>((acc, k) => {
      const v = (e.衍生额外加成 as Record<string, unknown> | undefined)?.[k];
      acc[k] = typeof v === 'number' && Number.isFinite(v) ? v : 0;
      return acc;
    }, {}),
    // 规则原文: 杂兵、精英无职业 —— 直接不写该键, 由 MVU schema 的 prefault 兜底
    ...(e.类型 === 'BOSS' && e.职业 ? { 职业: e.职业 } : {}),
    通用技能: e.通用技能 ?? {},
    装备: e.装备 ?? {},
    // 只写 特殊状态; 生命状态由前端代算, 严禁写入
    状态: { 特殊状态: e.特殊状态 ?? {} },
    背包: e.背包 ?? {},
  };
}

/** 空值判定: undefined / null / 空串 都算「无内容」 */
function 是空(值: unknown): boolean {
  return 值 === undefined || 值 === null || (typeof 值 === 'string' && 值.trim().length === 0);
}

/** 数值兜底: 只接受**有限数**（合法的 0 与负数照收）; 其余（undefined / NaN / 字符串）退回兜底值 */
function 取数(值: unknown, 兜底: number): number {
  return typeof 值 === 'number' && Number.isFinite(值) ? 值 : 兜底;
}

/**
 * 已代算模式下渲染一个数值: 有限数（含 0 与负数）原样打印; undefined / NaN / 非数字印 `—`。
 *
 * **绝不退回自算值** —— 印 `—` 说明前端脚本真出了问题（键名不符 / 它自己算出 NaN）,
 * 这时候必须让人看见, 不能替它用一个"看着像真的"的数圆上。
 * 注意 NaN 必须用有限性判断挡下（`NaN ?? x` 仍是 NaN）。
 */
function 印数(值: unknown): string {
  const n = 取数(值, NaN);
  return Number.isFinite(n) ? String(n) : '—';
}

/**
 * 回退（未代算）模式下渲染一个**自算**数值。
 * 阶位可识别时它是有限数, 原样打印; 阶位不可识别时 `算衍生` 给的是 `undefined`
 * → 印 `—`。类型上只有这两种可能, 故不做 `Number.isFinite` 兜底。
 */
function 印自算(值: number | undefined): string {
  return 值 === undefined ? '—' : String(值);
}

/**
 * 把「效果」渲染成 `效果名--效果内容`, 多个效果用 `；` 分隔。
 * 这是用户规则里 `[技能]` 行的形状（`--` 是效果名与内容之间的固定分隔）。
 */
function 拼效果(效果: unknown): string {
  if (typeof 效果 === 'string') return 效果.trim();
  if (!效果 || typeof 效果 !== 'object') return '';
  const 条目 = Object.entries(效果 as Record<string, any>).filter(([, v]) => !是空(v));
  if (条目.length === 0) return '';
  return 条目
    .map(([名, 内容]) => {
      const 文本 = typeof 内容 === 'string' ? 内容 : JSON.stringify(内容);
      return 名 ? `${名}--${文本}` : 文本;
    })
    .join('；');
}

/** 渲染「{{名称及效果，无则填无}}」: 形如 `腐臭血肉（腐臭--被近战命中时使对方中毒1回合）` */
function 名称及效果(对象: unknown): string {
  if (!对象 || typeof 对象 !== 'object') return '无';
  const d = 对象 as Record<string, any>;
  const 名称 = typeof d.名称 === 'string' && d.名称.trim().length > 0 ? d.名称 : '无';
  const 效果串 = 拼效果(d.效果);
  if (名称 === '无' && !效果串) return '无';
  return 效果串 ? `${名称}（${效果串}）` : 名称;
}

/** 把字符串 / 数组 / 对象统一渲染成 `；` 分隔的清单（用于职业特性、职业技能） */
function 拼清单(值: unknown): string {
  if (typeof 值 === 'string') return 值.trim() || '无';
  if (Array.isArray(值)) {
    const 串 = 值
      .map(v => (typeof v === 'string' ? v : v && typeof v === 'object' && typeof (v as any).名称 === 'string' ? (v as any).名称 : ''))
      .filter((s: string) => s.length > 0)
      .join('；');
    return 串 || '无';
  }
  if (!值 || typeof 值 !== 'object') return '无';
  const 条目 = Object.entries(值 as Record<string, any>).filter(([, v]) => !是空(v));
  if (条目.length === 0) return '无';
  return 条目.map(([名, v]) => (typeof v === 'string' && v.trim().length > 0 ? `${名}: ${v}` : 名)).join('；');
}

/** 单个装备条目: `名称（品质·阶位·强化+n·伤害骰·倍率·装备防御·装备闪避·效果: …）`; 缺槽返回「无」 */
function 装备条目(数据: unknown): string {
  if (!数据 || typeof 数据 !== 'object') return '无';
  const d = 数据 as Record<string, any>;
  const 名称 = typeof d.名称 === 'string' && d.名称.trim().length > 0 ? d.名称 : '无';
  if (名称 === '无') return '无';
  const 部件: string[] = [];
  if (typeof d.类型 === 'string' && d.类型.trim() && d.类型 !== '无') 部件.push(d.类型);
  if (typeof d.品质 === 'string' && d.品质.trim() && d.品质 !== '无') 部件.push(d.品质);
  if (typeof d.阶位 === 'string' && d.阶位.trim() && d.阶位 !== '无') 部件.push(d.阶位);
  if (typeof d.强化等级 === 'number' && d.强化等级 > 0) 部件.push(`强化+${d.强化等级}`);
  if (typeof d.伤害骰 === 'string' && d.伤害骰.trim() && d.伤害骰 !== '无') 部件.push(`伤害骰${d.伤害骰}`);
  if (typeof d.倍率 === 'number' && d.倍率 > 0) 部件.push(`倍率${d.倍率}`);
  if (typeof d.装备防御 === 'number' && d.装备防御 !== 0) 部件.push(`装备防御${d.装备防御 > 0 ? '+' : ''}${d.装备防御}`);
  if (typeof d.装备闪避 === 'number' && d.装备闪避 !== 0) 部件.push(`装备闪避${d.装备闪避 > 0 ? '+' : ''}${d.装备闪避}`);
  const 效果串 = 拼效果(d.效果);
  if (效果串) 部件.push(`效果: ${效果串}`);
  return 部件.length > 0 ? `${名称}（${部件.join('·')}）` : 名称;
}

/** 汇总七个槽位的装备防御 / 装备闪避绝对值（AI 已按公式算好, 前端只做 Σ 累加） */
function 汇总装备防闪(装备: unknown): { 防御: number; 闪避: number } {
  let 防御 = 0;
  let 闪避 = 0;
  if (!装备 || typeof 装备 !== 'object') return { 防御, 闪避 };
  for (const 槽 of 装备槽顺序) {
    const 数据 = (装备 as Record<string, any>)[槽];
    if (!数据 || typeof 数据 !== 'object') continue;
    if (typeof 数据.装备防御 === 'number' && Number.isFinite(数据.装备防御)) 防御 += 数据.装备防御;
    if (typeof 数据.装备闪避 === 'number' && Number.isFinite(数据.装备闪避)) 闪避 += 数据.装备闪避;
  }
  return { 防御, 闪避 };
}

/**
 * 位阶修正值系数（用户规则 6-2）：一阶1 / 二阶2 / 三阶4 / 四阶7 / 五阶11。下标即 `归一位阶` 的返回值
 */
const 位阶修正系数 = [1, 2, 4, 7, 11];

// 阶位写法归一**不再由本模块自己做** —— 统一走 `dice.ts` 的 `归一位阶`
// （汉字 / `N阶` / 裸数字 `N` / 前导「第」/ 全角 / 繁体「階」…都认）。
// 归一后仍认不出的（`'无'`、`'六阶'`、拼错、字段缺失）＝**阶位不可识别**,
// 此时派生数值一律印 `—` —— 绝不 `?? 1` 静默按一阶算（五阶真实系数是 11, 按 1 算
// 会让 最大MP 差 11 倍, 却给出一个"像真的"的数）。

/** 最大HP 的类型系数（用户规则 6-2）：杂兵8 / 精英10 / BOSS20 —— 本模块只生成这三种 */
const HP系数: Record<EnemyKind, number> = { 杂兵: 8, 精英: 10, BOSS: 20 };

/**
 * 面板用的衍生属性计算结果。
 *
 * 除 `负重上限` 外的六项都依赖**位阶修正系数**（用户规则 6-2）: 阶位不可识别
 * （AI 漏写被 `prefault('无')` 补上、拼错、或干脆缺失）时
 * 它们是 `undefined`, 由面板印 `—` —— 宁可印 `—` 也不静默按一阶系数算出一个
 * "看着像真的"的数（五阶真实系数 11, 按 1 算会让 最大MP 差 11 倍）。
 *
 * `负重上限 = STR实际值 × 5 + 负重额外加成` **只依赖 STR、不依赖阶位**,
 * 故任何阶位下都算得出, 恒为 number。
 */
export interface EnemyDerivedStats {
  最大HP: number | undefined;
  最大MP: number | undefined;
  最大耐力: number | undefined;
  防御: number | undefined;
  闪避值: number | undefined;
  移动距离: number | undefined;
  负重上限: number;
}

/** 写入后回读到的实体。字段全部可选 —— 面板要在字段缺失时也能退化输出, 不能抛错 */
export type 回读实体 = Record<string, any>;

/**
 * 回读到的实体里, 用户卡的前端脚本是否已完成代算。
 *
 * 判据取**四信号**: `衍生属性` 的 `HP_最大 / 闪避值 / MP_最大 / 负重_上限` 任一 > 0。
 * 这四项由**同一支前端脚本一次算完**, 同生共死; 而 MVU 的 prefault 只会把缺失键补 0,
 * 四维又都 ≥ 0, 故 `0 > 0` 恒假 —— **加这种同源的 `> 0` 信号是单调安全的**: 只会救回漏网,
 * 不会把「未代算」误判成「已代算」。
 *
 * 为什么不能只看 `HP_最大 > 0`: 「前端代算出的 HP_最大 恒为正」是**假的不变量**。
 * 一阶时 HP_最大 =（CON修正+5）× HP系数 = CON × HP系数（额外加成置 0 时）,
 * 而 `四维Schema` 只要求 `min(0)`, **CON = 0 是合法值**（构筑设计思路还明确鼓励
 * 「完全放弃防御、容错率为零」的极端 dump）: 二阶 CON≤2、三阶 CON≤3、四阶/五阶 CON≤4 时同样 ≤ 0。
 * 单信号会把这批合法角色误判成「未代算」→ 面板静默走回退 → 四维取基础、装备加成不可见,
 * 正是本轮要消灭的那个偏低 bug 原样复活且毫无报错。
 *
 * 四信号联合的覆盖面 —— **只在下面三条隐含前提全都成立时才算密封**。三条 schema 都不强制它们,
 * 任何一条被破坏都会造成假阴性: 判据误报「未代算」→ **整面板静默走回退** → 四维取基础、
 * 装备加成不可见, 正是本轮要消灭的那个偏低 bug 原样复活且毫无报错。
 *
 *   前提① **四维真的按 §6-1 的总和分配**（总和 = `30 + 等级 + 类型系数 × 13 × 阶位数²`, 恒 ≥ 31）。
 *     总和下限是整个密封论证的支点, 但 `敌人Schema` 并不强制它: `阶位` 只是 `prefault('无')`、
 *     `等级` 只有 `min(1)`, 所以 `"五阶 Lv.1"`（高阶位系数 11 配极低总和）也能过校验。
 *   前提② **7 个额外加成 ≥ 0**。`衍生额外加成Schema` 每个键都是 `z.coerce.number().prefault(0)`,
 *     **没有 `min`**, 而 §6-1 的总和公式完全不约束额外加成 —— 这是**唯一能真正破密封**的东西。
 *     反例（合法）: 一阶 · 杂兵 · Lv.1, 四维 `{STR:0, AGI:39, CON:0, PER:0}`（总和 38.8 ≈ 39 ✅）,
 *     `闪避额外加成 = −27`, 其余额外加成 0, 无装备 →
 *     `HP_最大 = ((0−5)+5)×8 = 0`、`MP_最大 = (0−5)×1×10 = −50`、`负重_上限 = 0×5 = 0`、
 *     `闪避值 = 10 + ⌊(39−5)×1×0.5⌋ + (−27) = 10 + 17 − 27 = 0`
 *     —— **四信号全 ≤ 0, 但前端确实跑完了**。
 *   前提③ **Σ装备闪避 ≥ 0**。步骤二明文允许重装/极重的 `装备闪避` 写负数（见上面的防闪公式）。
 *
 * 三条前提成立时: 四维都 ≥ 0 且不可能全 0（前提①）, 被 dump 空的维度必然把点数分到别处,
 * 而 CON / STR / PER / AGI 分别由 `HP_最大` / `负重_上限` / `MP_最大` / `闪避值` 兜住。
 * `闪避值` 是最硬的兜底, 但**它并非无条件 > 0**:
 *   · 一阶 `AGI = 0` 时 `闪避值 = 10 + ⌊−5×1×0.5⌋ = 10 − 3 = 7`, 这只在 `Σ装备闪避 = 0`
 *     且 `闪避额外加成 = 0` 时成立; 一旦重装/极重装甲堆叠就会被压到 ≤ 0
 *     （一阶 4 个防具槽全极重 → `Σ装备闪避 = 4×⌊7×0.6²×1×(−0.5)⌋ = 4×(−2) = −8`,
 *     此时一阶 AGI=0 的 `闪避值 = 10 + ⌊−2.5⌋ − 8 = −1`）;
 *   · 二阶 `AGI = 0` 时 `闪避值 = 10 + ⌊−5×2×0.5⌋ = 5`, 同样以额外/装备为 0 为条件。
 * 换句话说, 只有极重装甲堆叠 + 负额外加成这种极端叠加才可能把 `闪避值` 压到 ≤ 0,
 * 那种情况下要靠「补满总和必须把点数放进 STR/CON/PER」来兜。
 * ⚠️ 「总和下限 ⇒ 至少一维 ≥ 8」本身并**不**保证那一维是 STR 或 PER,
 * 所以不能只靠 `负重_上限` / `MP_最大` 两项, 必须四条一起看。
 *
 * 也不用 `属性.实际` 判定: prefault 会把它补成 {STR:0,...} 这种"看着存在其实是空的"值;
 * 且本仓库 `PvPSaveSchema` 的 `实际` 是 parse 期 `.transform()` 就算出来的,
 * 脚本跑之前它就已经非零, **不能当判据信号**。
 */
export function 前端已代算(实体: 回读实体 | undefined | null): boolean {
  const 衍生 = (实体 as any)?.衍生属性;
  return 取数(衍生?.HP_最大, 0) > 0
    || 取数(衍生?.闪避值, 0) > 0
    || 取数(衍生?.MP_最大, 0) > 0
    || 取数(衍生?.负重_上限, 0) > 0;
}

/** 算衍生 的原始输入 —— 四维 / 阶位 / 类型 / 装备 / 额外加成, 与实体结构解耦 */
interface 衍生输入 {
  四维: { STR?: number; AGI?: number; CON?: number; PER?: number };
  阶位: string;
  类型: string;
  装备: unknown;
  额外加成: Record<string, unknown>;
}

/**
 * 按用户规则 6-2 的公式计算衍生属性（唯一定义处, 面板的两条取值路径都走它）。
 * 这些数值**仍然严禁写入变量**: 用户规则把衍生属性的计算职责给了用户卡里的前端脚本,
 * 模块只是为了让面板数字与前端代算结果一致才复算一遍。
 *
 * - 「实际属性值」取 输入.四维 —— 调用方决定是「基础」还是「实际」
 * - 「修正值」=（实际属性值 − 5）× 位阶修正系数
 * - **阶位先经 `dice.ts:归一位阶` 归一**（`'1阶'` / `'第3阶'` / `'３阶'` → 一阶..五阶的 0..4）;
 *   归一后仍不可识别时,
 *   六项依赖系数的结果一律 `undefined`（面板印 `—`）, 只有 `负重上限` 照常算出
 * - `负重上限` 用的是 **STR 实际值**（不是 STR 修正值）
 * - `Σ装备防御`/`Σ装备闪避` 为七槽求和（AI 已按步骤二公式算好绝对值, 缺槽按 0 计）
 */
function 算衍生(输入: 衍生输入): EnemyDerivedStats {
  const 位阶 = 归一位阶(输入.阶位);
  const 系数 = 位阶 === undefined ? undefined : 位阶修正系数[位阶];
  const 基础 = (输入.四维 ?? { STR: 0, AGI: 0, CON: 0, PER: 0 }) as Record<string, number>;
  const 额外 = (输入.额外加成 ?? {}) as Record<string, unknown>;
  const 取额外 = (键: string): number => {
    const v = 额外[键];
    return typeof v === 'number' && Number.isFinite(v) ? v : 0;
  };
  // 阶位不可识别 → undefined, 调用方印 `—`（绝不退回一阶系数）
  const 修正 = (实际值: number): number | undefined => (系数 === undefined ? undefined : (实际值 - 5) * 系数);

  const CON修正 = 修正(基础.CON ?? 0);
  const AGI修正 = 修正(基础.AGI ?? 0);
  const PER修正 = 修正(基础.PER ?? 0);
  // 负重上限用的是 STR 实际值, 不是 STR 修正值; 它不依赖阶位, 故不可识别时仍算得出
  const STR实际值 = 基础.STR ?? 0;
  const 防闪 = 汇总装备防闪(输入.装备);

  return {
    最大HP: CON修正 === undefined ? undefined : (CON修正 + 5) * (HP系数[输入.类型 as EnemyKind] ?? 8) + 取额外('HP额外加成'),
    最大MP: PER修正 === undefined ? undefined : PER修正 * 10 + 取额外('MP额外加成'),
    最大耐力: CON修正 === undefined ? undefined : (CON修正 + 5) * 10 + 取额外('耐力额外加成'),
    防御: CON修正 === undefined ? undefined : Math.floor((CON修正 + 5) * 0.2) + 防闪.防御 + 取额外('防御额外加成'),
    闪避值: AGI修正 === undefined ? undefined : 10 + Math.floor(AGI修正 * 0.5) + 防闪.闪避 + 取额外('闪避额外加成'),
    移动距离: AGI修正 === undefined ? undefined : 5 + AGI修正 + 取额外('移动距离额外加成'),
    负重上限: STR实际值 * 5 + 取额外('负重额外加成'),
  };
}

/** 从 AI 原始产物算衍生属性（面板回退路径之外, 现有测试仍直接用它） */
export function computeDerivedStats(e: GeneratedEnemy): EnemyDerivedStats {
  return 算衍生({ 四维: e.属性基础, 阶位: e.阶位, 类型: e.类型, 装备: e.装备, 额外加成: e.衍生额外加成 as Record<string, unknown> });
}

/**
 * 从回读到的实体算衍生属性（＝前端尚未代算时的回退路径）。
 *
 * ⚠️ 它读的是 `mapEnemyToVariables` 映射出的**实体形状**（`实体.属性.基础` / `实体.头部.阶位` /
 * `实体.衍生属性` 的 7 个额外加成键）—— 因此回退面板与那个映射函数是**隐式耦合**的:
 * 日后若改动了映射的字段名或结构, 回退面板会跟着悄悄变样, 而调用方不会收到任何编译期提示。
 * 改映射时请一并回看这里。
 */
function 从实体算衍生(实体: 回读实体): EnemyDerivedStats {
  return 算衍生({
    四维: 实体?.属性?.基础 ?? {},
    阶位: 实体?.头部?.阶位 ?? '',
    类型: 实体?.类型 ?? '杂兵',
    装备: 实体?.装备,
    额外加成: 实体?.衍生属性 ?? {},
  });
}

/**
 * `[技能]` 行: `技能名:（类型·行动类型·关联属性·消耗·冷却）效果名--效果内容`, 多个技能用 `；` 分隔。
 * 逐字对齐用户规则的示例（半角冒号、全角括号、`·` 分隔、`--` 连接效果名与内容）。
 */
function 拼技能行(通用技能: unknown): string {
  if (!通用技能 || typeof 通用技能 !== 'object') return '无';
  const 条目 = Object.entries(通用技能 as Record<string, any>);
  if (条目.length === 0) return '无';
  return 条目
    .map(([名, s]) => {
      if (!s || typeof s !== 'object') return 名;
      const d = s as Record<string, any>;
      const 括注 = [d.类型, d.行动类型, d.关联属性, d.消耗, d.冷却]
        .filter((x: unknown) => typeof x === 'string' && x.trim().length > 0)
        .join('·');
      return `${名}:（${括注}）${拼效果(d.效果) || '无'}`;
    })
    .join('；');
}

/** `[装备]` 行: 七槽按固定顺序逐一输出, 缺槽写「无」, 槽间用 ` / ` 分隔 */
function 拼装备行(装备: unknown): string {
  return 装备槽顺序
    .map(槽 => {
      const 数据 = 装备 && typeof 装备 === 'object' ? (装备 as Record<string, any>)[槽] : undefined;
      return `【${槽}】${装备条目(数据)}`;
    })
    .join(' / ');
}

/** `[职业]` 行（仅 BOSS 输出）: 职业名称 / 职业特性 / 职业技能 */
function 拼职业行(职业: unknown): string {
  const d = 职业 && typeof 职业 === 'object' ? (职业 as Record<string, any>) : {};
  const 名称 = typeof d.名称 === 'string' && d.名称.trim().length > 0 ? d.名称 : '无';
  const 稀有度 = typeof d.稀有度 === 'string' && d.稀有度.trim().length > 0 && d.稀有度 !== '无' ? `（${d.稀有度}）` : '';
  return `[职业|【职业名称】${名称}${稀有度} / 【职业特性】${拼清单(d.职业特性)} / 【职业技能】${拼清单(d.职业技能)}]`;
}

// ================================================================
// 生成阶段守卫（移植自 v9 enemy-data.js）
//
// AI 只被允许交出「裸基础属性 + 完整七槽装备」; 任何前端计算字段、装备加成混入
// 基础值、空槽夹带数据, 都在写入前**响亮拒绝**（宁可让玩家重新生成, 也不把
// 算错的数静默写进存档 —— 见项目约定「宁可响亮失败也不要安静空壳」）。
// ================================================================

/** 七槽空装备槽的标准值 —— 与主卡 `装备槽Schema` 的 prefault 一致 */
const 空槽值 = Object.freeze({
  名称: '无', 类型: '无', 品质: '无', 阶位: '无', 穿戴门槛: '无', 强化等级: 0,
  伤害骰: '无', 倍率: 0, 主属性: '无', 副属性: '无', 主属性加成: 0, 副属性加成: 0,
  装备防御: 0, 装备闪避: 0, 负重: 0, 效果: Object.freeze({}), 描述: '无', 数量: 1,
} as const);

/** 新建一个标准空槽（效果对象每次新建, 避免共享可变引用） */
export const 空装备槽 = (): Record<string, unknown> => ({ ...空槽值, 效果: {} });

const 是普通对象 = (值: unknown): 值 is Record<string, any> =>
  值 !== null && typeof 值 === 'object' && !Array.isArray(值);

function 装备错误(角色名: string | undefined, 槽: string, 详情: string): Error {
  return new Error((角色名 || '未命名角色') + ' → 装备' + (槽 ? ' → ' + 槽 : '') + '：' + 详情);
}

/**
 * 生成阶段单个非空槽的严格形状: 18 个字段全必填（空槽由 `normalizeEnemyEquipment` 先补全）。
 * `catchall` 保留 AI 多给的扩展字段; 但**必填字段缺失一律拒绝**, 不静默补「无」——
 * 一个缺字段的装备写进存档后无法分辨是「真的没有」还是「AI 漏写」。
 */
const 装备槽Schema = z
  .object(
    Object.fromEntries(
      Object.entries(空槽值).map(([键, 值]) => [
        键,
        键 === '效果'
          ? z.record(z.string(), z.string())
          : typeof 值 === 'number'
            ? z.number()
            : z.string().min(1),
      ]),
    ),
  )
  .catchall(z.any());

/** 生成阶段的完整七槽装备: 七个槽位都必须存在（可以是标准空槽对象） */
const 装备七槽Schema = z.object(Object.fromEntries(装备槽顺序.map(槽 => [槽, 装备槽Schema])));

/** 存档回读用的宽松槽形状: 字段缺失按 prefault 兜底, 只用来发现「其他格式问题」 */
const 存档槽Schema = z
  .object(
    Object.fromEntries(
      Object.entries(空槽值).map(([键, 值]) => [
        键,
        键 === '效果'
          ? z.union([z.record(z.string(), z.string()), z.string()]).prefault({})
          : typeof 值 === 'number'
            ? z.coerce.number().prefault(值)
            : z.string().prefault(值),
      ]),
    ),
  )
  .prefault({});

/** 生成阶段的属性自定义加成: 四个 literal 0 —— 装备/职业/天赋/血统的加成只保留在各自来源字段 */
const 零自定义加成Schema = z
  .object({
    STR: z.literal(0).prefault(0),
    AGI: z.literal(0).prefault(0),
    CON: z.literal(0).prefault(0),
    PER: z.literal(0).prefault(0),
  })
  .prefault({});

/**
 * 发给 AI 的**请求侧 schema**（json_schema 约束的真实来源）。
 * 与 `EnemyGenResultSchema`（解析侧, 宽松）分工不同: 请求侧收紧, 让 AI 在生成时就
 * 拿到「自定义加成必须为 0、装备必须七槽完整」的硬约束; 解析前置的
 * `prepareEnemyResponse` 再做一次运行时复核（AI 未必遵守 json_schema）。
 */
export const EnemyGenRequestSchema = z.object({
  敌人: z
    .array(
      敌人Schema.extend({
        属性自定义加成: 零自定义加成Schema,
        装备: 装备七槽Schema,
      }),
    )
    .length(3),
});

/**
 * 归一七槽装备。
 *
 * - 缺省 / 槽为 `undefined` / 文本「无」/ 空对象 → 标准空槽对象
 * - `名称:'无'` 但夹带任何非空数据 → **拒绝**（不静默清空玩家/AI 写下的内容）
 * - 非空槽必须是完整字段对象, 校验失败 → 拒绝并列出问题
 * - 合法槽**原样深拷贝保留**（含 schema 未声明的扩展字段）, 不剥离、不补值
 */
export function normalizeEnemyEquipment(值: unknown, 角色名?: string): Record<string, unknown> {
  let 装备 = 值;
  if (装备 === undefined) 装备 = {};
  if (!是普通对象(装备)) throw 装备错误(角色名, '', '必须是七槽装备对象，不能用文本、null 或数组代替');
  const 结果 = _.cloneDeep(装备) as Record<string, any>;

  for (const 槽 of 装备槽顺序) {
    let 条目 = (装备 as Record<string, any>)[槽];
    if (条目 === undefined || 条目 === '无' || (是普通对象(条目) && Object.keys(条目).length === 0)) {
      结果[槽] = 空装备槽();
      continue;
    }
    if (!是普通对象(条目)) throw 装备错误(角色名, 槽, '必须是完整装备对象；只兼容明确的空槽文本“无”');
    // 补齐缺失字段 —— 镜像主卡 装备槽Schema 的 prefault 行为:
    // AI 经常漏写 数量/强化等级/穿戴门槛 等字段, 严格必填会把大量合法生成拒之门外;
    // 缺的按空槽默认补, 已有值一字不动（类型写错仍会响亮拒绝）
    条目 = { ...空装备槽(), ...条目 };
    if (条目.名称 === '无') {
      for (const [键, 期望] of Object.entries(空槽值)) {
        if (!(键 in 条目)) continue;
        const 实际 = 条目[键];
        const 非法 = 键 === '效果' ? !是普通对象(实际) || Object.keys(实际).length !== 0 : 实际 !== 期望;
        if (非法) {
          throw 装备错误(角色名, 槽, '名称为“无”但仍有非空装备数据，请核对，系统不会清空这些内容');
        }
      }
    }
    const 解析 = 装备槽Schema.safeParse(条目);
    if (!解析.success) {
      const 问题 = 解析.error.issues.map(i => (i.path.join('.') || '装备') + '：' + i.message).join('；');
      throw 装备错误(角色名, 槽, 问题);
    }
    // 拷贝原始对象而不是解析产物: 解析产物会剥离 catchall 之外的键、也可能改写数值
    结果[槽] = _.cloneDeep(条目);
  }
  return 结果;
}

/** 前端计算字段 —— 生成阶段的敌人对象里出现任何一个都直接拒绝 */
const 前端计算字段 = [
  '属性', '属性加成', '实际属性', '属性修正值', '修正值',
  'HP_最大', 'MP_最大', '耐力_最大', '防御', '闪避值', '移动距离', '负重_上限',
  'HP_当前', 'MP_当前', '耐力_当前',
] as const;

/** 四维裸值的两个合法键集来源: 属性基础只允许这四个键 */
const 裸四维键 = ['STR', 'AGI', 'CON', 'PER'] as const;

/** 裸值预算的类型系数（用户规则 §6-1）: 杂兵 0.6 / 精英 0.9 / BOSS 1.2 */
const 裸值类型系数: Record<EnemyKind, number> = { 杂兵: 0.6, 精英: 0.9, BOSS: 1.2 };

/**
 * 裸基础属性写入前校验（生成阶段与批量写入阶段共用）。
 *
 * 用户规则 §6-1: 四维总和 = `30 + 等级 + 类型系数 × 13 × 阶位数²`, 四维必须是**裸值**。
 * 预算的 floor 与 ceil 两端都接受（原规则允许取整）; 超出即说明 AI 把装备/修正值
 * 提前加进了基础值 —— 这里**只拒绝、不猜测扣减**, 原对象保持不动。
 *
 * 阶位无法识别时（拼错/「无」/缺失）而预算本可计算 → 同样拒绝: 默默跳过预算
 * 等于把「AI 随意填数」放行。
 */
export function assertRawAttributes(敌: unknown): void {
  if (!是普通对象(敌)) throw new Error('敌人基础数据必须是对象');
  const 名称 = typeof 敌.名称 === 'string' && 敌.名称 ? 敌.名称 : '未命名敌人';
  const 失败 = (原因: string): never => {
    throw new Error(名称 + ' → 裸基础属性：' + 原因 + '；请重新生成敌人，原结果已保留');
  };

  for (const 键 of 前端计算字段) {
    if (Object.prototype.hasOwnProperty.call(敌, 键)) {
      失败('出现前端计算字段“' + 键 + '”，生成阶段禁止预计算或回填');
    }
  }
  const 基础 = 敌.属性基础;
  if (!是普通对象(基础)) 失败('缺少只含 STR/AGI/CON/PER 的属性基础对象');
  if (Object.keys(基础).some(键 => !(裸四维键 as readonly string[]).includes(键))) {
    失败('属性基础只能包含四个裸值，不能夹带实际值或修正值');
  }
  const 自定义 = 敌.属性自定义加成;
  if (
    自定义 !== undefined &&
    (!是普通对象(自定义) || Object.values(自定义).some(值 => 值 !== 0))
  ) {
    失败('属性自定义加成必须为 0；装备、职业、天赋、血统加成只保留在各自来源字段');
  }

  const 值 = 裸四维键.map(键 => Number(基础[键]));
  const 阶位 = 归一位阶(敌.阶位);
  const 等级 = Number(敌.等级);
  const 系数 = 裸值类型系数[敌.类型 as EnemyKind];
  if (值.every(Number.isFinite) && Number.isFinite(等级) && 系数 !== undefined) {
    if (阶位 === undefined || !Number.isInteger(阶位) || 阶位 < 0 || 阶位 > 4) {
      失败('无法识别阶位，不能确认裸属性预算');
    }
    // 原规则允许 floor/ceil 取整; 绝不把猜出来的装备加成从基础值里扣掉
    const 预算 = 30 + 等级 + 系数 * 13 * (阶位 + 1) ** 2;
    const 总和 = 值.reduce((和, 值) => 和 + 值, 0);
    if (总和 < Math.floor(预算) - 1e-8 || 总和 > Math.ceil(预算) + 1e-8) {
      失败(
        '四维总和 ' + 总和 + ' 超出原规则裸值预算 ' + Math.floor(预算) + '～' + Math.ceil(预算) +
          '，不能把属性加成或修正值加进基础值',
      );
    }
  }
}

/**
 * 敌人生成结果预检: 每个敌人过裸值校验, 装备归一为完整七槽。
 * 返回新对象（不修改入参）, 供随后 `EnemyGenResultSchema.parse` 使用。
 */
export function prepareEnemyResponse(值: unknown): unknown {
  if (!是普通对象(值) || !Array.isArray(值.敌人)) throw new Error('敌人生成结果缺少“敌人”数组');
  const 敌人们 = 值.敌人.map((敌: unknown) => {
    if (!是普通对象(敌)) throw new Error('敌人条目必须是对象');
    assertRawAttributes(敌);
    return { ...敌, 装备: normalizeEnemyEquipment(敌.装备, typeof 敌.名称 === 'string' ? 敌.名称 : undefined) };
  });
  return { ...值, 敌人: 敌人们 };
}

/** 一条待修复的空槽: 存档里存的是文本「无」, 应恢复为完整空槽对象 */
export interface EmptySlotRepair {
  name: string;
  slot: string;
  before: '无';
  after: Record<string, unknown>;
}

/**
 * 扫描存档, 列出所有「装备槽是文本 '无'」的修复计划。
 *
 * 旧版本写入有空槽以字符串 `'无'` 落档, 主卡前端脚本按对象解引用会失败。
 * 只处理明确的 `'无'`; 其他格式问题（对象缺字段、数字……）**不猜修复**,
 * 直接报出位置与原因, 交人工核对。
 */
export function planEmptySlotRepair(快照: unknown): EmptySlotRepair[] {
  const 实体表 = (快照 as any)?.stat_data?.契约者?.副本角色;
  if (实体表 === undefined) return [];
  if (!是普通对象(实体表)) throw new Error('副本角色容器格式异常，未执行修复');
  const 修改: EmptySlotRepair[] = [];
  for (const [名, 实体] of Object.entries(实体表 as Record<string, unknown>)) {
    if (!是普通对象(实体)) throw new Error(名 + '：副本角色不是对象，未执行修复');
    const 装备 = 实体.装备;
    if (装备 === undefined) continue;
    if (!是普通对象(装备)) throw 装备错误(名, '', '装备容器不是对象，需要人工核对');
    for (const 槽 of 装备槽顺序) {
      const 条目 = 装备[槽];
      if (条目 === '无') {
        修改.push({ name: 名, slot: 槽, before: '无', after: 空装备槽() });
        continue;
      }
      // 不归一、不改写任何已存在的合法对象; 只确认没有其他格式问题
      const 合法 = 存档槽Schema.safeParse(条目);
      if (!合法.success) {
        const 问题 = 合法.error.issues.map(i => (i.path.join('.') || '装备') + ' ' + i.message).join('；');
        throw 装备错误(名, 槽, '存在其他格式问题，未执行修复：' + 问题);
      }
    }
  }
  return 修改;
}

/**
 * 应用空槽修复计划（纯函数, 返回新快照）。
 * 每个目标槽写入前复核 `before` 仍是 '无' —— 计划生成后存档被别的操作改过时拒绝,
 * 绝不覆盖未预期的变更。
 */
export function applyEmptySlotRepair(快照: unknown, 修改: readonly EmptySlotRepair[]): unknown {
  const 下一份 = _.cloneDeep(快照) as any;
  for (const 变 of 修改) {
    const 实体 = 下一份?.stat_data?.契约者?.副本角色?.[变.name];
    if (实体?.装备?.[变.slot] !== 变.before) throw new Error('待修复数据已改变，请重新检查');
    实体.装备[变.slot] = _.cloneDeep(变.after);
  }
  return 下一份;
}

/**
 * 拼 `<enemy>…</enemy>` 面板（严格对齐用户规则第七步的格式）。
 *
 * 数值的取值是**整模式二选一**（模式由 `前端已代算` 判定, 全有或全无）:
 * - **已代算** → 整个面板取回读实体里前端脚本算出的值（`属性.实际` /
 *   `衍生属性.HP_最大 / HP_当前 / 防御 / 闪避值`）;
 * - **未代算** → 整个面板退回 `从实体算衍生` 自算（＝改动前的行为）。
 *
 * 已代算模式下, 数值只认真实有限数: 合法的 `0` 与**负数**（重装/极重的装备闪避是负系数,
 * 规则步骤二明说可写负数）照原样打印; `undefined` / `NaN` / 非数字一律印 `—`, **绝不退回自算值**
 * —— 印 `—` 说明前端真出了问题, 需要被看见, 而不是用一个来自另一种口径的数悄悄盖过去
 * （那正是本轮要消灭的「生命取实体、防御取自算」混血 bug）。
 *
 * 回退模式下, 若**阶位不可识别**（`'无'` / `'六阶'` 之类拼错 / 字段缺失）, 自算的
 * `最大HP / 防御 / 闪避值` 等六项是 `undefined` → 印 `—`（`[生命|` 印 `—/—`、
 * `[防御|` 印 `【防御】— | 【闪避】—`）。**这是刻意的**: 阶位不可识别却静默按一阶系数
 * 算, 比不显示更坏。但 `[属性|` 行照常输出 —— 等级/阶位/四维是实打实的值,
 * 阶位**就显示那个可疑的原值**, 让人看得见问题出在哪。
 *
 * @param 名称 角色名 —— 实体本身不存名字, 名字是 `契约者.副本角色` 下的 key
 * @param 实体 写入变量后回读到的实体对象
 * @param 威胁 AI 给的威胁评估（面板专用字段, 按规则不进变量）
 */
export function assembleEnemyPanelFromEntity(名称: string, 实体: 回读实体, 威胁?: string): string {
  const 已代算 = 前端已代算(实体);
  const 衍生 = 从实体算衍生(实体);
  const 头部 = 实体?.头部;
  const 属性 = 实体?.属性;
  const 衍生属性 = 实体?.衍生属性;
  const 类型 = 实体?.类型 ?? '杂兵';
  const 阶位 = 头部?.阶位 ?? '';
  const 等级 = 取数(头部?.等级, 0);
  const 威胁文本 = typeof 威胁 === 'string' && 威胁.trim().length > 0 ? 威胁 : `${阶位} · Lv.${等级}`;
  const L: string[] = [];

  L.push('<enemy>');
  L.push(`[名称|${名称}]`);
  L.push(`[类型|${类型}]`);
  L.push(`[外观|${实体?.外貌 ?? '无'}]`);
  // 前端首次 insert 时会把当前值 = 最大值, 故正常路径下 HP_当前 必然在;
  // 但「战斗后再次生成面板」时两者不等, 必须老实读 HP_当前 —— 缺了就印 `—`,
  // **绝不能拿 HP_最大 顶上**（那会把一个受伤的敌人印成满血, 正是本轮要消灭的"圆上"）
  const 生命 = 已代算
    ? `${印数(衍生属性?.HP_当前)}/${印数(衍生属性?.HP_最大)}`
    : `${印自算(衍生.最大HP)}/${印自算(衍生.最大HP)}`;
  L.push(`[生命|${生命}]`);
  L.push(`[威胁|${威胁文本}]`);
  // 已代算 → 四维取「实际」（含装备/职业/剧情的加成汇总）; 未代算 → 取「基础」。
  // 逐维取数, 不整对象 `??` —— prefault 会把缺失的「实际」补成 {STR:0,...} 这种"看着存在其实是空的"值
  const 四维源 = 已代算 ? 属性?.实际 : 属性?.基础;
  const 维 = (键: string): string => (已代算 ? 印数(四维源?.[键]) : String(取数(四维源?.[键], 0)));
  L.push(`[属性|【等级】Lv.${等级} | 【阶位】${阶位} | STR:${维('STR')} | AGI:${维('AGI')} | CON:${维('CON')} | PER:${维('PER')}]`);
  L.push(`[防御|${已代算 ? `【防御】${印数(衍生属性?.防御)} | 【闪避】${印数(衍生属性?.闪避值)}` : `【防御】${印自算(衍生.防御)} | 【闪避】${印自算(衍生.闪避值)}`}]`);
  L.push(`[底牌|【称号】${名称及效果(头部?.称号?.当前称号)} / 【天赋】${名称及效果(头部?.天赋)} / 【血统】${名称及效果(头部?.血统)}]`);
  // 职业行仅 BOSS 输出（杂兵 / 精英不填职业, 省略整行）
  if (类型 === 'BOSS') L.push(拼职业行(实体?.职业));
  L.push(`[装备|${拼装备行(实体?.装备)}]`);
  L.push(`[技能|${拼技能行(实体?.通用技能)}]`);
  L.push('</enemy>');

  return L.join('\n');
}
