import { describe, expect, test, vi } from 'vitest';
import { DEFAULT_DIFFICULTY } from '../difficulty';
import { DEFAULT_EJS_CONTROLLER } from '../ejsController';
import { emptySlot } from '../picker';
import {
  defaultForm,
  loadDifficulty,
  loadEjsController,
  migrateForm,
  persistDifficulty,
  persistEjsController,
  store,
} from '../store';
import { emptyTraits } from '../traitsRules';

describe('migrateForm', () => {
  test('空对象 → 全默认', () => {
    expect(migrateForm({})).toEqual(defaultForm());
    expect(migrateForm(null)).toEqual(defaultForm());
    expect(migrateForm('垃圾')).toEqual(defaultForm());
  });

  test('默认值形态：四维全 5、四槽位 emptySlot', () => {
    const form = defaultForm();
    expect(form.attrs).toEqual({ str: 5, agi: 5, con: 5, per: 5 });
    expect(form.bloodline).toEqual(emptySlot());
    expect(form.talent).toEqual(emptySlot());
    expect(form.gear).toEqual(emptySlot());
    expect(form.profession).toEqual(emptySlot());
  });

  test('旧版平面存档：gear/notes 落入对应槽位 freeText，trait 被丢弃', () => {
    const old = {
      name: '张三',
      trait: '冷静的法医',
      gear: '一把沙漠之鹰手枪',
      question: '回廊有尽头吗',
      notes: '现代枪械专精',
      attrs: { str: 8, agi: 7, con: 3, per: 9 },
    };
    const form = migrateForm(old);
    expect(form.name).toBe('张三');
    expect(form).not.toHaveProperty('trait');
    expect(form.background).toBeNull();
    expect(form.question).toBe('回廊有尽头吗');
    expect(form.gear).toEqual({ mode: 'free', freeText: '一把沙漠之鹰手枪', pickedId: null, pickedName: '' });
    expect(form.profession).toEqual({ mode: 'free', freeText: '现代枪械专精', pickedId: null, pickedName: '' });
    expect(form.bloodline).toEqual(emptySlot());
    expect(form.talent).toEqual(emptySlot());
    expect(form.attrs).toEqual({ str: 8, agi: 7, con: 3, per: 9 });
  });

  test('attrs 缺键补 5', () => {
    const form = migrateForm({ attrs: { str: 10 } });
    expect(form.attrs).toEqual({ str: 10, agi: 5, con: 5, per: 5 });
  });

  test('新版存档（含槽位）原样保留', () => {
    const current = {
      ...defaultForm(),
      gear: { mode: 'pick', freeText: '', pickedId: '书::资源·物品｜高斯手枪系列', pickedName: '高斯手枪系列' },
    };
    expect(migrateForm(current)).toEqual(current);
  });

  test('旧背景存档：按 swipeId 补静态摘要，燕琉璃标记夺取资格', () => {
    const form = migrateForm({
      background: { swipeId: 13, title: '燕琉璃相亲记', text: '相亲故事' },
    });
    expect(form.background?.summary).toContain('血腥钥匙');
    expect(form.background?.arrival).toBe('usurp');
  });

  test('未知背景存档：补节选摘要并默认死亡', () => {
    const form = migrateForm({
      background: { swipeId: 99, title: '未知背景', text: '你死于一场车祸。' },
    });
    expect(form.background?.summary).toContain('未收录背景摘要');
    expect(form.background?.arrival).toBe('death');
  });

  test('旧档里的林千尺新开局：迁移时按正文指纹补标题与摘要', () => {
    const form = migrateForm({
      background: {
        swipeId: 16,
        title: '2025年5月9日，深夜23点58分。',
        text: '林千尺是一阶人榜第一「无距之刃」，你捏着168亿的催收账单。',
      },
    });
    expect(form.background?.title).toBe('林千尺168亿债主');
    expect(form.background?.summary).toContain('无距之刃');
    expect(form.background?.arrival).toBe('death');
  });
});

