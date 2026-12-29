import { expect, it } from 'vitest';
import { RANK_BOARDS, personalStanding } from '../forumRank';

it('第48季各榜按席位连续列出，公开字段不混入人物身份', () => {
  expect(RANK_BOARDS.map(b => b.items.length)).toEqual([20, 20, 20, 20, 10]);
  for (const b of RANK_BOARDS) {
    expect(b.title).toContain('第48季终榜');
    b.items.forEach((row, index) => {
      expect(Number(row.rank)).toBe(index + 1);
      expect(Object.keys(row)).toEqual(['rank', 'name', 'lv', 'team']);
      expect(row.team).toBe('无');
    });
  }
  expect(RANK_BOARDS[0].items[5].name).toBe('「翠风追猎者」');
  expect(RANK_BOARDS[3].items[0].name).toBe('「终幕小丑」');
  expect(RANK_BOARDS[4].items[9].lv).toBe('100');
});

it('个人排名只读存档，满级不自动登顶，跨阶后不重排', () => {
  const actor = { 头部: { 姓名: '真名', 等级: 100 }, 资格分: 0, 排行榜: { 当前排名: '未上榜' } };
  expect(personalStanding(actor)).toContain('未上榜');
  actor.排行榜.当前排名 = '第19名';
  expect(personalStanding(actor)).toBe('我的同阶排名 · 第19名　资格分 0');
  expect(personalStanding({ 头部: actor.头部 })).toContain('暂无记录');
  expect(personalStanding(null)).toContain('暂未读到');
});
