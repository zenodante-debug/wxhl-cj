/**
 * 由「世界观_id1.txt」生成 src/wxhl-nr/traitsData.ts（提交进仓库；txt 变更后重跑）。
 * 用法: node scripts/wxhl-nr/build-traits.mjs "C:/Users/zero/Downloads/世界观_id1.txt"
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  parseTraitsSource,
  BASE_POINTS,
  UP_PER_POINT,
  UP_CAP,
  FEAT_LIMIT,
  FEAT_T2_LIMIT,
  DEFAULT_EXPECT,
} from './traits-parser.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const txtPath = process.argv[2];
if (!txtPath) {
  console.error('用法: node scripts/wxhl-nr/build-traits.mjs <世界观_id1.txt路径>');
  process.exit(1);
}

const text = fs.readFileSync(txtPath, 'utf8');
const { data, unresolved, warnings, looseMatches } = parseTraitsSource(text, { expect: DEFAULT_EXPECT });

function j(value) {
  return JSON.stringify(value, null, 2);
}

const source = `/** 此文件由 scripts/wxhl-nr/build-traits.mjs 自动生成，请勿手改；改 txt 后重跑该脚本 */

export interface TraitItem {
  id: string;
  num: number;
  name: string;
  short: string;
  kind: 'positive' | 'negative';
  group: string;
  /** 正面为负（耗点）、负面为正（赠点），直接入结算式 */
  points: number;
  priceLabel: string;
  effect: string;
  fit?: string;
  chainId?: string;
  /** 已展开的互斥 trait id */
  exclusive: string[];
  exclusiveRaw: string[];
  /** 「开局购买X专长」类软约束提示 */
  blocksFeatsRaw: string[];
}

export interface FeatItem {
  id: string;
  name: string;
  tier: 1 | 2;
  group: string;
  cost: number;
  advancesFrom: string[];
}

export interface TraitChain {
  id: string;
  kind: 'positive' | 'negative';
  root: string;
  memberNames: string[];
  members: string[];
}

export const BASE_POINTS = ${BASE_POINTS};
export const UP_PER_POINT = ${UP_PER_POINT};
export const UP_CAP = ${UP_CAP};
export const FEAT_LIMIT = ${FEAT_LIMIT};
export const FEAT_T2_LIMIT = ${FEAT_T2_LIMIT};

export const POSITIVE_TRAITS: TraitItem[] = ${j(data.positive)};

export const NEGATIVE_TRAITS: TraitItem[] = ${j(data.negative)};

export const FEATS: FeatItem[] = ${j(data.feats)};

export const CHAINS: TraitChain[] = ${j(data.chains)};

export const TIER_NOTES: Record<number, string> = ${j(data.tierNotes)};

export const POSITIVE_GROUPS: string[] = ${j(data.groups.positive)};
export const NEGATIVE_GROUPS: string[] = ${j(data.groups.negative)};
export const FEAT_GROUPS: string[] = ${j(data.groups.feats)};

export const TRAIT_BY_ID: Record<string, TraitItem> = Object.fromEntries(
  [...POSITIVE_TRAITS, ...NEGATIVE_TRAITS].map(trait => [trait.id, trait]),
);
export const FEAT_BY_ID: Record<string, FeatItem> = Object.fromEntries(FEATS.map(feat => [feat.id, feat]));
`;

const outPath = path.join(here, '../../src/wxhl-nr/traitsData.ts');
fs.writeFileSync(outPath, source, 'utf8');

console.log(`已生成 ${path.relative(process.cwd(), outPath)}`);
console.log(
  `正面特质 ${data.positive.length} / 负面特质 ${data.negative.length} / 一阶专长 ${data.feats.filter(f => f.tier === 1).length} / 二阶专长 ${data.feats.filter(f => f.tier === 2).length} / 链 ${data.chains.length}`,
);
if (warnings.length > 0) {
  console.warn(`警告 ${warnings.length} 条:`);
  for (const w of warnings) console.warn(`  - ${w}`);
}
if (unresolved.length > 0) {
  console.warn(`悬空互斥 ${unresolved.length} 条（未映射，对应互斥不生效）:`);
  for (const u of unresolved) console.warn(`  - ${u.trait} 互斥「${u.token}」`);
}
if (looseMatches.length > 0) {
  console.warn(`近似匹配自动对应 ${looseMatches.length} 条（请抽查是否正确）:`);
  for (const u of looseMatches) console.warn(`  - ${u.trait} 互斥「${u.token}」→ ${u.resolvedTo}`);
}
