import { it, expect, vi } from 'vitest';
import bookText from '../../wxhl-sjs/13.1-攻防重构/07-融合优化版/13.1-融合优化版.json?raw';
import { marketPrompt, offer, type Query } from '../map/market';
import { checkDiscovery, tagGroups, toggleTag, flavorBrief } from '../map/marketInspiration';
import { selectRules, drawLots } from '../map/marketRules';
import { fillShelf } from '../map/marketShelf';
const query: Query = {
  kind: '卷轴',
  tier: '一阶',
  quality: '紫色',
  need: '',
  tags: { 类型: '被动', 属性: 'STR', 玩法: '弹反' },
  budget: 0,
  version: 2,
};
const actor = { 头部: { 军衔: '少尉' } };
const raw = {
  名称: '迟到的掌声',
  类型: '卷轴',
  描述: '剧院雇的击剑师一辈子只听见过一次喝彩。那天，观众席上飞来一把匕首。',
  理由: '适合招架后迅速反打。',
  技能: {
    类型: '被动',
    前置专长: '剑术',
    门槛: 15,
    关联属性: 'STR',
    范围: '单体',
    目标: '攻击者',
    射程: '武器范围',
    冷却: 0,
    标尺: '被动',
    行动类型: '无',
    限次强化: true,
    机制: '招架成功后，立即反击攻击者，造成#物理伤害',
  },
};
const change = (机制: string) => ({ ...raw, 技能: { ...raw.技能, 机制 } });
it('标签可独立检索、取消、换组，不误触公平骰池', () => {
  expect(tagGroups('卷轴', {}).类型).toEqual(['主动', '被动', '光环', '辅助', '制造系']);
  expect(tagGroups('卷轴', { 类型: '被动' }).行动).toBeUndefined();
  expect(tagGroups('装备', {}).类型).toBeUndefined();
  const next = toggleTag({ 行动: '反应', 玩法: '弹反' }, '类型', '被动');
  expect(next).toEqual({ 类型: '被动', 玩法: '弹反' });
  expect(toggleTag(next, '玩法', '弹反')).toEqual({ 类型: '被动' });
  const roll = vi.fn(() => 1);
  expect(drawLots(query, false, roll)).toEqual([]);
  expect(roll).not.toHaveBeenCalled();
  expect(drawLots({ ...query, tags: {} }, false, roll)).toHaveLength(6);
});
it('从融合优化版读取架势、弹反和条件上限，定制检索保持独立', () => {
  const entries = Object.values(JSON.parse(bookText).entries).map((e: any) => ({
    name: e.comment,
    content: e.content,
    enabled: !e.disable,
  }));
  const book = selectRules(entries, query);
  expect(book.text).toContain('弹反(招架+硬直)');
  expect(book.text).toContain('条件触发类数值上限');
  expect(book.text).not.toContain('背水(四阶');
  expect(selectRules(entries, { ...query, custom: '固定规格' }).text).not.toContain('特殊技能模版');
  const prompt = marketPrompt(query, actor, false, book.text, []);
  for (const t of ['每件必须同时满足', '本批围绕弹反', '每Pass只用一次反应', '当事人视角', '触发时机'])
    expect(prompt).toContain(t);
  expect(
    marketPrompt({ ...query, need: '我需要一个能够帮助我弹反的技能', tags: undefined }, actor, false, '', []),
  ).toContain('本批围绕弹反');
  expect(marketPrompt({ ...query, need: '不要弹反', tags: undefined }, actor, false, '', [])).not.toContain(
    '本批围绕弹反',
  );
});
it('有限次的招架成功被动能用触发强度，不能变成常驻面板', () => {
  const x = offer(raw, query);
  expect(x.item.效果.使用).toContain('STR修正×0.3');
  expect(x.item.效果.使用).toContain('每大回合限1次，不递归');
  expect(() => offer(change('自身攻击命中时，额外造成#物理伤害'), query)).toThrow('限次强化');
  expect(offer({ ...raw, 技能: { ...raw.技能, 限次强化: false } }, query).item.效果.使用).toContain('STR修正×0.2');
});
it.each([
  '受击时获得#护盾并后退1米',
  '招架成功后向侧面滑移#米',
  '招架自动成功，立即反击造成#伤害',
  '弹反成功后使敌人硬直并恢复#耐力',
])('拒绝脱离目标、微小侧移和越权效果 %s', text => {
  expect(() => checkDiscovery(query, change(text), [])).toThrow();
});
it('拒绝错类型、错属性、错行动、白板与仅改数字的同款', () => {
  for (const tags of [{ 类型: '主动' }, { 属性: 'AGI' }, { 行动: '反应' }])
    expect(() => checkDiscovery({ ...query, tags }, raw, [])).toThrow();
  expect(() => checkDiscovery({ ...query, tags: {} }, change('自身所有近战攻击命中率额外提升#'), [])).toThrow('纯面板');
  expect(() => checkDiscovery(query, raw, [raw])).toThrow('重复');
  expect(() => checkDiscovery(query, raw, [])).not.toThrow();
});
it('同批六种口吻，拒绝用途白描，补货只处理空位', async () => {
  const list = flavorBrief(6).split('\n').slice(-6);
  expect(new Set(list).size).toBe(6);
  const dull = { ...raw, 描述: '这是一张用于提高招架成功率的实用技能卷轴。' };
  const request = vi
    .fn()
    .mockResolvedValueOnce({ 商品: [dull] })
    .mockResolvedValueOnce({ 商品: [raw] });
  const r = await fillShelf({ actor, query, smart: false, previous: [], rules: '', request, parse: x => x });
  expect(request.mock.calls[1][0]).toContain('简介像商品说明');
  expect(r.valid.map(x => x.item.描述)).toEqual([raw.描述]);
});
