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
import { 解析本场, type 敌人成长锚定 } from './crTable';
import { applyAutoLevelAndDerivedStats } from './statusbar/autoCalc';
import { 位阶档位 } from './statusbar/tier';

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
 * 衍生属性的 15 个「额外加成」字段 —— **只有这 15 个白名单字段允许 AI 写入**（13.1 攻防与等级成长版口径）。
 * HP_最大 / MP_最大 / 耐力_最大 / 防御 / 闪避值 / 移动距离 / 负重_上限 等衍生结果一律不在此列（前端代算）。
 */
const 衍生额外加成Schema = z.object({
  HP额外加成: z.coerce.number().prefault(0),
  MP额外加成: z.coerce.number().prefault(0),
  耐力额外加成: z.coerce.number().prefault(0),
  防御额外加成: z.coerce.number().prefault(0),
  闪避额外加成: z.coerce.number().prefault(0),
  移动距离额外加成: z.coerce.number().prefault(0),
  负重额外加成: z.coerce.number().prefault(0),
  减伤率额外加成: z.coerce.number().prefault(0),
  暴击率额外加成: z.coerce.number().prefault(0),
  暴击倍率额外加成: z.coerce.number().prefault(0),
  行动次数额外加成: z.coerce.number().prefault(0),
  韧性额外加成: z.coerce.number().prefault(0),
  穿甲率额外加成: z.coerce.number().prefault(0),
  重装势能额外加成: z.coerce.number().prefault(0),
  常驻真实防御额外加成: z.coerce.number().prefault(0),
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
 * 衍生属性的 15 个「额外加成」白名单键 —— **从 schema 派生**, 不再手工双写。
 */
export const 衍生额外加成键 = Object.keys(衍生额外加成Schema.shape) as (keyof z.output<typeof 衍生额外加成Schema>)[];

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

// 保留严格的阶位别名校验。超脱沿用状态栏的修正系数 20、五阶机动。
function 敌人档位(rank: string) {
  return 位阶档位(rank) === 5 ? 5 : 归一位阶(rank);
}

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
 *     `闪避值 = 10 + (39−5)×0.35 − 27 = −5.1（未计软上限）`
 *     —— **四信号全 ≤ 0, 但前端确实跑完了**。
 *   前提③ **Σ装备闪避 ≥ 0**。步骤二明文允许重装/极重的 `装备闪避` 写负数（见上面的防闪公式）。
 *
 * 三条前提成立时: 四维都 ≥ 0 且不可能全 0（前提①）, 被 dump 空的维度必然把点数分到别处,
 * 而 CON / STR / PER / AGI 分别由 `HP_最大` / `负重_上限` / `MP_最大` / `闪避值` 兜住。
 * `闪避值` 是最硬的兜底, 但**它并非无条件 > 0**:
 *   AGI ≤ 5 时修正归零，闪避基值为 10。装备负值、负额外加成或超重都可能使闪避 ≤ 0。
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

/** 敌人试算只操作新映射的实体，和实战共用实际属性、七槽负重及位阶机动公式。 */
export function computeDerivedStats(e: GeneratedEnemy): EnemyDerivedStats {
  const tier = 敌人档位(e.阶位);
  const entity = mapEnemyToVariables(e);
  // 先归一全角、繁体等别名。未知阶位只返回不依赖阶位的负重上限。
  if (tier !== undefined) _.set(entity, '头部.阶位', tier === 5 ? '超脱' : (tier + 1) + '阶');
  applyAutoLevelAndDerivedStats({ 契约者: { 副本角色: { 目标: entity } } }, '契约者.副本角色.目标');
  const d = entity.衍生属性 as Record<string, number>;
  const known = tier === undefined ? undefined : d;
  return {
    最大HP: known?.HP_最大,
    最大MP: known?.MP_最大,
    最大耐力: known?.耐力_最大,
    防御: known?.防御,
    闪避值: known?.闪避值,
    移动距离: known?.移动距离,
    负重上限: d.负重_上限,
  };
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
  return `【职业名称】${名称}${稀有度} / 【职业特性】${拼清单(d.职业特性)} / 【职业技能】${拼清单(d.职业技能)}`;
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
            : z.string().prefault(String(值)),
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
export type StatKey = (typeof 裸四维键)[number];

/** 05 等级成长裸值起点（1～100级新生成副本角色）：杂兵7 / 精英15 / BOSS 20 / 隐藏BOSS 20 */
const 成长裸值起点: Record<string, number> = { 杂兵: 7, 精英: 15, BOSS: 20, 隐藏BOSS: 20 };

/** 05 CR 裸值增幅合法档位（%） */
const 合法CR裸值增幅 = [0, 10, 20, 25, 30] as const;

const 构筑配对正则 = /(STR|AGI|CON|PER)\s*[_×xX／/＋+]\s*(STR|AGI|CON|PER)/i;

/** 由等级推导规范阶位名（1~100 对应一阶~五阶；>100 对应超脱） */
export function 等级对应阶位(等级: number): string {
  if (!Number.isFinite(等级) || 等级 <= 0) return '一阶';
  if (等级 > 100) return '超脱';
  return ['一阶', '二阶', '三阶', '四阶', '五阶'][Math.min(4, Math.floor((等级 - 1) / 20))];
}

/** 从构筑文本解析前主后副属性配对（如 STR_CON / AGI×AGI） */
export function 解析构筑配对(构筑: unknown): readonly [StatKey, StatKey] | null {
  const m = String(构筑 ?? '').match(构筑配对正则);
  if (!m) return null;
  return [m[1].toUpperCase() as StatKey, m[2].toUpperCase() as StatKey];
}

/**
 * 05 等级成长裸值公式（1～100 级新生成副本角色）：
 * n = Lv - 1，q = floor(n / 5)，起点：杂兵 7 / 精英 15 / BOSS 20 / 隐藏BOSS 20。
 * 主 = 起点 + n - q + (主 === 副 ? 5 : 0)，副 = 5 + 2q，其余两项各 5 + q；
 * 各项按 CR 裸值增幅 `floor(raw * (100 + 增幅) / 100)` 取整。
 */
export function 计算成长裸值(
  类型: string,
  等级: number,
  构筑: unknown,
  增幅 = 0,
): Record<StatKey, number> | null {
  const start = 成长裸值起点[类型];
  if (start === undefined) return null;
  if (!Number.isInteger(等级) || 等级 < 1 || 等级 > 100) return null;
  const pair = 解析构筑配对(构筑);
  if (!pair) return null;
  const [主, 副] = pair;
  const n = 等级 - 1;
  const q = Math.floor(n / 5);
  const b = Number.isFinite(增幅) ? 增幅 : 0;
  const out = {} as Record<StatKey, number>;
  for (const k of 裸四维键) {
    const raw = 主 === k ? start + n - q + (主 === 副 ? 5 : 0) : 副 === k ? 5 + 2 * q : 5 + q;
    out[k] = Math.floor((raw * (100 + b)) / 100);
  }
  return out;
}

/**
 * 05 世界敌意写入换算：当 `世界敌意.当前` 为有限数时，把当前裸四维记入 `[敌意基值 STR/AGI/CON/PER=...]`
 * 并按 `clamp(w, 0, 100)` 对 `属性.基础` 一次性放大 `floor(base * (100 + w) / 100)`。
 * 已有 `[敌意基值` 标记时不重复叠乘。
 */
export function 应用世界敌意到敌人变量(
  变量: Record<string, any>,
  世界敌意当前: unknown,
): Record<string, any> {
  if (世界敌意当前 === undefined || 世界敌意当前 === null || 世界敌意当前 === '') return 变量;
  const num = Number(世界敌意当前);
  if (!Number.isFinite(num)) return 变量;
  const w = Math.min(100, Math.max(0, num));
  const next = _.cloneDeep(变量);
  const base = next?.属性?.基础;
  if (!是普通对象(base)) return next;
  const 构筑 = String(next.构筑 ?? '');
  if (构筑.includes('[敌意基值')) return next;
  const vals = 裸四维键.map(k => Number(base[k]));
  if (!vals.every(Number.isFinite)) return next;
  const tag = `[敌意基值 STR/AGI/CON/PER=${vals.join('/')}]`;
  next.构筑 = 构筑 && 构筑 !== '无' ? `${构筑} ${tag}` : tag;
  for (const k of 裸四维键) {
    base[k] = Math.floor((Number(base[k]) * (100 + w)) / 100);
  }
  return next;
}

function 校验基础外框(敌: unknown): { 名称: string; 失败: (原因: string) => never; 基础: Record<string, any> } {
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
  return { 名称, 失败, 基础 };
}

/**
 * 裸基础属性写入前校验（生成阶段与批量写入阶段共用，对齐 05 等级成长公式）。
 *
 * - 禁止出现任何前端计算字段、非 4 维属性基础、非 0 属性自定义加成。
 * - 对 1～100 级新生成副本角色：核对阶位合法性、构筑主副属性配对与 05 成长裸值公式
 *   （指定 `增幅` 时按该档精确核对；未指定时核对是否精确命中合法 CR 增幅档位 0/10/20/25/30%）。
 * - 超过 100 级的超脱角色不强制套用 1～100 级成长公式。
 */
export function assertRawAttributes(敌: unknown, 增幅?: number): void {
  const { 失败, 基础 } = 校验基础外框(敌);
  const obj = 敌 as Record<string, any>;
  const 值 = 裸四维键.map(键 => Number(基础[键]));
  const 等级 = Number(obj.等级);
  const 起点 = 成长裸值起点[String(obj.类型 ?? '')];
  if (值.every(Number.isFinite) && Number.isInteger(等级) && 等级 >= 1 && 等级 <= 100 && 起点 !== undefined) {
    const 阶位 = 归一位阶(obj.阶位);
    if (阶位 === undefined || !Number.isInteger(阶位) || 阶位 < 0 || 阶位 > 4) {
      失败('无法识别阶位，不能确认裸属性公式');
    }
    if (!解析构筑配对(obj.构筑)) {
      失败('构筑缺少主副属性配对（如 STR_CON / AGI_AGI），无法按 05 成长公式核对裸值');
    }
    const 候选增幅 = 增幅 !== undefined ? [增幅] : [...合法CR裸值增幅];
    const 匹配 = 候选增幅.some(b => {
      const 期望 = 计算成长裸值(String(obj.类型), 等级, obj.构筑, b);
      return 期望 !== null && 裸四维键.every(k => Number(基础[k]) === 期望[k]);
    });
    if (!匹配) {
      const 基准期望 = 计算成长裸值(String(obj.类型), 等级, obj.构筑, 增幅 ?? 0);
      失败(
        '四维裸值 ' +
          JSON.stringify({ STR: 值[0], AGI: 值[1], CON: 值[2], PER: 值[3] }) +
          ' 与 05 等级成长公式期望 ' +
          JSON.stringify(基准期望) +
          ' 不符，不能把属性加成或修正值加进基础值',
      );
    }
  }
}

/**
 * 敌人生成结果预检（支持传入 `成长定级` 计划）：
 * - 先检查禁写字段 / 属性自定义加成 / 属性基础键集合；
 * - 若传入 `计划`：按系统锁定等级与阶位，并对 1～100 级角色按 05 成长裸值公式确定性锁算 `属性基础`；
 * - 最后过 `assertRawAttributes` 与七槽装备归一，返回新对象（不修改入参）。
 */
export function prepareEnemyResponse(值: unknown, 计划?: 敌人成长锚定): unknown {
  if (!是普通对象(值) || !Array.isArray(值.敌人)) throw new Error('敌人生成结果缺少“敌人”数组');
  const 敌人们 = 值.敌人.map((敌: unknown) => {
    const { 失败 } = 校验基础外框(敌);
    const copy: Record<string, any> = { ...(敌 as Record<string, any>) };
    if (计划 && (copy.类型 === '杂兵' || copy.类型 === '精英' || copy.类型 === 'BOSS')) {
      const lockedLv = 计划[copy.类型 as EnemyKind];
      copy.等级 = lockedLv;
      copy.阶位 = 等级对应阶位(lockedLv);
      if (lockedLv >= 1 && lockedLv <= 100) {
        const calc = 计算成长裸值(copy.类型, lockedLv, copy.构筑, 计划.增幅);
        if (!calc) 失败('构筑缺少主副属性配对（如 STR_CON / AGI_AGI），无法按 05 成长公式锁定裸值');
        copy.属性基础 = calc;
      }
    }
    assertRawAttributes(copy, 计划?.增幅);
    return { ...copy, 装备: normalizeEnemyEquipment(copy.装备, typeof copy.名称 === 'string' ? copy.名称 : undefined) };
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

/** 超时只在隔离副本上代算，保留原角色的装备、职业、额外加成和实际场次。 */
function 试算面板实体(实体: 回读实体, c: any) {
  if (敌人档位(实体?.头部?.阶位) === undefined || !实体?.类型 ||
      !裸四维键.every(k => Number.isFinite(实体.属性?.基础?.[k]))) return;
  const 锁 = 解析本场(c?.当前副本任务?.主线任务?.说明);
  if (!锁 && !c?.赛季信息?.当前副本周期) return;
  const 副本 = _.cloneDeep(实体);
  const 契约者 = { 赛季信息: c.赛季信息, 当前时间: c.当前时间, 当前副本任务: c.当前副本任务, 副本角色: { 目标: 副本 } };
  applyAutoLevelAndDerivedStats({ 契约者 }, '契约者.副本角色.目标');
  return 副本;
}

/** RX[28] 的中括号和竖线是结构分隔符，正文中的同形字符改用全角。 */
function 卡片文本(value: unknown) {
  return String(value ?? '').replace(/[\r\n\u2028\u2029]+/g, ' ').replaceAll('[', '［').replaceAll(']', '］')
    .replaceAll('|', '｜').replace(/<(?=\/?enemy>)/gi, '＜');
}

export function assembleEnemyPanelFromEntity(名称: string, 原实体: 回读实体, 威胁?: string, contractor?: any): string {
  const 结果 = 前端已代算(原实体) ? 原实体 : 试算面板实体(原实体, contractor);
  const 实体 = 结果 ?? 原实体;
  const 头部 = 实体?.头部;
  const 属性 = 结果?.属性?.实际;
  const d = 结果?.衍生属性;
  const 资源 = (名: string) => `${印数(d?.[名 + '_当前'])}/${印数(d?.[名 + '_最大'])}`;
  const 生命 = 结果 ? 资源('HP') : '待刷新';
  const mp = 结果 ? 资源('MP') : '待刷新';
  const 类型 = 实体?.类型 ?? '杂兵';
  const 阶位 = 头部?.阶位 ?? '';
  const 等级 = 取数(头部?.等级, 0);
  const 威胁文本 = typeof 威胁 === 'string' && 威胁.trim().length > 0 ? 威胁 : `${阶位} · Lv.${等级}`;
  const L: string[] = [];

  L.push('<enemy>');
  L.push(`[名称|${卡片文本(名称)}]`);
  L.push(`[类型|${卡片文本(类型)}]`);
  L.push(`[外观|${卡片文本(实体?.外貌 ?? '无')}]`);
  L.push(`[生命|${生命} | MP: ${mp}]`);
  L.push(`[威胁|${卡片文本(威胁文本)}]`);
  L.push(`[属性|【等级】Lv.${等级} | 【阶位】${卡片文本(阶位) || '待刷新'} | STR: ${印数(属性?.STR)} | AGI: ${印数(属性?.AGI)} | CON: ${印数(属性?.CON)} | PER: ${印数(属性?.PER)}]`);
  L.push(`[衍生属性|【HP】${生命} | 【MP】${mp} | 【耐力】${资源('耐力')} | 【防御】${印数(d?.防御)} | 【减伤率】${印数(d?.减伤率)}% | 【闪避】${印数(d?.闪避值)} | 【移动】${印数(d?.移动距离)} | 【负重】${印数(d?.负重_当前)}/${印数(d?.负重_上限)} | 【暴击率】${印数(d?.暴击率)}% | 【暴击倍率】${印数(d?.暴击倍率)} | 【行动次数】${印数(d?.行动次数)} | 【韧性】${印数(d?.韧性)}]`);
  L.push(`[防御|【防御】${印数(d?.防御)} | 【闪避】${印数(d?.闪避值)}]`);
  L.push(`[底牌|【称号】${卡片文本(名称及效果(头部?.称号?.当前称号))} / 【天赋】${卡片文本(名称及效果(头部?.天赋))} / 【血统】${卡片文本(名称及效果(头部?.血统))}]`);
  if (类型.includes('BOSS')) L.push(`[职业|${卡片文本(拼职业行(实体?.职业))}]`);
  L.push(`[装备|${卡片文本(拼装备行(实体?.装备))}]`);
  L.push(`[技能|${卡片文本(拼技能行(实体?.通用技能))}]`);
  L.push('</enemy>');

  return L.join('\n');
}
