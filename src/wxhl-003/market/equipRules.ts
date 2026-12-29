import type { EquipCategory, EquipQuality, MarketItemSnapshot } from './priceTable';

// ================================================================
// 自由市场 · 上架前装备规则校验
// 规则来源：世界书<装备效果强度限制>（效果条目铁律/常驻数值基准/强效果限制/禁止项）
// 与 <装备与消耗品系统>（强制生成模板/主属性加成基准/武器骰面路径）。
// 与 cloudflare/wxhl-market/worker.js 的硬校验同规则，改动须两边同步。
// ================================================================

export interface ValidationResult {
  ok: boolean;
  /** 硬性违规：拒绝上架 */
  errors: string[];
  /** 软性提示：可上架但建议卖家知悉 */
  warnings: string[];
}

/** UID 377745 主属性加成最高值（按 分类×品质×阶位 0..5，含超脱）；
 *  超脱 = 五阶基准 ×1.2 四舍五入；红封同绿，银/红解同紫，黑为紫×1.5向上取整。
 *  导出供 fee.ts 做超模判定（超出该品质当前阶位的最高值 → 往上升一阶，算超模） */
export const BONUS: Record<EquipCategory, Record<EquipQuality, number[]>> = {
  武器: {
    白色: [1, 1, 2, 4, 6, 7],
    绿色: [1, 2, 4, 6, 9, 11],
    红封: [1, 2, 4, 6, 9, 11],
    蓝色: [2, 3, 5, 9, 12, 14],
    金色: [3, 5, 8, 13, 18, 22],
    紫色: [4, 7, 11, 17, 24, 29],
    银色: [4, 7, 11, 17, 24, 29],
    红解: [4, 7, 11, 17, 24, 29],
    黑色: [6, 11, 17, 26, 36, 43],
  },
  // 躯干表（头部|躯干|手部|下装统一使用）
  防具: {
    白色: [0, 1, 1, 2, 3, 4],
    绿色: [0, 1, 2, 3, 5, 6],
    红封: [0, 1, 2, 3, 5, 6],
    蓝色: [1, 2, 3, 4, 6, 7],
    金色: [2, 3, 4, 7, 10, 12],
    紫色: [3, 4, 6, 9, 14, 17],
    银色: [3, 4, 6, 9, 14, 17],
    红解: [3, 4, 6, 9, 14, 17],
    黑色: [5, 6, 9, 14, 21, 25],
  },
  饰品: {
    白色: [0, 1, 1, 2, 3, 4],
    绿色: [0, 1, 2, 3, 5, 6],
    红封: [0, 1, 2, 3, 5, 6],
    蓝色: [1, 2, 3, 5, 7, 8],
    金色: [1, 3, 5, 8, 11, 13],
    紫色: [2, 4, 7, 11, 15, 18],
    银色: [2, 4, 7, 11, 15, 18],
    红解: [2, 4, 7, 11, 15, 18],
    黑色: [3, 6, 11, 17, 23, 28],
  },
};

/** 防具防/闪阶位倍率（位阶修正值系数：1、2、4、7、11）。导出供 fee.ts 超模反查 */
export const ARMOR_MULT = [1, 2, 4, 7, 11];

/** 一阶防/闪绝对值上限（UID 377745 极重防具：紫/银/红解 20，黑 30） */
export function armorMaxT1(quality: EquipQuality | string): number {
  return quality === '黑色' ? 30 : 20;
}

/** UID 104 / UID 377745 破限器解锁后的效果条目总上限：白/绿/红封 2，蓝 3，金 4，紫/银/红解/黑/灰 5 */
export function maxEffectsOf(quality: EquipQuality | string, gray = false): number {
  if (gray) return 5;
  switch (quality) {
    case '紫色':
    case '银色':
    case '红解':
    case '黑色':
      return 5;
    case '金色':
      return 4;
    case '蓝色':
      return 3;
    default:
      return 2;
  }
}

/** 伤害骰合法面（常规 d4→d40；弓弩扩展 d50） */
const DICE_FACES = [4, 6, 8, 10, 12, 20, 40, 50];
const DICE_RE = /^(\d*)d(\d+)$/i;
/** 骰数上限（五阶重型武器含余量到 20） */
const DICE_COUNT_MAX = 20;

/** 强制生成模板的必填字段（名称/品质/类型为分类前置条件，不在此重复检查） */
const TEMPLATE_FIELDS = ['阶位', '穿戴门槛', '强化等级', '伤害骰', '倍率', '主属性', '副属性', '主属性加成', '副属性加成', '装备防御', '装备闪避', '负重', '效果', '描述'] as const;

/** 效果条目数（效果为 record；字符串/缺失视为 0 条） */
function effectCount(item: MarketItemSnapshot): number {
  const e = item.效果;
  if (e && typeof e === 'object' && !Array.isArray(e)) return Object.keys(e).length;
  return 0;
}

/**
 * 装备结构校验（上架前的硬性门槛）。cls 来自 classify()（已确认品质/分类），tierIdx 为定价阶位下标 0..5。
 * 只拦「结构/数据损坏」类问题：效果条目超限、骰面格式非法、缺模板字段（警告）。
 * 数值超基准与强效果（必中/无敌/锁血/即死/无限）自 2026-09-23 起改为「超模收费上架」路径，
 * 由 fee.assessDeterministic + AI 语义判定评估真实阶位，不再在此拒绝。
 */
export function validateEquip(
  item: MarketItemSnapshot,
  cls: { quality: EquipQuality; category: EquipCategory; gray?: boolean },
  tierIdx: number,
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // ———— 效果条目数（初始铁律 2 条；破限器按品质解锁：蓝3 / 金4 / 紫·银·红解·黑·灰5） ————
  const effects = effectCount(item);
  const maxEff = maxEffectsOf(cls.quality, cls.gray);
  const qLabel = cls.gray ? '灰色' : cls.quality;
  if (effects > maxEff) {
    errors.push(`效果条目数 ${effects} 条超出上限（${qLabel}破限总上限 ${maxEff} 条）`);
  } else if (effects > 2) {
    warnings.push(`效果条目 ${effects} 条：若未使用「效果条目破限器」（${qLabel}上限 ${maxEff} 条）或非变身驱动器则超出初始铁律（最多 2 条）`);
  }

  // ———— 伤害骰格式（骰面升级路径 + 骰数上限；科技枪械固定面板允许 '0'） ————
  const dice = String(item.伤害骰 ?? '无').trim();
  if (dice !== '' && dice !== '无' && dice !== '0') {
    const m = dice.match(DICE_RE);
    if (!m) {
      errors.push(`伤害骰「${dice}」格式非法（应为 Nd4/d6/d8/d10/d12/d20/d40/d50 或 0，如 4d20）`);
    } else {
      const face = Number(m[2]);
      if (!DICE_FACES.includes(face)) {
        errors.push(`伤害骰「${dice}」骰面 d${face} 不在合法骰面内（只认 d4/d6/d8/d10/d12/d20/d40/d50）`);
      } else {
        const count = Number(m[1] || 1);
        if (count > DICE_COUNT_MAX) {
          errors.push(`伤害骰「${dice}」骰数 ${count} 超出上限（约 ${DICE_COUNT_MAX}）`);
        }
      }
    }
  }

  // ———— 模板字段完整性（软提示） ————
  const missing = TEMPLATE_FIELDS.filter(f => item[f] === undefined || item[f] === null);
  if (missing.length > 0) {
    warnings.push(`缺少模板字段：${missing.join('、')}（建议补全后再上架）`);
  }

  return { ok: errors.length === 0, errors, warnings };
}
