// ================================================================
// 制作核心：DC 计算 / 五档判定 / 成功档波动 / 材料消耗 / 成品生成（纯函数）
// ================================================================
import type { Bag } from '../market/settle';
import type { MarketItemSnapshot } from '../market/priceTable';
import {
  ARMOR_NAME, actualWeight, templateMark, TIER_COEF, TIER_NAMES, armorStats, attrBonus, Q_ORDER, TIER_DEF_MULT,
  weaponStats, wearThreshold, type ArmorSpectrum, type Attr, type Quality,
} from './equipTables';
import {
  INDUSTRY_ATTR, isBlueprintName, 技能要求表, 道具固定值上限, 需要图纸,
  type MaterialCategory, type 材料档案条目, type 配方,
} from './recipes';
import { checkSkill, type 技能命中 } from './skillMatch';

export type CraftResult = '大失败' | '失败' | '成功' | '精制' | '杰作';

export interface DCBreakdown {
  基础: number;
  修正: { 项: string; 值: number }[];
  最终: number;
}

/** UID 93，列顺序固定为白、绿、蓝、金、紫。 */
const DC_TABLE = [
  [16, 20, 28, 35, 43],
  [64, 80, 112, 140, 172],
  [192, 240, 336, 420, 516],
  [448, 560, 784, 980, 1204],
  [880, 1100, 1540, 1925, 2365],
] as const;

export function computeDC(品质: Quality, 阶位: number, 修正: DCBreakdown['修正'] = [], 玩家阶位 = 阶位): DCBreakdown {
  const 基础 = DC_TABLE[阶位 - 1]?.[Q_ORDER.indexOf(品质)];
  const 系数 = TIER_DEF_MULT[玩家阶位];
  if (!基础 || !系数) throw new Error('无效的制作品质或阶位');
  const sum = 修正.reduce((s, m) => s + m.值, 0);
  return { 基础, 修正, 最终: Math.max(1, 基础 - sum * 系数) };
}

export function judgeRoll(d20: number, 检定值: number, dc: number): CraftResult {
  if (d20 === 1) return '大失败';
  if (d20 === 20) return '杰作';
  if (检定值 < dc) return '失败';
  return 检定值 * 10 < dc * 11 ? '成功' : '精制';
}

export function 制造成绩(d20: number, 基准: number): number {
  // 等价于 ((d20 - 1) / 19 + 0.5) × 基准，先乘后除以免整点边界误判。
  return (2 * d20 + 17) * 基准 / 38;
}

export interface 难度档位 {
  档: '必成' | '靠骰运' | '仅自然20';
  需骰: number;
  成功率: number;
}

/** 基准为 m=1 的成绩。逐骰与实际判定共用计算，计入自然 1 和 20。 */
export function 难度分档(基准: number, dc: number): 难度档位 {
  for (let d = 2; d < 20; d++) {
    if (制造成绩(d, 基准) >= dc) {
      return { 档: d === 2 ? '必成' : '靠骰运', 需骰: d, 成功率: (21 - d) * 5 };
    }
  }
  return { 档: '仅自然20', 需骰: 20, 成功率: 5 };
}

export function 预览检定(
  品质: Quality, 阶位: number, 行业: 配方['行业'], 制作者: CraftInput['制作者'],
  设施: CraftInput['设施'], 缺图纸 = false, 越阶材料 = false, 劣质材料 = false,
) {
  const 修正 = [
    ...(缺图纸 ? [{ 项: '缺图纸', 值: -5 }] : []),
    ...(越阶材料 ? [{ 项: '越阶高材', 值: 2 }] : []),
    ...(劣质材料 ? [{ 项: '劣质材', 值: -3 }] : []),
    ...(设施.修正 ? [{ 项: 设施.标签, 值: 设施.修正 }] : []),
  ];
  const DC = computeDC(品质, 阶位, 修正, 制作者.阶位上限);
  const 属性 = Math.max(...INDUSTRY_ATTR[行业].map(a => 制作者.基础属性[a]));
  const 技能 = Math.min(5, 制作者.技能?.等级 ?? 0);
  const 系数 = TIER_DEF_MULT[制作者.阶位上限];
  const 基准 = (10 + 属性 + 技能) * 系数;
  if (!Number.isFinite(基准)) throw new Error('制作者属性或技能等级异常');
  return { DC, 属性, 技能, 系数, 基准, ...难度分档(基准, DC.最终) };
}

