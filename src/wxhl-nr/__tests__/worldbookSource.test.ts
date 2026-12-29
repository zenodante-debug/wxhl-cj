import { describe, expect, test } from 'vitest';
import { candidateWorldbookNames, mergeWorldbookNames, needsResourceCandidateScan } from '../worldbookSource';

describe('mergeWorldbookNames', () => {
  test('合并 additional/globals/chat，去重且排除 primary', () => {
    expect(
      mergeWorldbookNames({
        primary: '主书',
        additional: ['副书', '主书'],
        globals: ['全局书', '副书'],
        chatBook: '聊天书',
      }),
    ).toEqual({ primary: '主书', additional: ['副书', '全局书', '聊天书'] });
  });

  test('additional / globals 缺失或非数组时安全降级', () => {
    expect(
      mergeWorldbookNames({
        primary: '主书',
        additional: undefined,
        globals: undefined,
        chatBook: null,
      }),
    ).toEqual({ primary: '主书', additional: [] });
  });
});

describe('candidateWorldbookNames', () => {
  const bound = { primary: '主书', additional: ['资源库10.6'] };

  test('只挑未绑定且名称像资源库的世界书', () => {
    const all = ['主书', '资源库10.6', '无限回廊mod', '无关书'];
    expect(candidateWorldbookNames(all, bound)).toEqual(['无限回廊mod']);
  });

  test('没有名称匹配时，小书库场景可回退扫描全部未绑定书', () => {
    const all = ['主书', '资源库10.6', '甲书', '乙书'];
    expect(candidateWorldbookNames(all, bound, { fallbackToAll: true })).toEqual(['甲书', '乙书']);
  });

  test('大书库场景不回退扫描全部', () => {
    const all = Array.from({ length: 30 }, (_, i) => `书${i}`);
    expect(candidateWorldbookNames(all, bound, { fallbackToAll: true })).toEqual([]);
  });
});

describe('needsResourceCandidateScan', () => {
  test('主书名含「回廊」但没有资源库 → 需要候选扫描', () => {
    expect(needsResourceCandidateScan({ primary: '无限回廊10.5.3版_主书', additional: [] })).toBe(true);
  });

  test('附加书里已有资源库 → 不扫描', () => {
    expect(
      needsResourceCandidateScan({
        primary: '无限回廊10.5.3版_主书',
        additional: ['无限回廊10.6版_资源库'],
      }),
    ).toBe(false);
  });

  test('附加书叫「无限回廊mod」但没有明显资源字样 → 仍扫描', () => {
    expect(
      needsResourceCandidateScan({
        primary: '无限回廊10.5.3版_主书',
        additional: ['无限回廊mod'],
      }),
    ).toBe(true);
  });
});
