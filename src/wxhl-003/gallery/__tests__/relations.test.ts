// src/wxhl-003/gallery/__tests__/relations.test.ts
// 好感度读取：契约者.人际关系（键名与 statusbar/core.ts 在用的一致）
import { afterEach, describe, expect, it } from 'vitest';
import { findRelation, readRelations } from '../relations';

afterEach(() => {
  delete (globalThis as any).Mvu;
});

describe('readRelations', () => {
  it('读到 契约者.人际关系 的记录', () => {
    (globalThis as any).Mvu = {
      getMvuData: () => ({
        stat_data: {
          契约者: {
            人际关系: {
              雪莉: { 关系: '同伴', 好感度: 45 },
            },
          },
        },
      }),
    };
    const rel = readRelations();
    expect(rel['雪莉']?.好感度).toBe(45);
    expect(rel['雪莉']?.关系).toBe('同伴');
  });

  it('Mvu 全局不存在 → 空表（读不到=没有）', () => {
    expect(readRelations()).toEqual({});
  });

  it('stat_data 缺人际关系 → 空表', () => {
    (globalThis as any).Mvu = { getMvuData: () => ({ stat_data: { 契约者: {} } }) };
    expect(readRelations()).toEqual({});
  });

  it('getMvuData 抛异常 → 空表', () => {
    (globalThis as any).Mvu = {
      getMvuData: () => {
        throw new Error('不在酒馆环境');
      },
    };
    expect(readRelations()).toEqual({});
  });
});

describe('findRelation（简写匹配）', () => {
  const rels = {
    '爱丽丝·皮尔斯': { 关系: '同伴', 好感度: 45 },
    白夜: { 关系: '', 好感度: -10 },
  };

  it('精确匹配优先', () => {
    expect(findRelation(rels, '白夜')?.好感度).toBe(-10);
  });

  it('图鉴名是变量键的前缀（爱丽丝 → 爱丽丝·皮尔斯）→ 读到', () => {
    expect(findRelation(rels, '爱丽丝')?.好感度).toBe(45);
  });

  it('变量键是图鉴名的前缀（反向简写）→ 读到', () => {
    expect(findRelation({ 爱丽丝: { 关系: '', 好感度: 7 } }, '爱丽丝·皮尔斯')?.好感度).toBe(7);
  });

  it('前缀候选不唯一 → null（宁可没有也不张冠李戴）', () => {
    const multi = { '爱丽丝·皮尔斯': { 关系: '', 好感度: 1 }, '爱丽丝·玛格': { 关系: '', 好感度: 2 } };
    expect(findRelation(multi, '爱丽丝')).toBeNull();
  });

  it('完全对不上 → null', () => {
    expect(findRelation(rels, '不存在的人')).toBeNull();
  });
});
