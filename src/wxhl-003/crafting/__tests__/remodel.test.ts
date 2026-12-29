import { describe, expect, it } from 'vitest';
import {
  REMODEL_MARK,
  remodelAllocate,
  remodelBudget,
  remodelEditDistance,
  remodelEffects,
  remodelMaterials,
  remodelNumbers,
  remodelScale,
  remodelTargets,
  remodelTextFields,
  remodelWasRewritten,
} from '../remodel';

const 空槽 = { 名称: '无' };
const 玩家 = () => ({
  背包: {
    铁剑: { 名称: '铁剑', 类型: '武器', 品质: '蓝色', 阶位: '二阶', 数量: 1, 效果: { 增幅: '伤害+2' } },
    草药: { 名称: '草药', 类型: '材料', 品质: '白色', 数量: 5 },
    铜矿石: { 名称: '铜矿石', 类型: '材料', 品质: '蓝色', 数量: 3 },
    破布: { 名称: '破布', 类型: '材料', 品质: '蓝色', 数量: 1 },
    图纸: { 名称: '图纸', 类型: '道具', 数量: 1, 图纸数据: { 名称: 'x' } },
    空剑: { 名称: '空剑', 类型: '武器', 品质: '白色', 数量: 0 },
  },
  装备: {
    主武器: { 名称: '骨刃', 类型: '武器', 品质: '金色', 阶位: '三阶', 数量: 1, 效果: { 增幅: '伤害+6（对亡灵+3）' } },
    [空槽.名称]: {},
  },
  属性: { 属性修正值: { PER: 250 }, 未分配属性点: 5 },
});

describe('remodelTargets', () => {
  it('只列装备/道具类可改物品（排除材料、图纸、数量为 0）', () => {
    const targets = remodelTargets(玩家());
    const labels = targets.map(t => t.label);
    expect(labels).toContain('背包 · 铁剑');
    expect(labels).toContain('已装备 · 骨刃');
    expect(labels.some(l => l.includes('草药'))).toBe(false);
    expect(labels.some(l => l.includes('图纸'))).toBe(false);
    expect(labels.some(l => l.includes('空剑'))).toBe(false);
    expect(targets.find(t => t.label === '已装备 · 骨刃')!.path).toEqual(['装备', '主武器']);
  });
});

describe('remodelEffects', () => {
  it('字典与文本两种效果形态', () => {
    expect(remodelEffects({ 效果: { 增幅: '伤害+2', 灼烧: '命中附加灼烧' } })).toEqual([
      { name: '增幅', value: '伤害+2', text: '伤害+2' },
      { name: '灼烧', value: '命中附加灼烧', text: '命中附加灼烧' },
    ]);
    expect(remodelEffects({ 效果: '一整段文本效果' })).toEqual([
      { name: '原有效果', value: '一整段文本效果', text: '一整段文本效果' },
    ]);
    expect(remodelEffects({ 效果: '' })).toEqual([]);
    expect(remodelEffects({ 效果: ['坏'] })).toEqual([]);
  });
});

describe('remodelTextFields', () => {
  it('展开所有字符串字段并给出路径', () => {
    const fields = remodelTextFields({ 名称: '灼烧', 数值: { 说明: '每回合掉 3 点' } });
    expect(fields.map(f => f.path.join('.')).sort()).toEqual(['名称', '数值.说明'].sort());
    expect(fields.find(f => f.path.join('.') === '数值.说明')!.text).toBe('每回合掉 3 点');
  });
});

describe('remodelNumbers', () => {
  it('数字字段与文本中的数字都被识别', () => {
    const nums = remodelNumbers({ 伤害: 3, 描述: '造成 2 点伤害，持续 3 回合' });
    expect(nums.some(n => n.path.join('.') === '伤害' && n.value === 3)).toBe(true);
    expect(nums.filter(n => n.path.join('.') === '描述')).toHaveLength(2);
  });
  it('骰面、阶位、消耗等不算可强化收益', () => {
    const nums = remodelNumbers({ 描述: '投 1d6，每 3 阶消耗 2 点', 消耗: 5 });
    const 描述 = nums.filter(n => n.path.join('.') === '描述');
    expect(描述.find(n => n.raw === '1')?.recommended).toBe(false);
    expect(nums.find(n => n.path.join('.') === '消耗')?.recommended).toBe(false);
  });
});

