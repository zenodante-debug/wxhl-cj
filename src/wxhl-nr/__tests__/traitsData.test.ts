import { describe, expect, test } from 'vitest';
import {
  CHAINS,
  FEATS,
  FEAT_GROUPS,
  NEGATIVE_GROUPS,
  NEGATIVE_TRAITS,
  POSITIVE_GROUPS,
  POSITIVE_TRAITS,
  TRAIT_BY_ID,
} from '../traitsData';

describe('traitsData 扩充与校准数据完整性', () => {
  test('总数与分组数符合目标规模', () => {
    expect(POSITIVE_TRAITS).toHaveLength(408);
    expect(NEGATIVE_TRAITS).toHaveLength(136);
    expect(FEATS.filter(f => f.tier === 1)).toHaveLength(64);
    expect(FEATS.filter(f => f.tier === 2)).toHaveLength(64);
    expect(POSITIVE_GROUPS).toHaveLength(19);
    expect(NEGATIVE_GROUPS).toHaveLength(9);
    expect(FEAT_GROUPS).toHaveLength(10);
  });

  test('第十九维度（50 条彩蛋特质）同步与互斥对称就位', () => {
    const pos19 = POSITIVE_TRAITS.filter(t => t.group === '第十九维度_经典彩蛋与整活奇谈');
    const neg19 = NEGATIVE_TRAITS.filter(t => t.group === '第十九维度_负面彩蛋');
    expect(pos19).toHaveLength(46);
    expect(neg19).toHaveLength(4);
    expect(TRAIT_BY_ID.n133).toMatchObject({ name: 'User不溶于水', points: 5 });
    expect(TRAIT_BY_ID.n133.exclusive).toContain('p366');
    expect(TRAIT_BY_ID.p366.exclusive).toContain('n133');
    expect(TRAIT_BY_ID.n136).toMatchObject({ name: '左轮庸医', points: 2 });
    expect(TRAIT_BY_ID.n136.exclusive).toContain('p380');
    expect(TRAIT_BY_ID.p380.exclusive).toContain('n136');
    expect(TRAIT_BY_ID.p367.exclusive).toContain('p377');
    expect(TRAIT_BY_ID.p377.exclusive).toContain('p367');
    expect(TRAIT_BY_ID.p364).toMatchObject({ name: '99%=0%，1%=100%', points: -2 });
  });

  test('id 唯一、点数符号正确、效果非空', () => {
    const all = [...POSITIVE_TRAITS, ...NEGATIVE_TRAITS];
    expect(new Set(all.map(t => t.id)).size).toBe(all.length);
    expect(new Set(POSITIVE_TRAITS.map(t => t.num)).size).toBe(POSITIVE_TRAITS.length);
    expect(new Set(NEGATIVE_TRAITS.map(t => t.num)).size).toBe(NEGATIVE_TRAITS.length);
    for (const t of POSITIVE_TRAITS) {
      expect(t.points, t.name).toBeLessThan(0);
      expect(t.effect.length, t.name).toBeGreaterThan(0);
      expect(t.group, t.name).toBeTruthy();
    }
    for (const t of NEGATIVE_TRAITS) {
      expect(t.points, t.name).toBeGreaterThan(0);
      expect(t.effect.length, t.name).toBeGreaterThan(0);
      expect(t.group, t.name).toBeTruthy();
    }
    expect(new Set(FEATS.map(f => f.id)).size).toBe(FEATS.length);
    expect(new Set(FEATS.map(f => f.name)).size).toBe(FEATS.length);
  });

  test('新增正面与霰弹/近枪/爆破重构条目就位', () => {
    expect(TRAIT_BY_ID.p151.name).toBe('炙热燃炎亲和');
    expect(TRAIT_BY_ID.p151.group.startsWith('第九维度_')).toBe(true);
    expect(TRAIT_BY_ID.p257.name).toBe('投弹抛物线手感');
    expect(TRAIT_BY_ID.p98).toMatchObject({
      name: '爆破艺术专家',
      points: -3,
      group: '第十四维度_霰弹近战枪械与爆炸物生态',
    });
    expect(TRAIT_BY_ID.p98.effect).toContain('22%');
    expect(TRAIT_BY_ID.p251.name).toBe('霰弹稳控手感');
    expect(TRAIT_BY_ID.p252.name).toBe('重霰破盾手');
    expect(TRAIT_BY_ID.p253.short).toBe('钢珠风暴');
    expect(TRAIT_BY_ID.p254.name).toBe('近距快拔');
    expect(TRAIT_BY_ID.p255.name).toBe('贴身枪战专家');
    expect(TRAIT_BY_ID.p256.short).toBe('死斗枪舞');
    expect(TRAIT_BY_ID.p258.name).toBe('爆炎破坏神');
    expect(TRAIT_BY_ID.p264.name).toBe('连锁殉爆艺术');
    expect(TRAIT_BY_ID.p189).toBeUndefined();
    expect(POSITIVE_TRAITS.some(t => t.name.includes('破门CQB'))).toBe(false);
    expect(TRAIT_BY_ID.n121.name).toBe('火药畏爆症');
    expect(TRAIT_BY_ID.n122.name).toBe('粗暴压枪困难');
  });

  test('硬性点名校准与档位上限落实', () => {
    expect(TRAIT_BY_ID.p177.effect).toContain('+26%');
    expect(TRAIT_BY_ID.p193.effect).toContain('+20%');
    expect(TRAIT_BY_ID.p205.effect).toContain('+20%');
    expect(TRAIT_BY_ID.p229.effect).toContain('20%');
    expect(TRAIT_BY_ID.p156.effect).toContain('+18%');
    expect(TRAIT_BY_ID.p161.effect).toContain('+20%');
    expect(TRAIT_BY_ID.p161.effect).toContain('32%');
    expect(TRAIT_BY_ID.p195.effect).toContain('+25%');
    // 负面比同价正面强一档：+2 负面 n84 的神圣易伤 25% 对应正面 -3 条件档
    expect(TRAIT_BY_ID.n84.effect).toContain('25%');
    expect(TRAIT_BY_ID.n5.effect).toContain('-35%');
  });

  test('新旧进阶链与成员正确', () => {
    const byId = (id: string) => CHAINS.find(c => c.id === id);
    expect(byId('c-p-霰弹稳控手感')?.members).toEqual(['p251', 'p252', 'p253']);
    expect(byId('c-p-近距快拔')?.members).toEqual(['p254', 'p255', 'p256']);
    expect(byId('c-p-投弹抛物线手感')?.members).toEqual(['p257', 'p98', 'p258']);
    expect(byId('c-p-炙热燃炎亲和')?.members).toEqual(['p151', 'p152']);
    expect(byId('c-p-元素交响师')?.members).toEqual(['p160', 'p161']);
    expect(TRAIT_BY_ID.p98.chainId).toBe('c-p-投弹抛物线手感');
    expect(TRAIT_BY_ID.p151.chainId).toBe('c-p-炙热燃炎亲和');
  });

  test('新增专长合并与进阶来源解析', () => {
    const t1 = FEATS.filter(f => f.tier === 1);
    const t2 = FEATS.filter(f => f.tier === 2);
    expect(t1.find(f => f.name === '基础能量武器精通')?.group).toBe('远程重火力与科幻枪械');
    expect(t2.find(f => f.name === '战术霰弹进阶')?.advancesFrom).toEqual(['枪械']);
    expect(t2.find(f => f.name === '请神扎纸进阶')?.advancesFrom).toEqual(['民俗道术', '符箓学']);
    expect(t2.find(f => f.name === '轻型机甲驾驭')?.advancesFrom).toEqual(['外骨骼驾驭', '载具驾驶']);
    expect(FEAT_GROUPS).toEqual([
      '近战武器',
      '远程武器',
      '防具与潜入',
      '元素亲和',
      '神术与秘术',
      '生活与制造',
      '远程重火力与科幻枪械',
      '西式奇幻与魔兽体系',
      '科幻机甲与生化',
      '诡秘民俗与东方御兽',
    ]);
  });

  test('新负面数字引用已映射为条目名/链名并展开', () => {
    expect(TRAIT_BY_ID.n81.exclusive).toEqual(expect.arrayContaining(['p160', 'p161']));
    expect(TRAIT_BY_ID.n84.exclusive).toEqual(expect.arrayContaining(['p75', 'p176', 'p179']));
    expect(TRAIT_BY_ID.n101.exclusive).toEqual(
      expect.arrayContaining(['p93', 'p251', 'p252', 'p253', 'p254', 'p255', 'p256']),
    );
    expect(TRAIT_BY_ID.n116.exclusive).toEqual(expect.arrayContaining(['p41', 'p62', 'p83']));
    expect(TRAIT_BY_ID.n121.exclusive).toEqual(expect.arrayContaining(['p260', 'p257', 'p98', 'p258']));
    expect(TRAIT_BY_ID.n122.exclusive).toEqual(expect.arrayContaining(['p251', 'p252', 'p253']));
    expect(TRAIT_BY_ID.n84.exclusiveRaw).not.toEqual(expect.arrayContaining([expect.stringMatching(/^\d/)]));
  });

  test('第十五~十八维度（神话破格 / 暗黑死灵 / 机制核心 / 生产制造与科技改装）条目与互斥就位', () => {
    const mythic = POSITIVE_TRAITS.filter(t => t.group === '第十五维度_神话异数与破格机制');
    const necro = POSITIVE_TRAITS.filter(t => t.group === '第十六维度_暗黑死灵与亡灵秘法');
    const mech = POSITIVE_TRAITS.filter(t => t.group === '第十七维度_机制质变与体系核心');
    const craft = POSITIVE_TRAITS.filter(t => t.group === '第十八维度_生产制造与科技改装');
    expect(mythic).toHaveLength(46);
    expect(mythic.filter(t => t.points === -30)).toHaveLength(13);
    expect(mythic.filter(t => t.points === -20)).toHaveLength(20);
    expect(mythic.filter(t => t.points === -10)).toHaveLength(13);
    expect(craft).toHaveLength(18);
    expect(TRAIT_BY_ID.p334).toMatchObject({ name: '黑科技奇点·机械降神', points: -30 });
    expect(TRAIT_BY_ID.p335).toMatchObject({ name: '神匠造物主·万象神炉', points: -20 });
    expect(TRAIT_BY_ID.p338).toMatchObject({ name: '战地快拆魔手', points: -2 });
    expect(TRAIT_BY_ID.n123).toMatchObject({ name: '炸炉体质·粗劣工匠', points: 3 });
    expect(TRAIT_BY_ID.n124).toMatchObject({ name: '模块过热症', points: 2 });
    expect(TRAIT_BY_ID.n125).toMatchObject({ name: '接口排异·老式架构', points: 2 });
    expect(necro).toHaveLength(15);
    expect(mech).toHaveLength(12);

    // 原著黑闪 -30 与平替黑闪节奏感、反射弧超长互斥
    expect(TRAIT_BY_ID.p265).toMatchObject({ name: '黑闪·天选律动', points: -30 });
    expect(TRAIT_BY_ID.p265.effect).toContain('1d10000=10000');
    expect(TRAIT_BY_ID.p265.effect).toContain('回廊承认的敌人');
    expect(TRAIT_BY_ID.p265.effect).toContain('2.5次方');
    expect(TRAIT_BY_ID.p265.exclusive).toEqual(expect.arrayContaining(['p112', 'n28']));

    // 自在极意 / 镜花水月 / 小宇宙 / 赛亚人 / 孤狼献祭 / 病灶催化
    expect(TRAIT_BY_ID.p266).toMatchObject({ name: '自在极意·身胜手之极', points: -30 });
    expect(TRAIT_BY_ID.p267).toMatchObject({ name: '镜花水月·完全催眠', points: -30 });
    expect(TRAIT_BY_ID.p277).toMatchObject({ name: '超级赛亚人·黄金血统', points: -20 });
    expect(TRAIT_BY_ID.p278).toMatchObject({ name: '小宇宙·第七感奇迹', points: -20 });
    expect(TRAIT_BY_ID.p272.exclusive).toEqual(expect.arrayContaining(['p115', 'n29']));
    expect(TRAIT_BY_ID.p318).toMatchObject({ name: '亡者之书·孤狼献祭', points: -4 });
    expect(TRAIT_BY_ID.p318.exclusive).toEqual(expect.arrayContaining(['p317', 'p293']));
    expect(TRAIT_BY_ID.p322).toMatchObject({ name: '病灶催化·命中即跳', points: -5 });
    expect(TRAIT_BY_ID.p322.effect).toContain('DoT');
  });

  test('好感度全档位正负特质、进阶退化链与体检整改落实', () => {
    const byId = (id: string) => CHAINS.find(c => c.id === id);
    expect(TRAIT_BY_ID.p131).toMatchObject({ name: '倾国神颜_万界魅骨', points: -5 });
    expect(TRAIT_BY_ID.p131.effect).toContain('70');
    expect(byId('c-p-亲和善缘')?.members).toEqual(['p356', 'p357', 'p358', 'p359', 'p131']);
    expect(TRAIT_BY_ID.p356.points).toBe(-1);
    expect(TRAIT_BY_ID.p357.points).toBe(-2);
    expect(TRAIT_BY_ID.p358.points).toBe(-3);
    expect(TRAIT_BY_ID.p359.points).toBe(-4);
    expect(TRAIT_BY_ID.p360.points).toBe(-1);
    expect(TRAIT_BY_ID.p361.points).toBe(-2);
    expect(TRAIT_BY_ID.p362.points).toBe(-3);
    expect(TRAIT_BY_ID.p363.points).toBe(-4);

    const negAff = NEGATIVE_TRAITS.filter(t => t.group === '第八组_人际隔阂、好感诅咒与社交恶缘');
    expect(negAff).toHaveLength(7);
    expect(byId('c-n-生人勿近·面目可憎')?.members).toEqual(['n127', 'n128']);
    expect(TRAIT_BY_ID.p131.exclusive).toEqual(expect.arrayContaining(['n127', 'n128', 'n131', 'n132']));
    expect(TRAIT_BY_ID.n132).toMatchObject({ name: '众叛亲离·万界公敌', points: 5 });

    for (const id of [
      'p17', 'p22', 'p26', 'p38', 'p41', 'p44', 'p47', 'p91', 'p93', 'p95', 'p97', 'p100',
      'p127', 'p129', 'p136', 'p143', 'p191', 'p198', 'p207', 'p219', 'p225', 'p239', 'p240',
      'p254', 'p255', 'p259', 'p309', 'n55', 'n66', 'n79', 'n90', 'n93', 'n98', 'n100', 'n111',
    ]) {
      const eff = TRAIT_BY_ID[id].effect;
      expect(eff, id).not.toMatch(/耐久|攻速|攻击速度|借机|仇恨权重|向GM|GM可|上士解锁悬赏板|状态成功率/);
    }
  });
});
