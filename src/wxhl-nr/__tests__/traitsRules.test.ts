import { describe, expect, test } from 'vitest';
import { FEAT_BY_ID, TRAIT_BY_ID } from '../traitsData';
import {
  disabledReason,
  emptyTraits,
  pointsSummary,
  sanitizeTraits,
  toContractTraits,
  toggleFeat,
  toggleTrait,
  traitMatchesQuery,
  type TraitsIds,
} from '../traitsRules';

function ids(partial: Partial<TraitsIds> = {}): TraitsIds {
  return { positive: [], negative: [], feats: [], ...partial };
}

describe('pointsSummary 点数结算', () => {
  test('空选：初始 5 点、折算 UP 封顶 300', () => {
    const s = pointsSummary(emptyTraits());
    expect(s).toMatchObject({ neg: 0, pos: 0, feat: 0, remaining: 5, up: 300, valid: true });
  });

  test('正面耗点、负面赠点、专长耗点相加', () => {
    // p1 虬结肌群 -1；n5 脆弱琉璃骨 +3；f1 一阶专长 2
    const s = pointsSummary(ids({ positive: ['p1'], negative: ['n5'], feats: ['f1'] }));
    expect(s).toMatchObject({ neg: 3, pos: 1, feat: 2, remaining: 5, up: 300, valid: true });
  });

  test('花掉 5 点后剩余 0，折算 0 UP', () => {
    const s = pointsSummary(ids({ positive: ['p3'] })); // 力拔山兮 -5
    expect(s).toMatchObject({ remaining: 0, up: 0, valid: true });
  });
});

describe('同链唯一', () => {
  test('选中链上档位后，同链其他档位被禁用', () => {
    const cur = ids({ positive: ['p1'] });
    expect(disabledReason(cur, TRAIT_BY_ID.p2)).toContain('同链已选');
    expect(disabledReason(cur, TRAIT_BY_ID.p3)).toContain('同链已选');
    // 不同链可正常选
    expect(disabledReason(cur, TRAIT_BY_ID.p4)).toBeNull();
  });

  test('禁用项无法被 toggle 选中，反选已选项可恢复', () => {
    let cur = toggleTrait(emptyTraits(), 'p1');
    const afterBlocked = toggleTrait(cur, 'p2');
    expect(afterBlocked).toEqual(cur); // 同链被禁用，toggle 无效
    cur = toggleTrait(cur, 'p1'); // 反选
    expect(cur.positive).toEqual([]);
  });
});

describe('互斥（对称化）', () => {
  test('p14 魔武共鸣体 与 n23 兵刃生疏 双向互斥', () => {
    const withP14 = ids({ positive: ['p14'] });
    expect(disabledReason(withP14, TRAIT_BY_ID.n23)).toContain('互斥');
    const withN23 = ids({ negative: ['n23'] });
    expect(disabledReason(withN23, TRAIT_BY_ID.p14)).toContain('互斥');
  });

  test('负面链的「X链」互斥会禁掉整条正面链', () => {
    const withN1 = ids({ negative: ['n1'] }); // 肌群萎缩，互斥虬结肌群链
    expect(disabledReason(withN1, TRAIT_BY_ID.p1)).toContain('互斥');
    expect(disabledReason(withN1, TRAIT_BY_ID.p2)).toContain('互斥');
  });
});