describe('remodelScale', () => {
  const 效果 = { 伤害: 10, 描述: '造成 10 点伤害' };
  it('按勾选 id ×1.2 放大（数字与文本内数字）', () => {
    const ids = remodelNumbers(效果).map(n => n.id);
    const out = remodelScale(效果, ids, 1.2) as any;
    expect(out.伤害).toBe(12);
    expect(out.描述).toBe('造成 12 点伤害');
  });
  it('未勾选 / 过期 id / 无变化 → 拒绝', () => {
    expect(() => remodelScale(效果, [], 1.2)).toThrow(/请勾选/);
    expect(() => remodelScale(效果, ['["不存在",null]'], 1.2)).toThrow(/已变化/);
    const ids = remodelNumbers(效果).map(n => n.id);
    expect(() => remodelScale(效果, ids, 1)).toThrow(/没有可改变/);
  });
});

describe('remodelEditDistance', () => {
  it('多字节中文按字符计', () => {
    expect(remodelEditDistance('', '增幅')).toBe(2);
    expect(remodelEditDistance('伤害+2', '伤害+3')).toBe(1);
    expect(remodelEditDistance('相同', '相同')).toBe(0);
  });
});

describe('remodelBudget', () => {
  it('PER 修正值换字数额度，未分配属性点单独计', () => {
    expect(remodelBudget(玩家())).toEqual({ per: 250, characters: 2, points: 5 });
    expect(remodelBudget({})).toEqual({ per: 0, characters: 0, points: 0 });
  });
});

describe('remodelWasRewritten', () => {
  it('记录字段与描述标记都能识别', () => {
    expect(remodelWasRewritten({ 工坊改造记录: { 文字已改写: true } })).toBe(true);
    expect(remodelWasRewritten({ 描述: 'x\n' + REMODEL_MARK })).toBe(true);
    expect(remodelWasRewritten({ 描述: '普通描述' })).toBe(false);
  });
});

describe('remodelMaterials / remodelAllocate', () => {
  const codex = { 草药: { 类别: '草药', 品质: '白色', 阶位: 1 } } as const;
  it('只列同品质、非图纸、非装备的材料', () => {
    const mats = remodelMaterials(玩家(), codex, '蓝色', ['背包', '铁剑']);
    expect(mats).toEqual([{ 物品名: '铜矿石', 数量: 3 }, { 物品名: '破布', 数量: 1 }]);
  });
  it('未指定时自动凑足数量', () => {
    const costs = remodelAllocate(玩家(), codex, ['背包', '铁剑'], '蓝色', 4);
    expect(costs.reduce((n, c) => n + c.数量, 0)).toBe(4);
  });
  it('不足 / 重复 / 数量非法 → 拒绝', () => {
    expect(() => remodelAllocate(玩家(), codex, ['背包', '铁剑'], '蓝色', 9)).toThrow(/素材不足/);
    expect(() =>
      remodelAllocate(玩家(), codex, ['背包', '铁剑'], '蓝色', 2, [
        { 物品名: '铜矿石', 数量: 1 },
        { 物品名: '铜矿石', 数量: 1 },
      ]),
    ).toThrow(/不能重复/);
    expect(() => remodelAllocate(玩家(), codex, ['背包', '铁剑'], '蓝色', 1, [{ 物品名: '铜矿石', 数量: 0 }])).toThrow(
      /正整数/,
    );
  });
});

describe('空槽排除（评审修复）', () => {
  it('真实 prefault 空槽（名称/类型为「无」）不算可改造目标', () => {
    const 空槽 = {
      名称: '无', 类型: '无', 品质: '无', 阶位: '无', 穿戴门槛: '无', 强化等级: 0,
      伤害骰: '无', 倍率: 0, 主属性: '无', 副属性: '无', 主属性加成: 0, 副属性加成: 0,
      装备防御: 0, 装备闪避: 0, 负重: 0, 效果: {}, 描述: '无', 数量: 1,
    };
    expect(remodelTargets({ 背包: {}, 装备: { 主武器: 空槽 } })).toEqual([]);
  });
});
