import { 归一位阶 } from '../dice';

// ================================================================
// 自由市场 · 物品分类与价格校验
// 规则来源：世界书<装备与消耗品系统>（强制生成模板/品质/类型）、
// <品质稀有度规范>（灰色封印）、[mvu_plot]经济系统（恒定物价体系）。
// 与 cloudflare/wxhl-market/worker.js 是同一套规则，改动须两边同步。
// ================================================================

export type MarketKind = 'equip' | 'goods';
export const QUALITY_OPTIONS = ['白色', '绿色', '红封', '蓝色', '金色', '紫色', '银色', '红解', '黑色'] as const;
export type EquipQuality = (typeof QUALITY_OPTIONS)[number];
export type EquipCategory = '武器' | '防具' | '饰品';

export interface MarketItemSnapshot {
  名称: string;
  描述?: string;
  数量?: number;
  品质?: string;
  类型?: string;
  阶位?: string;
  [k: string]: unknown;
}

export interface PriceCheck {
  ok: boolean;
  min: number;
  max: number;
  reason: string;
}

/** UID 377667 一阶基准价 [下限, 上限]。紫、银、红解同档，与 worker.js 同步。 */
export const BASE: Record<EquipCategory, Record<EquipQuality, [number, number]>> = {
  武器: {
    白色: [30, 60],
    绿色: [100, 200],
    红封: [300, 500],
    蓝色: [400, 800],
    金色: [1500, 3000],
    紫色: [6000, 12000],
    银色: [6000, 12000],
    红解: [6000, 12000],
    黑色: [6600, 15600],
  },
  防具: {
    白色: [15, 40],
    绿色: [50, 150],
    红封: [200, 400],
    蓝色: [250, 600],
    金色: [1000, 2000],
    紫色: [4000, 8000],
    银色: [4000, 8000],
    红解: [4000, 8000],
    黑色: [4400, 10400],
  },
  饰品: {
    白色: [20, 40],
    绿色: [60, 150],
    红封: [250, 450],
    蓝色: [300, 700],
    金色: [1200, 2500],
    紫色: [5000, 10000],
    银色: [5000, 10000],
    红解: [5000, 10000],
    黑色: [5500, 13000],
  },
};

/**
 * 允许挂单区间（2026-09-23 用户定稿）：参考价 = 基准价 × 阶位²（系统一）
 *   最低 = 参考价下限 × 50%，最高 = 参考价上限 × 200%
 * 原先按品质的溢价表（蓝×1.0/金×1.5/紫×2.0）作废，统一为上下各放宽。
 */
export const PRICE_FLOOR_RATE = 0.5;
export const PRICE_CEIL_RATE = 2;

/** 道具价格基准（2026-09-23）：与武器同表——道具按所填品质查武器基准，缺品质直接拒绝（要求补全） */
export const GOODS_BASE_CATEGORY: EquipCategory = '武器';

// ———— 品质归一 ————

export interface ParsedQuality {
  quality: EquipQuality;
  /** 灰色封印(原品质) 解包出的原品质；封印只是军衔锁，定价按原品质 */
  gray: boolean;
}

const QUALITY_MAP: Record<string, EquipQuality> = {
  白: '白色', 绿: '绿色', 蓝: '蓝色', 金: '金色', 紫: '紫色', 银: '银色', 黑: '黑色',
  红封: '红封', 红色封印: '红封', 红封印: '红封',
  红解: '红解', 红色解封: '红解', 红解封: '红解', 红色: '红解',
};

/** 灰色封印沿用原品质定价。先拆外层再解析红色的封印状态，兼容「金色职业」等存档标签。 */
export function parseQuality(raw: unknown): ParsedQuality | null {
  if (typeof raw !== 'string') return null;
  const s = raw.replace(/\s+/g, '');
  const gray = s.includes('灰色');
  const original = s.match(/灰色(?:封印)?[(（](.+)[)）]/)?.[1] ?? s;
  const key = original.replace(/[()（）]/g, '').match(/红色?封印|红色?解封|红封|红解|红色|[白绿蓝金紫银黑]/)?.[0];
  return key ? { quality: QUALITY_MAP[key], gray } : null;
}

