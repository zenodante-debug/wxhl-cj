import { describe, expect, test } from 'vitest';
import { parseTraitsSource } from '../../../scripts/wxhl-nr/traits-parser.mjs';

/** 迷你夹具：覆盖 id/short/点数符号/链/互斥解析/悬空/专长，不复用真实 txt */
const FIXTURE = `<世界观_id1>
开场捏人特质与专长系统_测试版:
  万界开局专长购买目录:
    一阶基础专长_消耗2点_统一命名:
      近战武器: 基础剑术精通、基础刀术精通
      远程武器: 基础枪械精通
      统一基准效果: 占1个通用技能槽
    二阶进阶专长_消耗5点_限购1个:
      近战武器: 古流剑道真传（剑术进阶）、八极刚猛拳意（格斗进阶）
      神术与秘术: 高阶超魔演算（神圣/法术进阶）
      统一基准效果: 占1个通用技能槽
  正面特质池_共4项_测试:
    第一维度_测试组_4项:
      1_虬结肌群:
        价格: -1
        进阶链: 虬结肌群(-1) → 天生神力(-3)
        互斥: 肌群萎缩链
        效果: 负重上限+25%
      2_天生神力:
        价格: -3
        同链: 虬结肌群进阶
        互斥: 无底气海
        效果: 负重上限+50%
      19_无底气海_永动机:
        价格: -3
        互斥: 魔力绝缘
        效果: 最大耐力+40%
      88_泰坦巨兵握力:
        价格: -4
        适配构筑: STR极道力士
        互斥: 重症肌无力
        效果: 巨兵判定+15%
  负面特质池_共2项_测试:
    第一组_测试组_2项:
      1_肌群萎缩:
        点数: +2
        退化链: 肌群萎缩(+2) → 重症肌无力(+4)
        互斥: 虬结肌群链、泰坦巨兵握力
        效果: 负重上限-25%
      2_重症肌无力:
        点数: +4
        同链: 肌群萎缩退化
        互斥: 无底气海_永动机
        效果: 负重上限-45%
</世界观_id1>`;

const EXPECT = {
  positive: 4,
  negative: 2,
  featsT1: 3,
  featsT2: 3,
  positiveGroups: 1,
  negativeGroups: 1,
  featGroups: 3,
};

describe('parseTraitsSource 基础解析', () => {
  const { data } = parseTraitsSource(FIXTURE, { expect: EXPECT });

  test('按池解析条目并生成 p/n 前缀 id 与 num', () => {
    expect(data.positive.map(t => t.id)).toEqual(['p1', 'p2', 'p19', 'p88']);
    expect(data.negative.map(t => t.id)).toEqual(['n1', 'n2']);
    expect(data.positive[0].num).toBe(1);
    expect(data.negative[1].num).toBe(2);
  });

  test('short 取首个下划线前段，name 保留全名', () => {
    const t = data.positive.find(t => t.id === 'p19')!;
    expect(t.name).toBe('无底气海_永动机');
    expect(t.short).toBe('无底气海');
  });

  test('价格为负、点数为正，priceLabel 保留原文', () => {
    expect(data.positive[0].points).toBe(-1);
    expect(data.positive[0].priceLabel).toBe('-1');
    expect(data.negative[0].points).toBe(2);
    expect(data.negative[0].priceLabel).toBe('+2');
  });

  test('kind 与 group 正确标注', () => {
    expect(data.positive[0].kind).toBe('positive');
    expect(data.positive[0].group).toBe('第一维度_测试组');
    expect(data.negative[0].kind).toBe('negative');
    expect(data.negative[0].group).toBe('第一组_测试组');
  });

  test('适配构筑归一为 fit', () => {
    expect(data.positive.find(t => t.id === 'p88')!.fit).toBe('STR极道力士');
  });
});

describe('parseTraitsSource 链解析', () => {
  const { data } = parseTraitsSource(FIXTURE, { expect: EXPECT });

  test('进阶链/退化链建链并回填全体成员的 chainId', () => {
    const p1 = data.positive.find(t => t.id === 'p1')!;
    const p2 = data.positive.find(t => t.id === 'p2')!;
    expect(p1.chainId).toBeTruthy();
    expect(p2.chainId).toBe(p1.chainId);
    const chain = data.chains.find(c => c.id === p1.chainId)!;
    expect(chain.members).toEqual(['p1', 'p2']);

    const n1 = data.negative.find(t => t.id === 'n1')!;
    const n2 = data.negative.find(t => t.id === 'n2')!;
    expect(n2.chainId).toBe(n1.chainId);
  });
});

