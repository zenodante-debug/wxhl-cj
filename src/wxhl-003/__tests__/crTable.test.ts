import { describe, expect, it } from 'vitest';
import {
  CR表,
  CR区间,
  回廊态度,
  生机评估,
  保底等级,
  基准等级,
  基准等级偏移,
  敌人等级上限,
  敌人锚定,
  结算倍率,
} from '../crTable';

/**
 * 11.1 版世界书（uid62-72 / uid137 §四）的 7 档模型。旧实现用 `Math.floor(CR)` 分档,
 * 在 4.x / 6.x / 8.x / 9.x 会落到低一档 —— 下面每一条都按**值**断言, 钉住「按区间判」。
 */
describe('CR区间 · 区间边界（逐条）', () => {
  const 态度 = (cr: number) => CR区间(cr).态度;

  it('十一条边界逐条对上（含 9.0 / 9.1 期待子档分界）', () => {
    expect(态度(2.9)).toBe('漠视');
    expect(态度(3.0)).toBe('观察');
    expect(态度(4.0)).toBe('观察');
    expect(态度(4.1)).toBe('关注');
    expect(态度(6.0)).toBe('关注');
    expect(态度(6.1)).toBe('重视');
    expect(态度(8.0)).toBe('重视');
    expect(态度(8.1)).toBe('期待');
    expect(态度(9.0)).toBe('期待');
    expect(态度(9.1)).toBe('期待'); // 第二期待子档, 态度口径不变
    expect(态度(9.9)).toBe('期待');
    expect(态度(10.0)).toBe('炼狱');
  });

  it('floor 会错档的区间内部值, 全部按新表判（4.x / 6.x / 8.x / 9.x）', () => {
    // 旧实现: floor(4.3)=4 → 观察; floor(6.2)=6 → 关注; floor(8.4)=8 → 重视; floor(9.5)=9 → 首期待档。
    for (const cr of [4.1, 4.3, 4.9]) expect(态度(cr)).toBe('关注');
    for (const cr of [6.1, 6.2, 6.9]) expect(态度(cr)).toBe('重视');
    for (const cr of [8.1, 8.4, 8.9]) expect(态度(cr)).toBe('期待');
    expect(基准等级偏移(9.0)).toBe(12);
    expect(基准等级偏移(9.1)).toBe(20);
  });

  it('区间下界含入（1.0 是首档, 不是表外）', () => {
    expect(态度(1.0)).toBe('漠视');
    expect(基准等级偏移(1.0)).toBe(0);
  });

  it('0.1 的整数倍（CR 的实际取值粒度）全域都能查到档, 不会抛错', () => {
    for (let i = 10; i <= 100; i++) {
      const cr = i / 10;
      expect(() => CR区间(cr)).not.toThrow();
      expect(CR表).toContain(CR区间(cr));
    }
  });
});

describe('CR区间 · 区间缝隙归下一档（保守侧）', () => {
  // 表是 [1.0,2.9] [3.0,4.0] [4.1,6.0] [6.1,8.0] [8.1,9.0] [9.1,9.9] [10.0,10.0],
  // 相邻档之间有 0.1 宽的缝。CR 的实际取值是 k×0.5 + m×0.3, 即 0.1 的整数倍,
  // 所以缝里的值**不可达** —— 但行为必须定义且钉住, 否则将来 CR 算法一改就会静默错档。
  it('2.95 / 4.05 / 6.05 / 8.05 / 9.05 / 9.95 一律归**下一档**, 不是上一档', () => {
    expect(CR区间(2.95).态度).toBe('观察');
    expect(CR区间(4.05).态度).toBe('关注');
    expect(CR区间(6.05).态度).toBe('重视');
    expect(CR区间(8.05).态度).toBe('期待');
    expect(CR区间(9.05).态度).toBe('期待');
    expect(CR区间(9.95).态度).toBe('炼狱');
  });

  it('缝隙的偏移也跟着下一档走（不是上一档）', () => {
    expect(基准等级偏移(2.95)).toBe(2);   // 不是 0
    expect(基准等级偏移(4.05)).toBe(4);   // 不是 2
    expect(基准等级偏移(6.05)).toBe(8);   // 不是 4
    expect(基准等级偏移(8.05)).toBe(12);  // 不是 8
    expect(基准等级偏移(9.05)).toBe(20);  // 不是 12
    expect(基准等级偏移(9.95)).toBe(35);  // 不是 20
  });
});

