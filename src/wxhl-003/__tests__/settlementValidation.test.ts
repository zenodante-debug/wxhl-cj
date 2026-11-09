import { describe, expect, it } from 'vitest';
import {
  asciiText,
  checkExistingDrops,
  dropWrites,
  groupDrops,
  normalizeDrop,
  rewardAttribute,
  rewardEffectObject,
  rewardQuantity,
  validateDrops,
  validateRewardName,
} from '../settlementValidation';

const 装备 = (over: Record<string, unknown> = {}) => ({
  名称: '血刃',
  类型: '武器',
  品质: '金色',
  阶位: '二阶',
  穿戴门槛: '二阶',
  强化等级: 0,
  伤害骰: '1d8',
  倍率: 1.2,
  主属性: 'STR',
  主属性加成: 2,
  副属性: '无',
  副属性加成: 0,
  装备防御: 0,
  装备闪避: 0,
  负重: 3,
  效果: { 流血: '命中后造成持续伤害' },
  描述: '一把血色的长刃',
  数量: 1,
  属性: 'STR+2',
  ...over,
});

describe('validateRewardName', () => {
  it('拒绝残缺 / 投影类物品（含描述表明无法带离）', () => {
    expect(() => validateRewardName('残缺的剑')).toThrow(/残缺或投影/);
    expect(() => validateRewardName('血刃（投影）')).toThrow(/残缺或投影/);
    expect(() => validateRewardName('投影之刃')).toThrow(/残缺或投影/);
    expect(() => validateRewardName('完好物品', '该物品是残缺的仿制品')).toThrow(/无法带离|残缺/);
    expect(() => validateRewardName('完好物品', '离开副本后会消失')).toThrow(/无法带离/);
  });
  it('投影仪/投影魔术等真实物品放行', () => {
    expect(() => validateRewardName('便携投影仪')).not.toThrow();
    expect(() => validateRewardName('投影魔术卷轴')).not.toThrow();
  });
});

describe('归一化', () => {
  it('全角转半角', () => {
    expect(asciiText('＃３')).toBe('#3');
  });
  it('数量: 各种写法都归成数字', () => {
    expect(rewardQuantity(undefined)).toBe(1);
    expect(rewardQuantity('×3')).toBe(3);
    expect(rewardQuantity('数量：2')).toBe(2);
    expect(rewardQuantity('３个')).toBe(3);
    expect(rewardQuantity('三件')).toBe(3);
    expect(rewardQuantity('很多')).toBe('很多');
  });
  it('属性别名', () => {
    expect(rewardAttribute('力量')).toBe('STR');
    expect(rewardAttribute('敏捷')).toBe('AGI');
    expect(rewardAttribute('AGI（敏捷）')).toBe('AGI');
    expect(rewardAttribute('无属性')).toBe('无');
    expect(rewardAttribute('奇异')).toBe('奇异');
  });
  it('效果字典归一: 具名文本、显式条目、空值', () => {
    expect(rewardEffectObject('', 'x')).toEqual({});
    expect(rewardEffectObject('无', 'x')).toEqual({});
    expect(rewardEffectObject('【流血】：命中后持续掉血；【灼烧】：受击时附加燃烧', 'x')).toEqual({
      流血: '命中后持续掉血',
      灼烧: '受击时附加燃烧',
    });
    expect(rewardEffectObject([{ 名称: '流血', 描述: '持续掉血' }], 'x')).toEqual({ 流血: '持续掉血' });
  });
  it('normalizeDrop: 类型别名 + 数值字符串 + 主属性对象', () => {
    const out = normalizeDrop({
      名称: '血刃',
      类型: '主武器',
      品质: '金色',
      阶位: '二阶',
      穿戴门槛: '二阶',
      强化等级: '2',
      伤害骰: '1d8',
      倍率: '1.2',
      主属性: { 属性: '力量', 值: '3' },
      副属性: '无属性',
      装备防御: '+1',
      装备闪避: '0',
      负重: '3',
      效果: '【流血】：持续掉血',
      数量: '×2',
    }) as any;
    expect(out.类型).toBe('武器');
    expect(out.强化等级).toBe(2);
    expect(out.倍率).toBe(1.2);
    expect(out.主属性).toBe('STR');
    expect(out.主属性加成).toBe(3);
    expect(out.副属性).toBe('无');
    expect(out.数量).toBe(2);
    expect(out.效果).toEqual({ 流血: '持续掉血' });
  });
});

