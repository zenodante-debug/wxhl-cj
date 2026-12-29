import { describe, expect, it } from 'vitest';
import { buildAmmo, matchesAmmoRecipe, prepareAmmo, type AmmoDesign } from '../ammo';

const design: AmmoDesign = {
  名称: '月痕', 阶位: 1, 品质: '蓝色', 口径弹型: '9mm 标记弹', 适配枪械: '夜莺',
  效果描述: '命中+40%，伤害提高99%，AGI+12', 触发条件: '击中时', 消耗: '发射扣1发', 限制: '每回合1次', 核心材料: '寒铁',
};

describe('特种弹药自由铭刻', () => {
  it('钳制结果写回效果及描述，原表单不变', () => {
    const prepared = prepareAmmo(design);
    expect(prepared.clamped).toHaveLength(3);
    const ammo = buildAmmo(prepared, '杰作', '匠人');
    expect(ammo.效果.铭刻).toContain('命中+12%，伤害提高26%，AGI+2');
    for (const s of ['9mm 标记弹', '夜莺', '击中时', '发射扣1发', '每回合1次', '科技枪械 100% 继承暴击与穿甲', '匠人']) {
      expect(ammo.描述).toContain(s);
    }
    expect(ammo.描述).not.toContain('99%');
    expect(design.效果描述).toContain('99%');
  });
  it.each(['名称', '口径弹型', '适配枪械', '效果描述', '触发条件', '消耗', '限制', '核心材料'])('拒绝空白 %s', key => {
    expect(() => prepareAmmo({ ...design, [key]: '   ' })).toThrow(key);
  });
  it.each(['无条件即死', '永久无敌', '无限弹药', '锁血', '必中核心弱点'])('拦截 %s', 效果描述 => {
    expect(() => prepareAmmo({ ...design, 效果描述 })).toThrow(/违禁/);
    expect(() => prepareAmmo({ ...design, 限制: 效果描述 })).toThrow(/违禁/);
  });
  it('校验阶位、品质和图纸匹配', () => {
    for (const 阶位 of [0, 1.5, 6]) expect(() => prepareAmmo({ ...design, 阶位 })).toThrow();
    expect(() => prepareAmmo({ ...design, 品质: '银色' as any })).toThrow();
    const { recipe } = prepareAmmo(design);
    expect(matchesAmmoRecipe(design, recipe)).toBe(true);
    for (const patch of [{ 阶位: 2 }, { 名称: '别名' }, { 道具类型: '陷阱' }, { 行业: '裁缝' }, { 品质: '金色' }] as const) {
      expect(matchesAmmoRecipe(design, { ...recipe, ...patch })).toBe(false);
    }
  });
});