describe('CR区间 · 下限与稳健性（不抛错）', () => {
  it('0 / 负数 / NaN 一律归首档（漠视 = 下限）', () => {
    // NaN 单列: `NaN <= x` 恒 false, 不显式挡的话它会一路穿到**末档**（炼狱 ×15.0）——
    // 一个「读坏了的值」反而拿到最狠的倍率, 方向正好反了。
    expect(CR区间(0).态度).toBe('漠视');
    expect(CR区间(-1).态度).toBe('漠视');
    expect(CR区间(-0.5).态度).toBe('漠视');
    expect(CR区间(-Infinity).态度).toBe('漠视');
    expect(CR区间(NaN).态度).toBe('漠视');
    expect(CR区间(NaN).结算倍率).toBe(1.0);
    expect(CR区间(NaN).基准等级偏移).toBe(0);
  });

  it('超出上限的值归末档（炼狱）, 不抛错', () => {
    expect(CR区间(10.5).态度).toBe('炼狱');
    expect(CR区间(99).态度).toBe('炼狱');
    expect(CR区间(Infinity).态度).toBe('炼狱');
  });
});

describe('CR区间 · 难度列只剩基准等级偏移 + 封顶（用户删掉了词条与属性强化）', () => {
  it('七档偏移逐条对上（+0 / +2 / +4 / +8 / +12 / +20 / +35）', () => {
    expect(基准等级偏移(1.0)).toBe(0);
    expect(基准等级偏移(3.0)).toBe(2);
    expect(基准等级偏移(4.1)).toBe(4);
    expect(基准等级偏移(6.1)).toBe(8);
    expect(基准等级偏移(8.1)).toBe(12);
    expect(基准等级偏移(9.1)).toBe(20);
    expect(基准等级偏移(10.0)).toBe(35);
  });

  it('偏移随 CR 单调不降（没有哪一档会掉回去）', () => {
    let 上 = -Infinity;
    for (const 档 of CR表) {
      expect(档.基准等级偏移).toBeGreaterThanOrEqual(上);
      上 = 档.基准等级偏移;
    }
  });

  it('每档只有这六个口径字段, 没有词条 / 属性强化之类的残留列', () => {
    const 允许 = new Set(['下界', '上界', '态度', '生机评估', '基准等级偏移', '封顶类型', '结算倍率']);
    for (const 档 of CR表) {
      for (const k of Object.keys(档)) expect(允许.has(k)).toBe(true);
    }
  });

  it('封顶随 CR 单调放开：本阶 → 本阶+10 → 下一阶 → 下两阶', () => {
    expect(CR区间(1.0).封顶类型).toBe('本阶');
    expect(CR区间(6.1).封顶类型).toBe('本阶');
    expect(CR区间(8.1).封顶类型).toBe('本阶+10');
    expect(CR区间(9.1).封顶类型).toBe('下一阶');
    expect(CR区间(10.0).封顶类型).toBe('下两阶');
  });
});

describe('CR区间 · 结算倍率七档逐条', () => {
  it('100% / 120% / 150% / 300% / 600% / 600% / 1500%（两个期待子档同 600%）', () => {
    expect(结算倍率(1.0)).toBe(1.0);
    expect(结算倍率(2.9)).toBe(1.0);
    expect(结算倍率(3.0)).toBe(1.2);
    expect(结算倍率(4.0)).toBe(1.2);
    expect(结算倍率(4.1)).toBe(1.5);
    expect(结算倍率(6.0)).toBe(1.5);
    expect(结算倍率(6.1)).toBe(3.0);
    expect(结算倍率(8.0)).toBe(3.0);
    expect(结算倍率(8.1)).toBe(6.0);
    expect(结算倍率(9.0)).toBe(6.0);
    expect(结算倍率(9.1)).toBe(6.0);
    expect(结算倍率(9.9)).toBe(6.0);
    expect(结算倍率(10.0)).toBe(15.0);
  });

  it('倍率随 CR 单调不降', () => {
    let 上 = -Infinity;
    for (const 档 of CR表) {
      expect(档.结算倍率).toBeGreaterThanOrEqual(上);
      上 = 档.结算倍率;
    }
  });
});

describe('CR区间 · 生机评估七档逐条', () => {
  it('正常运转 / 略有风险 / 危机四伏 / 险象环生 / 九死一生 / 九死一生·极危 / 十死无生', () => {
    expect(生机评估(1.0)).toBe('正常运转');
    expect(生机评估(2.9)).toBe('正常运转');
    expect(生机评估(3.0)).toBe('略有风险');
    expect(生机评估(4.1)).toBe('危机四伏');
    expect(生机评估(6.1)).toBe('险象环生');
    expect(生机评估(8.1)).toBe('九死一生');
    expect(生机评估(9.0)).toBe('九死一生');
    expect(生机评估(9.1)).toBe('九死一生·极危');
    expect(生机评估(9.9)).toBe('九死一生·极危');
    expect(生机评估(10.0)).toBe('十死无生');
  });

  it('态度与生机评估是两个不同的口径, 不许互相顶替', () => {
    // 态度进结算（面板 ## CR态度 / 存档 头部.回廊态度）; 生机评估只进 prompt 做氛围。
    // 两个期待子档的**态度**相同、**生机评估**不同 —— 正是这里最容易抄错。
    for (const 档 of CR表) {
      expect(档.态度).not.toBe('');
      expect(档.生机评估).not.toBe('');
      expect(档.态度).not.toBe(档.生机评估);
      expect(回廊态度(档.下界)).toBe(档.态度);
      expect(生机评估(档.下界)).toBe(档.生机评估);
    }
    expect(CR区间(9.0).态度).toBe(CR区间(9.1).态度);
    expect(CR区间(9.0).生机评估).not.toBe(CR区间(9.1).生机评估);
  });
});

