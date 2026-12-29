#!/usr/bin/env node
/** 从 src/wxhl-003/imprint/catalog.ts 将新增特质（如第十九维度 50 条）幂等同步到 src/wxhl-nr/traitsData.ts */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const catalogPath = path.join(root, 'src/wxhl-003/imprint/catalog.ts');
const traitsPath = path.join(root, 'src/wxhl-nr/traitsData.ts');

function extractJsonArray(source, anchor) {
  const idx = source.indexOf(anchor);
  if (idx < 0) throw new Error(`未找到锚点：${anchor}`);
  const start = source.indexOf('[', idx + anchor.length);
  if (start < 0) throw new Error(`锚点后缺少数组起始 [：${anchor}`);
  let depth = 0;
  let inStr = false;
  let escape = false;
  for (let i = start; i < source.length; i++) {
    const ch = source[i];
    if (inStr) {
      if (escape) escape = false;
      else if (ch === '\\') escape = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') inStr = true;
    else if (ch === '[') depth++;
    else if (ch === ']') {
      depth--;
      if (depth === 0) {
        return { start, end: i + 1, data: JSON.parse(source.slice(start, i + 1)) };
      }
    }
  }
  throw new Error(`数组未闭合：${anchor}`);
}

function replaceArray(source, anchor, nextData) {
  const found = extractJsonArray(source, anchor);
  const serialized = JSON.stringify(nextData, null, 2);
  return source.slice(0, found.start) + serialized + source.slice(found.end);
}

const catalogSrc = fs.readFileSync(catalogPath, 'utf8');
const catalog = extractJsonArray(catalogSrc, 'export const IMPRINT_CATALOG: ImprintCatalogEntry[] =').data;

let traitsSrc = fs.readFileSync(traitsPath, 'utf8');
const posTraits = extractJsonArray(traitsSrc, 'export const POSITIVE_TRAITS: TraitItem[] =').data;
const negTraits = extractJsonArray(traitsSrc, 'export const NEGATIVE_TRAITS: TraitItem[] =').data;
const posGroups = extractJsonArray(traitsSrc, 'export const POSITIVE_GROUPS: string[] =').data;
const negGroups = extractJsonArray(traitsSrc, 'export const NEGATIVE_GROUPS: string[] =').data;

const catalogById = new Map(catalog.map(item => [item.id, item]));
const existingPosIds = new Set(posTraits.map(t => t.id));
const existingNegIds = new Set(negTraits.map(t => t.id));

let addedPos = 0;
let addedNeg = 0;

function toTraitItem(entry) {
  const num = Number(String(entry.id).replace(/^[pn]/, '')) || 0;
  const exclusive = Array.isArray(entry.exclusive) ? [...entry.exclusive] : [];
  const exclusiveRaw = exclusive.map(id => catalogById.get(id)?.name ?? id);
  const points = Number(entry.points);
  const priceLabel = points > 0 ? `+${points}点` : `${points}点`;
  const item = {
    id: entry.id,
    num,
    name: entry.name,
    short: entry.short || entry.name,
    kind: entry.kind,
    group: entry.group,
    points,
    priceLabel,
    effect: entry.effect || '',
    ...(entry.fit ? { fit: entry.fit } : {}),
    ...(entry.chainId ? { chainId: entry.chainId } : {}),
    exclusive,
    exclusiveRaw,
    blocksFeatsRaw: [],
  };
  return item;
}

for (const entry of catalog) {
  if (entry.kind === 'positive' && !existingPosIds.has(entry.id)) {
    posTraits.push(toTraitItem(entry));
    existingPosIds.add(entry.id);
    if (!posGroups.includes(entry.group)) posGroups.push(entry.group);
    addedPos++;
  } else if (entry.kind === 'negative' && !existingNegIds.has(entry.id)) {
    negTraits.push(toTraitItem(entry));
    existingNegIds.add(entry.id);
    if (!negGroups.includes(entry.group)) negGroups.push(entry.group);
    addedNeg++;
  }
}

// 确保互斥对称写入已存在条目（若新条目互斥旧条目）
const allById = new Map([...posTraits, ...negTraits].map(t => [t.id, t]));
for (const t of allById.values()) {
  for (const otherId of t.exclusive) {
    const other = allById.get(otherId);
    if (other && !other.exclusive.includes(t.id)) {
      other.exclusive.push(t.id);
      if (!other.exclusiveRaw.includes(t.name)) other.exclusiveRaw.push(t.name);
    }
  }
}

traitsSrc = replaceArray(traitsSrc, 'export const POSITIVE_TRAITS: TraitItem[] =', posTraits);
traitsSrc = replaceArray(traitsSrc, 'export const NEGATIVE_TRAITS: TraitItem[] =', negTraits);
traitsSrc = replaceArray(traitsSrc, 'export const POSITIVE_GROUPS: string[] =', posGroups);
traitsSrc = replaceArray(traitsSrc, 'export const NEGATIVE_GROUPS: string[] =', negGroups);

fs.writeFileSync(traitsPath, traitsSrc, 'utf8');
console.info(
  `[sync-from-catalog] 完成：新增正面 ${addedPos}（共 ${posTraits.length}，${posGroups.length} 组）、新增负面 ${addedNeg}（共 ${negTraits.length}，${negGroups.length} 组）`,
);
