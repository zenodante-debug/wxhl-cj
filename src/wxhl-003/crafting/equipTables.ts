// UID 377745 · 工坊装备基准与 UID 93 制作品质共用五档。
export const Q_ORDER = ['白色', '绿色', '蓝色', '金色', '紫色'] as const;
export type EquipQuality = (typeof Q_ORDER)[number];
export type Quality = EquipQuality;
export type Attr = 'STR' | 'AGI' | 'CON' | 'PER';
// 新图纸共用一张规格表。原有图纸按旧键读取，避免改写存量物品。
export const SIZES = ['微型','轻型','中型','大型','重型','超重型'] as const;
type Size = typeof SIZES[number];
type LegacyArmor = '极轻' | '轻装' | '中装' | '重装' | '极重';
export type ArmorSpectrum = LegacyArmor | `${Size}防具`;
const REF_KG = [2,5,15,35,80,200];
const BASE_COUNT = [1,2,2,3,3,4];
const RATE = [0.6,0.8,1,1.2,1.5,1.8];
const MEDIUM: Record<string, [number,number,number]> = {
  近战:[2,8,15], 魔法:[2,6,8], 弓:[3,6,3], 弩:[3,8,8], 盾牌:[0,0,15],
};
export const weaponTemplates = Object.keys(MEDIUM).flatMap(kind=>SIZES.map(size=>size+kind));
export const armorTemplates = SIZES.map(size=>(size+'防具') as ArmorSpectrum);
export const templateRule = '型号用规格加大类，例如大型近战、中型魔法、重型盾牌、微型弓、轻型弩、超重型防具。规格取微型/轻型/中型/大型/重型/超重型。外形与出力可不同，缺省中型。盾牌主CON不可攻击。';
export const castRule = '技能与装备模板仅供参照，可按原理和代价自创机制，定型后按明文执行。本类兵器技与魔法形态媒介法术取武器段100%，复合跨模板60%，纯精神/诅咒/毒素0%，技能本体不折算。聚魔默认消耗1次要行动，本小回合紧接法术直接伤害+15%进效果乘区，不叠加，可自定变体。';
export function templateIndex(name:string) {
  return SIZES.findIndex(size=>name.startsWith(size));
}
export function isShieldTemplate(name:string) {
  return name.endsWith('盾牌') && weaponTemplates.includes(name);
}
export function actualWeight(w:number|undefined, tier:number, fallback:number) {
  if (w == null) return fallback;
  const kg = w * TIER_WEIGHT_MULT[tier];
  if (!Number.isFinite(w) || w < 0 || !Number.isSafeInteger(Math.round(kg*100))) throw new Error('装备原重或阶位无效');
  return Math.round(kg*100)/100;
}
export function templateMark(name:string, customW?:number) {
  const index = templateIndex(name);
  if(index < 0) return '';
  const kind = name.slice(SIZES[index].length);
  const kg = kind==='防具' ? 4 : MEDIUM[kind]?.[2];
  const w = customW ?? Number((kg * REF_KG[index] / 15).toFixed(6));
  return weaponTemplates.includes(name) || armorTemplates.includes(name as ArmorSpectrum) ? `【模板：${name}】原重W=${w}kg。` : '';
}
export function activeShield(item?:{描述?:unknown;名称?:unknown;类型?:unknown;伤害骰?:unknown;倍率?:unknown}) {
  if(!item)return false;
  const text=String(item.描述 ?? '');
  const mark=text.match(/【当前[：:]([^】]+)】/) ?? text.match(/【模板[：:]([^】]+)】/);
  if(mark)return isShieldTemplate(mark[1]);
  return item.类型==='武器' && item.伤害骰==='无' && Number(item.倍率)===0 &&
    /盾牌|圆盾|鸢盾|重盾|塔盾|盾型|盾$/.test(text.trim()+' '+String(item.名称 ?? ''));
}
export function armorBias(name: ArmorSpectrum) {
  const index=templateIndex(name);
  if(index>=0)return Math.sign(index-2);
  return name==='中装'?0:name==='极轻'||name==='轻装'?-1:1;
}

export const TIER_NAMES = ['一阶', '二阶', '三阶', '四阶', '五阶'] as const;
/** 阶位系数 x²（经济/道具通用） */
export const TIER_COEF = [0, 1, 4, 9, 16, 25] as const;
/** 防具防闪阶位倍率（世界书：1、2、4、7、11） */
export const TIER_DEF_MULT = [0, 1, 2, 4, 7, 11] as const;
export const TIER_WEIGHT_MULT = [0, 1, 1.5, 2, 2.5, 3] as const;

export function nextQuality(q: EquipQuality): EquipQuality {
  return Q_ORDER[Math.min(Q_ORDER.indexOf(q) + 1, Q_ORDER.length - 1)];
}

