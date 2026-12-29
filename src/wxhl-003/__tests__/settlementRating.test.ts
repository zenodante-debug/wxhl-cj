import { expect, it } from 'vitest';
import { 评定通关, type SettlementSnapshot } from '../settlementRules';
function grade(说明 = '', stars = [1], sides = [true], hidden = true, 主线状态 = '已完成') {
  return 评定通关(
    {
      主线状态,
      支线清单: [
        ...sides.map(ok => ({ 状态: ok ? '已完成' : '进行中', 奖励: '' })),
        { 奖励: '【晋升试炼】', 状态: '进行中' },
      ],
      隐藏任务清单: [{ 状态: hidden ? '已完成' : '进行中' }],
      成就清单: stars.map(n => ({ 名称: String(n), 难度: '★'.repeat(n), 状态: '已达成' })),
    } as SettlementSnapshot,
    说明,
  );
}
it('S 允许任意组合，排除晋升，重复成就只算一次', () => {
  const result = grade('【主线完美】', [4, 5, 6, 6]);
  expect(result.评价等级).toBe('S');
  expect(result.评价依据).toContain('4+5+6=15');
  expect(grade('【主线完美】', [4, 5, 6], [true], false).评价等级).toBe('A');
});
it('A 严格过半，满足 A 优先于重大损失', () => {
  expect(grade('【表现优异】【重大损失】', [4, 6], [true, true, false]).评价等级).toBe('A');
  expect(grade('【表现优异】', [4, 6], [true, false]).评价等级).toBe('B');
  expect(grade('【表现优异】', [4, 5]).评价等级).toBe('B');
});
it('濒死和重大损失，普通支线与星级门槛', () => {
  expect(grade('【主线完美】【战绩 精英1 首领0 隐藏0 濒死1】', [4, 5, 6]).评价等级).toBe('D');
  expect(grade('【重大损失】').评价等级).toBe('D');
  expect(grade().评价等级).toBe('B');
  expect(grade('', []).评价等级).toBe('C');
  expect(grade('', [4, 5, 6], []).评价等级).toBe('C');
});
it('区分日常收束、未完成和失败', () => {
  expect(grade('【日常结算】', [], [], false, '失败').评价等级).toBe('D');
  expect(grade('', [], [], false, '失败').评价等级).toBe('F');
  expect(() => grade('', [], [], false, '进行中')).toThrow('尚未完成');
});