/** 成功档波动：正数在 [round(0.8×基准), 基准] 内取整；非正数原样返回 */
export function fluctuate(基准: number, rand: () => number): number {
  if (基准 <= 0) return 基准;
  return Math.round(基准 * (0.8 + rand() * 0.2));
}

/** 按类别从背包拣材料（排除指定物品与图纸），不足返回 null */
export function autoPick(
  bag: Bag,
  codex: Record<string, 材料档案条目>,
  类别: MaterialCategory,
  需要: number,
  exclude: string[],
): { 物品名: string; 数量: number }[] | null {
  const picks: { 物品名: string; 数量: number }[] = [];
  let left = 需要;
  for (const [name, item] of Object.entries(bag)) {
    if (left <= 0) break;
    if (exclude.includes(name)) continue;
    // 图纸是生产资料、不是材料，绝不能被自动拣选烧掉：类别「任意」会放行任何条目，
    // 且 codexOf 的启发式还会把「图纸·狼王牙刃」按「牙」字归入怪物素材（玩家 4500 UP 买的东西一次无关制作就没了）。
    // 排除放在函数内而非交给调用方：autoPick 是 exported 纯函数，调用方不该承担「记得排除图纸」的义务。
    // 玩家显式指定为核心材料（input.核心材料）不经此路径，不受影响。
    if (isBlueprintName(name)) continue;
    if (类别 !== '任意' && codex[name]?.类别 !== 类别) continue;
    const take = Math.min(Number(item.数量), left);
    if (take > 0) {
      picks.push({ 物品名: name, 数量: take });
      left -= take;
    }
  }
  return left > 0 ? null : picks;
}

export interface CraftInput {
  配方: 配方;
  阶位: number; // 1~5，制作时选定
  // 数值模板（v2.1 起一律由 配方.参照模板 决定；本字段是配方未指定模板时的回落）：
  // 武器 = WEAPON_TABLE 键；防具 = ArmorSpectrum；饰品/道具 = ''
  子类型: string;
  副属性: Attr;
  数量: number; // 批量（≤ 配方.批量上限）
  核心材料: { 物品名: string; 数量: number; 阶位?: number; 品质?: string }[];
  辅料: { 物品名: string; 数量: number }[];
  缺图纸: boolean;
  图纸持有: boolean; // 对应配方已掌握
  越阶材料: boolean;
  劣质材料: boolean;
  设施: { 修正: number; 仅白色: boolean; 标签: string };
  制作者: {
    姓名: string;
    阶位上限: number;
    基础属性: Record<Attr, number>;
    属性修正值: Record<Attr, number>;
    技能?: { 分类: string; 阶位: number; 等级: number };
    职业名: string;
    职业简介?: string;
  };
}

export interface CraftOutcome {
  结果: CraftResult;
  d20: number;
  检定值: number;
  DC: DCBreakdown;
  扣减: { 物品名: string; 数量: number }[];
  新增: (MarketItemSnapshot & { 数量: number })[];
  HP伤害: number;
  摘要: string[];
}

const 职业关键词: Record<配方['行业'], RegExp> = {
  锻造: /锻造|锻冶|铁匠|铸造|铸剑|炼器|炼宝|武器匠/,
  裁缝: /裁缝|裁衣|制衣|制革|织造|缝纫/,
  炼金: /炼金|炼丹|药剂|制药|炼药/,
  工程: /工程|机械|机修|科技|枪匠|枪械师|技师/,
  烹饪: /烹饪|厨|烹调|料理/,
};