const DICE_PATH: readonly number[] = [4, 6, 8, 10, 12, 20, 40];
const BOW_PATH = [...DICE_PATH, 50];
function diceIndex(path: readonly number[], face: number, steps: number) {
  const i = path.indexOf(face);
  if (i === -1) throw new Error(`非法骰面 d${face}`);
  return i + steps;
}
export function upgradeDice(face: number, steps: number): number {
  return DICE_PATH[Math.min(diceIndex(DICE_PATH, face, steps), DICE_PATH.length - 1)];
}

// [骰数, 骰面, 倍率, 负重kg]，下标为阶位，0 不用。
type WeaponRow = readonly [number, number, number, number];
const Z: WeaponRow = [0, 0, 0, 0];
function weaponRows(count: number, face: number, rate: number, kg: number): WeaponRow[] {
  return [Z, ...[0, 2, 4, 6, 10].map((extra, i): WeaponRow => [count + extra, face, rate, kg * TIER_WEIGHT_MULT[i + 1]])];
}
const sixGradeRows: Record<string,WeaponRow[]> = {};
for (const [kind,[num,face,kg]] of Object.entries(MEDIUM)) {
  SIZES.forEach((size,i)=>{
    const d=kind==='盾牌'?0:DICE_PATH[DICE_PATH.indexOf(face)+(i<2?-1:i>3?1:0)];
    const count=d?num+BASE_COUNT[i]-2:0;
    const rows=weaponRows(count,d,d?RATE[i]:0,(kg*REF_KG[i])/15);
    sixGradeRows[size+kind]=rows.map(([n,f,m,w]):WeaponRow=>[d?n:0,f,m,Math.round(w*100)/100]);
  });
}
export const WEAPON_TABLE: Record<string, readonly WeaponRow[]> = {
  ...sixGradeRows,
  徒手: weaponRows(1, 4, 0.5, 0),
  匕首短棍: weaponRows(1, 6, 0.6, 2),
  短剑: weaponRows(2, 6, 0.8, 5),
  长剑战斧: weaponRows(2, 8, 1, 15),
  巨剑: weaponRows(3, 10, 1.5, 80),
  弓: weaponRows(3, 6, 1, 3),
  弩: weaponRows(3, 8, 1, 8),
  魔杖: weaponRows(1, 8, 0.75, 2),
  法杖: weaponRows(2, 8, 1, 8),
};

// 火器已转入科技装备系统，不再供新图纸选取。存量图纸保留原模板与原升骰档。
const 旧火器: Record<string, readonly WeaponRow[]> = {
  突击步枪: [Z, [3, 6, 0.5, 4],     [5, 6, 0.5, 5.6],   [7, 6, 0.5, 7.2],   [9, 6, 0.5, 8.8],   [13, 6, 0.5, 12.0]],
  重型狙击: [Z, [4, 8, 0.5, 8],     [6, 8, 0.5, 11.2],  [8, 8, 0.5, 14.4],  [10, 8, 0.5, 17.6], [14, 8, 0.5, 24.0]],
};

export interface WeaponStats {
  装备防御?: number;
  伤害骰: string;
  倍率: number;
  负重: number;
}
export function weaponStats(武器: string, 阶位: number, 品质: EquipQuality, 强化等级 = 0): WeaponStats {
  const legacy = Object.hasOwn(旧火器, 武器);
  const row = (legacy ? 旧火器 : WEAPON_TABLE)[武器]?.[阶位];
  if (!row || 阶位 < 1) throw new Error(`未知武器或阶位：${武器} ${阶位}阶`);
  const [count, face, rate, 负重] = row;
  if(isShieldTemplate(武器)){
    const offset=templateIndex(武器)-2;
    const base=offset>=0?6+6*offset:Math.ceil(6/3**(-offset));
    const q=Q_ORDER.indexOf(品质);
    if(q<0)throw new Error('非法盾牌品质');
    return {伤害骰:'无',倍率:0,负重,装备防御:(base+[0,1,3,5,8][q]+强化等级)*TIER_DEF_MULT[阶位]};
  }
  const path = /[弓弩]$/.test(武器) ? BOW_PATH : DICE_PATH;
  const steps = Q_ORDER.indexOf(品质);
  const index = diceIndex(path, face, legacy ? Math.max(0, steps - 1) : steps);
  const last = path.length - 1;
  const 倍率 = Math.round(rate * 100 + Math.max(0,index-last)*15)/100;
  return { 伤害骰: `${count}d${path[Math.min(index, last)]}`, 倍率, 负重 };
}

const ARMOR_BASE: Record<LegacyArmor, Record<EquipQuality, readonly [number, number]>> = {
  极轻: { 白色: [-1, 3], 绿色: [-1, 4], 蓝色: [-2, 6], 金色: [-3, 9], 紫色: [-4, 12] },
  轻装: { 白色: [1, 2], 绿色: [2, 2], 蓝色: [3, 3], 金色: [5, 4], 紫色: [7, 6] },
  中装: { 白色: [2, 1], 绿色: [3, 1], 蓝色: [5, 1], 金色: [8, 2], 紫色: [11, 3] },
  重装: { 白色: [4, -1], 绿色: [6, -1], 蓝色: [8, -2], 金色: [12, -3], 紫色: [16, -4] },
  极重: { 白色: [5, -2], 绿色: [7, -2], 蓝色: [10, -3], 金色: [15, -4], 紫色: [20, -5] },
};
/** 防具负重基准（设计填补：世界书未给防具基础负重） */
const ARMOR_WEIGHT_BASE: Record<LegacyArmor, number> = { 极轻: 1, 轻装: 2, 中装: 4, 重装: 6, 极重: 9 };

