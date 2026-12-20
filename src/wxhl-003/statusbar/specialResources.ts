/**
 * 特殊资源视图预处理：
 * - 支持「特殊资源.概念吞噬」独立栏平铺展示（拍平嵌套对象/数组形式的字段）
 * - 兼容旧版「特殊资源.天赋.概念吞噬槽」
 * - 自动投影误写进「通用技能」中的概念吞噬条目
 * 无相关数据时原样返回源对象（零开销、不污染普通存档）。
 */

const META = new Set(['类型', '当前', '上限', '单位']);
const NON_ABILITY = new Set(['类型', '当前', '上限', '单位', '规则说明', '说明', '来源', '恢复方式']);
const SKIP_SKILL_FIELDS = new Set([
  '分类',
  '类型',
  '行动类型',
  '关联属性',
  '消耗',
  '冷却',
  '射程',
  '目标',
  '阶位',
  '等级',
  '属性要求',
  '槽位',
  '来源',
  '效果',
  '规格',
]);

function isPlain(v: unknown): v is Record<string, any> {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function stripPrefix(k: unknown): string {
  const s = String(k || '');
  return s.replace(/^(?:【)?概念吞噬(?:】|[\s·・:：\-—_]+)+/, '').trim() || s.trim();
}

function normKey(k: unknown): string {
  return stripPrefix(k)
    .replace(/[\s·・:：\-—_()（）【】\[\]]+/g, '')
    .toLowerCase();
}

function flattenVal(v: unknown): string {
  if (v === null || v === undefined) return '';
  if (typeof v !== 'object') return String(v).trim();
  if (Array.isArray(v)) return v.map(flattenVal).filter(Boolean).join('；');
  return Object.entries(v as Record<string, unknown>)
    .map(([k, val]) => {
      const txt = flattenVal(val);
      return txt ? `【${k}】${txt}` : '';
    })
    .filter(Boolean)
    .join('；');
}

export function prepareSpecialResources(resObj: unknown, genSkills: unknown): Record<string, any> {
  const srcRes: Record<string, any> = isPlain(resObj) ? resObj : {};
  const srcSkills: Record<string, any> = isPlain(genSkills) ? genSkills : {};

  const extra: [string, any][] = [];
  for (const [k, v] of Object.entries(srcSkills)) {
    const byKey = /^(?:【)?概念吞噬(?:】|[\s·・:：\-—_]|$)/.test(k);
    const byMeta =
      isPlain(v) &&
      ['来源', '属性要求', '说明', '备注'].some(f => typeof v[f] === 'string' && v[f].includes('概念吞噬'));
    if (byKey || byMeta) extra.push([k, v]);
  }

  const origGroup = isPlain(srcRes['概念吞噬']) ? srcRes['概念吞噬'] : null;
  const legacySlot =
    !origGroup && isPlain(srcRes['天赋']) && isPlain(srcRes['天赋']['概念吞噬槽'])
      ? srcRes['天赋']['概念吞噬槽']
      : null;

  let needsFlatten = false;
  if (origGroup) {
    for (const [k, v] of Object.entries(origGroup)) {
      if (META.has(k)) continue;
      if (isPlain(v) && Object.values(v).some(sv => isPlain(sv) || Array.isArray(sv))) {
        needsFlatten = true;
        break;
      }
    }
  }

  if (!needsFlatten && extra.length === 0 && !legacySlot) return srcRes;

  const outRes: Record<string, any> = { ...srcRes };
  const group: Record<string, any> = origGroup ? { ...origGroup } : {};

  if (!origGroup && legacySlot) {
    if (Object.prototype.hasOwnProperty.call(legacySlot, '当前')) group['当前'] = legacySlot['当前'];
    if (Object.prototype.hasOwnProperty.call(legacySlot, '上限')) group['上限'] = legacySlot['上限'];
    group['单位'] = legacySlot['单位'] || '槽';
    const rule: Record<string, string> = {};
    if (legacySlot['说明']) rule['说明'] = String(legacySlot['说明']);
    if (legacySlot['来源']) rule['来源'] = String(legacySlot['来源']);
    if (legacySlot['恢复方式']) rule['恢复方式'] = String(legacySlot['恢复方式']);
    if (Object.keys(rule).length > 0) group['规则说明'] = rule;
    if (isPlain(outRes['天赋'])) {
      const cloned = { ...outRes['天赋'] };
      delete cloned['概念吞噬槽'];
      if (Object.keys(cloned).length > 0) outRes['天赋'] = cloned;
      else delete outRes['天赋'];
    }
  }

  const existingNorm = new Set<string>();
  for (const [k, v] of Object.entries(group)) {
    if (META.has(k)) continue;
    if (!NON_ABILITY.has(k)) existingNorm.add(normKey(k));
    if (isPlain(v) && Object.values(v).some(sv => isPlain(sv) || Array.isArray(sv))) {
      const flat: Record<string, string> = {};
      for (const [fk, fv] of Object.entries(v)) {
        const s = flattenVal(fv);
        if (s) flat[fk] = s;
      }
      group[k] = flat;
    }
  }

  for (const [rawKey, val] of extra) {
    const name = stripPrefix(rawKey);
    const nk = normKey(name);
    if (!nk || existingNorm.has(nk)) continue;
    existingNorm.add(nk);

    if (isPlain(val)) {
      const card: Record<string, string> = {};
      const lv =
        val['等级'] !== undefined && val['等级'] !== ''
          ? String(val['等级']).startsWith('Lv')
            ? String(val['等级'])
            : 'Lv.' + val['等级']
          : '';
      const tier = [val['阶位'], val['分类'], val['类型'], lv]
        .filter(x => x !== undefined && x !== null && String(x).trim() !== '' && String(x).trim() !== '无')
        .join(' · ');
      const slotMatch = typeof val['属性要求'] === 'string' ? val['属性要求'].match(/(\d+\s*\/\s*\d+)/) : null;
      if (val['槽位']) {
        card['槽位'] = flattenVal(val['槽位']);
      } else if (slotMatch) {
        card['槽位'] = slotMatch[1].replace(/\s+/g, '') + (tier ? `（${tier}）` : '');
      } else if (tier) {
        card['规格'] = tier;
      }
      if (val['来源'] && String(val['来源']).trim() !== '无') card['来源'] = flattenVal(val['来源']);
      if (val['效果'] !== undefined) card['效果'] = flattenVal(val['效果']);
      for (const [fk, fv] of Object.entries(val)) {
        if (SKIP_SKILL_FIELDS.has(fk)) continue;
        const s = flattenVal(fv);
        if (s && s !== '无' && !card[fk]) card[fk] = s;
      }
      if (Object.keys(card).length > 0) group[name] = card;
    } else if (val !== null && val !== undefined && String(val).trim() !== '') {
      group[name] = { 效果: String(val).trim() };
    }
  }

  const abilityCount = Object.keys(group).filter(k => !NON_ABILITY.has(k)).length;
  if (abilityCount > 0 || Object.keys(group).length > 0) {
    const curNum = Number(group['当前']);
    group['当前'] = Number.isFinite(curNum) ? Math.max(curNum, abilityCount) : abilityCount;
    if (!Object.prototype.hasOwnProperty.call(group, '上限')) group['上限'] = 8;
    if (!group['单位']) group['单位'] = '槽';
    outRes['概念吞噬'] = group;
  }
  return outRes;
}
