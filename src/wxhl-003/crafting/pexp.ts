import type { CraftResult } from './craft';
import type { Quality } from './equipTables';

export const PEXP_CAP = 250;
const BASE: Record<Quality, number> = { 白色: 10, 绿色: 20, 蓝色: 35, 金色: 60, 紫色: 100 };

export interface PexpInput {
  操作: '制作' | '同阶升品' | '重铸' | '灰熔' | '拆装' | '自助终端';
  目标阶位: number;
  玩家阶位: number;
  品质: Quality;
  结果: CraftResult;
  自助终端?: boolean;
}

/** 一次成功结算计一次，批量不参与计算。 */
export function computePexp(input: PexpInput, 已累计: number) {
  const { 操作, 目标阶位, 玩家阶位, 品质, 结果 } = input;
  const eligible = 目标阶位 >= 玩家阶位 && ['成功', '精制', '杰作'].includes(结果)
    && !input.自助终端 && 操作 !== '自助终端' && 操作 !== '拆装';
  const 基数 = !eligible ? 0 : 操作 === '重铸' || 操作 === '灰熔' ? 80 : BASE[品质];
  const 加成 = (结果 === '精制' ? 0.25 : 0) + (结果 === '杰作' ? 0.5 : 0);
  const 应得 = Math.floor(基数 * (1 + 加成));
  const 累计 = Number.isSafeInteger(已累计) && 已累计 >= 0 ? Math.min(PEXP_CAP, 已累计) : PEXP_CAP;
  const 实发 = Math.min(应得, PEXP_CAP - 累计);
  return { 基数, 加成, 应得, 实发, 累计: 累计 + 实发 };
}