export interface ArmorStats {
  装备防御: number;
  装备闪避: number;
  负重: number;
}
export function armorStats(光谱: ArmorSpectrum, 阶位: number, 品质: EquipQuality): ArmorStats {
  const i = templateIndex(光谱);
  if (i >= 0 && Object.hasOwn(ARMOR_NAME,光谱)) {
    const q=Q_ORDER.indexOf(品质);
    if(q<0 || !TIER_DEF_MULT[阶位])throw new Error('非法防具阶位或品质');
    const delta=(i-2)*[1,1,2,2,3][q];
    const [def,dodge]=ARMOR_BASE.中装[品质];
    return {
      装备防御:(def+delta-(i===0?1:0))*TIER_DEF_MULT[阶位],
      装备闪避:(dodge-delta)*TIER_DEF_MULT[阶位],
      负重:Math.round(400*REF_KG[i]*TIER_WEIGHT_MULT[阶位]/15)/100,
    };
  }
  const base = ARMOR_BASE[光谱 as LegacyArmor][品质];
  const mult = TIER_DEF_MULT[阶位];
  const wmult = TIER_WEIGHT_MULT[阶位];
  if (base === undefined || mult === undefined || wmult === undefined) {
    throw new Error(`未知防具参数：${光谱} ${阶位}阶`);
  }
  return {
    装备防御: base[0] * mult,
    装备闪避: base[1] * mult,
    负重: Math.round(ARMOR_WEIGHT_BASE[光谱 as LegacyArmor] * wmult * 10) / 10,
  };
}

// 主属性加成，按白、绿、蓝、金、紫排列。防具四槽共用躯干基准。
const ATTR_BONUS = {
  武器: [[1, 1, 2, 3, 4], [1, 2, 3, 5, 7], [2, 4, 5, 8, 11], [4, 6, 9, 13, 17], [6, 9, 12, 18, 24]],
  躯干: [[0, 0, 1, 2, 3], [1, 1, 2, 3, 4], [1, 2, 3, 4, 6], [2, 3, 4, 7, 9], [3, 5, 6, 10, 14]],
  饰品: [[0, 0, 1, 1, 2], [1, 1, 2, 3, 4], [1, 2, 3, 5, 7], [2, 3, 5, 8, 11], [3, 5, 7, 11, 15]],
} as const;
export function attrBonus(kind: keyof typeof ATTR_BONUS, 阶位: number, 品质: EquipQuality) {
  const 主 = ATTR_BONUS[kind][阶位 - 1]?.[Q_ORDER.indexOf(品质)];
  if (主 === undefined) throw new Error(`未知加成参数：${kind} ${阶位}阶`);
  return { 主, 副: Math.floor(主 * 0.5) };
}

// 中装按逐阶明表保留副门槛（部分数值高于向下取整值），轻重装修正主门槛后按 60% 重算。
const WEAR_THRESHOLDS = [
  [[5, 5], [9, 6], [13, 8], [16, 10], [18, 11]],
  [[20, 12], [24, 14], [28, 17], [31, 19], [34, 20]],
  [[35, 21], [39, 23], [43, 26], [46, 28], [49, 29]],
  [[50, 30], [54, 32], [58, 35], [61, 37], [64, 38]],
  [[65, 39], [70, 42], [74, 44], [78, 47], [82, 49]],
] as const;
export function wearLimits(光谱: ArmorSpectrum, 阶位: number, 品质: EquipQuality) {
  const [base, secondary] = WEAR_THRESHOLDS[阶位 - 1][Q_ORDER.indexOf(品质)];
  const bias=armorBias(光谱);
  const adjust=bias===0?0:bias<0?-1:2;
  const main = Math.max(5, base + adjust);
  const sub = adjust === 0 ? secondary : Math.max(5, Math.floor(main * 0.6));
  return [main,sub] as const;
}
export function wearThreshold(光谱: ArmorSpectrum, 阶位: number, 品质: EquipQuality): string {
  const [main,sub]=wearLimits(光谱,阶位,品质);
  return `主属性≥${main}，副属性≥${sub}`;
}

/** 防具命名后缀（核心材料名 + 此词 = 成品名） */
export const ARMOR_NAME: Record<ArmorSpectrum, string> = {
  微型防具:'微型护甲',轻型防具:'轻型护甲',中型防具:'中型护甲',大型防具:'大型护甲',重型防具:'重型护甲',超重型防具:'超重型护甲',
  极轻: '薄甲',
  轻装: '轻甲',
  中装: '锁甲',
  重装: '重甲',
  极重: '堡垒甲',
};
