import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { useCraftingStore } from '../store';
import { prepareAmmo, type AmmoDesign } from '../ammo';
import { STANDARD_GOODS_RECIPES, 配方Schema } from '../recipes';
import { remodelNumbers } from '../remodel';
import { generateBlueprint, type DesignTarget } from '../blueprintAI';

const { roll, ai } = vi.hoisted(() => ({ roll: vi.fn(), ai: vi.fn() }));
vi.mock('../../dice', async original => ({ ...(await original<typeof import('../../dice')>()), rollDie: roll }));
vi.mock('../../store', () => ({
  aiGenerate: ai, extractJSON: JSON.parse, getActiveCfg: () => ({ url: 'test', apiKey: 'test' }), useForumStore: () => ({}),
}));

let chat: string;
let mvu: any;
let store: ReturnType<typeof useCraftingStore>;
const player = () => mvu.stat_data.契约者;
const storage = new Map<string, string>();
const save = vi.fn(async (v: any) => { mvu = structuredClone(v); });
const skill = { 分类: '高级', 等级: 5, 阶位: '二阶' };
const sword = {
  名称: '短剑', 类型: '武器', 品质: '白色', 阶位: '一阶', 强化等级: 5, 数量: 1, 效果: { 炎: '伤害+10' }, 描述: '剑',
};
const core = { 名称: '精铁', 类型: '材料', 品质: '绿色', 阶位: '一阶', 数量: 100 };
const ammo: AmmoDesign = {
  名称: '月痕', 阶位: 1, 品质: '绿色', 口径弹型: '9mm', 适配枪械: '夜莺', 效果描述: '伤害+99%',
  触发条件: '命中时', 消耗: '1发', 限制: '每日1次', 核心材料: '精铁',
};
const upgrade = {
  目标: JSON.stringify(['装备', '主武器']), 操作: '同阶升品' as const, 材料: [{ 物品名: '精铁', 数量: 3 }],
};
const batch = {
  配方: STANDARD_GOODS_RECIPES.find(r => r.名称 === '基础治疗药剂')!, 子类型: '', 副属性: 'AGI' as const,
  阶位: 1, 数量: 5, 核心材料名: ['月光草'], 越阶材料: false, 劣质材料: false,
};
beforeEach(() => {
  chat = '聊天 / A';
  storage.clear();
  roll.mockReset().mockReturnValue(20);
  ai.mockReset();
  save.mockClear();
  mvu = { stat_data: {
    系统日志: [],
    契约者: {
      头部: { 姓名: '工匠', 阶位: '一阶' }, 当前世界: '回廊',
      职业: { 名称: '锻造师', PEXP_当前: 7 }, 通用技能: { 锻造: { ...skill }, 工程: { ...skill }, 炼金: { ...skill } },
      属性: { 基础: { STR: 7, PER: 7 } }, 衍生属性: { HP_当前: 30 },
      装备: { 主武器: structuredClone(sword) },
      背包: { 精铁: { ...core }, 月光草: { 名称: '月光草', 类型: '材料', 数量: 500 } },
    },
  } };
  vi.stubGlobal('getVariables', () => ({}));
  vi.stubGlobal('replaceVariables', vi.fn());
  vi.stubGlobal('getCurrentMessageId', () => 1);
  vi.stubGlobal('Mvu', { getMvuData: () => structuredClone(mvu), replaceMvuData: save });
  vi.stubGlobal('toastr', { error: vi.fn(), warning: vi.fn(), success: vi.fn() });
  vi.stubGlobal('SillyTavern', { getCurrentChatId: () => chat });
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  });
  setActivePinia(createPinia());
  store = useCraftingStore();
  store.syncFromMvu();
});
afterEach(() => vi.unstubAllGlobals());

