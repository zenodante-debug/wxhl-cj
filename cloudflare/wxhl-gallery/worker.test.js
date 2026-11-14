// cloudflare/wxhl-gallery/worker.test.js
// 角色图鉴 Worker：解析层（Task 1）+ HTTP 层（Task 2）
// fixture 是 imgur.la（Chevereto 4）线上真实抓取的列表项 HTML，结构变化时应重抓（见 README）。
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { characterOf, groupCharacters, parseListItems } from './worker.js';

const fixture = readFileSync(new URL('./fixtures/list-page.html', import.meta.url), 'utf-8');

describe('parseListItems', () => {
  it('解析真实 fixture：3 项，字段齐全', () => {
    const items = parseListItems(fixture);
    expect(items).toHaveLength(3);
    for (const it of items) {
      expect(it.id).toBeTruthy();
      expect(it.thumb).toMatch(/^https:\/\/imgur\.la\/images\//);
      expect(it.full).toMatch(/^https:\/\/imgur\.la\/images\//);
      expect(it.viewer).toBe('https://imgur.la/image/' + it.id);
      expect(typeof it.title).toBe('string');
    }
  });

  it('空 html 返回空数组（空相册/翻页结束属正常态）', () => {
    expect(parseListItems('')).toEqual([]);
    expect(parseListItems('<div class="pad"></div>')).toEqual([]);
  });

  it('列表非空但全部 data-object 损坏 → throw（图床改版要响亮失败，不能当空相册）', () => {
    const broken = '<div class="list-item fixed-size" data-object=\'{{{\'></div>';
    expect(() => parseListItems(broken)).toThrow(/解析失败|结构/);
  });

  it('单条损坏跳过，其余正常返回', () => {
    const broken = '<div class="list-item fixed-size" data-object=\'{{{\'></div>';
    const items = parseListItems(broken + fixture);
    expect(items).toHaveLength(3);
  });
});

describe('characterOf', () => {
  it('取第一个半角连字符之前的部分', () => {
    expect(characterOf('雪莉-战斗')).toBe('雪莉');
  });
  it('兼容全角连字符', () => {
    expect(characterOf('雪莉－日常')).toBe('雪莉');
  });
  it('无分隔符整段为角色名', () => {
    expect(characterOf('白夜')).toBe('白夜');
  });
  it('空标题归未命名', () => {
    expect(characterOf('')).toBe('未命名');
  });
  it('分隔符开头（前段为空）归未命名', () => {
    expect(characterOf('-foo')).toBe('未命名');
  });
});

describe('groupCharacters', () => {
  const img = (title, id) => ({
    id,
    title,
    thumb: 'https://imgur.la/images/x/' + id + '.th.jpg',
    full: 'https://imgur.la/images/x/' + id + '.jpg',
    viewer: 'https://imgur.la/image/' + id,
  });

  it('按角色分组：同角色合并，首图最新者优先，组内保持原序', () => {
    const chars = groupCharacters([img('雪莉-战斗', 'a'), img('白夜', 'b'), img('雪莉-日常', 'c')]);
    expect(chars.map(c => c.name)).toEqual(['雪莉', '白夜']);
    expect(chars[0].images.map(i => i.id)).toEqual(['a', 'c']);
    expect(chars[1].images).toHaveLength(1);
  });

  it('空输入返回空数组', () => {
    expect(groupCharacters([])).toEqual([]);
  });
});