describe('预算禁用', () => {
  test('点数不足的正面特质被禁用', () => {
    const cur = ids({ positive: ['p3'] }); // 花光 5 点
    expect(disabledReason(cur, TRAIT_BY_ID.p4)).toBe('点数不足');
  });

  test('负面特质赠点后可继续选正面', () => {
    const cur = ids({ negative: ['n1'] }); // +2，但 n1 互斥 p1/p2，选 p4 无冲突
    expect(disabledReason(cur, TRAIT_BY_ID.p4)).toBeNull();
  });

  test('超格特质 -30 预算不足被禁，凑足负面后可选且与旧版平替互斥', () => {
    expect(disabledReason(emptyTraits(), TRAIT_BY_ID.p265)).toBe('点数不足');
    let funded = emptyTraits();
    for (const id of Object.keys(TRAIT_BY_ID)) {
      const t = TRAIT_BY_ID[id];
      if (t.kind === 'negative' && !TRAIT_BY_ID.p265.exclusive.includes(id) && disabledReason(funded, t) === null) {
        funded = toggleTrait(funded, id);
        if (pointsSummary(funded).remaining >= 30) break;
      }
    }
    expect(pointsSummary(funded).remaining).toBeGreaterThanOrEqual(30);
    expect(disabledReason(funded, TRAIT_BY_ID.p265)).toBeNull();
    const picked = toggleTrait(funded, 'p265');
    expect(picked.positive).toContain('p265');
    expect(disabledReason(picked, TRAIT_BY_ID.p112)).toContain('互斥');
  });
});

describe('专长限购', () => {
  const budget = ids({ negative: ['n1', 'n5'] }); // +5，预算 10

  test('最多 2 个专长', () => {
    const cur = ids({ ...budget, feats: ['f1', 'f2'] });
    expect(disabledReason(cur, FEAT_BY_ID.f3)).toContain('限购');
  });

  test('二阶专长最多 1 个，但不影响一阶', () => {
    const cur = ids({ ...budget, feats: ['x1'] });
    expect(disabledReason(cur, FEAT_BY_ID.x2)).toContain('二阶');
    expect(disabledReason(cur, FEAT_BY_ID.f1)).toBeNull();
  });

  test('已选专长可反选', () => {
    expect(disabledReason(ids({ feats: ['f1'] }), FEAT_BY_ID.f1)).toBeNull();
  });
});

describe('sanitizeTraits 存档清洗', () => {
  test('丢弃未知 id、同链后到者与互斥冲突项，保留先到者', () => {
    const cleaned = sanitizeTraits({ positive: ['p1', 'p2', 'bogus'], negative: ['n1'], feats: ['f1'] });
    expect(cleaned).toEqual({ positive: ['p1'], negative: [], feats: ['f1'] });
  });
});

describe('toContractTraits 契约展开', () => {
  test('输出名称、效果、专长阶位与结算', () => {
    const c = toContractTraits(ids({ positive: ['p1'], negative: ['n5'], feats: ['f1'] }));
    expect(c.positive[0]).toMatchObject({ name: '虬结肌群' });
    expect(c.positive[0].effect).toContain('负重上限');
    expect(c.negative[0].name).toBe('脆弱琉璃骨');
    expect(c.feats[0]).toMatchObject({ name: '基础剑术精通', tier: 1 });
    expect(c.summary.remaining).toBe(5);
  });
});

describe('traitMatchesQuery 搜索过滤', () => {
  test('空查询与纯空白匹配全部', () => {
    expect(traitMatchesQuery(TRAIT_BY_ID.p1, '')).toBe(true);
    expect(traitMatchesQuery(TRAIT_BY_ID.p1, '   ')).toBe(true);
  });

  test('名称与效果都能命中，未命中返回 false', () => {
    const t = TRAIT_BY_ID.p1;
    expect(traitMatchesQuery(t, t.name.slice(0, 2))).toBe(true);
    expect(traitMatchesQuery(t, '负重')).toBe(true);
    expect(traitMatchesQuery(t, '不存在的词')).toBe(false);
  });

  test('英文不区分大小写', () => {
    expect(traitMatchesQuery({ name: 'Sword Master', effect: 'CRIT +5%' }, 'crit')).toBe(true);
    expect(traitMatchesQuery({ name: 'Sword Master', effect: 'CRIT +5%' }, 'sWoRd')).toBe(true);
  });

  test('专长按名称与进阶来源匹配', () => {
    const f = FEAT_BY_ID.x1;
    expect(traitMatchesQuery(f, f.name.slice(0, 2))).toBe(true);
    expect(traitMatchesQuery(f, f.advancesFrom[0].slice(0, 2))).toBe(true);
  });
});
