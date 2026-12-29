import fs from 'node:fs';
import path from 'node:path';

export interface RawEntry {
  comment: string;
  content: string;
}

/** 提交进仓库的小型代表性样本（6 资源条目 + 1 非资源条目），任何干净克隆都能跑 */
const FIXTURE_PATH = path.join(__dirname, 'fixtures/wxhl-samples.json');
/** 完整世界书（未跟踪的大文件），存在时才跑全量扫描测试 */
const FULL_PATH = path.join(__dirname, '../../wxhl-sjs/无限回廊10.0版.json');

export function loadSamples(): RawEntry[] {
  return JSON.parse(fs.readFileSync(FIXTURE_PATH, 'utf8'));
}

/** 完整资源库样本（1087 条）；文件不存在时返回 null，调用方应 test.skipIf */
export function loadFullSamples(): RawEntry[] | null {
  if (!fs.existsSync(FULL_PATH)) return null;
  const book = JSON.parse(fs.readFileSync(FULL_PATH, 'utf8'));
  return (Object.values(book.entries) as RawEntry[]).filter(e => /^资源·/.test(e.comment));
}

export function sampleByName(fragment: string): RawEntry {
  const hit = loadSamples().find(e => e.comment.includes(fragment));
  if (!hit) throw new Error(`样本中找不到条目: ${fragment}`);
  return hit;
}