describe('保底等级 · max(玩家等级, 20×T−19)', () => {
  it('玩家等级高于本阶起始级时取玩家等级', () => {
    expect(保底等级(11, '一阶')).toBe(11);
    expect(保底等级(37, '二阶')).toBe(37);
    expect(保底等级(50, '三阶')).toBe(50);
  });

  it('玩家等级低于本阶起始级时抬到 20×T−19', () => {
    expect(保底等级(1, '一阶')).toBe(1);    // 20×1−19 = 1
    expect(保底等级(5, '三阶')).toBe(41);   // 20×3−19 = 41
    expect(保底等级(5, '五阶')).toBe(81);   // 20×5−19 = 81
  });

  it('认不出的位阶按一阶兜底（与 buildMatchPool 的失败策略同款）', () => {
    expect(保底等级(11, '超脱')).toBe(11);
    expect(保底等级(11, '')).toBe(11);
  });
});

describe('基准等级 · 两处调用点的唯一来源', () => {
  it('基准等级 = 保底等级 + CR 档偏移（不是裸的玩家等级）', () => {
    expect(基准等级(11, '一阶', 4.5)).toBe(15);   // 关注档 +4
    expect(基准等级(11, '一阶', 1.0)).toBe(11);   // 漠视档 +0
    expect(基准等级(11, '一阶', 3.0)).toBe(13);   // 观察档 +2
    expect(基准等级(11, '一阶', 6.1)).toBe(19);   // 重视档 +8
    expect(基准等级(11, '一阶', 8.1)).toBe(23);   // 期待档 +12
    expect(基准等级(11, '一阶', 9.1)).toBe(31);   // 期待·极危档 +20
    expect(基准等级(11, '一阶', 10.0)).toBe(46);  // 炼狱档 +35
    // 位阶抬底: 三阶新人 5 级 → 保底 41
    expect(基准等级(5, '三阶', 1.0)).toBe(41);
    // 反退化: 三档以上都真正加了偏移, 不是「怎么写都等于玩家等级」
    expect(基准等级(11, '一阶', 4.5)).not.toBe(11);
    expect(基准等级(11, '一阶', 10.0)).not.toBe(11);
  });

  it('同一组输入反复调必得同一结果（同源函数本身）', () => {
    // 「同源」保证的是这一点: 只要 mapToVariables 与 buildEnemyPrompt 都调它,
    // 写进存档的基准等级与敌人按以生成的基准等级就不可能漂移。
    for (const cr of [1.0, 2.9, 3.0, 4.1, 4.3, 6.2, 8.4, 9.5, 9.9, 10.0]) {
      expect(基准等级(37, '二阶', cr)).toBe(基准等级(37, '二阶', cr));
      expect(基准等级(37, '二阶', cr)).toBe(保底等级(37, '二阶') + 基准等级偏移(cr));
    }
  });

  it('偏移恒为非负整数（写进存档的是等级, 不该出现小数/负数）', () => {
    for (const 档 of CR表) {
      expect(Number.isInteger(档.基准等级偏移)).toBe(true);
      expect(档.基准等级偏移).toBeGreaterThanOrEqual(0);
    }
  });
});

