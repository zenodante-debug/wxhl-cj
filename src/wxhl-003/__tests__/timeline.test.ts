import { expect, it } from 'vitest';
import { buildTimeline, catalog, parseDate } from '../timeline/catalog';

function entries(date: string) {
  return buildTimeline(date, '当期', '').flatMap(g => g.entries.map(row => row.event.id));
}
it('收录全部事件、试炼路线和势力委托，按窗口排序', () => {
  const rows = buildTimeline('', '全部', '');
  const ids = rows.flatMap(g => g.entries.map(r => r.event.id));
  expect(new Set(ids).size).toBe(80);
  expect(catalog).toHaveLength(80);
  expect(catalog.flatMap(e => e.tasks ?? [])).toHaveLength(27);
  expect(rows.filter(g => g.trials).map(g => g.entries.length)).toEqual([15, 14, 15, 14]);
  expect(rows.at(-1)?.start).toBe('');
  expect(catalog.every(e => e.summary && e.condition)).toBe(true);
});
it('以故事日期和开放窗口判断当期，未定日支线不冒充已发生的事件', () => {
  expect(parseDate('2025年6月7日')).toBe('2025-06-07');
  expect(parseDate('2025/2/30')).toBe('');
  expect(entries('')).toEqual([]);
  expect(entries('2025-06-07')).toContain(43);
  expect(entries('2025-09-09')).not.toContain(43);
  expect(entries('2025-06-08')).toEqual(expect.arrayContaining([37, 159, 172, 184]));
  expect(entries('2025-06-08')).not.toContain(91);
  expect(entries('2025-12-11')).toContain(40);
  expect(entries('2025-12-12')).toContain(83);
  expect(entries('2025-12-12')).not.toContain(40);
});
it('可按支线人物、任务名称及试炼路线查找', () => {
  expect(buildTimeline('', '条件', '克洛伊')[0].entries[0].event.id).toBe(180);
  expect(buildTimeline('', '条件', '瞑目')[0].entries[0].event.id).toBe(197);
  expect(buildTimeline('', '试炼', '中忍考试')).toHaveLength(4);
});
