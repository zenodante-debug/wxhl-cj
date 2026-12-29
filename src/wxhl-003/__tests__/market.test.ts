import { describe, it, expect } from 'vitest';
import { offer, qualities, tiers, inventory, recycle, fit, marketPrompt } from '../map/market';
import { current, pay, transfer } from '../map/exchange';
const raw = {
  名称: '灰烬之歌',
  类型: '武器',
  型号: '霰弹枪',
  主属性: 'AGI',
  副属性: 'PER',
  部位: '主武器',
  词条: [
    { 名称: '余热', 属性: '伤害', 条件: '近身攻击' },
    { 名称: '校准', 属性: '命中' },
  ],
  基价: 600,
  描述: '游骑兵的旧枪。',
};
const query = { tier: '三阶', quality: '蓝色', budget: 0, kind: '装备', need: '霰弹枪' };
const create = () => ({
  头部: { 军衔: '少尉', 阶位: '一阶' },
  经济: { UP: 6000 },
  背包: {} as any,
  装备: {},
  特殊资源: {},
});
describe('高级市场', () => {
  it('市场与工坊按相同的档差、原重和阶位计算', () => {
    const panel = (型号:string, patch={})=>offer({...raw, 型号,...patch},query).item;
    expect(panel('微型近战',{负重:999})).toMatchObject({伤害骰:'5d10',负重:1998,倍率:0.6});
    expect(panel('大型魔法')).toMatchObject({伤害骰:'7d10',负重:37.33,倍率:1.2});
    expect(panel('大型盾牌')).toMatchObject({主属性:'CON',装备防御:60,伤害骰:'无',倍率:0,负重:70});
    expect(panel('大型防具',{类型:'防具',部位:'躯干'})).toMatchObject({装备防御:28,装备闪避:-4,负重:18.67});
  });
  it('四种品质全部阶位独立报价，不以角色阶位限制购买', () => {
    for (const tier of tiers)
      for (const [i, quality] of qualities.entries()) {
        const o = offer({ ...raw, 基价: [150, 600, 1600, 8000][i] }, { ...query, tier, quality });
        expect(o.item.品质).toBe(quality);
        expect(o.item.阶位).toBe(tier);
        expect(o.price).toBe([150, 600, 1600, 8000][i] * [1, 4, 9, 16, 25, 500][tiers.indexOf(tier)]);
      }
    const o = offer(raw, query);
    expect(o.item.描述).toContain('火力D210 · 命中H158');
    expect(fit(create(), o)).toContain('需达到三阶');
    expect(o.item.穿戴门槛).toBe('AGI基础≥43 / PER实际≥26');
    expect(o.item.主属性加成).toBe(5);
    expect(o.item.效果.校准).toBe('命中+9%');
  });
  it('本地控制身份、库存、购入上限和回收', () => {
    const a = create(),
      o = offer(raw, query);
    a.头部.军衔 = '上士';
    expect(() => transfer(a, o, false, 'one')).toThrow();
    a.头部.军衔 = '少尉';
    transfer(a, o, false, 'one');
    expect(a.经济.UP).toBe(600);
    expect(a.背包[raw.名称].数量).toBe(1);
    expect(() => transfer(a, o, false, 'two')).toThrow();
    expect(recycle({ ...o.item, 绑定状态: '已绑定' })).toBe(2700);
    expect(recycle({ ...o.item, 实际购价: 100 })).toBe(75);
    transfer(a, { ...o, price: 2700 }, true, 'sell');
    expect(a.经济.UP).toBe(3300);
    expect(a.背包).toEqual({});
    a.经济.UP = 9000;
    expect(() => transfer(a, o, false, 'one')).toThrow();
  });
  it('拦截非法词条、预算、基价与特殊物品', () => {
    for (const x of [
      { 基价: 0 },
      { 名称: '血腥钥匙' },
      { 词条: [] },
      { 词条: [...raw.词条, raw.词条[0]] },
      { 类型: '卷轴' },
      { 型号: 'constructor' },
    ])
      expect(() => offer({ ...raw, ...x }, query)).toThrow();
    expect(() => offer(raw, { ...query, budget: 5300 })).toThrow();
  });
  it('防具、饰品、冷兵器和普通商品', () => {
    const armor = offer({ ...raw, 类型: '防具', 部位: '头部', 型号: '轻装', 负重: 3 }, query);
    expect(armor.item.装备防御).toBe(12);
    expect(armor.item.负重).toBe(6);
    expect(offer({ ...raw, 型号: '长剑' }, query).item.伤害骰).toBe('6d12');
    expect(offer({ ...raw, 类型: '饰品', 型号: '饰品', 部位: '饰品' }, query).item.负重).toBe(0);
    for (const [kind, price] of [
      ['卷轴', 900],
      ['消耗品', 5400],
      ['职业书', 8000],
    ] as const) {
      const item = { 名称: '流光', 描述: '旧物', 效果: '使用一次', 类别: '二转', 类型: kind, 基价: 600 };
      expect(offer(item, { ...query, kind }).price).toBe(price);
    }
  });
  it('普通检索不发送构筑', () => {
    const a = { ...create(), 装备: { 主武器: { 名称: '测试武器' } } };
    expect(marketPrompt(query, a, false, '', [])).not.toContain('测试武器');
    expect(marketPrompt(query, a, true, '', [])).toContain('测试武器');
  });
});

it('换楼层后拒绝提交旧报价，不写原存档', async () => {
  const { vi } = await import('vitest');
  const ctx = { chatId: 'fake', chat: [{ mes: 'a' }] };
  const replaceMvuData = vi.fn();
  vi.stubGlobal('window', { parent: { SillyTavern: { getContext: () => ctx } } });
  vi.stubGlobal('Mvu', {
    getMvuData: () => ({ stat_data: { 契约者: { ...create(), 头部: { 姓名: '测试', 军衔: '少尉' } } } }),
    replaceMvuData,
  });
  try {
    const s = current();
    ctx.chat.push({ mes: 'b' });
    await expect(pay(s.signature, offer(raw, query), false, 'one')).rejects.toThrow('楼层');
    expect(replaceMvuData).not.toHaveBeenCalled();
  } finally {
    vi.unstubAllGlobals();
  }
});

it('背包全品类可回收，按数量结算，保留装备栏同名物品', () => {
  const a = create();
  a.背包 = {
    碎片: { 数量: '5', 类型: '材料', 品质: '白色', 单价: 20, 描述: '原文' },
    旧物: { 描述: '只有描述' },
    钥匙: { 数量: 1, 品质: '红色', 类型: '钥匙', 绑定: true },
    空: { 数量: 0 },
    旧剑: { 类型: '武器', 品质: '绿色', 数量: 1 },
    票据: 4,
  };
  a.装备 = { 主武器: { 名称: '旧剑' } };
  const items = inventory(a.背包);
  expect(items.length).toBe(5);
  expect(items.every(i => i.price > 0)).toBe(true);
  for (const n of [0, -1, 1.5, 6]) expect(() => transfer(a, items[0], true, 'bad', n)).toThrow();
  transfer(a, items[0], true, 'a', 3);
  expect(a.经济.UP).toBe(6030);
  expect(a.背包.碎片).toMatchObject({ 数量: 2, 描述: '原文' });
  transfer(a, items[0], true, 'b', 2);
  expect(a.背包.碎片).toBeUndefined();
  for (const x of items.slice(1)) transfer(a, x, true, x.item.名称, x.item.数量);
  expect(a.背包).toEqual({ 空: { 数量: 0 } });
  expect(a.装备).toEqual({ 主武器: { 名称: '旧剑' } });
});