export function validateCraft(input: CraftInput, bag: Bag, 核心材料档位?: number): string[] {
  const errs: string[] = [];
  const { 行业, 品质, 成品类型, 来源 } = input.配方;
  const { 技能: sk, 职业名, 职业简介, 阶位上限 } = input.制作者;
  if (!Q_ORDER.includes(品质) || !TIER_DEF_MULT[input.阶位]) return ['制作品质或阶位无效'];
  if (input.阶位 > 阶位上限) errs.push(`成品阶位超过契约者阶位上限（${阶位上限}）`);
  const 命中: 技能命中 | null = sk ? { 技能名: 行业, 技能: sk, 依据: '精确名' } : null;
  errs.push(...checkSkill(命中, 技能要求表[品质], 行业));
  if (!sk) return errs;
  if (!Number.isInteger(sk.等级)) errs.push('生活技能等级无效');
  if (input.阶位 > sk.阶位) errs.push(`生活技能阶位不足（技能${sk.阶位}阶 < 成品${input.阶位}阶）`);
  if (需要图纸(品质) && (!职业名?.trim() || 职业名.trim() === '无' ||
    !职业关键词[行业].test(职业名 + ' ' + (职业简介 ?? '')))) {
    errs.push(`${品质}需对应生活系职业「${行业}」`);
  }
  const 基础耗材 = 来源 === '标准' && 成品类型 === '道具' && !需要图纸(品质);
  if (input.设施.仅白色 && 品质 !== '白色' && !基础耗材) errs.push('野外简陋环境仅可制作白色装备与基础消耗品');
  if (!Number.isInteger(input.数量) || input.数量 < 1 || input.数量 > input.配方.批量上限) {
    errs.push(`批量必须为 1 至 ${input.配方.批量上限} 的整数`);
  }
  const 核心 = input.核心材料.map(m => ({
    阶位: m.阶位 ?? 核心材料档位,
    品质: m.品质 ?? bag[m.物品名]?.品质,
  }));
  if (!核心.length) errs.push('缺少核心材料');
  if (核心.some(m => m.阶位 !== undefined && !(m.阶位 >= input.阶位 && m.阶位 <= 5))) {
    errs.push('核心材料阶位不足，不能以低阶材料制造高阶成品');
  }
  if ((品质 === '金色' || 品质 === '紫色') && !核心.some(m =>
    (m.阶位 ?? 0) >= input.阶位 && (m.品质 === 品质 || (品质 === '金色' && m.品质 === '紫色')))) {
    errs.push(品质 === '紫色' ? '紫色需同阶或更高阶的顶格紫色核心主材' : '金色需同阶或更高阶的金色或紫色高阶核心材料');
  }
  const 合计 = new Map<string, number>();
  for (const m of [...input.核心材料, ...input.辅料]) {
    if (!Number.isSafeInteger(m.数量) || m.数量 <= 0) errs.push('材料数量必须为正整数');
    合计.set(m.物品名, (合计.get(m.物品名) ?? 0) + m.数量);
  }
  for (const [名, 量] of 合计) {
    const have = Number(bag[名]?.数量 ?? 0);
    if (!Number.isFinite(have) || have < 量) errs.push(`「${名}」数量不足：现有 ${have}，需要 ${量}`);
  }
  return errs;
}

function 缺图纸降档(input: CraftInput): boolean {
  return 需要图纸(input.配方.品质) && (!input.图纸持有 || input.缺图纸);
}

export function 成品品质(input: CraftInput): Quality {
  const q = input.配方.品质;
  return 缺图纸降档(input) ? Q_ORDER[Q_ORDER.indexOf(q) - 1] : q;
}