describe('敌人锚定 · 11.1 公式等级 = min(round(保底×系数)+偏移, 封顶)', () => {
  it('一阶 Lv.11 @ CR 8.5：保底 11、偏移 +12、封顶 30', () => {
    const a = 敌人锚定(11, '一阶', 8.5);
    expect(a.保底).toBe(11);
    expect(a.偏移).toBe(12);
    expect(a.上限).toBe(30); // 本阶+10 = 20×1+10
    expect(a.杂兵).toBe(19); // round(11×0.6)=7 → 7+12
    expect(a.精英).toBe(22); // round(11×0.9)=10 → 10+12
    expect(a.BOSS).toBe(25); // round(11×1.2)=13 → 13+12
    expect(a.态度).toBe('期待');
    expect(a.生机评估).toBe('九死一生');
  });

  it('三阶 Lv.50 @ CR 10.0：保底 50、偏移 +35、封顶 100', () => {
    const a = 敌人锚定(50, '三阶', 10.0);
    expect(a.保底).toBe(50);
    expect(a.偏移).toBe(35);
    expect(a.上限).toBe(100); // 下两阶 = 20×(3+2)
    expect(a.杂兵).toBe(65);  // round(30)+35
    expect(a.精英).toBe(80);  // round(45)+35
    expect(a.BOSS).toBe(95);  // round(60)+35
  });

  it('低阶炼狱会被封顶夹住（一阶 @ CR 10.0 封顶 60）', () => {
    const a = 敌人锚定(11, '一阶', 10.0);
    expect(a.上限).toBe(60); // 20×(1+2)
    expect(a.杂兵).toBe(42); // round(6.6)=7 → 7+35
    expect(a.精英).toBe(45); // round(9.9)=10 → 10+35
    expect(a.BOSS).toBe(48); // round(13.2)=13 → 13+35
    // 封顶真正生效的样例: 五阶满级 @ CR 2.9（本阶封顶 100）
    const cap = 敌人锚定(100, '五阶', 2.9);
    expect(cap.上限).toBe(100);
    expect(cap.BOSS).toBe(100); // round(120) 被夹到 100
  });

  it('保底抬底对锚定同样生效（三阶 Lv.5 → 保底 41）', () => {
    const a = 敌人锚定(5, '三阶', 4.5);
    expect(a.保底).toBe(41);
    expect(a.杂兵).toBe(Math.min(Math.round(41 * 0.6) + 4, 60));
  });

  it('敌人等级上限（05 四/五阶封顶口径）：四阶下两阶150、五阶下一阶150/下两阶300', () => {
    expect(敌人等级上限('一阶', 1.0)).toBe(20);
    expect(敌人等级上限('一阶', 8.1)).toBe(30);
    expect(敌人等级上限('一阶', 9.1)).toBe(40);
    expect(敌人等级上限('三阶', 10.0)).toBe(100);
    expect(敌人等级上限('四阶', 10.0)).toBe(150);
    expect(敌人等级上限('五阶', 9.1)).toBe(150);
    expect(敌人等级上限('五阶', 10.0)).toBe(300);
  });
});

describe('05 场次锁定与成长定级', () => {
  it('解析本场锁定头与 S49 C1 新手标记', async () => {
    const { 解析成长场次, 成长定级, CR裸值增幅 } = await import('../crTable');
    expect(CR裸值增幅(4)).toBe(10);
    expect(CR裸值增幅(8)).toBe(20);
    expect(CR裸值增幅(12)).toBe(25);
    expect(CR裸值增幅(20)).toBe(30);
    expect(CR裸值增幅(35)).toBe(0);

    const c = {
      当前副本任务: { 主线任务: { 说明: '【本场 S49 C1 CR45 T1 L11】击杀区域首领' } },
      赛季信息: { 当前赛季: 50, 当前副本周期: 3 },
    };
    expect(解析成长场次(c)).toEqual({ 新手: true, 锁定: [11, '一阶', 4.5] });

    const plan = 成长定级(c, { 等级: 20, 阶位: '二阶', CR: 1.0 }, [
      { 评价等级: 'B' },
      { 评价等级: 'S' },
      { 评价等级: 'A' },
      { 评价等级: 'S' },
    ]);
    expect(plan.新手).toBe(true);
    expect(plan.保底).toBe(11);
    expect(plan.连胜).toBe(3);
    expect(plan.连胜偏移).toBe(2);
    expect(plan.增幅).toBe(10);
    // 杂兵: round(11*0.6)=7 + 4 + 2 = 13; 精英: 10+4+2=16; BOSS: 13+4+2=19 (封顶20)
    expect(plan.杂兵).toBe(13);
    expect(plan.精英).toBe(16);
    expect(plan.BOSS).toBe(19);
  });
});

describe('CR表 · 表自身的结构不变量', () => {
  it('上界严格递增、首档从 1.0 起、末档上界为 10.0、共七档', () => {
    // 不变量一旦破了, `CR区间` 的「第一个 上界 >= cr」就会静默命中错档
    expect(CR表[0].下界).toBe(1.0);
    expect(CR表[CR表.length - 1].上界).toBe(10.0);
    for (let i = 1; i < CR表.length; i++) {
      expect(CR表[i].上界).toBeGreaterThan(CR表[i - 1].上界);
      expect(CR表[i].下界).toBeGreaterThan(CR表[i - 1].上界);
    }
    expect(CR表.length).toBe(7);
  });

  it('每档的上界都能查到它自己那一档', () => {
    for (const 档 of CR表) expect(CR区间(档.上界)).toBe(档);
  });
});
