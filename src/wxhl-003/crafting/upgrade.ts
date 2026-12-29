import { 归一位阶 } from '../dice';
import {
  ARMOR_NAME, armorBias, Q_ORDER, TIER_DEF_MULT, WEAPON_TABLE, armorStats, attrBonus, nextQuality, weaponStats,
  wearThreshold, type ArmorSpectrum, type Quality,
} from './equipTables';
import type { 行业, 配方 } from './recipes';

type Item = Record<string, any>;
type Kind = '武器' | '防具' | '饰品' | '科技单元';

export function upgradeQuality(q: string): Quality | null {
  return Q_ORDER.includes(q as Quality) && q !== '紫色' ? nextQuality(q as Quality) : null;
}

export function upgradeKind(item: Item): Kind | null {
  const type = String(item.类型 ?? '');
  if (/模块|材料|图纸|消耗品|道具/.test(type)) return null;
  if (/科技单元|科技整机|科技武器|科技枪械|枪械/.test(type) ||
    (/武器|装备/.test(type) && String(item.伤害骰) === '0')) return '科技单元';
  if (/饰品/.test(type)) return '饰品';
  if (/防具|头部|躯干|手部|下装/.test(type)) return '防具';
  return /武器/.test(type) ? '武器' : null;
}

export function inferTemplate(item: Item): string {
  const kind = upgradeKind(item);
  const mark = String(item.描述 ?? '').match(/【模板[：:]([^】]+)】/)?.[1];
  if (mark && ((kind === '武器' && Object.hasOwn(WEAPON_TABLE, mark)) ||
    (kind === '防具' && Object.hasOwn(ARMOR_NAME, mark)))) return mark;
  const text = [item.参照模板, item.装备基础, item.类型, item.描述, item.名称].filter(Boolean).join(' ');
  if (kind === '武器') {
    const named = Object.keys(WEAPON_TABLE).sort((a,b)=>b.length-a.length).find(k => text.includes(k));
    if (named) return named;
    if (/长剑|战斧/.test(text)) return '长剑战斧';
    if (/匕首|短棍/.test(text)) return '匕首短棍';
    const tier = (归一位阶(item.阶位) ?? -1) + 1;
    if (!tier || !Q_ORDER.includes(item.品质)) return '';
    const matches = Object.keys(WEAPON_TABLE).filter(k => {
      if (k.endsWith('盾牌') !== (item.伤害骰 === '无')) return false;
      const w = weaponStats(k, tier, item.品质);
      return item.伤害骰 === w.伤害骰 && Number(item.倍率) === w.倍率 && Number(item.负重) === w.负重;
    });
    const old = matches.filter(k => !/型/.test(k));
    return old.length===1?old[0]:matches.length===1?matches[0]:'';
  }
  if (kind === '防具') {
    return Object.entries(ARMOR_NAME).sort(([a],[b])=>b.length-a.length).find(([k, name]) => text.includes(k) || text.includes(name))?.[0] ?? '';
  }
  return '';
}

export function upgradeIndustry(kind: Kind, template: string): 行业 {
  if (kind === '科技单元') return '工程';
  if (kind === '防具' && armorBias(template as ArmorSpectrum) < 0) return '裁缝';
  return '锻造';
}

/** 图纸按目标阶品、行业、装备子类及数值模板匹配，科技整机须对应型号。 */
export function matchesUpgradeRecipe(item: Item, template: string, recipe: 配方): boolean {
  const kind = upgradeKind(item);
  if (!kind || !recipe || recipe.成品类型 !== '装备' || recipe.品质 !== upgradeQuality(item.品质) ||
    recipe.阶位 !== (归一位阶(item.阶位) ?? -1) + 1 || recipe.行业 !== upgradeIndustry(kind, template)) return false;
  if (kind === '科技单元') {
    return recipe.装备子类 === '武器' && [recipe.装备基础, recipe.成品名, recipe.名称]
      .some(name => name && (name === item.名称 || name === item.装备基础 || String(item.描述).includes(name)));
  }
  if (recipe.装备子类 !== kind) return false;
  if (kind === '饰品') return !recipe.装备基础 || recipe.装备基础 === '饰品' ||
    [item.名称, item.描述, item.装备基础].some(s => s?.includes(recipe.装备基础));
  return (recipe.参照模板 || recipe.装备基础) === template;
}

