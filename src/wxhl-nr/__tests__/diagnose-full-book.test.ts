/** 全量世界书诊断：真实 10.3 资源库跑四槽筛选，定位命中数过少的原因（skipIf 文件不存在） */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import { parseCarrier, parseInitialForm } from '../../wxhl-zyk/resource';
import { buildEntries } from '../../wxhl-zyk/worldbook';
import { expandEntriesForCreation, slotCandidates } from '../picker';

const BOOK_PATH = path.join(__dirname, '../../wxhl-sjs/无限回廊资源库10.3.json');

function loadBook() {
  if (!fs.existsSync(BOOK_PATH)) return null;
  const book = JSON.parse(fs.readFileSync(BOOK_PATH, 'utf8')) as {
    entries: Record<string, { comment: string; content: string; key?: string[] }>;
  };
  return Object.values(book.entries).map(e => ({ name: e.comment, content: e.content, keys: e.key ?? [] }));
}

const raw = loadBook();

describe.skipIf(!raw)('全量资源库诊断', () => {
  const entries = raw ? buildEntries([{ book: '资源库', entries: raw }]) : [];

  test('血统槽失败原因拆解', () => {
    const bloodlineCat = entries.filter(e => e.category === '血统');
    const reasons = { ok: 0, 载体不符: 0, 无载体: 0, 品质非白: 0, 无品质: 0 };
    for (const e of bloodlineCat) {
      const carrier = parseCarrier(e.content);
      const { quality } = parseInitialForm(e.content);
      if (!carrier) reasons.无载体++;
      else if (!carrier.startsWith('血统')) reasons.载体不符++;
      else if (!quality) reasons.无品质++;
      else if (quality !== '白') reasons.品质非白++;
      else reasons.ok++;
    }
    console.info('[诊断] 血统类', bloodlineCat.length, '条，命中拆解:', JSON.stringify(reasons));
    console.info('[诊断] 四槽命中数:', {
      血统: slotCandidates(entries, 'bloodline').length,
      天赋: slotCandidates(entries, 'talent').length,
      装备: slotCandidates(entries, 'gear').length,
      职业: slotCandidates(entries, 'profession').length,
    });
    const 品质样本 = bloodlineCat
      .map(e => parseInitialForm(e.content).quality)
      .filter(q => q && q !== '白')
      .slice(0, 15);
    console.info('[诊断] 非白品质样本:', JSON.stringify(品质样本));
    expect(entries.length).toBeGreaterThan(1000);
  });

  test('装备槽命中样本（看是否都是系列条目）', () => {
    const gear = slotCandidates(entries, 'gear');
    const expanded = expandEntriesForCreation(entries);
    const expandedGear = slotCandidates(expanded, 'gear');
    console.info(`[诊断] 装备命中：展开前 ${gear.length} → 展开后 ${expandedGear.length}`);
    console.info('[诊断] 展开后装备前 20:', JSON.stringify(expandedGear.slice(0, 20).map(e => e.name)));
    expect(gear.length).toBeGreaterThan(0);
  });
});