/** 装备成品生成 */
function buildEquip(input: CraftInput, 结果: CraftResult, rand: () => number): MarketItemSnapshot & { 数量: number } {
  // 自然 20 取满值并署名，不能绕开品质门槛或抵消缺图纸降档。
  const q = 成品品质(input);
  const full = 结果 === '精制' || 结果 === '杰作';
  const roll = (b: number) => (full ? b : fluctuate(b, rand));
  const tier = input.阶位;
  // 多核心材料：命名与描述里把各核心材料串起来（单核心时与 v1 逐字相同）
  const core = input.核心材料.map(m => m.物品名).join('、');
  const 主属性 = INDUSTRY_ATTR[input.配方.行业][0];
  const 署名 = 结果 === '杰作' ? `\n署名：由${input.制作者.姓名}亲手制造，永久刻印。` : '';
  // 数值一律取 配方.参照模板（v2.1）；配方.装备基础 已改为自由文本种类名，只参与显示/命名，**绝不查表**：
  // 「浮游炮」这类 AI 自创种类名若被当键查表要么抛错要么静默取错数值。模板/标准/旧图纸该字段为空 → 回落制作时选的子类型。
  const 基础 = input.配方.参照模板 || input.子类型;
  // 图纸特效落装：特效名 → 描述
  const 效果 = Object.fromEntries((input.配方.效果 ?? []).map(e => [e.描述, e.描述]));
  const W = input.配方.原重;
  const 风味 = input.配方.描述 ? ` ${input.配方.描述}` : '';

  // 饰品（v2.1 新分支）：只加主/副属性，无伤害骰、无防闪、不负重
  if (input.配方.装备子类 === '饰品') {
    const 词 = input.配方.装备基础 || '饰品'; // 自由文本种类名即命名用词（如「指环」）
    const 名称 = input.配方.成品名 || `${core}${词}`;
    const b = attrBonus('饰品', tier, q);
    return {
      名称, 类型: '饰品', 品质: q, 阶位: TIER_NAMES[tier - 1],
      穿戴门槛: wearThreshold('中装', tier, q), 强化等级: 0, 伤害骰: '无', 倍率: 0,
      主属性, 副属性: input.副属性, 主属性加成: roll(b.主), 副属性加成: roll(b.副),
      装备防御: 0, 装备闪避: 0, 负重: actualWeight(W,tier,0), 效果,
      描述: `${W == null ? '' : `原重W=${W}kg。`}手工制作的${q}${词}，以${core}为核心材料打造。${风味}${署名}`, 数量: 1,
    };
  }

  // 武器类型词（用于回落命名）；防具同理用光谱词。
  // 命名词一律在数值查询**之后**才算：非法输入若先撞 ARMOR_NAME[基础] 只会得到一条
  // 「Cannot read properties of undefined」，与武器分支 weaponStats 的可读报错不对称。
  if (input.配方.装备子类 === '武器') {
    const w = weaponStats(基础, tier, q);
    const b = attrBonus('武器', tier, q);
    return {
      名称: input.配方.成品名 || `${core}${基础}`, 类型: '武器', 品质: q, 阶位: TIER_NAMES[tier - 1],
      穿戴门槛: wearThreshold('中装', tier, q), 强化等级: 0, 伤害骰: w.伤害骰, 倍率: w.倍率,
      主属性: w.装备防御 != null ? 'CON' : 基础.endsWith('魔法') ? 'PER' : /[弓弩]$/.test(基础) ? 'AGI' : 主属性,
      副属性: /[弓弩]$/.test(基础) ? 'PER' : input.副属性, 主属性加成: roll(b.主), 副属性加成: roll(b.副),
      装备防御: w.装备防御 ?? 0, 装备闪避: 0, 负重: actualWeight(W,tier,w.负重), 效果,
      描述: `${templateMark(基础,W)}手工制作的${q}${基础}，以${core}为核心材料打造。${风味}${署名}`, 数量: 1,
    };
  }
  // 防具
  const 光谱 = 基础 as ArmorSpectrum;
  const 光谱词 = ARMOR_NAME[光谱];
  // 与武器分支对称的可读报错：armorStats 内部先取 ARMOR_BASE[光谱][品质]，非法光谱在那里只会抛 TypeError
  if (!光谱词) throw new Error(`未知防具光谱：${光谱}（合法值：${Object.keys(ARMOR_NAME).join('/')}）`);
  const a = armorStats(光谱, tier, q);
  const b = attrBonus('躯干', tier, q);
  return {
    名称: input.配方.成品名 || `${core}${光谱词}`, 类型: '防具', 品质: q, 阶位: TIER_NAMES[tier - 1],
    穿戴门槛: wearThreshold(光谱, tier, q), 强化等级: 0, 伤害骰: '无', 倍率: 0,
    主属性, 副属性: input.副属性, 主属性加成: roll(b.主), 副属性加成: roll(b.副),
    装备防御: roll(a.装备防御), 装备闪避: roll(a.装备闪避), 负重: actualWeight(W,tier,a.负重), 效果,
    描述: `${templateMark(光谱,W)}手工制作的${q}${光谱词}，以${core}为核心材料打造。${风味}${署名}`, 数量: 1,
  };
}

/** 道具成品生成（恢复量=固定值×阶位+属性修正×阶位系数；固定值/倍率均为设计填补）。
 *  v2.1：数值与效果一律取配方自带的结构化字段（道具类型/道具固定值/关联属性/效果），
 *  不再按成品名查内置标准道具配方——AI 自创道具与内置标准道具由此走同一条路径。 */
