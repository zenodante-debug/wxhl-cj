import { describe, expect, it } from 'vitest';
import type { Listing } from '../api';
import { BROWSE_PAGE_SIZE, filterListings, matchesSearch, type BrowseQuery } from '../browseQuery';

// ================================================================
// 逛市场 · 列表过滤（类型/阶位/品质 + 搜索词）
// 筛选语义与 MarketView 原来的三个条件完全一致（原样搬入），
// 搜索是新增：名称 / 描述 / 卖家名 任一命中即保留。
// ================================================================

function mk(partial: Partial<Listing> & { item: Partial<Listing['item']> & { 名称: string } }): Listing {
  return {
    id: partial.id ?? Math.random().toString(36).slice(2),
    client: partial.client ?? 'c-test',
    seller: partial.seller ?? '测试卖家',
    tier: partial.tier ?? '一阶',
    kind: partial.kind ?? 'goods',
    qty: partial.qty ?? 1,
    price: partial.price ?? 100,
    created: partial.created ?? 0,
    ...partial,
    item: { ...partial.item } as Listing['item'],
  };
}

const 剑 = mk({ item: { 名称: '狼牙短剑', 品质: '蓝色', 类型: '武器', 阶位: '一阶', 伤害骰: '1d6' }, seller: '林千尺' });
const 甲 = mk({ item: { 名称: '黑铁胸甲', 品质: '金色', 类型: '防具', 阶位: '二阶' }, seller: '苏离' });
const 戒 = mk({ item: { 名称: '翡翠戒指', 品质: '紫色', 类型: '饰品', 阶位: '三阶', 描述: '泛着微光的旧物' }, seller: '林千尺' });
const 药 = mk({ item: { 名称: '治疗药剂', 品质: '蓝色', 描述: '回复少量生命' }, seller: '阿妙' });

const ALL = [剑, 甲, 戒, 药];
const Q = (partial: Partial<BrowseQuery>): BrowseQuery => ({ category: 'all', tier: 'all', quality: 'all', q: '', ...partial });

describe('filterListings · 三个既有筛选条件（语义不变）', () => {
  it('全 all + 空搜索 → 原样返回全部', () => {
    expect(filterListings(ALL, Q({}))).toEqual(ALL);
  });

  it('按类型筛：武器 / 防具 / 饰品 / 道具', () => {
    expect(filterListings(ALL, Q({ category: '武器' }))).toEqual([剑]);
    expect(filterListings(ALL, Q({ category: '防具' }))).toEqual([甲]);
    expect(filterListings(ALL, Q({ category: '饰品' }))).toEqual([戒]);
    expect(filterListings(ALL, Q({ category: '道具' }))).toEqual([药]);
  });

  it('按阶位筛：键是归一位阶下标（0=一阶 1=二阶 2=三阶）', () => {
    expect(filterListings(ALL, Q({ tier: '0' }))).toEqual([剑, 药]); // 药无阶位 → 回退卖家阶位一阶
    expect(filterListings(ALL, Q({ tier: '1' }))).toEqual([甲]);
    expect(filterListings(ALL, Q({ tier: '2' }))).toEqual([戒]);
  });

  it('按品质筛：含全部 9 档品质与灰色封印解包', () => {
    expect(filterListings(ALL, Q({ quality: '蓝色' }))).toEqual([剑, 药]);
    expect(filterListings(ALL, Q({ quality: '金色' }))).toEqual([甲]);
    expect(filterListings(ALL, Q({ quality: '紫色' }))).toEqual([戒]);
    const 绿刃 = mk({ item: { 名称: '精铁刀', 品质: '绿色', 类型: '武器' } });
    const 红封刃 = mk({ item: { 名称: '血印剑', 品质: '红色封印', 类型: '武器' } });
    const 黑刃 = mk({ item: { 名称: '畸变镰', 品质: '黑色', 类型: '武器' } });
    const 灰封 = mk({ item: { 名称: '胚胎甲', 品质: '灰色封印(紫色)', 类型: '防具' } });
    const ext = [...ALL, 绿刃, 红封刃, 黑刃, 灰封];
    expect(filterListings(ext, Q({ quality: '绿色' }))).toEqual([绿刃]);
    expect(filterListings(ext, Q({ quality: '红封' }))).toEqual([红封刃]);
    expect(filterListings(ext, Q({ quality: '黑色' }))).toEqual([黑刃]);
    expect(filterListings(ext, Q({ quality: '紫色' }))).toEqual([戒, 灰封]);
  });

  it('组合筛选是 AND：蓝色武器只留剑', () => {
    expect(filterListings(ALL, Q({ category: '武器', quality: '蓝色' }))).toEqual([剑]);
    expect(filterListings(ALL, Q({ category: '防具', quality: '蓝色' }))).toEqual([]);
  });
});

describe('matchesSearch · 名称 / 描述 / 卖家任一命中', () => {
  it('命中物品名称', () => {
    expect(matchesSearch(剑, '狼牙')).toBe(true);
    expect(matchesSearch(剑, '胸甲')).toBe(false);
  });

  it('命中描述文本', () => {
    expect(matchesSearch(药, '回复')).toBe(true);
    expect(matchesSearch(戒, '微光')).toBe(true);
    expect(matchesSearch(剑, '微光')).toBe(false);
  });

  it('命中卖家名', () => {
    expect(matchesSearch(剑, '林千尺')).toBe(true);
    expect(matchesSearch(剑, '苏离')).toBe(false);
  });

  it('忽略大小写与首尾空格', () => {
    const 英文 = mk({ item: { 名称: 'Iron Sword', 品质: '蓝色', 类型: '武器' } });
    expect(matchesSearch(英文, 'iron')).toBe(true);
    expect(matchesSearch(英文, '  SWORD  ')).toBe(true);
  });

  it('空搜索词 / 纯空格 → 不过滤', () => {
    expect(matchesSearch(剑, '')).toBe(true);
    expect(matchesSearch(剑, '   ')).toBe(true);
  });

  it('描述缺失不炸（undefined 字段安全）', () => {
    expect(matchesSearch(剑, '狼牙')).toBe(true);
    expect(matchesSearch(剑, '不存在的词')).toBe(false);
  });
});

describe('filterListings · 搜索与筛选叠加', () => {
  it('搜索词参与过滤', () => {
    expect(filterListings(ALL, Q({ q: '林千尺' }))).toEqual([剑, 戒]);
    expect(filterListings(ALL, Q({ q: '治疗' }))).toEqual([药]);
  });

  it('搜索 + 类型叠加：先筛类型再搜词', () => {
    expect(filterListings(ALL, Q({ category: '饰品', q: '林千尺' }))).toEqual([戒]);
    expect(filterListings(ALL, Q({ category: '武器', q: '林千尺' }))).toEqual([剑]);
    expect(filterListings(ALL, Q({ category: '道具', q: '林千尺' }))).toEqual([]);
  });

  it('搜索无结果 → 空数组（界面出「没有符合搜索的挂单」）', () => {
    expect(filterListings(ALL, Q({ q: '绝版神器' }))).toEqual([]);
  });
});

describe('BROWSE_PAGE_SIZE', () => {
  it('每页 50 条', () => {
    expect(BROWSE_PAGE_SIZE).toBe(50);
  });
});
