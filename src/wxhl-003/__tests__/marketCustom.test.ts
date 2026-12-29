import { expect, it, vi } from 'vitest';
import { fillShelf } from '../map/marketShelf';
import { offer, type Query } from '../map/market';

const q: Query = {
  kind: '卷轴',
  custom: '向上推荐',
  tier: '一阶',
  quality: '紫色',
  budget: 0,
  need: '自身进行一切AGI相关检定，检定基础值额外受到agi修正的提升。且所有闪避替换为步伐闪避检定，骰值agi修正的临时修正值叠加到本次闪避上',
};
const yes = {
  可行: true,
  要点: ['一切AGI相关检定基础值追加修正', '每次闪避改为步伐检定并叠加本次骰值修正'],
  理由: '两段加成分别按被动系数缩放，保留原本对抗和自然骰。',
};
const no = {
  ...yes,
  可行: false,
  受限要求: '单次被动系数至少为0.3',
  理由: '一阶紫色的被动系数上限为0.2，达不到指定下限。',
  建议: '二阶紫色系数上限提高至0.3，可以满足要求。',
};
const highNeed = q.need + '，闪避被动系数至少为0.3';
const effect =
  '所有AGI相关检定的基础值额外增加@；所有常规闪避替换为步伐闪避检定，每次投1d20，本次闪避值=原闪避值+floor(m×#)，仅本次有效';
function row(upper = false, 机制 = effect) {
  return {
    名称: upper ? '回身步' : '错步',
    阶位: upper ? '二阶' : '一阶',
    品质: '紫色',
    类型: '卷轴',
    描述: '教官数完第七拍，靶子身后传来一声咳嗽。',
    理由: '基础检定与闪避分别获得敏捷修正加成。',
    技能: {
      类型: '被动',
      行动类型: '无',
      关联属性: 'AGI',
      门槛: upper ? 30 : 15,
      前置专长: '步法',
      范围: '单体',
      目标: '自身',
      射程: '自身',
      冷却: 0,
      标尺: '被动',
      机制,
    },
  };
}
const run = (response: any, query = q, rank = '少尉') =>
  fillShelf({
    query,
    actor: { 头部: { 军衔: rank } },
    previous: [],
    rules: '测试条目',
    smart: false,
    request: typeof response === 'function' ? response : async () => response,
    parse: r => r,
  });
