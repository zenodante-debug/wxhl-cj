/** 特质/专长购点规则（纯模块，无 Vue import；UI 只做薄壳） */

import {
  BASE_POINTS,
  FEAT_BY_ID,
  FEAT_LIMIT,
  FEAT_T2_LIMIT,
  TRAIT_BY_ID,
  UP_CAP,
  UP_PER_POINT,
  type FeatItem,
  type TraitItem,
} from './traitsData';

export interface TraitsIds {
  positive: string[];
  negative: string[];
  feats: string[];
}

export interface PointsSummary {
  neg: number;
  pos: number;
  feat: number;
  remaining: number;
  up: number;
  valid: boolean;
}

export interface ContractTrait {
  name: string;
  effect: string;
}

export interface ContractFeat {
  name: string;
  tier: 1 | 2;
}

export interface ContractTraits {
  positive: ContractTrait[];
  negative: ContractTrait[];
  feats: ContractFeat[];
  summary: PointsSummary;
}

export function emptyTraits(): TraitsIds {
  return { positive: [], negative: [], feats: [] };
}

export function pointsSummary(ids: TraitsIds): PointsSummary {
  const neg = ids.negative.reduce((sum, id) => sum + (TRAIT_BY_ID[id]?.points ?? 0), 0);
  const pos = ids.positive.reduce((sum, id) => sum + Math.abs(TRAIT_BY_ID[id]?.points ?? 0), 0);
  const feat = ids.feats.reduce((sum, id) => sum + (FEAT_BY_ID[id]?.cost ?? 0), 0);
  const remaining = BASE_POINTS + neg - pos - feat;
  const up = Math.min(Math.max(remaining, 0), UP_CAP / UP_PER_POINT) * UP_PER_POINT;
  return { neg, pos, feat, remaining, up, valid: remaining >= 0 };
}

/** 搜索匹配：名称、效果、专长进阶来源任一包含查询词（不区分大小写；空查询匹配全部） */
export function traitMatchesQuery(
  item: { name: string; effect?: string; advancesFrom?: string[] },
  query: string,
): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const haystack = [item.name, item.effect ?? '', ...(item.advancesFrom ?? [])].join('\n').toLowerCase();
  return haystack.includes(q);
}

function traitDisabledReason(ids: TraitsIds, item: TraitItem): string | null {
  const selected = [...ids.positive, ...ids.negative];
  if (selected.includes(item.id)) return null;

  if (item.chainId) {
    const sameChain = selected
      .map(id => TRAIT_BY_ID[id])
      .find(t => t && t.id !== item.id && t.chainId === item.chainId);
    if (sameChain) return `同链已选「${sameChain.name}」`;
  }

  const conflict = selected
    .map(id => TRAIT_BY_ID[id])
    .find(t => t && t.id !== item.id && (t.exclusive.includes(item.id) || item.exclusive.includes(t.id)));
  if (conflict) return `与「${conflict.name}」互斥`;

  if (pointsSummary(ids).remaining + item.points < 0) return '点数不足';
  return null;
}

function featDisabledReason(ids: TraitsIds, item: FeatItem): string | null {
  if (ids.feats.includes(item.id)) return null;
  if (ids.feats.length >= FEAT_LIMIT) return `开场限购 ${FEAT_LIMIT} 个专长`;
  if (item.tier === 2) {
    const tier2Count = ids.feats.map(id => FEAT_BY_ID[id]).filter(f => f?.tier === 2).length;
    if (tier2Count >= FEAT_T2_LIMIT) return `二阶专长限购 ${FEAT_T2_LIMIT} 个`;
  }
  if (pointsSummary(ids).remaining - item.cost < 0) return '点数不足';
  return null;
}

/** 返回禁用原因；null 表示可选（或已选，允许反选） */
export function disabledReason(ids: TraitsIds, item: TraitItem | FeatItem): string | null {
  return 'kind' in item ? traitDisabledReason(ids, item) : featDisabledReason(ids, item);
}

export function toggleTrait(ids: TraitsIds, id: string): TraitsIds {
  const trait = TRAIT_BY_ID[id];
  if (!trait) return ids;
  const key = trait.kind === 'positive' ? 'positive' : 'negative';
  const current = ids[key];
  if (current.includes(id)) return { ...ids, [key]: current.filter(x => x !== id) };
  if (disabledReason(ids, trait) !== null) return ids;
  return { ...ids, [key]: [...current, id] };
}

export function toggleFeat(ids: TraitsIds, id: string): TraitsIds {
  const feat = FEAT_BY_ID[id];
  if (!feat) return ids;
  if (ids.feats.includes(id)) return { ...ids, feats: ids.feats.filter(x => x !== id) };
  if (disabledReason(ids, feat) !== null) return ids;
  return { ...ids, feats: [...ids.feats, id] };
}

/** 存档清洗：滤未知 id；按 正→负→专 顺序丢弃同链/互斥/超限的后到者 */
export function sanitizeTraits(raw: unknown): TraitsIds {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Partial<TraitsIds>;
  const asIds = (value: unknown): string[] =>
    Array.isArray(value) ? value.filter((x): x is string => typeof x === 'string') : [];
  const out = emptyTraits();
  for (const id of asIds(obj.positive)) {
    const trait = TRAIT_BY_ID[id];
    if (trait && trait.kind === 'positive' && disabledReason(out, trait) === null) out.positive.push(id);
  }
  for (const id of asIds(obj.negative)) {
    const trait = TRAIT_BY_ID[id];
    if (trait && trait.kind === 'negative' && disabledReason(out, trait) === null) out.negative.push(id);
  }
  for (const id of asIds(obj.feats)) {
    const feat = FEAT_BY_ID[id];
    if (feat && disabledReason(out, feat) === null) out.feats.push(id);
  }
  return out;
}

export function toContractTraits(ids: TraitsIds): ContractTraits {
  const traitOf = (id: string): ContractTrait | null => {
    const trait = TRAIT_BY_ID[id];
    return trait ? { name: trait.name, effect: trait.effect } : null;
  };
  return {
    positive: ids.positive.map(traitOf).filter((x): x is ContractTrait => Boolean(x)),
    negative: ids.negative.map(traitOf).filter((x): x is ContractTrait => Boolean(x)),
    feats: ids.feats
      .map(id => FEAT_BY_ID[id])
      .filter((f): f is FeatItem => Boolean(f))
      .map(f => ({ name: f.name, tier: f.tier })),
    summary: pointsSummary(ids),
  };
}