function buildGoods(input: CraftInput, 结果: CraftResult, rand: () => number): MarketItemSnapshot & { 数量: number } {
  const tier = input.阶位;
  const q = 成品品质(input);
  const 类别 = input.配方.道具类型;
  const 基准 = Math.min(道具固定值上限[q], Math.max(0, input.配方.道具固定值));
  const 关联属性 = input.配方.关联属性;
  const 署名 = 结果 === '杰作' ? `\n署名：由${input.制作者.姓名}亲手调制，永久刻印。` : '';
  // 图纸自带的风味文案（AI 定制）落到成品描述；模板/标准配方为空串
  const 风味 = input.配方.描述 ? ` ${input.配方.描述}` : '';
  // 图纸特效落装（与装备同一口径）：特效名 → 描述。AI 自创道具的效果就靠这一格带出来
  const 效果 = Object.fromEntries((input.配方.效果 ?? []).map(e => [e.描述, e.描述]));
  let 效果描述 = '';
  if (类别 === '恢复HP' || 类别 === '恢复MP') {
    const full = 结果 === '精制' || 结果 === '杰作';
    const 固定 = (full ? 基准 : fluctuate(基准, rand)) * (结果 === '杰作' ? 1.5 : 1);
    const 恢复量 = Math.round(固定 * tier + input.制作者.属性修正值[关联属性] * TIER_COEF[tier]);
    效果描述 = `${类别} ${恢复量}点。`;
  } else if (类别 === '爆炸物') {
    // 世界书伤害口径：伤害 = 基础随机骰 +（制作者对应属性修正 × 道具阶位系数），**骰数由品质决定**
    // 一阶白2d6、绿4d6、蓝金紫6d6。
    // 配方.道具固定值 是**附加**固定伤害、不是骰数的替代——写成独立的加法项，0（标准配方恒为 0）时与 v1 逐字一致。
    const 品质骰: Record<Quality, number> = { 白色: 2, 绿色: 4, 蓝色: 6, 金色: 6, 紫色: 6 };
    const 骰数 = 品质骰[q] * tier;
    const 附加 = 基准 > 0 ? `+${基准}` : '';
    const 加值 = input.制作者.属性修正值[关联属性] * TIER_COEF[tier];
    效果描述 = `爆炸伤害 ${骰数}d6${附加}+${加值}。`;
  } else {
    效果描述 = `${类别}用品。`;
  }
  // 名称：配方.成品名（图纸指定）优先；为空回落配方名——内置标准道具是「按配方名认货」的
  //（世界书物价表商品名），若改用「核心材料名+类型词」会一次性改掉全部标准道具的名字
  const 名称 = input.配方.成品名 || input.配方.名称;
  return {
    名称, 类型: '道具', 品质: q, 阶位: TIER_NAMES[tier - 1],
    自制: true, 毒性值: tier, 效果,
    描述: `${效果描述}（自制品：同类连用效果减半，含毒性需医疗中心净化）${风味}${署名}`,
    数量: input.数量,
  };
}

export function executeCraft(input: CraftInput, d20: number, rand: () => number): CraftOutcome {
  return resolveCraft(input, d20, 结果 =>
    input.配方.成品类型 === '装备' ? buildEquip(input, 结果, rand) : buildGoods(input, 结果, rand),
  );
}

/** 升品把成品写回原槽位，故可省略入包构建器。 */
export function resolveCraft(
  input: CraftInput, d20: number, build?: (结果: CraftResult) => CraftOutcome['新增'][number],
): CraftOutcome {
  const { DC, 属性, 技能, 系数, 基准 } = 预览检定(
    input.配方.品质, input.阶位, input.配方.行业, input.制作者, input.设施,
    缺图纸降档(input), input.越阶材料, input.劣质材料,
  );
  const 检定值 = 制造成绩(d20, 基准);
  const 结果 = judgeRoll(d20, 检定值, DC.最终);
  const 全部投入 = [...input.核心材料, ...input.辅料].map(({ 物品名, 数量 }) => ({ 物品名, 数量 }));
  let 扣减: CraftOutcome['扣减'];
  let 新增: CraftOutcome['新增'] = [];
  let HP伤害 = 0;

  if (结果 === '大失败') {
    扣减 = 全部投入;
    HP伤害 = input.阶位 * 10;
  } else if (结果 === '失败') {
    // 世界书原文「每种核心材料损毁 50%」：多核心时逐件各损一半（向上取整，与 v1 单核心口径一致），辅料保留
    扣减 = input.核心材料.map(m => ({ 物品名: m.物品名, 数量: Math.ceil(m.数量 / 2) }));
    新增 = [{ 名称: '白色废料', 品质: '白色', 类型: '材料', 描述: '制作失败留下的残渣，毫无价值。', 数量: input.数量 }];
  } else {
    扣减 = 全部投入;
    if (build) 新增 = [build(结果)];
  }

  return {
    结果, d20, 检定值, DC, 扣减, 新增, HP伤害,
    摘要: [
      `d20=${d20}，m≈${制造成绩(d20, 1).toFixed(3)} × (10 + 裸属性${属性} + 技能${技能}) × ${系数} ≈ ${检定值.toFixed(2)}，DC ${DC.最终}`,
      ...(缺图纸降档(input) ? [`缺图纸，基础修正 -5，成品降至${成品品质(input)}`] : []),
      `结果：${结果}`,
    ],
  };
}
