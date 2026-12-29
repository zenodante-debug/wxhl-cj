/** 一键合规随机器：四维属性倾向分配 + 合规特质/专长组合生成 */

import { FEATS, NEGATIVE_TRAITS, POSITIVE_TRAITS } from './traitsData';
import { disabledReason, emptyTraits, pointsSummary, toggleFeat, toggleTrait, type TraitsIds } from './traitsRules';

export type StatArchetype = 'balanced' | 'melee' | 'agility' | 'tank' | 'perception' | 'random';

export interface Attrs {
  str: number;
  agi: number;
  con: number;
  per: number;
}

const WEIGHTS: Record<Exclude<StatArchetype, 'random'>, [number, number, number, number]> = {
  balanced: [1, 1, 1, 1],
  melee: [4.2, 2.2, 2.8, 0.8],
  agility: [1.5, 4.5, 1.5, 2.5],
  tank: [2.5, 1.0, 5.0, 1.5],
  perception: [0.8, 2.0, 1.7, 5.5],
};

/** 随机分配 15 点潜能（基础 5/5/5/5，总潜能消耗恒为 15） */
export function randomAttrs(archetype: StatArchetype = 'random', rng: () => number = Math.random): Attrs {
  const keys: Array<keyof Attrs> = ['str', 'agi', 'con', 'per'];
  const chosen =
    archetype === 'random'
      ? (['balanced', 'melee', 'agility', 'tank', 'perception'] as const)[Math.floor(rng() * 5)]
      : archetype;
  const w = WEIGHTS[chosen];
  const totalW = w[0] + w[1] + w[2] + w[3];
  const attrs: Attrs = { str: 5, agi: 5, con: 5, per: 5 };
  for (let i = 0; i < 15; i++) {
    let r = rng() * totalW;
    let idx = 0;
    for (let j = 0; j < 4; j++) {
      r -= w[j];
      if (r <= 0) {
        idx = j;
        break;
      }
    }
    attrs[keys[idx]] += 1;
  }
  return attrs;
}

function shuffle<T>(arr: readonly T[], rng: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * 生成一套严格满足点数、同链唯一、互斥死锁与专长上限的特质/专长组合。
 * 默认挑选 1~3 个常规负面特质（1~4点），再以点数购买 1~3 个常规正面特质与 0~1 个专长。
 */
export function randomValidTraits(options: { rng?: () => number; includeMythic?: boolean } = {}): TraitsIds {
  const rng = options.rng ?? Math.random;
  let ids = emptyTraits();

  // 1. 先选 1~3 个负面特质筹点
  const negPool = shuffle(
    NEGATIVE_TRAITS.filter(t => t.points <= 4),
    rng,
  );
  const targetNeg = 1 + Math.floor(rng() * 3);
  for (const item of negPool) {
    if (ids.negative.length >= targetNeg) break;
    if (disabledReason(ids, item) === null) {
      ids = toggleTrait(ids, item.id);
    }
  }

  // 2. 60% 概率配 1 个开局专长（80% 一阶 / 20% 二阶）
  if (rng() < 0.6) {
    const wantTier = rng() < 0.8 ? 1 : 2;
    const featPool = shuffle(
      FEATS.filter(f => f.tier === wantTier),
      rng,
    );
    for (const feat of featPool) {
      if (disabledReason(ids, feat) === null) {
        ids = toggleFeat(ids, feat.id);
        break;
      }
    }
  }

  // 3. 用剩余点数选正面特质（默认常规 -1~-6 点，避免每次刷出 -30 神话把点数锁死）
  const posPool = shuffle(
    POSITIVE_TRAITS.filter(t => (options.includeMythic ? true : t.points >= -6)),
    rng,
  );
  const targetPos = 2 + Math.floor(rng() * 3);
  for (const item of posPool) {
    if (ids.positive.length >= targetPos) break;
    if (pointsSummary(ids).remaining <= 0) break;
    if (disabledReason(ids, item) === null) {
      ids = toggleTrait(ids, item.id);
    }
  }

  return ids;
}