describe('升品与改造事务', () => {
  it('已装备无词条也能预览，提交仅一次，保留强化，加杰作 PEXP', async () => {
    player().装备.主武器.效果 = {};
    const prev = await store.remodelPrepare(upgrade);
    expect(prev, store.remodelError).toMatchObject({ dc: 20, coefficient: 1, base: 7, skill: 5, after: { 品质: '绿色' } });
    expect(save).not.toHaveBeenCalled();
    expect(roll).not.toHaveBeenCalled();
    expect(player().背包.精铁.数量).toBe(100);
    expect(await store.remodelCommit()).toMatchObject({ success: true, result: '杰作', pexp: 30 });
    expect(player().装备.主武器).toMatchObject({ 品质: '绿色', 强化等级: 5, 伤害骰: '2d8', 效果: {} });
    expect(player().背包.精铁.数量).toBe(97);
    expect(player().职业.PEXP_当前).toBe(37);
    expect(await store.remodelCommit()).toBeNull();
    expect(save).toHaveBeenCalledTimes(1);
  });
  it('堆叠底胚仅分离一件，保留已有词条，原堆叠不变品', async () => {
    player().背包.短剑 = { ...sword, 数量: 2 };
    await store.remodelPrepare({ ...upgrade, 目标: JSON.stringify(['背包', '短剑']) });
    await store.remodelCommit();
    expect(player().背包.短剑).toEqual(sword);
    expect(player().背包['短剑·改造']).toMatchObject({ 品质: '绿色', 数量: 1, 效果: sword.效果 });
  });
  it.each([[1, '大失败', 97, 20], [2, '失败', 98, 30]] as const)('骰面 %i 保留原装，结算损失', async (d, result, left, hp) => {
    roll.mockReturnValue(d);
    await store.remodelPrepare(upgrade);
    expect(await store.remodelCommit()).toMatchObject({ success: false, result });
    expect(player().装备.主武器).toEqual(sword);
    expect(player().背包.精铁.数量).toBe(left);
    expect(player().衍生属性.HP_当前).toBe(hp);
    expect(player().背包.白色废料?.数量).toBe(d === 2 ? 1 : undefined);
    expect(player().职业.PEXP_当前).toBe(7);
    expect(store.cyclePexp).toBe(0);
  });
  it('升蓝强制校验目标图纸、技能、职业与目标材料', async () => {
    player().装备.主武器.品质 = '绿色';
    expect(await store.remodelPrepare(upgrade)).toBeNull();
    expect(store.remodelError).toContain('图纸');
    store.配方库.剑 = 配方Schema.parse({
      名称: '剑', 来源: '图纸', 行业: '锻造', 成品类型: '装备', 装备子类: '武器', 品质: '蓝色', 阶位: 1,
      材料: [], 技能要求: { 分类: '高级', 等级: 1 }, 参照模板: '短剑',
    });
    expect(await store.remodelPrepare(upgrade)).toBeNull();
    expect(store.remodelError).toContain('素材');
    player().背包.精铁.品质 = '蓝色';
    player().职业.名称 = '厨师';
    expect(await store.remodelPrepare(upgrade)).toBeNull();
    expect(store.remodelError).toContain('职业');
    player().职业.名称 = '锻造师';
    player().通用技能.锻造.分类 = '基础';
    expect(await store.remodelPrepare(upgrade)).toBeNull();
    expect(store.remodelError).toContain('高级');
    player().通用技能.锻造.分类 = '高级';
    expect(await store.remodelPrepare(upgrade)).toMatchObject({ dc: 28 });
    delete store.配方库.剑;
    expect(await store.remodelCommit()).toBeNull();
    expect(save).not.toHaveBeenCalled();
  });
  it('预览后存档漂移或切换聊天，整个提交作废', async () => {
    await store.remodelPrepare(upgrade);
    player().背包.精铁.数量--;
    expect(await store.remodelCommit()).toBeNull();
    await store.remodelPrepare(upgrade);
    chat = 'B';
    expect(await store.remodelCommit()).toBeNull();
    expect(save).not.toHaveBeenCalled();
  });
  it('强化取目标阶位表，设施与成绩取玩家阶位系数，不发经验', async () => {
    player().头部.阶位 = '二阶';
    player().装备.主武器.品质 = '绿色';
    player().个人产业 = { 当前店铺: { 设施清单: { 台: '中级工作台' } } };
    roll.mockReturnValue(10);
    const prev = await store.remodelPrepare({
      目标: upgrade.目标, 行业: '锻造', 操作: '强化', 效果: '炎', 数值: [remodelNumbers('伤害+10')[0].id],
    });
    expect(prev).toMatchObject({ dc: 18, coefficient: 2 });
    const out = await store.remodelCommit();
    expect(out?.score).toBeCloseTo((9 / 19 + 0.5) * 22 * 2);
    expect(player().装备.主武器.效果.炎).toBe('伤害+12');
    expect(player().职业.PEXP_当前).toBe(7);
  });
  it('银色追加效果按紫色列与顶级设施检定', async () => {
    player().装备.主武器.品质 = '银色';
    player().背包.精铁.品质 = '银色';
    player().个人产业 = { 当前店铺: { 设施清单: { 台: '顶级全套工坊' } } };
    ai.mockResolvedValue(JSON.stringify({ 效果: { 名称: '月光', 类型: '常驻', 描述: '夜间发光' } }));
    const prev = await store.remodelPrepare({ 目标: upgrade.目标, 行业: '锻造', 操作: '追加效果', 文字: '发光' });
    expect(prev, store.remodelError).toMatchObject({ dc: 40 });
    await store.remodelCommit();
    expect(player().装备.主武器.效果.月光).toBe('夜间发光');
    expect(store.cyclePexp).toBe(0);
  });
});

