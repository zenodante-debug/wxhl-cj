import { describe, expect, it } from 'vitest';
import { armorStats, attrBonus, nextQuality, upgradeDice, weaponStats, wearThreshold } from '../equipTables';

describe('upgradeDice · 骰面升级路径', () => {
  it('沿路径推进并在 d40 封顶', () => {
    expect(upgradeDice(6, 2)).toBe(10);
    expect(upgradeDice(6, 1)).toBe(8);
    expect(upgradeDice(40, 3)).toBe(40);
    expect(upgradeDice(20, 2)).toBe(40);
  });
  it('非法骰面抛错', () => {
    expect(() => upgradeDice(7, 1)).toThrow();
  });
});

describe('UID 377745 · 武器基准与升骰', () => {
  it.each([
    ['匕首短棍', 2, '绿色', '3d8', 0.6, 3],
    ['短剑', 3, '金色', '6d12', 0.8, 10],
    ['长剑战斧', 4, '蓝色', '8d12', 1, 37.5],
    ['巨剑', 1, '白色', '3d10', 1.5, 80],
    ['巨剑', 5, '紫色', '13d40', 1.65, 240],
    ['弓', 3, '紫色', '7d20', 1, 6],
    ['弩', 5, '紫色', '13d40', 1, 24],
    ['魔杖', 1, '绿色', '1d10', 0.75, 2],
    ['法杖', 2, '白色', '4d8', 1, 12],
  ] as const)('%s %i 阶 %s', (weapon, tier, quality, 伤害骰, 倍率, 负重) => {
    expect(weaponStats(weapon, tier, quality)).toEqual({ 伤害骰, 倍率, 负重 });
  });
  it('旧火器图纸仍可读取，未知武器抛错', () => {
    expect(weaponStats('重型狙击', 5, '蓝色')).toEqual({ 伤害骰: '14d10', 倍率: 0.5, 负重: 24 });
    expect(() => weaponStats('圣剑', 1, '白色')).toThrow();
  });
});

describe('防具与属性加成', () => {
  it.each([
    ['极轻', 2, '绿色', -2, 8, 1.5],
    ['轻装', 3, '金色', 20, 16, 4],
    ['中装', 1, '紫色', 11, 3, 4],
    ['重装', 4, '蓝色', 56, -14, 15],
    ['极重', 5, '紫色', 220, -55, 27],
  ] as const)('%s %i 阶 %s', (type, tier, quality, 装备防御, 装备闪避, 负重) => {
    expect(armorStats(type, tier, quality)).toEqual({ 装备防御, 装备闪避, 负重 });
  });
  it('三类加成按新表取值，副属性取半向下取整', () => {
    expect(attrBonus('武器', 3, '绿色')).toEqual({ 主: 4, 副: 2 });
    expect(attrBonus('武器', 3, '紫色')).toEqual({ 主: 11, 副: 5 });
    expect(attrBonus('躯干', 1, '金色')).toEqual({ 主: 2, 副: 1 });
    expect(attrBonus('饰品', 5, '蓝色')).toEqual({ 主: 7, 副: 3 });
  });
});

describe('双轨穿戴门槛', () => {
  it('中装按显式表，轻重修正后重算副属性，最低 5', () => {
    expect(wearThreshold('中装', 1, '绿色')).toBe('主属性≥9，副属性≥6');
    expect(wearThreshold('中装', 3, '蓝色')).toBe('主属性≥43，副属性≥26');
    expect(wearThreshold('中装', 5, '紫色')).toBe('主属性≥82，副属性≥49');
    expect(wearThreshold('轻装', 1, '蓝色')).toBe('主属性≥12，副属性≥7');
    expect(wearThreshold('重装', 3, '金色')).toBe('主属性≥48，副属性≥28');
    expect(wearThreshold('极轻', 1, '白色')).toBe('主属性≥5，副属性≥5');
    expect(wearThreshold('极重', 1, '白色')).toBe('主属性≥7，副属性≥5');
  });
  it('白→绿→蓝→金→紫封顶', () => {
    expect(nextQuality('白色')).toBe('绿色');
    expect(nextQuality('绿色')).toBe('蓝色');
    expect(nextQuality('紫色')).toBe('紫色');
  });
});
