import { describe, expect, test } from 'vitest';
import { GENERIC_TAG } from '../resource';
import { buildEntries, loadResources, loadResourcesFromNames, type WorldbookSource } from '../worldbook';

const 血族 = {
  name: '资源·血统｜血族',
  content:
    '## 元数据\n  品质序列: 白 → 银\n  阶位序列: 一阶 → 三阶\n  获取: 初拥\n\n## 阶位表\n| 阶 | 加成 |\n| --- | --- |\n| 一阶 | STR+5 / AGI+3 |',
};
const 事件 = { name: '事件_火影', content: '不是资源' };
const 手枪 = { name: '资源·物品｜高斯手枪系列', content: '## 元数据\n  品质序列: 绿\n\n高斯武器。' };

describe('buildEntries', () => {
  test('过滤非资源条目并解析字段', () => {
    const entries = buildEntries([{ book: '无限回廊10.0版', entries: [血族, 事件, 手枪] }]);
    expect(entries).toHaveLength(2);
    expect(entries[0].name).toBe('血族');
    expect(entries[0].category).toBe('血统');
    expect(entries[0].quality).toContain('白');
    expect(entries[0].id).toBe('无限回廊10.0版::资源·血统｜血族');
    expect(entries[0].tags.length).toBeGreaterThan(0);
    expect(entries[1].tags).toEqual([GENERIC_TAG]);
  });

  test('跨书同名条目去重，保留先出现的', () => {
    const 旧版血族 = { ...血族, content: '旧版内容' };
    const entries = buildEntries([
      { book: '书A', entries: [血族] },
      { book: '书B', entries: [旧版血族] },
    ]);
    expect(entries).toHaveLength(1);
    expect(entries[0].id).toBe('书A::资源·血统｜血族');
  });
});

describe('loadResources', () => {
  const makeSource = (overrides: Partial<WorldbookSource>): WorldbookSource => ({
    charWorldbookNames: () => ({ primary: null, additional: [] }),
    getWorldbook: () => Promise.resolve([]),
    ...overrides,
  });

  test('未绑定任何世界书返回空数组不抛错', async () => {
    expect(await loadResources(makeSource({}))).toEqual([]);
  });

  test('单本读取失败时其余书仍返回', async () => {
    const source = makeSource({
      charWorldbookNames: () => ({ primary: '坏书', additional: ['好书'] }),
      getWorldbook: name => (name === '坏书' ? Promise.reject(new Error('不存在')) : Promise.resolve([血族])),
    });
    const entries = await loadResources(source);
    expect(entries).toHaveLength(1);
    expect(entries[0].name).toBe('血族');
  });

  test('primary 与 additional 合并读取', async () => {
    const source = makeSource({
      charWorldbookNames: () => ({ primary: '主书', additional: ['副书'] }),
      getWorldbook: name => Promise.resolve(name === '主书' ? [血族] : [手枪]),
    });
    const entries = await loadResources(source);
    expect(entries.map(e => e.name).sort()).toEqual(['血族', '高斯手枪系列'].sort());
  });

  test('loadResourcesFromNames 只读取给定名单并合并', async () => {
    const source = makeSource({
      getWorldbook: name => Promise.resolve(name === '资源库' ? [血族] : Promise.reject(new Error('不该读'))),
    });
    const entries = await loadResourcesFromNames(source, ['资源库']);
    expect(entries.map(e => e.name)).toEqual(['血族']);
  });

  test('charWorldbookNames 返回 additional 缺失时按空数组处理', async () => {
    const source = makeSource({
      charWorldbookNames: () => ({ primary: '主书' }) as { primary: string; additional: string[] },
      getWorldbook: name => Promise.resolve(name === '主书' ? [血族] : []),
    });
    const entries = await loadResources(source);
    expect(entries.map(e => e.name)).toEqual(['血族']);
  });
});