describe('铭刻与图纸', () => {
  it('蓝图纸可定制，绿图纸不调用 AI', async () => {
    const target: DesignTarget = {
      名称: '月痕', 成品类型: '道具', 装备子类: '', 行业: '工程', 品质: '蓝色', 阶位: 1, 种类: '', 核心材料: ['精铁'], 设计要求: '弹药',
    };
    ai.mockResolvedValue(JSON.stringify({ 道具类型: '弹药', 材料: [{ 类别: '金属', 数量: 1, 核心: true }] }));
    expect(await generateBlueprint(target)).toMatchObject({ ok: true, 数据: { 配方: { 品质: '蓝色' } } });
    expect((await generateBlueprint({ ...target, 品质: '绿色' })).ok).toBe(false);
    expect(ai).toHaveBeenCalledTimes(1);
  });
  it('绿色铭刻入包、日志、一次结算；异名效果不能混入同一堆', async () => {
    const out = await store.craftAmmo(ammo);
    expect(out, store.lastError).toMatchObject({ 结果: '杰作', DC: { 最终: 20 } });
    expect(player().背包.月痕.描述).toContain('伤害+26%');
    expect(player().背包.月痕.描述).toContain('科技枪械 100% 继承暴击与穿甲');
    expect(player().背包.精铁.数量).toBe(99);
    expect(store.cyclePexp).toBe(30);
    expect(mvu.stat_data.系统日志[0]).toContain('工匠 PEXP +30');
    expect(await store.craftAmmo({ ...ammo, 效果描述: '发光' })).toBeNull();
    expect(save).toHaveBeenCalledTimes(1);
  });
  it('高阶铭刻校验图纸和行业，缺材料、野外或违禁不扣款', async () => {
    const blue = { ...ammo, 品质: '蓝色' as const };
    expect(await store.craftAmmo(blue)).toBeNull();
    expect(store.lastError).toContain('图纸');
    store.配方库.月痕 = { ...prepareAmmo(blue).recipe, 来源: '图纸' };
    expect(await store.craftAmmo(blue)).toBeNull();
    expect(store.lastError).toContain('职业');
    player().职业.名称 = '工程师';
    player().当前世界 = '副本';
    expect(store.facilityInfo().修正).toBe(-3);
    expect(await store.craftAmmo(blue)).toBeNull();
    expect(store.lastError).toContain('野外');
    player().当前世界 = '回廊';
    expect(await store.craftAmmo({ ...blue, 核心材料: '缺失' })).toBeNull();
    expect(await store.craftAmmo({ ...blue, 效果描述: '永久无敌' })).toBeNull();
    expect(save).not.toHaveBeenCalled();
    expect((await store.craftAmmo(blue))?.DC.最终).toBe(28);
  });
  it('无图纸普通自定义配方降档并按实际品质计经验', async () => {
    player().职业.名称 = '工程师';
    const 配方 = prepareAmmo({ ...ammo, 品质: '蓝色' }).recipe;
    const out = await store.doCraft({ ...batch, 配方, 核心材料名: ['精铁'], 数量: 1 });
    expect(out?.DC.最终).toBe(33);
    expect(player().背包.月痕.品质).toBe('绿色');
    expect(store.cyclePexp).toBe(30);
  });
});