describe('特质/专长迁移', () => {
  test('defaultForm 含空特质与专长', () => {
    expect(defaultForm().traits).toEqual({ positive: [], negative: [], feats: [] });
    expect(emptyTraits()).toEqual({ positive: [], negative: [], feats: [] });
  });

  test('缺 traits → 空', () => {
    expect(migrateForm({}).traits).toEqual(emptyTraits());
  });

  test('未知 id、同链后到者与互斥冲突项被清洗', () => {
    const form = migrateForm({ traits: { positive: ['p1', 'p2', 'bogus'], negative: ['n1'], feats: ['f1'] } });
    expect(form.traits).toEqual({ positive: ['p1'], negative: [], feats: ['f1'] });
  });

  test('合法 traits 原样保留', () => {
    const form = migrateForm({ traits: { positive: ['p1'], negative: ['n5'], feats: ['f1'] } });
    expect(form.traits).toEqual({ positive: ['p1'], negative: ['n5'], feats: ['f1'] });
  });
});

describe('身份序列迁移', () => {
  test('默认身份为守约者（常规契约者）', () => {
    expect(defaultForm().identity).toBe('contractee');
    expect(migrateForm({}).identity).toBe('contractee');
  });

  test('合法身份原样保留（入侵者）', () => {
    expect(migrateForm({ identity: 'invader' }).identity).toBe('invader');
  });

  test('非法身份回落守约者', () => {
    expect(migrateForm({ identity: 'garbage' }).identity).toBe('contractee');
  });
});

describe('难度独立持久化', () => {
  test('默认难度值', () => {
    expect(DEFAULT_DIFFICULTY).toBe('default');
    expect(store.difficulty).toBe('default');
  });

  test('persistDifficulty 写入 cc_difficulty_v1，loadDifficulty 读回并校验非法值', () => {
    const mem = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => mem.get(key) ?? null,
      setItem: (key: string, value: string) => mem.set(key, value),
      removeItem: (key: string) => mem.delete(key),
    });
    try {
      persistDifficulty('reality');
      expect(mem.get('cc_difficulty_v1')).toBe('reality');
      expect(loadDifficulty()).toBe('reality');
      mem.set('cc_difficulty_v1', 'garbage');
      expect(loadDifficulty()).toBe('default');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  test('重置表单不影响已选难度（两者独立）', () => {
    store.difficulty = 'reality';
    store.form = defaultForm();
    expect(store.difficulty).toBe('reality');
    store.difficulty = 'default';
  });
});

describe('EJS 控制器独立持久化', () => {
  test('默认 EJS 控制器值', () => {
    expect(DEFAULT_EJS_CONTROLLER).toBe('full');
    expect(store.ejsController).toBe('full');
  });

  test('persistEjsController 写入 cc_ejs_controller_v1，loadEjsController 读回并校验非法值', () => {
    const mem = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => mem.get(key) ?? null,
      setItem: (key: string, value: string) => mem.set(key, value),
      removeItem: (key: string) => mem.delete(key),
    });
    try {
      persistEjsController('pure');
      expect(mem.get('cc_ejs_controller_v1')).toBe('pure');
      expect(loadEjsController()).toBe('pure');
      mem.set('cc_ejs_controller_v1', 'garbage');
      expect(loadEjsController()).toBe('full');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  test('重置表单不影响已选 EJS 控制器（两者独立）', () => {
    store.ejsController = 'mech';
    store.form = defaultForm();
    expect(store.ejsController).toBe('mech');
    store.ejsController = 'full';
  });
});

describe('新增字段与自定义/元旦后宫背景迁移', () => {
  test('openingStyle / guidePacing / skipSquadSync 校验与默认回落', () => {
    expect(migrateForm({ openingStyle: 'serious', guidePacing: 'concise', skipSquadSync: true })).toMatchObject({
      openingStyle: 'serious',
      guidePacing: 'concise',
      skipSquadSync: true,
    });
    expect(migrateForm({ openingStyle: 'bad', guidePacing: 'bad' })).toMatchObject({
      openingStyle: 'humor',
      guidePacing: 'standard',
      skipSquadSync: false,
    });
  });

  test('元旦后宫背景与自定义背景迁移时原样保留配置', () => {
    const migrated = migrateForm({
      background: {
        swipeId: -2,
        title: '元旦后宫 · 1人通讯录',
        text: '',
        summary: '元旦早晨',
        arrival: 'custom',
        arrivalText: '半年历练',
        source: 'harem',
        haremConfig: {
          characters: [{ name: '凌绯', title: '赤足凶虎', affection: 79 }],
          date: '2026年1月1日',
          time: '清晨08:00',
          location: '回廊个人空间·元旦清晨',
          halfYearNote: '',
        },
      },
    });
    expect(migrated.background?.source).toBe('harem');
    expect(migrated.background?.haremConfig?.characters).toHaveLength(1);
    expect(migrated.background?.arrivalText).toBe('半年历练');
  });
});