it('保留两次AGI修正、每次步伐闪避与自然骰，各自定价，原规格在前', async () => {
  const { report, valid, note } = await run({ 原规格评估: yes, 商品: [row(true), row()] });
  expect(note).toBe('');
  expect(report?.possible).toBe(true);
  expect(valid.map(x => x.price)).toEqual([600, 2400]);
  const value = valid[0].item.效果.使用;
  for (const t of [
    '所有AGI相关检定的基础值额外增加AGI修正×0.1',
    '步伐闪避',
    '1d20',
    'floor(m×AGI修正×0.2)',
    '保留自然骰优先级',
    '不递归',
  ])
    expect(value).toContain(t);
  expect(valid[1].item.效果.使用).toContain('m×AGI修正×0.3');
  expect(offer(valid[1].raw, valid[1].query, '少校').price).toBe(2160);
});
it.each([
  '步法闪避与移动检定获得#加值，闪避近战后侧移1米',
  effect.replace('增加@', '增加固定加值'),
  effect.replace('1d20', '固定值'),
  effect + '，无条件成功',
])('缩小范围、漏掉系数或越权都要求补正 %s', async 机制 => {
  const request = vi
    .fn()
    .mockResolvedValueOnce({ 原规格评估: yes, 商品: [row(false, 机制)] })
    .mockResolvedValue({ 原规格评估: yes, 商品: [row()] });
  const r = await run(request, { ...q, custom: '固定规格' });
  expect(request).toHaveBeenCalledTimes(2);
  expect(request.mock.calls[1][0]).toContain('测试条目');
  expect(r.valid[0].raw.技能.机制).toBe(effect);
});
it('固定规格不可行时保留解释，禁止上架任何替代品', async () => {
  const request = vi.fn().mockResolvedValue({ 原规格评估: no, 商品: [row(true), row()] });
  const r = await run(request, { ...q, need: highNeed, custom: '固定规格' });
  expect(request).toHaveBeenCalledTimes(1);
  expect(r.report).toMatchObject({ possible: false, reason: no.理由, constraint: no.受限要求, suggestion: no.建议 });
  expect(r.valid).toEqual([]);
});
it('向上推荐不能上架已判不可行的原规格，升级版按实际规格报价', async () => {
  const r = await run({ 原规格评估: no, 商品: [row(), row(true)] }, { ...q, need: highNeed });
  expect(r.valid.map(x => x.item.阶位)).toEqual(['二阶']);
  expect(r.report?.reason).toBe(no.理由);
});
it('自动评定允许降低规格，向上推荐不允许', async () => {
  const data = { 原规格评估: yes, 商品: [row()] };
  expect((await run(data, { ...q, tier: '二阶', custom: '自动评定' })).valid).toHaveLength(1);
  expect((await run(data, { ...q, tier: '二阶' })).valid).toHaveLength(0);
});
it('原规格不行却没给理由先补问，仍缺失时不假装评估成功', async () => {
  const request = vi.fn().mockResolvedValue({ 原规格评估: { ...no, 理由: '' }, 商品: [row(true)] });
  await expect(run(request)).rejects.toThrow('判定理由');
  expect(request).toHaveBeenCalledTimes(2);
});
it('预算与可行性分开判定，军衔折扣按实价', async () => {
  const data = { 原规格评估: yes, 商品: [row()] };
  const r = await run(data, { ...q, budget: 540 });
  expect(r.valid).toEqual([]);
  expect(r.report?.possible).toBe(true);
  expect(r.note).toContain('超出预算');
  expect((await run(data, { ...q, budget: 540 }, '少校')).valid[0].price).toBe(540);
});
it('消耗品定制按实际品质、阶位定价，非法原规格不给替代', async () => {
  const data = {
    原规格评估: { 可行: true, 要点: ['立即止血'], 理由: '一次止血属于常规战术补给。' },
    商品: [
      {
        类型: '消耗品',
        阶位: '一阶',
        品质: '蓝色',
        名称: '止血带',
        描述: '包装背面的图示全用左手演示。',
        基价: 200,
        理由: '单手即可止血。',
        效果: '使用1次，解除流血状态',
      },
    ],
  };
  expect((await run(data, { ...q, kind: '消耗品', need: '止血', custom: '自动评定' })).valid[0].price).toBe(200);
  expect((await run(data, { ...q, kind: '消耗品', need: '止血', custom: '固定规格' })).valid).toHaveLength(0);
});
it('空话不算限制理由，补问后保留具体限制', async () => {
  const request = vi
    .fn()
    .mockResolvedValueOnce({ 原规格评估: { ...no, 理由: '当前阶位和品质不足，无法满足要求。' }, 商品: [] })
    .mockResolvedValue({ 原规格评估: no, 商品: [] });
  const r = await run(request, { ...q, custom: '固定规格', need: highNeed });
  expect(request).toHaveBeenCalledTimes(2);
  expect(r.report?.reason).toBe(no.理由);
});
it('四个原规格商品后仍可补入升级选项', async () => {
  const request = vi
    .fn()
    .mockResolvedValueOnce({ 原规格评估: yes, 商品: [1, 2, 3, 4].map(i => ({ ...row(), 名称: '步法' + i })) })
    .mockResolvedValue({ 原规格评估: yes, 商品: [row(true)] });
  const r = await run(request);
  expect(r.valid.map(l => l.item.阶位)).toEqual(['一阶', '一阶', '一阶', '二阶']);
});
