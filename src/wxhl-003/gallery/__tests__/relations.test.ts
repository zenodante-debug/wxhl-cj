// src/wxhl-003/gallery/__tests__/relations.test.ts
// 好感度读取：契约者.人际关系（键名与 statusbar/core.ts 在用的一致）
import { afterEach, describe, expect, it } from 'vitest';
import { readRelations } from '../relations';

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