// ———— 装备信号与分类 ————

const NONE_STRINGS = ['', '无', 'none', 'None'];

function notNone(v: unknown): boolean {
  if (v === undefined || v === null) return false;
  if (typeof v === 'string') return !NONE_STRINGS.includes(v.trim());
  if (typeof v === 'number') return v !== 0;
  return true;
}

/** 装备专属字段信号：强制生成模板里的字段，任一非默认值即视为装备 */
export function hasEquipMarkers(item: MarketItemSnapshot): boolean {
  return (
    notNone(item.穿戴门槛) ||
    item.伤害骰 === 0 || // 科技枪械使用固定面板
    notNone(item.伤害骰) ||
    notNone(item.倍率) ||
    notNone(item.装备防御) ||
    notNone(item.装备闪避) ||
    notNone(item.负重) ||
    notNone(item.主属性) ||
    // 模板必填而道具绝无（JSON 数据里不会出现显式 undefined，语义等同 hasOwn）
    item.强化等级 !== undefined
  );
}

const WEAPON_RE = /武器|兵器|剑|刀|匕|斧|枪|炮|杖|棍|棒|弓|弩|锤|矛|镰|爪|鞭|戟|铳/;
const ACCESSORY_RE = /饰品|戒指|指环|项链|吊坠|坠子|护符|徽章|面具|耳环|手镯|胸针|别针|发饰|眼镜/;
const ARMOR_RE = /防具|头部|躯干|手部|下装|极轻|轻装|中装|重装|极重|甲|铠|衣|袍|盾/;

/**
 * 类型 → 武器/防具/饰品。判定顺序（依据世界书模板）：
 * ① 类型含武器词 ② 有伤害骰（防具模板伤害骰恒为"无"）③ 类型含饰品词
 * ④ 类型含部位/重量/甲衣词 ⑤ 装备防御/闪避信号 ⑥ 兜底饰品（模板三分类的剩余类）
 */
export function parseCategory(item: MarketItemSnapshot): EquipCategory | null {
  const t = String(item.类型 ?? '');
  if (WEAPON_RE.test(t)) return '武器';
  if (item.伤害骰 === 0 || notNone(item.伤害骰)) return '武器';
  if (ACCESSORY_RE.test(t)) return '饰品';
  if (ARMOR_RE.test(t)) return '防具';
  if (notNone(item.装备防御) || notNone(item.装备闪避)) return '防具';
  if (notNone(item.主属性) || notNone(item.主属性加成)) return '饰品';
  return null;
}

export type ItemClass =
  | { kind: 'equip'; quality: EquipQuality; gray: boolean; category: EquipCategory }
  | { kind: 'goods' };

/**
 * 物品分类（装备/道具）。装备 = 品质可定价 + 类型/信号可判分类。
 * 不要求装备字段信号齐全——卖家可能剥离属性字段伪装成道具，只要品质+类型仍在
 * 就按装备定价（防绕价）；两类都不满足才是道具（真实存档里消耗品也带品质
 * 和效果，但其类型不含武器/防具/饰品词、也无任何装备字段信号）。
 */
export function classify(item: MarketItemSnapshot): ItemClass {
  const q = parseQuality(item.品质);
  if (!q) return { kind: 'goods' };
  const category = parseCategory(item);
  if (!category) return { kind: 'goods' };
  return { kind: 'equip', quality: q.quality, gray: q.gray, category };
}

/** 兼容旧接口：是否装备 */
export function isEquip(item: MarketItemSnapshot): boolean {
  return classify(item).kind === 'equip';
}

/** 市场分类筛选：装备按 武器/防具/饰品 细分，其余归「道具」 */
export type MarketCategory = '武器' | '防具' | '饰品' | '道具';

export function categoryOf(item: MarketItemSnapshot): MarketCategory {
  const c = classify(item);
  return c.kind === 'equip' ? c.category : '道具';
}

/** 物品定价阶位下标 0..5：一~五阶 = 0..4，**超脱 = 5**；缺省回退卖家阶位；认不出返回 null */
export function tierIndexOfItem(item: MarketItemSnapshot, sellerTier: string): number | null {
  const s = String(item.阶位 ?? '') || sellerTier;
  if (isTranscendent(s)) return 5;
  const idx = 归一位阶(s);
  return idx === undefined ? null : idx;
}

