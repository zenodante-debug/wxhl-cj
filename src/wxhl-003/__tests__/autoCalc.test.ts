import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { recalcAllEntities, syncMvuAutoCalc } from '../statusbar/autoCalc';

describe('statusbar/autoCalc · 后台常驻自动代算', () => {
  let origMvu: unknown;

  beforeEach(() => {
    origMvu = (globalThis as any).Mvu;
  });

  afterEach(() => {
    if (origMvu === undefined) delete (globalThis as any).Mvu;
    else (globalThis as any).Mvu = origMvu;
  });

  it('为新生成的契约者与敌人补全衍生属性与满血，且第二次执行幂等返回 false', () => {
    const stat_data: any = {
      契约者: {
        头部: { 阶位: '一阶', 等级: 1, EXP_当前: 60, EXP_升级所需: 50, RP_当前: 0, 军衔: '列兵', CR: 3 },
        属性: { 基础: { STR: 5, AGI: 5, CON: 6, PER: 5 }, 未分配属性点: 0 },
        衍生属性: { HP_当前: 0, HP_最大: 0, MP_当前: 0, MP_最大: 0, 耐力_当前: 0, 耐力_最大: 0 },
        副本角色: {
          影狼: {
            类型: '精英',
            头部: { 阶位: '一阶' },
            属性: { 基础: { STR: 6, AGI: 7, CON: 6, PER: 5 } },
            衍生属性: { HP_当前: 0, HP_最大: 0 },
          },
        },
      },
    };
    expect(recalcAllEntities(stat_data)).toBe(true);
    expect(stat_data.契约者.头部.等级).toBe(2);
    expect(stat_data.契约者.属性.未分配属性点).toBe(1);
    expect(stat_data.契约者.衍生属性.HP_最大).toBeGreaterThan(0);
    expect(stat_data.契约者.衍生属性.HP_当前).toBe(stat_data.契约者.衍生属性.HP_最大);
    expect(stat_data.契约者.副本角色.影狼.衍生属性.HP_最大).toBe(60);
    expect(stat_data.契约者.副本角色.影狼.衍生属性.HP_当前).toBe(60);
    // 幂等：第二轮无变化
    expect(recalcAllEntities(stat_data)).toBe(false);
  });

  it('syncMvuAutoCalc 在有变更时写回 MVU，且支持防重入锁', async () => {
    let release!: () => void;
    const gate = new Promise<void>(r => { release = r; });
    const replaceMvuData = vi.fn(async () => { await gate; });
    const data = {
      stat_data: {
        契约者: {
          头部: { 阶位: '一阶', CR: 5 },
          属性: { 基础: { STR: 5, AGI: 5, CON: 5, PER: 5 } },
          衍生属性: { HP_当前: 0, HP_最大: 0 },
        },
      },
    };
    (globalThis as any).Mvu = {
      getMvuData: () => data,
      replaceMvuData,
    };

    const first = syncMvuAutoCalc();
    const second = syncMvuAutoCalc();
    expect(await second).toBe(false); // 重入被拦
    release();
    expect(await first).toBe(true);
    expect(replaceMvuData).toHaveBeenCalledTimes(1);
    // 第三次幂等无写入
    expect(await syncMvuAutoCalc()).toBe(false);
    expect(replaceMvuData).toHaveBeenCalledTimes(1);
  });
});
