import { describe, expect, it } from 'vitest';
import { randomAttrs, randomValidTraits, type StatArchetype } from '../randomizer';
import { FEAT_BY_ID, FEAT_LIMIT, FEAT_T2_LIMIT, TRAIT_BY_ID } from '../traitsData';
import { pointsSummary } from '../traitsRules';

function seededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

describe('randomizer', () => {
  it('randomAttrs 所有倾向均精确分配 15 点潜能且单项不低于 5', () => {
    const archetypes: StatArchetype[] = ['balanced', 'melee', 'agility', 'tank', 'perception', 'random'];
    for (const [idx, arch] of archetypes.entries()) {
      const attrs = randomAttrs(arch, seededRng(100 + idx));
      expect(attrs.str).toBeGreaterThanOrEqual(5);
      expect(attrs.agi).toBeGreaterThanOrEqual(5);
      expect(attrs.con).toBeGreaterThanOrEqual(5);
      expect(attrs.per).toBeGreaterThanOrEqual(5);
      expect(attrs.str + attrs.agi + attrs.con + attrs.per).toBe(35);
    }
  });

  it('randomValidTraits 多次生成均严格满足点数、专长上限、链唯一与互斥规则', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const ids = randomValidTraits({ rng: seededRng(seed * 7919) });
      const summary = pointsSummary(ids);
      expect(summary.valid).toBe(true);
      expect(summary.remaining).toBeGreaterThanOrEqual(0);
      expect(ids.feats.length).toBeLessThanOrEqual(FEAT_LIMIT);
      const t2Count = ids.feats.filter(id => FEAT_BY_ID[id]?.tier === 2).length;
      expect(t2Count).toBeLessThanOrEqual(FEAT_T2_LIMIT);

      const allTraitIds = [...ids.positive, ...ids.negative];
      const chainSeen = new Set<string>();
      for (const tid of allTraitIds) {
        const t = TRAIT_BY_ID[tid];
        expect(t).toBeDefined();
        if (t.chainId) {
          expect(chainSeen.has(t.chainId)).toBe(false);
          chainSeen.add(t.chainId);
        }
        for (const ex of t.exclusive) {
          expect(allTraitIds.includes(ex)).toBe(false);
        }
      }
    }
  });
});
