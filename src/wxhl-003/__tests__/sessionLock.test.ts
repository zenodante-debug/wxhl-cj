import { afterEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { 解析本场, 解析成长场次 } from '../crTable';
import { rollBuild, rollRewards } from '../dice';
import { 入场锁档, 拆分说明, 编辑主线说明, 结算场次 } from '../sessionLock';
import { recalcAllEntities, subscribeAutoCalc } from '../statusbar/autoCalc';
import { useDungeonGenStore } from '../store';

const 玩家 = { 姓名: '星', 等级: 18, 阶位: '一阶', CR: 4.3, 军衔: '列兵', 晋升试炼: false };
const 初始 = '【战绩 精英0 首领0 隐藏0 濒死0】';
function 档案(说明: string, 周期 = 5, 赛季 = 49) {
  return {
    头部: { ...玩家 }, 赛季信息: { 当前赛季: 赛季, 当前副本周期: 周期 },
    当前副本元数据: { 副本名称: '回声' }, 当前副本任务: { 主线任务: { 说明, 状态: '已完成' } },
  };
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('05 进本首行、战绩和正文', () => {
  it.each([['43', 4.3], ['30', 3], ['100', 10], ['4.3', 4.3], ['3', 3], ['10', 1]] as const)(
    '新旧 CR%s 均读作 %s', (cr, expected) => {
      for (const header of [`【本场 S49 C1 普通 R0 CR${cr} T1 L18 在场】`, `【本场 S49 C1 CR${cr} T1 L18】`]) {
        expect(解析成长场次(档案(header + '开场', 3, 50))).toEqual({ 新手: true, 锁定: [18, '一阶', expected] });
      }
    },
  );

  it.each([
    [4, '战争', 0, 30], [9, '战争', 0, 30], [5, '中期', 1, 43], [10, '终期', 15, 43],
    [5, '普通', 0, 43], [10, '普通', 0, 43],
  ] as const)('候场 C%i %s R%i', (cycle, kind, route, cr) => {
    const id = `S49 C${cycle} ${kind} R${route}`;
    const c = 档案(`【候场 ${id}】`, cycle);
    const { 说明 } = 入场锁档(c, 玩家, '目标');
    expect(说明).toBe(`【本场 ${id} CR${cr} T1 L18 在场】\n${初始}\n目标`);
    expect(c.头部.CR).toBe(4.3);
  });

  it.each(['C3 战争 R0', 'C9 战争 R1', 'C10 中期 R3', 'C5 终期 R3', 'C5 中期 R0', 'C10 终期 R16', 'C1 普通 R1'])(
    '拒绝无效组合 %s', id => {
      expect(解析本场(`【本场 S49 ${id} CR43 T1 L18 在场】`)).toBeNull();
      expect(() => 入场锁档(档案(`【候场 S49 ${id}】`), 玩家, '目标')).toThrow(/候场/);
    },
  );

  it('无赛季或 12.0 缺省 S21 按开局 S49，剧情日期可定位到新季，L 使用本阶保底', () => {
    const c = { 赛季信息: { 当前副本周期: 3 } };
    expect(入场锁档(c, { ...玩家, 阶位: '三阶' }, '目标').说明).toContain('S49 C3 普通 R0 CR43 T3 L41');
    expect(入场锁档(档案('', 2, 21), 玩家, '目标').锁.赛季).toBe(49);
    expect(入场锁档({ ...c, 当前时间: { 现实日期: '2025年8月12日' } }, 玩家, '').锁.赛季).toBe(50);
  });

  it('同场重写只换正文，保留难度、战绩、已领、表现和已结，编辑不能伪造机器头', () => {
    const 头 = '【本场 S49 C5 中期 R3 CR43 T1 L18 已结】';
    const 战绩 = '【战绩 精英2 首领1 隐藏0 濒死1】';
    const 标记 = ['【RP已领=影狼2】', '【已领 EXP100】', '【主线完美】', '【表现优异】', '【重大损失】', '【日常结算】'];
    const 旧 = [头, '旧正文', ...标记, 战绩].join('\n');
    const 输入 = `【本场 S49 C4 普通 R0 CR90 T2 L30 在场】\n${初始}\n新正文`;
    const next = 入场锁档(档案(旧), { ...玩家, CR: 10, 等级: 20 }, 输入);
    const 期望 = [头, 战绩, ...标记, '新正文'].join('\n');
    expect(next.说明).toBe(期望);
    expect(编辑主线说明(旧, 输入)).toBe(期望);
    expect(拆分说明(期望).正文).toBe('新正文');
    expect(() => 结算场次(档案(期望))).toThrow(/已结/);
    const 滞留 = { ...档案(旧, 2, 50), 当前世界: '副本' };
    expect(入场锁档(滞留, 玩家, 输入).说明).toBe(期望);
    expect(入场锁档(档案(旧, 6), 玩家, 输入).说明).toBe(`【本场 S49 C6 普通 R0 CR43 T1 L18 在场】\n${初始}\n新正文`);
    expect(入场锁档(档案(旧, 5, 50), 玩家, 输入).说明).toBe(`【本场 S50 C5 普通 R0 CR43 T1 L18 在场】\n${初始}\n新正文`);
  });

  it('在场、滞留和读取均不清场，真实离本才清理并保留终局、队友及其他资源', () => {
    const note = `【本场 S49 C5 中期 R3 CR43 T1 L18 已结】\n${初始}\n【终局开启】`;
    const c: any = {
      ...档案(note), 当前世界: '副本', 其他契约者名单: { 甲: {} }, 固有角色名单: { 乙: {} },
      特殊资源: { 其他: { 世界敌意: { 当前: 12 }, 印记: { 当前: 1 } } }, 小队: { 成员: { 丙: {} } },
    };
    recalcAllEntities({ 契约者: c });
    expect(c.当前副本任务.主线任务.说明).toBe(note);
    const old = _.cloneDeep(c);
    c.当前世界 = '回廊';
    recalcAllEntities({ 契约者: c });
    expect(c.固有角色名单).toEqual({ 乙: {} });
    c.当前副本任务.主线任务.说明 = '无'; // 同一事件中 AI 先清空主线，也必须保留旧档的终局标记。
    recalcAllEntities({ 契约者: c }, { 契约者: old });
    expect(c.当前副本任务.主线任务.说明).toBe('【终局开启】');
    expect(c.固有角色名单).toEqual({});
    expect(c.其他契约者名单).toEqual({});
    expect(c.小队.成员.丙).toBeDefined();
    expect(c.特殊资源.其他).toEqual({ 印记: { 当前: 1 } });
  });
});

function 模拟存档(c: any) {
  setActivePinia(createPinia());
  const vars = { stat_data: { 契约者: c } };
  vi.stubGlobal('SillyTavern', { getCurrentChatId: () => 'lock' });
  vi.stubGlobal('getCurrentMessageId', () => -1);
  vi.stubGlobal('waitGlobalInitialized', async () => {});
  vi.stubGlobal('toastr', { info: vi.fn(), success: vi.fn(), error: vi.fn() });
  vi.stubGlobal('getVariables', () => vars);
  vi.stubGlobal('Mvu', { getMvuData: () => vars, replaceMvuData: vi.fn(), events: { VARIABLE_UPDATE_ENDED: 'updated' } });
  return vars;
}

describe('进本与代算入口', () => {
  it.each(['random', 'threeChoice', 'oldDungeon', 'freeText', 'custom'] as const)('%s 写入同一首行契约', async 途径键 => {
    const c = 档案('【候场 S49 C5 中期 R3】');
    模拟存档(c);
    const store = useDungeonGenStore();
    store.rolledDungeons = [{
      id: 1, build: rollBuild(5, '一阶').build, rewards: rollRewards().rewards, 途径信息: { 途径键 },
      result: { 副本名称: '回声', 主线任务: { 名称: '目标', 说明: '抵达出口' },
        支线任务: [], 世界事件: [], 隐藏任务: [], 副本成就: [], 固有角色: [], 其他契约者: [] },
    } as any];
    expect(await store.writeToSave(1), store.lastError).toBe(true);
    expect(c.当前副本任务.主线任务.说明).toBe(`【本场 S49 C5 中期 R3 CR43 T1 L18 在场】\n${初始}\n抵达出口`);
    expect(c.头部.CR).toBe(4.3);
    c.当前副本任务.主线任务.说明 = c.当前副本任务.主线任务.说明.replace('在场', '已结');
    const 已结档: any = c;
    已结档.其他契约者名单 = { 乙: { 状态: '死亡' } };
    已结档.当前副本任务.支线任务 = { 任务: { 状态: '已完成' } };
    expect(await store.writeToSave(1)).toBe(true);
    expect(已结档.其他契约者名单.乙.状态).toBe('死亡');
    expect(已结档.当前副本任务.支线任务.任务.状态).toBe('已完成');
    expect(已结档.当前副本任务.主线任务.说明).toContain('已结】');
  });

  it('S49 C1 Lv.20 BOSS 回读超时只代算隔离副本，覆盖已漂移的日历信息', async () => {
    vi.useFakeTimers();
    const c: any = 档案('【本场 S49 C1 普通 R0 CR30 T1 L18 在场】', 2, 50);
    模拟存档(c);
    const store = useDungeonGenStore();
    const 数据 = { 名称: '敌.甲', 等级: 20, 阶位: '一阶', 类型: 'BOSS', 构筑: 'CON_STR',
      属性基础: { STR: 11, AGI: 8, CON: 36, PER: 8 } };
    store.rolledDungeons = [{ id: 1, enemies: [{ 数据 }] } as any];
    const ok = store.writeEnemies([0]);
    await vi.runAllTimersAsync();
    expect(await ok, store.lastError).toBe(true);
    const 面板 = store.current!.enemies![0].面板;
    expect(面板).toContain('[生命|360/360 | MP: 30/30]');
    expect(面板).not.toContain('720/720');
    expect(c.副本角色['敌.甲'].属性.实际).toBeUndefined();
    expect(c.副本角色['敌.甲'].衍生属性.HP_最大).toBeUndefined();
    expect(Mvu.replaceMvuData).toHaveBeenCalledTimes(1);
  });

  it('同时打开外壳和状态栏只有一个 MVU 订阅，使用事件旧值且只写回一次', async () => {
    const vars = 模拟存档({ ...档案('', 2), 特殊资源: { 其他: { 世界敌意: { 当前: 50 } } },
      副本角色: { 狼: { 类型: '精英', 构筑: '[敌意基值 STR/AGI/CON/PER=10/5/10/10]',
        属性: { 基础: { STR: 15, AGI: 7, CON: 15, PER: 15 } },
        衍生属性: { HP_当前: 30, HP_最大: 100, 耐力_当前: 20, MP_当前: 10 } } } });
    const old = _.cloneDeep(vars);
    old.stat_data.契约者.特殊资源.其他.世界敌意.当前 = 0;
    const stop = vi.fn(), on = vi.fn((_event: string, _fn: (...args: any[]) => Promise<void>) => ({ stop }));
    vi.stubGlobal('eventOn', on);
    const a = subscribeAutoCalc(vi.fn()), b = subscribeAutoCalc(vi.fn());
    try {
      expect(on).toHaveBeenCalledTimes(1);
      await on.mock.calls[0][1](vars, old);
      expect(vars.stat_data.契约者.副本角色.狼.衍生属性).toMatchObject({ HP_当前: 80, MP_当前: 60, 耐力_当前: 70 });
      expect(Mvu.replaceMvuData).toHaveBeenCalledTimes(1);
    } finally {
      a.stop();
      b.stop();
    }
    expect(stop).toHaveBeenCalledOnce();
  });
});
