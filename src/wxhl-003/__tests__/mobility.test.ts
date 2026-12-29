import { describe, expect, it } from 'vitest';
import { computeDerivedStats, EnemyGenResultSchema } from '../enemyRules';
import { recalcAllEntities } from '../statusbar/autoCalc';

function both(阶位: string, 负重: number, 负重额外加成 = 0) {
  const 基础 = { STR: 10, AGI: 13, CON: 5, PER: 5 };
  const 装备 = { 躯干: { 负重, 主属性: 'AGI', 主属性加成: 3 } };
  const extra = { 移动距离额外加成: 2, 负重额外加成 };
  const p: any = { 头部: { 阶位 }, 属性: { 基础 }, 装备, 衍生属性: { ...extra } };
  recalcAllEntities({ 契约者: p });
  const enemy = EnemyGenResultSchema.shape.敌人.element.parse({
    名称: '守卫', 等级: 1, 类型: '精英', 阶位, 属性基础: 基础, 装备, 衍生额外加成: extra,
  });
  return [p.衍生属性, computeDerivedStats(enemy)];
}

describe('玩家代算与敌人试算', () => {
  it.each([['一阶', 13.85], ['二阶', 18.8], ['三阶', 32], ['四阶', 48.5], ['五阶',70.5], ['超脱',120]] as const)(
    '守方%s按自身位阶算闪避，实际敏捷16', (tier, expected) => {
      for (const d of both(tier, 0)) expect(d.闪避值).toBe(expected);
    },
  );
  it.each([
    ['一阶', 0], ['二阶', 5], ['三阶', 15], ['四阶', 30], ['五阶', 50], ['超脱', 50],
  ] as const)('%s 按实际 AGI 16、位阶机动与额外加成计算', (tier, bonus) => {
    for (const d of both(tier, 0)) expect(d.移动距离).toBe(5 + 3 + bonus + 2);
  });

  it.each([
    [50, 0, 1], [50.01, 0, 0.85], [55, 0, 0.85], [55.01, 0, 0.7], [75, 0, 0.25],
    [220, 150, 0.85], [220.5, 150, 0.7], [6, -45, 0.85],
  ] as const)('重量 %s、上限加成 %s 按上限的 10%% 分档', (kg, extra, factor) => {
    for (const d of both('二阶', kg, extra)) {
      expect(d.移动距离).toBeCloseTo(15 * factor);
      expect(d.闪避值).toBeCloseTo(18.8 * factor);
    }
  });

  it.each([[75.01, 0], [1, -50], [1, -55]])('重量 %s、上限加成 %s，超过 150%% 锁定', (kg, extra) => {
    for (const d of both('二阶', kg, extra)) expect(d).toMatchObject({ 移动距离: 1, 闪避值: 0 });
  });

  it('实际力量和敏捷为 0 时不回退到 5，零上限负重仍锁定', () => {
    const p: any = { 属性: { 基础: { STR: 0, AGI: 0 } }, 装备: { 主武器: { 负重: 1 } } };
    recalcAllEntities({ 契约者: p });
    expect(p.衍生属性).toMatchObject({ 负重_上限: 0, 移动距离: 1, 闪避值: 0 });
    const enemy = EnemyGenResultSchema.shape.敌人.element.parse({
      名称: '守卫', 等级: 1, 类型: '精英', 阶位: '一阶', 装备: p.装备,
      属性基础: { STR: 0, AGI: 0, CON: 5, PER: 5 },
    });
    expect(computeDerivedStats(enemy)).toMatchObject({ 负重上限: 0, 移动距离: 1, 闪避值: 0 });
  });

  it('同场敌人按自己的阶位与实际敏捷移动', () => {
    const 敌: any = { 类型: '精英', 头部: { 阶位: '四阶' }, 属性: { 基础: { AGI: 24 } } };
    recalcAllEntities({ 契约者: { 头部: { 阶位: '一阶' }, 副本角色: { 敌 } } });
    expect(敌.衍生属性.移动距离).toBe(39);
  });
});

describe('灵魂绑定与基础软上限', () => {
  it('描述与效果的原重只影响势能，实际零负重不会超重', () => {
    const p: any = {
      属性: { 基础: { STR: 10, AGI: 5, CON: 5, PER: 5 } },
      装备: {
        躯干: { 负重: 0, 描述: '【灵魂绑定·原重80kg】' },
        主武器: { 负重: 0, 效果: { 绑定: '【灵魂绑定•原重 19.5 KG】' } },
        副武器: { 负重: 0, 效果: { '【灵魂绑定.原重0.5kg】': '已绑定' } },
      },
    };
    recalcAllEntities({ 契约者: p });
    expect(p.衍生属性).toMatchObject({ 负重_当前: 0, 重装势能: 10, 移动距离: 6, 闪避值: 10 });
    p.装备.躯干.负重 = 90;
    recalcAllEntities({ 契约者: p });
    expect(p.衍生属性).toMatchObject({ 负重_当前: 90, 重装势能: 11, 移动距离: 1, 闪避值: 0 });
  });

  it.each([
    ['无', '', [25, 25, 25, 25]],
    ['凌驾规则', '', [31, 32, 33, 34]],
    [{ 力量破限: '生效', 鹰眼: 'PER +2' }, '', [31, 25, 25, 25]],
    [{ 迅捷: 'AGI 无视属性软上限' }, 'STR_CON', [25, 32, 25, 25]],
    ['无', '体质突破软上限', [25, 25, 33, 25]],
    ['感知无视软上限', '', [25, 25, 25, 34]],
    ['STR 与 AGI 破限', '', [31, 32, 33, 34]],
    ['力量之源 全属性破限', '', [31, 32, 33, 34]],
  ] as const)('特质 %j，构筑 %s', (特质, 构筑, expected) => {
    const p: any = {
      头部: { 阶位: '一阶' }, 特殊资源: { 特质 }, 构筑,
      属性: { 基础: { STR: 31, AGI: 32, CON: 33, PER: 34 } },
    };
    recalcAllEntities({ 契约者: p });
    expect(Object.values(p.属性.基础)).toEqual(expected);
    expect(p.属性.实际).toEqual(p.属性.基础);
    expect(recalcAllEntities({ 契约者: p })).toBe(false);
  });
});