const 容量: Record<Quality, number> = { 白色: 3, 绿色: 6, 蓝色: 8, 金色: 12, 紫色: 16 };

function upgradeCapacity(description: string, q: Quality): string {
  const pair = /(容量[：:\s]*(?:已用\s*)?\d+\s*[/／]\s*)\d+/;
  if (pair.test(description)) return description.replace(pair, (_, prefix) => prefix + 容量[q]);
  const limit = /(容量上限[：:\s]*)\d+/;
  if (limit.test(description)) return description.replace(limit, (_, prefix) => prefix + 容量[q]);
  return [description, `改装容量 0/${容量[q]}`].filter(Boolean).join('\n');
}

/** 仅重建基准及已分配强化，保留原名称、词条、强化等级和模块。 */
export function upgradeEquipment(item: Item, template = inferTemplate(item)): Item {
  const kind = upgradeKind(item);
  const q = upgradeQuality(item.品质);
  const tier = (归一位阶(item.阶位) ?? -1) + 1;
  if (!kind || !q || !TIER_DEF_MULT[tier]) throw new Error('仅一至五阶白、绿、蓝、金普通装备或科技整机可同阶升品');
  if ((kind === '武器' && !Object.hasOwn(WEAPON_TABLE, template)) ||
    (kind === '防具' && !Object.hasOwn(ARMOR_NAME, template))) throw new Error('请选择原装备对应的数值模板');
  const known = inferTemplate(item);
  if (known && known !== template) throw new Error('同阶升品不能改变原装备模板');
  const level = Number(item.强化等级 ?? 0);
  if (!Number.isSafeInteger(level) || level < 0) throw new Error('底胚强化等级异常');
  const slot = kind === '防具' ? '躯干' : kind === '饰品' ? '饰品' : '武器';
  const old = attrBonus(slot, tier, item.品质);
  const bonus = attrBonus(slot, tier, q);
  const spectrum = kind === '防具' ? template as ArmorSpectrum : '中装';
  const result: Item = {
    ...item, 品质: q, 穿戴门槛: wearThreshold(spectrum, tier, q),
    主属性加成: bonus.主 + Math.floor(level / 5), 副属性加成: bonus.副,
    描述: String(item.描述 ?? '').replace('手工制作的' + item.品质, '手工制作的' + q),
  };
  if (kind === '武器') {
    const active = String(item.描述 ?? '').match(/【当前[：:]([^】]+)】/)?.[1] ?? template;
    const w = weaponStats(active, tier, q, level);
    if (w.装备防御 != null) {
      result.主属性 = 'CON';
      result.装备防御 = w.装备防御;
      result.装备闪避 = 0;
    }
    result.伤害骰 = w.伤害骰;
    result.倍率 = w.倍率;
  } else if (kind === '防具') {
    const a = armorStats(spectrum, tier, q);
    const previous = armorStats(spectrum, tier, item.品质);
    const k = TIER_DEF_MULT[tier];
    // 双防闪沿用旧面板能识别出的分配，缺失时按偏向补足。
    const def = Math.max(0, Math.round((Number(item.装备防御 ?? previous.装备防御) - previous.装备防御) / k));
    const dodge = Math.max(0, Math.round((Number(item.装备闪避 ?? previous.装备闪避) - previous.装备闪避) / k));
    const defenceLevels = Math.min(level, def + (armorBias(spectrum) < 0 ? 0 : Math.max(0, level - def - dodge)));
    result.装备防御 = a.装备防御 + defenceLevels * k;
    result.装备闪避 = a.装备闪避 + (level - defenceLevels) * k;
  } else if (kind === '饰品') {
    // 未分配点仍随原描述保留，不能借升品再领一次。
    const main = Math.min(level, Math.max(0, Number(item.主属性加成 ?? old.主) - old.主));
    const sub = Math.min(level - main, Math.max(0, Number(item.副属性加成 ?? old.副) - old.副));
    result.主属性加成 = bonus.主 + main;
    result.副属性加成 = bonus.副 + sub;
  } else {
    result.伤害骰 = '0';
    result.倍率 = 1;
    result.描述 = upgradeCapacity(result.描述, q);
  }
  return result;
}