describe('parseTraitsSource 互斥解析', () => {
  const { data, unresolved } = parseTraitsSource(FIXTURE, { expect: EXPECT });

  test('「X链」展开为该链全体成员的 id', () => {
    const p1 = data.positive.find(t => t.id === 'p1')!;
    expect(p1.exclusive).toEqual(['n1', 'n2']);
  });

  test('精确名与全名匹配', () => {
    const n1 = data.negative.find(t => t.id === 'n1')!;
    expect(n1.exclusive).toContain('p88'); // 泰坦巨兵握力
    expect(n1.exclusive).toEqual(expect.arrayContaining(['p1', 'p2'])); // 虬结肌群链
    const n2 = data.negative.find(t => t.id === 'n2')!;
    expect(n2.exclusive).toEqual(['p19']); // 无底气海_永动机 全名
  });

  test('前缀/short 匹配（无底气海 → p19）', () => {
    const p2 = data.positive.find(t => t.id === 'p2')!;
    expect(p2.exclusive).toEqual(['p19']);
  });

  test('悬空引用进 unresolved 且不 throw', () => {
    const p19 = data.positive.find(t => t.id === 'p19')!;
    expect(p19.exclusive).toEqual([]);
    expect(unresolved).toEqual(expect.arrayContaining([expect.objectContaining({ trait: 'p19', token: '魔力绝缘' })]));
  });
});

describe('parseTraitsSource 专长解析', () => {
  const { data } = parseTraitsSource(FIXTURE, { expect: EXPECT });

  test('一阶 f 前缀、tier1、cost 2、裸名', () => {
    const t1 = data.feats.filter(f => f.tier === 1);
    expect(t1.map(f => f.id)).toEqual(['f1', 'f2', 'f3']);
    expect(t1[0]).toMatchObject({ name: '基础剑术精通', group: '近战武器', cost: 2 });
  });

  test('二阶 x 前缀、tier2、cost 5，解析（X进阶）', () => {
    const t2 = data.feats.filter(f => f.tier === 2);
    expect(t2.map(f => f.id)).toEqual(['x1', 'x2', 'x3']);
    expect(t2[0]).toMatchObject({ name: '古流剑道真传', cost: 5, advancesFrom: ['剑术'] });
    expect(t2[2].advancesFrom).toEqual(['神圣', '法术']); // 神圣/法术进阶
  });

  test('统一基准效果存入 TIER_NOTES', () => {
    expect(data.tierNotes[1]).toContain('通用技能槽');
    expect(data.tierNotes[2]).toContain('通用技能槽');
  });
});

describe('parseTraitsSource 组数校验', () => {
  test('组内条数与组头声明不符时抛错', () => {
    const bad = FIXTURE.replace('第一维度_测试组_4项:', '第一维度_测试组_9项:');
    expect(() => parseTraitsSource(bad, { expect: EXPECT })).toThrow(/组/);
  });

  test('总数与 expect 不符时抛错', () => {
    expect(() => parseTraitsSource(FIXTURE, { expect: { ...EXPECT, positive: 99 } })).toThrow(/150|positive|总数|正面/);
  });
});

describe('parseTraitsSource 扩展分组头', () => {
  test('第九维度 / 第十四维度 等中文数字组头可解析', () => {
    const src = `<世界观_id2>
  正面特质池_共1项_测试:
    第九维度_西式奇幻_1项:
      151_测试特质:
        价格: -2
        效果: 测试效果
  负面特质池_共1项_测试:
    第七组_诡秘污染_1项:
      105_测试负面:
        点数: +4
        效果: 测试负面效果
</世界观_id2>`;
    const { data } = parseTraitsSource(src, {
      expect: {
        positive: 1,
        negative: 1,
        featsT1: 0,
        featsT2: 0,
        positiveGroups: 1,
        negativeGroups: 1,
        featGroups: 0,
      },
    });
    expect(data.groups.positive).toEqual(['第九维度_西式奇幻']);
    expect(data.groups.negative).toEqual(['第七组_诡秘污染']);
    expect(data.positive[0]).toMatchObject({ id: 'p151', num: 151, points: -2 });
    expect(data.negative[0]).toMatchObject({ id: 'n105', num: 105, points: 4 });
  });
});
