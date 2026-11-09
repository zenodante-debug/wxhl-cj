import { describe, expect, it } from 'vitest';
import { craftPolicyOf, sourceOf, validateAbilities, abilityScanPrompt } from '../abilities';

const 玩家 = () => ({
  头部: {
    姓名: '测试者',
    阶位: '三阶',
    天赋: { 名称: '巧手', 效果: { 精工: '制作生活技能检定 +2' } },
    血统: { 名称: '矮人', 效果: { 匠魂: '锻造相关制作可越一阶' } },
  },
  职业: { 名称: '铁匠', 职业技能: { 锻打: { 分类: '高级', 等级: 3, 阶位: '二阶', 效果: { 淬火: '锻造时效果数值 +10%' } } } },
  通用技能: {
    锻造术: { 分类: '高级', 等级: 4, 阶位: '三阶', 效果: { 火候: '可制作金色品质锻造品' } },
    未学技能: { 分类: '基础', 等级: 1, 阶位: '一阶', 效果: { 废: '未解锁的旧版本' } },
  },
  状态: { 精工状态: { 状态: '永久', 效果: { 专注: '永久保持专注工坊状态' } } },
  装备: { 主武器: { 名称: '锤', 效果: { 重击: '常驻：锻造时 DC -1' } } },
  当前世界: '回廊',
});

const 能力 = (over: Record<string, unknown> = {}) => ({
  名称: '锻打',
  来源路径: ['职业', '职业技能', '锻打'],
  原文: '锻造时效果数值 +10%',
  效果摘要: '锻造效果加强',
  行业: ['锻造'],
  当前生效: true,
  生效条件: '',
  制作技能: true,
  制作资格: false,
  技能分类: '高级',
  技能等级: 3,
  技能阶位: 2,
  阶位上限: null,
  额外阶位: 0,
  品质突破: [],
  效果上限: null,
  额外效果: 0,
  效果不限: false,
  ...over,
});

describe('sourceOf / abilityScanPrompt', () => {
  it('只挑能力相关面板字段，并带上头部天赋血统称号', () => {
    const src = sourceOf(玩家()) as any;
    expect(src.通用技能).toBeTruthy();
    expect(src.装备).toBeTruthy();
    expect(src.头部.天赋).toBeTruthy();
    expect(src.头部.血统).toBeTruthy();
  });
  it('扫描 prompt 包含面板 JSON 与输出契约', () => {
    const p = abilityScanPrompt(玩家(), sourceOf(玩家()));
    expect(p).toContain('{"能力":[...]}');
    expect(p).toContain('测试者');
    expect(p).toContain('锻造术');
  });
});

describe('validateAbilities', () => {
  it('原文与来源路径对得上才保留', () => {
    const src = sourceOf(玩家());
    const ok = validateAbilities({ 能力: [能力()] }, src);
    expect(ok).toHaveLength(1);
    expect(ok[0].技能分类).toBe('高级');
    expect(ok[0].技能阶位).toBe(2);
  });
  it('路径找不到 / 原文不在节点里 → 抛错', () => {
    const src = sourceOf(玩家());
    expect(() => validateAbilities({ 能力: [能力({ 来源路径: ['职业', '不存在'] })] }, src)).toThrow(/原文依据|缺少/);
    expect(() => validateAbilities({ 能力: [能力({ 原文: '面板里没有这句话' })] }, src)).toThrow(/原文依据/);
  });
  it('原型路径拒绝', () => {
    const src = sourceOf(玩家());
    expect(() => validateAbilities({ 能力: [能力({ 来源路径: ['__proto__', 'x'] })] }, src)).toThrow(/来源路径不合法/);
  });
  it('未解锁 / 已放弃状态的能力被过滤', () => {
    const src = sourceOf(玩家());
    const raw = 玩家() as any;
    raw.职业.职业技能.锻打.状态 = '未解锁';
    expect(validateAbilities({ 能力: [能力()] }, sourceOf(raw))).toHaveLength(0);
  });
  it('重复条目只留一条', () => {
    const src = sourceOf(玩家());
    expect(validateAbilities({ 能力: [能力(), 能力()] }, src)).toHaveLength(1);
  });
});

describe('craftPolicyOf', () => {
  it('基础阶位来自角色阶位；能力可抬升阶位/效果条数/品质突破', () => {
    const src = sourceOf(玩家());
    const entries = validateAbilities({ 能力: [能力({ 阶位上限: 5, 品质突破: ['金色'], 制作资格: true })] }, src);
    const policy = craftPolicyOf(玩家(), entries, '锻造');
    expect(policy.baseTier).toBe(3);
    expect(policy.tier).toBe(5);
    expect(policy.effectLimit).toBe(2);
    expect(policy.qualities).toContain('金色');
    expect(policy.qualified).toBe(true);
  });
  it('效果不限 → null；额外效果抬升条数', () => {
    const p1 = craftPolicyOf(玩家(), [能力({ 效果不限: true })] as any, '锻造');
    expect(p1.effectLimit).toBeNull();
    const p2 = craftPolicyOf(玩家(), [能力({ 额外效果: 1 })] as any, '锻造');
    expect(p2.effectLimit).toBe(3);
  });
  it('行业不匹配的能力不计入', () => {
    const policy = craftPolicyOf(玩家(), [能力({ 行业: ['炼金'] })] as any, '锻造');
    expect(policy.abilities).toHaveLength(0);
    expect(policy.tier).toBe(3);
  });
});