// ———— 价格 ————

/** 阶位是否「超脱」（第 6 档，五阶之上；用户经济系统口径，位阶修正系数 20） */
export function isTranscendent(tier: unknown): boolean {
  return /超脱/.test(String(tier ?? ''));
}

/** 阶位 → 系数（一阶1、二阶4、三阶9、四阶16、五阶25；**超脱 = 五阶基准价 × 20 = 500**），认不出返回 null */
function tierFactor(tier: string): number | null {
  if (isTranscendent(tier)) return 25 * 20;
  const idx = 归一位阶(tier);
  if (idx === undefined) return null;
  return (idx + 1) ** 2;
}

/** 参考价区间（基准价×阶位²，未含溢价），无法定价返回 null */
export function refRange(品质: EquipQuality, 类型: EquipCategory, 阶位: string): { min: number; max: number } | null {
  const base = BASE[类型]?.[品质];
  const f = tierFactor(阶位);
  if (!base || !f) return null;
  return { min: base[0] * f, max: base[1] * f };
}

/** 物品的定价阶位：优先物品自身阶位，缺省回退卖家阶位 */
function priceTierOf(item: MarketItemSnapshot, sellerTier: string): string {
  return String(item.阶位 ?? '') || sellerTier;
}

export function checkPrice(kind: MarketKind, item: MarketItemSnapshot, sellerTier: string, price: number): PriceCheck {
  const fail = (reason: string, min = 0, max = 0): PriceCheck => ({ ok: false, min, max, reason });
  const 阶位 = priceTierOf(item, sellerTier);
  if (!Number.isFinite(price) || price < 0 || (!isTranscendent(阶位) && price > 10_000_000_000))
    return fail('价格超出允许范围');
  const f = tierFactor(阶位);
  if (!f) return fail('阶位无法识别');

  if (kind === 'goods') {
    const qty = Number(item.数量 ?? 1);
    if (!Number.isInteger(qty) || qty < 1 || qty > 999) return fail('数量须为 1~999 的整数');
    // 道具按所填品质查武器表（银色同武器银色）；缺品质/不可识别 → 要求补全（玩家在上架界面填写）
    const parsed = parseQuality(item.品质);
    if (!parsed)
      return fail('道具需填写品质（白色/绿色/红封/蓝色/金色/紫色/银色/红解/黑色）——请在上架界面补全后再挂单');
    const base = BASE[GOODS_BASE_CATEGORY][parsed.quality];
    const min = Math.floor(base[0] * f * PRICE_FLOOR_RATE);
    // 超脱阶不设价格上限（用户 2026-09-24 定稿）：只守下限
    const max = isTranscendent(阶位) ? Number.MAX_SAFE_INTEGER : Math.floor(base[1] * f * PRICE_CEIL_RATE);
    if (price < min) return fail(`价格过低，${qty}件道具单价不得低于 ${min} UP`, min, max);
    if (price > max) return fail(`价格过高，道具单价不得超过 ${max} UP`, min, max);
    return { ok: true, min, max, reason: '' };
  }

  // equip
  const parsed = parseQuality(item.品质);
  const category = parseCategory(item);
  if (!parsed || !category || !BASE[category]?.[parsed.quality])
    return fail('装备缺少可定价的品质/类型字段');
  if (parsed.quality === '白色') return fail('白色装备没有市场，回廊不收录');
  const ref = refRange(parsed.quality, category, 阶位);
  if (!ref) return fail('阶位无法识别');
  const min = Math.floor(ref.min * PRICE_FLOOR_RATE);
  // 超脱阶不设价格上限（用户 2026-09-24 定稿）：只守下限
  const max = isTranscendent(阶位) ? Number.MAX_SAFE_INTEGER : Math.floor(ref.max * PRICE_CEIL_RATE);
  if (price < min) return fail(`价格过低，不得低于参考价的 50%（${min} UP）`, min, max);
  if (price > max) return fail(`价格过高，不得超过参考价的 200%（${max} UP）`, min, max);
  return { ok: true, min, max, reason: '' };
}