describe('validateDrops', () => {
  it('合法装备与普通物品都通过, 并完成归一', () => {
    const out = validateDrops([装备(), { 名称: '治疗药水', 类型: '消耗品', 品质: '蓝色', 数量: '2' }]);
    expect(out).toHaveLength(2);
    expect((out[1] as any).数量).toBe(2);
  });
  it('装备缺字段 / 类型对不上 → 拒绝', () => {
    expect(() => validateDrops([装备({ 伤害骰: '' })])).toThrow(/伤害骰/);
    expect(() => validateDrops([{ 名称: '怪东西', 类型: '消耗品', 品质: '白色', 伤害骰: '1d6' }])).toThrow(
      /含有装备字段却标成普通物品/,
    );
  });
  it('主属性为无但加成非 0 → 拒绝（不猜属性）', () => {
    expect(() => validateDrops([装备({ 主属性: '无', 主属性加成: 2 })])).toThrow(/不能猜测属性/);
  });
  it('残缺/投影物品名字 → 拒绝', () => {
    expect(() => validateDrops([{ 名称: '投影·血刃', 类型: '消耗品', 品质: '白色' }])).toThrow(/残缺或投影/);
  });
});

describe('groupDrops / dropWrites', () => {
  it('同名同属性合并数量; 同名不同属性拒绝', () => {
    const grouped = groupDrops([
      { 名称: '治疗药水', 类型: '消耗品', 品质: '蓝色', 数量: 1 },
      { 名称: '治疗药水', 类型: '消耗品', 品质: '蓝色', 数量: 2 },
    ]);
    expect(grouped.get('治疗药水')!.数量).toBe(3);
    expect(() =>
      groupDrops([
        { 名称: '治疗药水', 类型: '消耗品', 品质: '蓝色', 数量: 1 },
        { 名称: '治疗药水', 类型: '消耗品', 品质: '金色', 数量: 1 },
      ]),
    ).toThrow(/同名不同属性/);
  });
  it('写入清单累加已有数量, 装备逐字段写入', () => {
    const writes = dropWrites([装备({ 数量: 2 })], { 血刃: 3 });
    const 数量写 = writes.find(w => w.路径.join('.') === '背包.血刃.数量');
    expect(数量写!.值).toBe(5);
    expect(writes.some(w => w.路径.join('.') === '背包.血刃.伤害骰' && w.值 === '1d8')).toBe(true);
    expect(writes.some(w => w.路径.join('.') === '背包.血刃.效果')).toBe(true);
  });
});

describe('checkExistingDrops', () => {
  it('预览后数量变化 → 拒绝', () => {
    expect(() =>
      checkExistingDrops([{ 名称: '治疗药水', 类型: '消耗品', 品质: '蓝色', 数量: 1 }], { 治疗药水: { 数量: 2 } }, { 治疗药水: 1 }),
    ).toThrow(/数量发生变化/);
  });
  it('同名装备字段不一致 → 拒绝覆盖', () => {
    expect(() =>
      checkExistingDrops([装备()], { 血刃: { ...装备(), 伤害骰: '1d6' } }, { 血刃: 1 }),
    ).toThrow(/不一致/);
  });
});

describe('同名覆盖：类别不一致（评审修复）', () => {
  it('同名旧条目是装备、本次掉落实普通物品 → 拒绝（不写混合体）', () => {
    expect(() =>
      checkExistingDrops(
        [{ 名称: '血刃', 类型: '消耗品', 品质: '金色', 数量: 1 }],
        { 血刃: { ...装备(), 数量: 1 } },
        { 血刃: 1 },
      ),
    ).toThrow(/类别不一致|装备/);
  });
});
