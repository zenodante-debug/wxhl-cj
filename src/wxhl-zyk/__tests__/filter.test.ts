import { describe, expect, test } from 'vitest';
import { GENERIC_TAG, type ResourceEntry } from '../resource';
import { filterEntries } from '../store';

function makeEntry(overrides: Partial<ResourceEntry>): ResourceEntry {
  return {
    id: '书::资源·技艺｜占位',
    name: '占位',
    category: '技艺',
    quality: '',
    tiers: '',
    acquire: '',
    summary: '',
    tags: [GENERIC_TAG],
    branches: null,
    content: '',
    ...overrides,
  };
}

const 血族 = makeEntry({ name: '血族', category: '血统', tags: ['坚韧行者'], content: '吸血与再生' });
const 鬼剑士 = makeEntry({ name: '鬼剑士', category: '血统', tags: ['源血法师', '重装堡垒'], branches: { 狂战士: '重装堡垒' }, content: '鬼手侵蚀' });
const 手枪 = makeEntry({ name: '高斯手枪', category: '物品', tags: [GENERIC_TAG], content: '电磁加速' });

const ALL = [血族, 鬼剑士, 手枪];

describe('filterEntries', () => {
  test('全部不过滤', () => {
    expect(filterEntries(ALL, { category: '全部', base: '全部', search: '' })).toHaveLength(3);
  });

  test('按载体大类过滤', () => {
    expect(filterEntries(ALL, { category: '血统', base: '全部', search: '' })).toHaveLength(2);
  });

  test('按构筑基底过滤时，通用资源仍然保留', () => {
    const result = filterEntries(ALL, { category: '全部', base: '源血法师', search: '' });
    expect(result.map(e => e.name).sort()).toEqual(['鬼剑士', '高斯手枪'].sort());
  });

  test('全文搜索命中名称与正文', () => {
    expect(filterEntries(ALL, { category: '全部', base: '全部', search: '吸血' }).map(e => e.name)).toEqual(['血族']);
    expect(filterEntries(ALL, { category: '全部', base: '全部', search: '高斯' }).map(e => e.name)).toEqual(['高斯手枪']);
    expect(filterEntries(ALL, { category: '全部', base: '全部', search: '不存在的关键词' })).toHaveLength(0);
  });

  test('搜索大小写不敏感', () => {
    const 英文 = makeEntry({ name: 'Ex-Calibrun', category: '物品', content: 'SWORD' });
    expect(filterEntries([英文], { category: '全部', base: '全部', search: 'sword' })).toHaveLength(1);
  });

  test('三个维度同时生效（交集）', () => {
    expect(filterEntries(ALL, { category: '血统', base: '源血法师', search: '鬼' }).map(e => e.name)).toEqual(['鬼剑士']);
  });
});
