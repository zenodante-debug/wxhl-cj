import events from './events.json';

// 12.2 (2) (2) 的日期以启用的主线控制器 190371 为准，试炼路线来自 220。
// dates 使用 2025 年 MMDD，逗号分隔复现窗口，尾部 - 表示持续，空串表示无固定日期。
export const catalog = events;
export type StoryEvent = (typeof events)[number];
export const filters = ['全部', '当期', '主线', '试炼', '条件'] as const;
export type Filter = (typeof filters)[number];

export function parseDate(input: string): string {
  const m = input.match(/(\d{4})[年./-]\s*(\d{1,2})[月./-]\s*(\d{1,2})/);
  if (!m) return '';
  const date = [m[1], m[2].padStart(2, '0'), m[3].padStart(2, '0')].join('-');
  const value = new Date(date + 'T00:00:00Z');
  return Number.isFinite(value.valueOf()) && value.toISOString().slice(0, 10) === date ? date : '';
}

const key = (mmdd: string) => '2025-' + mmdd.slice(0, 2) + '-' + mmdd.slice(2);
export function displayDate(iso: string) {
  return iso.slice(5).replace('-', '.');
}
export function season(iso: string) {
  if (!iso) return '条件触发';
  if (iso >= '2025-12-12') return '终局';
  if (iso >= '2025-11-14') return '第 51 赛季';
  if (iso >= '2025-08-12') return '第 50 赛季';
  return '第 49 赛季';
}
export function buildTimeline(date: string, filter: Filter, search: string) {
  const query = search.trim().toLowerCase();
  const buckets = new Map<
    string,
    { start: string; trials: boolean; entries: { event: StoryEvent; period: string; active: boolean }[] }
  >();
  for (const event of catalog) {
    if (filter === '条件' && event.dates) continue;
    if (filter === '主线' && event.kind !== '主线') continue;
    if (filter === '试炼' && event.kind !== '试炼') continue;
    if (
      query &&
      ![
        event.title,
        event.kind,
        event.summary,
        event.condition,
        ...(event.tasks ?? []),
        ...(event.routes ?? []),
        event.id,
      ]
        .join(' ')
        .toLowerCase()
        .includes(query)
    )
      continue;
    for (const range of event.dates.split(',')) {
      const [from, to = from] = range.split('-');
      const start = from ? key(from) : '';
      const end = to ? key(to) : '';
      const active = !!(date && start && date >= start && (!end || date <= end));
      if (filter === '当期' && !active) continue;
      const trials = !!event.routes;
      const id = (start || 'z') + (trials ? 'b' : 'a');
      if (!buckets.has(id)) buckets.set(id, { start, trials, entries: [] });
      const period = !start
        ? '条件触发'
        : displayDate(start) + (!end ? ' 起' : end === start ? '' : ' – ' + displayDate(end));
      buckets.get(id)!.entries.push({ event, period, active });
    }
  }
  return [...buckets].sort(([a], [b]) => a.localeCompare(b)).map(([id, bucket]) => ({ id, ...bucket }));
}
