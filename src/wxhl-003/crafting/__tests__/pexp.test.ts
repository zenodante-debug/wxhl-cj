import { describe, expect, it } from 'vitest';
import { computePexp, type PexpInput } from '../pexp';

const base: PexpInput = { 操作: '制作', 品质: '蓝色', 目标阶位: 3, 玩家阶位: 3, 结果: '成功' };

describe('工匠 PEXP', () => {
  it.each([['白色', 10], ['绿色', 20], ['蓝色', 35], ['金色', 60], ['紫色', 100]] as const)(
    '%s 基数与加成', (品质, n) => {
      expect(computePexp({ ...base, 品质 }, 0).实发).toBe(n);
      expect(computePexp({ ...base, 品质, 结果: '精制' }, 0).实发).toBe(Math.floor(n * 1.25));
      expect(computePexp({ ...base, 品质, 结果: '杰作' }, 0).实发).toBe(Math.floor(n * 1.5));
    });
  it.each(['重铸', '灰熔'] as const)('%s 只取替代基数', 操作 => {
    expect(computePexp({ ...base, 操作, 品质: '紫色', 结果: '精制' }, 0).实发).toBe(100);
    expect(computePexp({ ...base, 操作, 结果: '杰作' }, 0).实发).toBe(120);
    expect(computePexp({ ...base, 操作, 自助终端: true }, 0).实发).toBe(0);
  });
  it('升品同阶以上才结算，250 封顶', () => {
    expect(computePexp({ ...base, 操作: '同阶升品', 目标阶位: 4 }, 220)).toMatchObject({ 实发: 30, 累计: 250 });
    expect(computePexp(base, 250).实发).toBe(0);
    expect(computePexp(base, NaN).实发).toBe(0);
    for (const patch of [
      { 目标阶位: 2 }, { 操作: '拆装' }, { 操作: '自助终端' }, { 结果: '大失败' }, { 结果: '失败' },
    ] as const) expect(computePexp({ ...base, ...patch }, 12)).toMatchObject({ 实发: 0, 累计: 12 });
  });
});