describe('PEXP 存档与聊天隔离', () => {
  it('一次批量只计一件，持久化、封顶、换聊、清零只影响当前聊天', async () => {
    for (let i = 0; i < 18; i++) await store.doCraft(batch);
    expect(player().背包.基础治疗药剂.数量).toBe(90);
    expect(player().职业.PEXP_当前).toBe(257);
    expect(store.cyclePexp).toBe(250);
    expect(mvu.stat_data.系统日志[16]).toContain('PEXP +10');
    expect(mvu.stat_data.系统日志[17]).toContain('已达上限');
    expect(Object.keys(mvu.stat_data)).toEqual(['系统日志', '契约者']);
    expect(Object.keys(player().职业)).toEqual(['名称', 'PEXP_当前']);
    setActivePinia(createPinia());
    store = useCraftingStore();
    store.syncFromMvu();
    expect(store.cyclePexp).toBe(250);
    chat = 'B';
    store.syncFromMvu();
    expect(store.cyclePexp).toBe(0);
    await store.doCraft(batch);
    expect(store.cyclePexp).toBe(15);
    expect(store.resetPexpCycle()).toBe(true);
    expect(store.cyclePexp).toBe(0);
    expect(player().职业.PEXP_当前).toBe(272);
    chat = '聊天 / A';
    store.syncFromMvu();
    expect(store.cyclePexp).toBe(250);
  });
  it('低阶成功、失败和炸炉均不给经验', async () => {
    player().头部.阶位 = '二阶';
    await store.doCraft(batch);
    player().头部.阶位 = '一阶';
    roll.mockReturnValueOnce(2).mockReturnValueOnce(1);
    expect((await store.doCraft(batch))?.结果).toBe('失败');
    expect((await store.doCraft(batch))?.结果).toBe('大失败');
    expect(player().衍生属性.HP_当前).toBe(20);
    expect(store.cyclePexp).toBe(0);
    expect(player().职业.PEXP_当前).toBe(7);
  });
  it.each([undefined, null, '8', NaN, Infinity])('已有字段 %s 不是有限数，跳过且不补字段', async value => {
    if (value === undefined) delete player().职业.PEXP_当前;
    else player().职业.PEXP_当前 = value;
    const before = structuredClone(player().职业);
    await store.doCraft(batch);
    expect(player().职业).toEqual(before);
    expect(store.cyclePexp).toBe(0);
    expect(storage.size).toBe(0);
  });
  it('缺职业和日志不新增结构，存储不可用时仍能制作', async () => {
    delete player().职业;
    delete mvu.stat_data.系统日志;
    await store.doCraft(batch);
    expect(player()).not.toHaveProperty('职业');
    expect(mvu.stat_data).not.toHaveProperty('系统日志');
    player().职业 = { PEXP_当前: 8 };
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => { throw new Error('满'); } });
    await store.doCraft(batch);
    expect(player().职业.PEXP_当前).toBe(8);
    expect(player().背包.基础治疗药剂.数量).toBe(10);
  });
  it('落档失败归还额度，重试只发一次', async () => {
    save.mockRejectedValueOnce(new Error('写入失败'));
    expect(await store.doCraft(batch)).toBeNull();
    expect(player().职业.PEXP_当前).toBe(7);
    await store.doCraft(batch);
    expect(store.cyclePexp).toBe(15);
    expect(player().职业.PEXP_当前).toBe(22);
  });
});
