import { describe, expect, it } from 'vitest';
import { upgradeEquipment, upgradeQuality, matchesUpgradeRecipe } from '../upgrade';
import { 配方Schema } from '../recipes';

const item = {
  名称: '短剑', 类型: '武器', 阶位: '三阶', 品质: '绿色', 强化等级: 5,
  描述: '手工制作的绿色短剑', 效果: { 星火: '附加火焰' }, 负重: 10,
};

describe('普通装备同阶升品', () => {
  it.each([['白色', '绿色'], ['绿色', '蓝色'], ['蓝色', '金色'], ['金色', '紫色']])('%s → %s', (q, next) => {
    expect(upgradeQuality(q)).toBe(next);
    expect(upgradeEquipment({ ...item, 品质: q })).toMatchObject({ 品质: next, 阶位: '三阶', 效果: item.效果, 强化等级: 5 });
  });
  it.each(['紫色', '银色', '黑色', '红色', '灰色', '红封', '无'])('%s 拦截', 品质 => {
    expect(() => upgradeEquipment({ ...item, 品质 })).toThrow();
  });
  it('武器重算骰面、倍率、强化属性与双轨门槛，原物不变', () => {
    expect(upgradeEquipment(item)).toMatchObject({
      伤害骰: '6d10', 倍率: 0.8, 主属性加成: 6, 副属性加成: 2, 穿戴门槛: '主属性≥43，副属性≥26',
    });
    expect(item.品质).toBe('绿色');
    expect(() => upgradeEquipment(item, '巨剑')).toThrow(/不能改变/);
    expect(() => upgradeEquipment({ ...item, 类型: '消耗品' })).toThrow();
  });
  it('中甲按原有分配重算强化收益，不重复加成', () => {
    const armor = { ...item, 类型: '防具', 描述: '锁甲', 装备防御: 24, 装备闪避: 12 };
    expect(upgradeEquipment(armor)).toMatchObject({
      装备防御: 32, 装备闪避: 12, 主属性加成: 4, 副属性加成: 1, 穿戴门槛: '主属性≥43，副属性≥26',
    });
  });
  it('饰品保留已分配主副属性点', () => {
    expect(upgradeEquipment({ ...item, 类型: '饰品', 主属性加成: 5, 副属性加成: 3 }))
      .toMatchObject({ 主属性加成: 6, 副属性加成: 3, 穿戴门槛: '主属性≥43，副属性≥26' });
  });
  it('科技单元只改描述中的上限，保留已装模块，零骰不变', () => {
    const tech = { ...item, 类型: '科技单元', 伤害骰: '0', 描述: '改装容量：4/6，瞄具占用4' };
    expect(upgradeEquipment(tech)).toMatchObject({
      描述: '改装容量：4/8，瞄具占用4', 伤害骰: '0', 倍率: 1, 品质: '蓝色', 穿戴门槛: '主属性≥43，副属性≥26',
    });
    expect(() => upgradeEquipment({ ...tech, 类型: '科技模块' })).toThrow();
  });
  it('不能借其他模板或行业的图纸升蓝', () => {
    const recipe = 配方Schema.parse({
      名称: '蓝剑', 来源: '图纸', 行业: '锻造', 成品类型: '装备', 装备子类: '武器', 品质: '蓝色', 阶位: 3,
      材料: [], 技能要求: { 分类: '高级', 等级: 1 }, 参照模板: '短剑',
    });
    expect(matchesUpgradeRecipe(item, '短剑', recipe)).toBe(true);
    for (const patch of [{ 行业: '工程' }, { 参照模板: '巨剑' }, { 阶位: 2 }, { 品质: '金色' }] as const) {
      expect(matchesUpgradeRecipe(item, '短剑', { ...recipe, ...patch })).toBe(false);
    }
  });
});
