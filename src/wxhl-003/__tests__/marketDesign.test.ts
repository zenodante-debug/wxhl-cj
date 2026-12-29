import { afterEach, expect, it, vi } from 'vitest';
import bookText from '../../wxhl-sjs/13.1-攻防重构/07-融合优化版/13.1-融合优化版.json?raw';
import { marketPrompt, offer, recycle, type Query } from '../map/market';
import { drawLots, preferBook, readMarketRules, selectRules } from '../map/marketRules';
import { fillShelf } from '../map/marketShelf';
import { transfer } from '../map/exchange';

const q: Query = { kind: '装备', tier: '三阶', quality: '紫色', need: '普通长剑', budget: 0, version: 2 };
const actor = {
  头部: { 军衔: '少校', 阶位: '三阶' },
  经济: { UP: 90000 },
  装备: {},
  背包: {} as Record<string, any>,
  特殊资源: {},
};
const sword = {
  名称: '守桥人',
  描述: '最后一班岗，桥对面准时送来两杯热茶。',
  类型: '武器',
  基价: 6000,
  型号: '长剑',
  部位: '主武器',
  主属性: 'STR',
  副属性: 'AGI',
  词条: [
    {
      名称: '回锋',
      类型: '触发',
      条件: '成功招架后',
      标尺: '伤害',
      机制: '对攻击者反击一次，造成普通攻击#的伤害',
      冷却: 1,
    },
    {
      名称: '截流',
      类型: '消耗',
      条件: '反击命中后',
      标尺: '命中',
      机制: '施加标记，下一次攻击该目标命中+#',
      消耗: '20耐力',
      冷却: 2,
    },
  ],
};
const scroll = {
  名称: '裂阵',
  类型: '卷轴',
  描述: '教官把第七页撕了。上面只有一个字，跑。',
  技能: {
    类型: '主动',
    行动类型: '主要',
    关联属性: 'STR',
    门槛: 43,
    前置专长: '三阶剑术',
    范围: '单体',
    射程: '近战',
    目标: '单体',
    倍率: 2.4,
    冷却: 2,
    标尺: '倍率',
    机制: '攻击造成#物理伤害，若目标已耗反应则击退1米',
  },
};
const book = Object.values(JSON.parse(bookText).entries).map((x: any) => ({
  name: x.comment,
  content: x.content,
  enabled: !x.disable,
}));
afterEach(() => vi.unstubAllGlobals());

