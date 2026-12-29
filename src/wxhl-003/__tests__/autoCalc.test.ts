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

  it('01+05 规则：契约者主 CON 生命倍率、S49 C1 新手折半、无暇赴死、超重惩罚、防重复计强化、仅敌意增长补当前值', () => {
    const stat_data: any = {
      契约者: {
        赛季信息: { 当前赛季: 49, 当前副本周期: 1 },
        头部: { 阶位: '二阶', 等级: 25, CR: 3 },
        职业: { 名称: '铁壁守卫', 主属性加成: { 属性: 'CON', 值: 5 } },
        属性: { 基础: { STR: 10, AGI: 10, CON: 20, PER: 5 } },
        装备: {
          躯干: { 名称: '板甲', 装备防御: 20, 强化等级: 5, 装备闪避: 0, 负重: 60 },
        },
        衍生属性: { HP_当前: 500, HP_最大: 500, MP_当前: 0, MP_最大: 0, 耐力_当前: 100, 耐力_最大: 100 },
        状态: { 特殊状态: {} },
        特殊资源: { 其他: { 世界敌意: { 当前: 0 } } },
        副本角色: {
          新手怪: {
            类型: '杂兵',
            构筑: 'STR_CON 重装堡垒 [敌意基值 STR/AGI/CON/PER=10/5/10/5]',
            头部: { 阶位: '一阶', 等级: 5 },
            属性: { 基础: { STR: 10, AGI: 6, CON: 10, PER: 5 } },
            衍生属性: { HP_当前: 0, HP_最大: 0 },
          },
          豁免怪: {
            类型: 'BOSS',
            构筑: 'STR_CON 【新手保护豁免】',
            头部: { 阶位: '一阶', 等级: 10 },
            属性: { 基础: { STR: 10, AGI: 5, CON: 10, PER: 5 } },
            衍生属性: { HP_当前: 0, HP_最大: 0 },
            状态: { 特殊状态: { 无暇赴死: '清空防御' } },
          },
        },
      },
    };

    recalcAllEntities(stat_data);
    const p = stat_data.契约者;
    // 实际CON = 20+5=25, 二阶修正 = (25-5)*2 = 40; rawHp = (40+5)*15 = 675; 二阶主CON ×1.20 = 810
    expect(p.衍生属性.HP_最大).toBe(810);
    // 非敌意增长且 oldHpMax=500 > 0：HP_当前保持 500 不自动补满
    expect(p.衍生属性.HP_当前).toBe(500);
    // 装备强化等级 5 不重复加到防御：defBase = floor(45*0.2)+20 = 29; 真防T = 2(CON20)+floor(40*3/100)=1 => 3; 实际防御=32
    expect(p.衍生属性.常驻真实防御).toBe(3);
    expect(p.衍生属性.防御).toBe(32);
    // 上限 50kg，每 5kg 一档。60kg 扣 30%，移动基础为 5 + floor(10/5) + 5。
    expect(p.衍生属性.闪避值).toBeCloseTo(9.8, 6);
    expect(p.衍生属性.移动距离).toBeCloseTo(8.4, 6);

    // S49 C1 新手折半：CON=10(修正5) -> raw=(5+5)*8=80 -> 折半 40; AGI=6(修正1) -> 闪避=10.35
    const mob = stat_data.契约者.副本角色.新手怪;
    expect(mob.衍生属性.HP_最大).toBe(40);
    expect(mob.衍生属性.HP_当前).toBe(40);
    expect(mob.衍生属性.闪避值).toBe(10.35);

    // 豁免怪不折半且无暇赴死清空防御与真防
    const boss = stat_data.契约者.副本角色.豁免怪;
    expect(boss.衍生属性.HP_最大).toBe(200);
    expect(boss.衍生属性.防御).toBe(0);
    expect(boss.衍生属性.常驻真实防御).toBe(0);

    // 模拟世界敌意拉高新手怪基础 CON（10 -> 15，修正 5 -> 10，raw 120 -> 折半 60），差值 +20 补进 HP_当前
    mob.衍生属性.HP_当前 = 30;
    const old = _.cloneDeep(stat_data);
    stat_data.契约者.特殊资源.其他.世界敌意.当前 = 50;
    mob.属性.基础.CON = 15;
    recalcAllEntities(stat_data, old);
    expect(mob.衍生属性.HP_最大).toBe(60);
    expect(mob.衍生属性.HP_当前).toBe(50);
  });

  it.each([
    [2.9, '漠视'], [3, '观察'], [4, '观察'], [4.1, '关注'], [6, '关注'],
    [6.1, '重视'], [8, '重视'], [8.1, '期待'], [9.9, '期待'], [10, '炼狱'],
  ])('CR %s 的状态栏态度与结算一致', (CR, 态度) => {
    const c = { 头部: { CR, 回廊态度: '' } };
    recalcAllEntities({ 契约者: c });
    expect(c.头部.回廊态度).toBe(态度);
  });

  it.each(['死亡', '濒死', '稳定'])('首次读取零血%s者不补满，稳定保留濒死记录', 状态 => {
    const 记录 = { 说明: '成功2，失败1，已稳定' };
    const c = {
      状态: { 生命状态: 状态, 特殊状态: 状态 === '死亡' ? {} : { 濒死判定: 记录 } },
      衍生属性: { HP_当前: 0, HP_最大: 0, MP_当前: 0, 耐力_当前: 0 },
    };
    recalcAllEntities({ 契约者: c });
    expect(c.衍生属性).toMatchObject({ HP_当前: 0, MP_当前: 0, 耐力_当前: 0 });
    expect(c.状态.生命状态).toBe(状态 === '死亡' ? '死亡' : '濒死');
    if (状态 !== '死亡') expect(c.状态.特殊状态.濒死判定).toEqual(记录);
  });

  it('敌意只补同装备同状态的正差，刷新、重复事件、单独变身换装和零血不补', () => {
    const data: any = { 契约者: {
      赛季信息: { 当前赛季: 49, 当前副本周期: 1 },
      特殊资源: { 其他: { 世界敌意: { 当前: 10 } } },
      副本角色: { '狼.甲': {
        类型: 'BOSS', 构筑: '[敌意基值 STR/AGI/CON/PER=5/5/20/10]',
        属性: { 基础: { STR: 5, AGI: 5, CON: 22, PER: 11 } },
        衍生属性: { HP_最大: 220, HP_当前: 40, MP_当前: 5, 耐力_当前: 10 },
      } },
    } };
    recalcAllEntities(data);
    const c = data.契约者, mob = c.副本角色['狼.甲'];
    const old = _.cloneDeep(data);
    mob.装备 = { 头部: { 主属性: 'CON', 主属性加成: 5 } };
    mob.衍生属性.MP额外加成 = 100;
    mob.属性.基础 = { STR: 6, AGI: 6, CON: 24, PER: 12 };
    c.特殊资源.其他.世界敌意.当前 = 20;
    recalcAllEntities(data, old);
    const 补后 = { HP_当前: 60, MP_当前: 15, 耐力_当前: 30 };
    expect(mob.衍生属性).toMatchObject(补后);
    recalcAllEntities(data, old);
    const same = _.cloneDeep(data);
    mob.装备.头部.主属性加成 = 10;
    mob.衍生属性.耐力额外加成 = 50;
    recalcAllEntities(data, same);
    recalcAllEntities(data);
    expect(mob.衍生属性).toMatchObject(补后);
    for (const 状态 of ['死亡', '濒死']) {
      const previous = _.cloneDeep(data);
      mob.状态.生命状态 = 状态;
      mob.衍生属性.HP_当前 = 0;
      c.特殊资源.其他.世界敌意.当前 += 10;
      recalcAllEntities(data, previous);
      expect(mob.衍生属性).toMatchObject({ ...补后, HP_当前: 0 });
      expect(mob.状态.生命状态).toBe(状态);
    }
  });
});
