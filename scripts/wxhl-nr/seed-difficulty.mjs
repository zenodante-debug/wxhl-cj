/**
 * 向《无限回廊12.0版正式.json》的 entries 字典补三条难度占位条目。
 * 用法: node scripts/wxhl-nr/seed-difficulty.mjs "C:/Users/zero/Downloads/无限回廊12.0版正式.json" [--dry-run]
 *
 * 安全策略：先备份并校验哈希；只写 entries，不碰 originalData；写前后做「删新键后字节级等于基线」校验。
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const args = process.argv.slice(2);
const target = args.find(arg => !arg.startsWith('--'));
const dryRun = args.includes('--dry-run');
if (!target) {
  console.error('用法: node scripts/wxhl-nr/seed-difficulty.mjs <世界书 JSON 路径> [--dry-run]');
  process.exit(1);
}

const ENTRIES = [
  {
    uid: 989015,
    comment: '难度_超脱者父亲',
    display: '我的超脱者父亲（常驻超游模式）',
    disable: true,
    displayIndex: 2101,
  },
  { uid: 989016, comment: '难度_默认', display: '默认难度', disable: false, displayIndex: 2102 },
  {
    uid: 989017,
    comment: '难度_现实回廊',
    display: '现实回廊（最真实的回廊，无限流的恶意与黑暗）',
    disable: true,
    displayIndex: 2103,
  },
];
const NAMES = ENTRIES.map(entry => entry.comment);

const raw = fs.readFileSync(target, 'utf8');
const obj = JSON.parse(raw);
const baseline = JSON.stringify(obj);
if (baseline !== raw) {
  throw new Error('该 JSON 不是 minified（JSON.stringify 往返与原文不一致），已中止以免重排全文件。');
}
if (!obj.entries || typeof obj.entries !== 'object' || Array.isArray(obj.entries)) {
  throw new Error('缺少 entries 对象，已中止。');
}
if (!obj.originalData || !Array.isArray(obj.originalData.entries)) {
  throw new Error('缺少 originalData.entries 数组，已中止。');
}
if (obj.originalData.entries.length !== 223) {
  console.warn(`originalData.entries 长度 ${obj.originalData.entries.length}（预期 223），仍不修改它。`);
}

const existingNames = Object.values(obj.entries)
  .map(entry => entry && entry.comment)
  .filter(Boolean);
for (const name of NAMES) {
  if (existingNames.includes(name)) throw new Error(`条目「${name}」已存在，已中止（避免重复）。`);
}
for (const entry of ENTRIES) {
  if (obj.entries[String(entry.uid)]) throw new Error(`uid ${entry.uid} 已被占用，已中止。`);
}

const template = obj.entries['989014'];
if (!template) throw new Error('模板条目 uid 989014 不存在，已中止。');

for (const entry of ENTRIES) {
  const copy = JSON.parse(JSON.stringify(template));
  copy.uid = entry.uid;
  copy.comment = entry.comment;
  copy.key = [];
  copy.keysecondary = [];
  copy.constant = true;
  copy.selective = true;
  copy.vectorized = false;
  copy.disable = entry.disable;
  copy.order = 100;
  copy.position = 0;
  copy.probability = 100;
  copy.useProbability = true;
  copy.displayIndex = entry.displayIndex;
  copy.characterFilter = { isExclude: false, names: [], tags: [] };
  copy.content = `<${entry.comment}>\n难度：${entry.display}。\n本条目由「捏人界面」的难度选择控制；正式规则待补。\n</${entry.comment}>`;
  if (copy.extensions) {
    copy.extensions.display_index = entry.displayIndex;
    copy.extensions.position = 0;
    copy.extensions.selectiveLogic = 0;
    copy.extensions.probability = 100;
    copy.extensions.useProbability = true;
    copy.extensions.vectorized = false;
  }
  obj.entries[String(entry.uid)] = copy;
}

const out = JSON.stringify(obj);
const check = JSON.parse(out);
for (const entry of ENTRIES) delete check.entries[String(entry.uid)];
if (JSON.stringify(check) !== baseline) {
  throw new Error('校验失败：除三条新条目外还有其他改动，已中止。');
}
if (JSON.stringify(check.originalData) !== JSON.stringify(JSON.parse(baseline).originalData)) {
  throw new Error('校验失败：originalData 被改动，已中止。');
}

const total = Object.keys(obj.entries).length;
if (total !== 262) throw new Error(`entries 数量 ${total}（预期 262），已中止。`);

if (dryRun) {
  console.log(`[dry-run] 将新增 ${NAMES.join('、')}；entries 259 → ${total}；未写入磁盘。`);
  process.exit(0);
}

const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
const backup = `${target}.bak-${stamp}`;
fs.copyFileSync(target, backup);
const hash = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
if (hash(target) !== hash(backup)) throw new Error('备份哈希不一致，已中止。');
console.log(`已备份: ${path.basename(backup)}`);

fs.writeFileSync(target, out, 'utf8');

// 写后复读校验
const rereadRaw = fs.readFileSync(target, 'utf8');
const reread = JSON.parse(rereadRaw);
for (const entry of ENTRIES) delete reread.entries[String(entry.uid)];
if (JSON.stringify(reread) !== baseline) throw new Error('写后复读校验失败。');
const after = JSON.parse(rereadRaw);
const enabled = NAMES.map(name => {
  const entry = Object.values(after.entries).find(item => item && item.comment === name);
  return `${name}:${entry && entry.disable === false ? '启用' : '关闭'}`;
});
console.log(`已写入 ${NAMES.join('、')}`);
console.log(`entries 259 → ${Object.keys(after.entries).length}；max uid 989017；displayIndex 2101-2103`);
console.log(`初始状态: ${enabled.join('，')}`);