it('复现主绑定13.1与全局14.0beta同名冲突，自动匹配并支持手选，不混用', async () => {
  const names = ['13.1', '无限回廊mod', '14.0beta'];
  const name2 = '无限回廊14.0beta';
  expect(preferBook(names, name2)[0]).toBe('14.0beta');
  vi.stubGlobal('window', { parent: { SillyTavern: { getContext: () => ({ name2 }) } } });
  vi.stubGlobal('getWorldbook', async (n: string) =>
    n === '14.0beta' ? book : [{ name: '经济系统', content: '一阶基础/高级卷轴 旧规则' }],
  );
  const auto = await readMarketRules(q, '', names);
  expect(auto.source).toBe('14.0beta');
  expect(auto.missing).toEqual([]);
  expect(auto.text).toContain('面板文案双轨制');
  expect(auto.text).not.toMatch(/旧规则|科技装备系统|自损|黑色畸变/);
  expect((await readMarketRules(q, '13.1', names)).text).toContain('旧规则');
  expect(selectRules(book, { ...q, need: '手枪' }).text).toContain('科技装备系统');
  expect(selectRules(book, { ...q, kind: '卷轴' }).text).toContain('技能模版和限制');
});
it('消耗品和职业书效果不重复写入简介，兼容旧格式收藏', () => {
  const paper = {
    名称: '渡船执照',
    描述: '持证人须会游泳。乘客最好也会。',
    类型: '职业书',
    类别: '基础',
    基价: 3001,
    效果: '就职渡船人，掌握水面行走。',
  };
  const o = offer(paper, { ...q, kind: '职业书', quality: '蓝色' }, '少校');
  expect(o.price).toBe(2701);
  expect(o.item.效果.基础职业书).toBe(paper.效果);
  expect(o.item.描述).toBe(paper.描述);
  const oil = {
    名称: '除锈油',
    描述: '盔甲不再吱呀作响后，守卫终于发现有人打鼾。',
    类型: '消耗品',
    基价: 60,
    效果: '使用1次，解除武器锈蚀。',
  };
  const query = { ...q, kind: '消耗品', quality: '蓝色' };
  expect(offer(oil, query).item.描述).toBe(oil.描述);
  expect(() => offer({ ...oil, 效果: '消耗20HP，伤害增加30%' }, query)).toThrow();
  expect(offer({ ...oil, 描述: '旧物' }, { ...query, version: undefined }).item.效果.使用).toBe(oil.效果);
});
it('装甲固有闪避差异不算畸变，枪械D/H与简介分段保留', () => {
  const armor = offer({ ...sword, 类型: '防具', 部位: '躯干', 型号: '重装', 负重: 20 }, q);
  expect(armor.item.装备闪避).toBe(-16);
  const gun = offer({ ...sword, 型号: '手枪' }, { ...q, need: '手枪' });
  expect(gun.item.描述.split('【规格】')[0].trim()).toBe(sword.描述);
  expect(gun.item.描述).toMatch(/火力D\d+ · 命中H\d+/);
});
it('文案双轨与机制展示，正常等级价格九折，入包保留效果、描述及购价', () => {
  const prompt = marketPrompt(q, actor, false, '', []);
  expect(prompt).toContain('面板文案双轨制');
  expect(prompt).toContain('毒舌吐槽');
  expect(prompt).not.toContain('无代价的完美装备');
  const x = offer(sword, q, '少校');
  expect(x.price).toBe(48600);
  expect(x.item.效果.回锋).toContain('普通攻击40%');
  expect(x.item.效果.截流).toContain('消耗20耐力');
  expect(x.item.描述).toBe(sword.描述);
  expect(offer(sword, q, '少尉').price).toBe(54000);
  expect(() => offer(sword, { ...q, budget: 48599 }, '少校')).toThrow('预算');
  const a = structuredClone(actor);
  transfer(a, x, false, 'test');
  expect(a.经济.UP).toBe(41400);
  expect(a.背包.守桥人).toMatchObject({ 描述: sword.描述, 实际购价: 48600, 指导价: 54000 });
  expect(recycle(a.背包.守桥人)).toBe(27000);
});
it('拒绝畸变代价、重复或白板、越权、描述混入数值和不合时宜的文风', () => {
  for (const extra of [
    { 描述: '武器攻击时伤害提升30%。' },
    { 名称: '量子长剑' },
    { 理由: '每回合扣除5%最大HP' },
    { 词条: sword.词条.map(x => ({ ...x, 条件: '击中时', 机制: '伤害+#' })) },
    { 词条: sword.词条.map(x => ({ ...x, 机制: '反击后自身虚弱1回合，命中+#' })) },
    { 词条: sword.词条.map(x => ({ ...x, 机制: '反击必中，伤害+#' })) },
  ])
    expect(() => offer({ ...sword, ...extra }, q)).toThrow();
  expect(offer({ ...sword, 名称: '量子长剑' }, { ...q, need: '量子长剑' }).item.名称).toBe('量子长剑');
});
it('卷轴分类、属性门槛、耐力和MP结算，保证简介没有附带技能文本', () => {
  const query = { ...q, kind: '卷轴', need: '剑术' };
  const x = offer(scroll, query);
  expect(x.price).toBe(5400);
  expect(x.item.描述).toBe(scroll.描述);
  expect(x.item.效果.使用).toContain('360耐力');
  expect(x.item.效果.使用).toContain('STR修正×2.4');
  expect(() => offer(scroll, { ...query, quality: '蓝色' })).toThrow('门槛');
  const basic = offer(
    { ...scroll, 技能: { ...scroll.技能, 关联属性: 'PER', 门槛: 37, 范围: '范围' } },
    { ...query, quality: '蓝色' },
    '元帅',
  );
  expect(basic.price).toBe(810);
  expect(basic.item.效果.使用).toContain('450MP');
  expect(() => offer({ ...scroll, 技能: { ...scroll.技能, 倍率: 25 } }, query)).toThrow('倍率');
});
it('随机货架每种骰型独立前进，按缺口补货，不重掷通过的格号', async () => {
  const query = { ...q, need: '' };
  const rolls = [99, ...Array.from({ length: 6 }, () => [1, 6, 1]).flat()];
  const lots = drawLots(query, false, () => rolls.shift()!);
  expect(lots[5].骰点).toContain('D8-11=1 D8-12=6 D4-06=1');
  const batch = lots.map(({ 序号 }) => ({
    ...sword,
    序号,
    名称: '剑' + 序号,
    描述: 序号 + '号渡船每周日准时从废墟出发。',
  }));
  const request = vi
    .fn()
    .mockResolvedValueOnce({ 商品: [...batch.slice(0, 5), { ...batch[5], 主属性: 'AGI' }] })
    .mockResolvedValueOnce({ 商品: [batch[5]] });
  const { valid } = await fillShelf({
    actor,
    query,
    smart: false,
    request,
    parse: x => x,
    rules: '',
    previous: [],
    lots,
  });
  expect(valid.length).toBe(6);
  expect(request).toHaveBeenCalledTimes(2);
  expect(request.mock.calls[1][0]).toContain('仅补齐剩余1件');
  expect(request.mock.calls[1][0]).not.toContain('"序号":1');
});
it('补货请求失败仍保留有效商品，重复文案不上架', async () => {
  const request = vi
    .fn()
    .mockResolvedValueOnce([sword, { ...sword, 名称: '同款' }])
    .mockRejectedValueOnce(Error('超时'));
  const result = await fillShelf({ actor, query: q, smart: true, rules: '', previous: [], request, parse: x => x });
  expect(result.valid).toHaveLength(1);
  expect(result.note).toContain('补货请求失败');
});
