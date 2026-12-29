import type { BuildRoll } from './dice';
import { 固有角色位阶枚举, type DungeonGenResult } from './dungeonRules';
import {
  dungeonRuleEnabled,
  normalizeDungeonRuleConfig,
  resolveContractorCount,
  type DungeonRuleConfig,
} from './dungeonTagged';
import { normNameKey, splitCharacterNames, type TargetLookupResult } from './dungeonTarget';

// ================================================================
// 副本生成 · 统一名额与结构校验 + 血腥席位规则（Features 06 / 08 / 09）
// 纯函数，供生成后校验与写入前复核复用
// ================================================================

const EXPLICIT_ROSTER_RE =
  /(?:仅|只有|一共|总计|恰好|全员共|本场共)\s*\d+\s*(?:名|个|位)?(?:其他)?(?:契约者|人|队友)|(?:完整名单|全员名单|仅限以下(?:契约者|人员))/;

const FAKE_ACHIEVEMENT_TITLE_RE = /^(?:探索者|挑战者|破局者|史诗者|传说者|神话者)(?:\s*[·：:|\-—]|\s*$)/;

/**
 * 血腥模式通关席位规则文案（遵循 05 世界书 UID 136/137 + 普通 4 人血腥局 2 席特例）。
 * - 常规：总人数 25%~40%，固定小队共享 1 席，严禁仅活 1 人；
 * - 普通 4 人局单列例外：开放 2 个有效通关席位（避免 1 席触发「禁仅活一人」限制）；
 * - 特殊剧本/用户文本明定席位时以剧本为准。
 */
export function bloodySeatRuleText(totalContractors: number): string {
  const total = Number.isFinite(totalContractors) && totalContractors > 0 ? Math.floor(totalContractors) : 8;
  if (total === 4) {
    return '总人数 4 人（普通 4 人血腥局单列例外：按 25%~40% 取整会落到 1 席并触犯「禁仅活一人」规则，故开放 2 个有效通关席位；同一固定小队共享 1 席，严禁仅活 1 人；若特殊剧本或用户文本另行明定席位则以剧本为准）';
  }
  const minSeats = Math.max(2, Math.ceil(total * 0.25));
  const maxSeats = Math.max(minSeats, Math.floor(total * 0.4));
  const rec = Math.min(maxSeats, Math.max(minSeats, Math.round(total * 0.375)));
  const range = minSeats === maxSeats ? `${minSeats} 个` : `${minSeats}~${maxSeats} 个（推荐 ${rec} 个）`;
  return `取总人数 ${total} 人的 25%~40%，开放 ${range}有效通关席位（同一固定小队共享 1 席，严禁仅活 1 人；禁止只写“抢占存活名额”却不给具体人数；若特殊剧本明定席位则以剧本为准）`;
}

/** 检查指定队友与同场契约者合集是否超过本场非玩家名额上限（去重后核对，超额明报不静默删人） */
export function checkDesignatedOverflow(args: {
  build: BuildRoll;
  规则配置?: DungeonRuleConfig;
  队友人物?: string;
  同场契约者?: string[];
}): string | null {
  const cfg = normalizeDungeonRuleConfig(
    args.规则配置 ?? { mode: args.build.规则版本, enabled: args.build.模块开关 },
  );
  const designated: string[] = [];
  const seen = new Set<string>();
  for (const name of [...splitCharacterNames(args.队友人物), ...(args.同场契约者 ?? [])]) {
    const key = normNameKey(name);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    designated.push(name);
  }
  if (designated.length === 0) return null;

  if (cfg.mode === 'tagged' && args.build.主标签编号 === '7-6') {
    return `主标签 7-6 强制不匹配其他契约者，不能指定同场契约者/队友（${designated.join('、')}）`;
  }
  if (args.build.是新手副本) {
    if (designated.length > 1) {
      return `新手副本仅匹配 1 名非玩家队友，当前已指定 ${designated.length} 名（${designated.join('、')}），请删减后再生成`;
    }
    return null;
  }
  if (!dungeonRuleEnabled(cfg, '契约者人数')) return null;
  const total = resolveContractorCount(args.build);
  if (total <= 0) return null;
  const limit = Math.max(0, total - 1);
  if (designated.length > limit) {
    return `已指定 ${designated.length} 名契约者（${designated.join('、')}），超过当前「${total}人」场次的非玩家名额上限（${limit}名），请调高契约者人数或删减指定名单`;
  }
  return null;
}

export interface RosterValidationResult {
  ok: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * 统一校验 AI 生成的副本名单、名额、去重、阵营、指定人物与成就/固有角色完整性。
 * 严禁静默删人或放行缺员结果；可安全复用于生成后校验与写入前复核。
 */
export function validateDungeonRoster(
  result: DungeonGenResult,
  opts: {
    build: BuildRoll;
    playerName?: string;
    规则配置?: DungeonRuleConfig;
    队友人物?: string;
    同场解析?: TargetLookupResult | null;
    自由文本?: string;
    有动态事件?: boolean;
  },
): RosterValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const cfg = normalizeDungeonRuleConfig(
    opts.规则配置 ?? { mode: opts.build.规则版本, enabled: opts.build.模块开关 },
  );
  const playerKey = normNameKey(opts.playerName ?? '');

  // 1. 其他契约者去重、禁含玩家本人、阵营完整性
  const seenContractors = new Set<string>();
  const contractorKeys = new Set<string>();
  const dupContractors: string[] = [];
  let missingFaction = false;
  for (const c of result.其他契约者) {
    const realKey = normNameKey(c.真名);
    const titleKey = c.称号 && c.称号 !== '无' && c.称号 !== '无称号' ? normNameKey(c.称号) : '';
    if (!realKey) {
      errors.push('其他契约者存在空真名条目');
      continue;
    }
    if (playerKey && realKey === playerKey) {
      errors.push(`其他契约者名单不应包含玩家本人「${opts.playerName}」`);
    }
    if (seenContractors.has(realKey)) dupContractors.push(c.真名);
    seenContractors.add(realKey);
    contractorKeys.add(realKey);
    if (titleKey) contractorKeys.add(titleKey);
    if (!String(c.阵营 ?? '').trim()) missingFaction = true;
  }
  if (dupContractors.length) {
    errors.push('其他契约者名单存在重复角色：' + [...new Set(dupContractors)].join('、'));
  }
  if (missingFaction) {
    errors.push('其他契约者存在缺失阵营的条目');
  } else if (
    opts.build.副本类型 === '阵营' &&
    result.其他契约者.length >= 2 &&
    result.其他契约者.every(c => /^(?:无|暂无|未定)$/i.test(c.阵营.trim()))
  ) {
    errors.push('阵营模式下其他契约者必须分配明确阵营归属');
  }

  // 2. 固有角色去重与合法位阶
  const seenInherent = new Set<string>();
  const dupInherent: string[] = [];
  for (const r of result.固有角色) {
    const key = normNameKey(r.名称);
    if (!key) {
      errors.push('固有角色存在空名称条目');
      continue;
    }
    if (seenInherent.has(key)) dupInherent.push(r.名称);
    seenInherent.add(key);
    if (!(固有角色位阶枚举 as readonly string[]).includes(r.位阶)) {
      errors.push(`固有角色「${r.名称}」的位阶「${r.位阶}」不在合法枚举内`);
    }
  }
  if (dupInherent.length) {
    errors.push('固有角色名单存在重复角色：' + [...new Set(dupInherent)].join('、'));
  }

  // 3. 指定队友人物必须在「其他契约者」中
  const mateList = splitCharacterNames(opts.队友人物);
  const missingMates = mateList.filter(nm => !contractorKeys.has(normNameKey(nm)));
  if (missingMates.length) {
    errors.push('指定队友未出现在「其他契约者」名单中：' + missingMates.join('、'));
  }

  // 4. 同场对象校验：缺人明报 + 身份分流（契约者 vs 固有角色）
  const targetContractors: string[] = [];
  if (opts.同场解析) {
    if (opts.同场解析.缺失.length) {
      errors.push('未在榜单或世界书中找到指定同场人物：' + opts.同场解析.缺失.join('、'));
    }
    if (opts.同场解析.重名提示.length) {
      warnings.push(...opts.同场解析.重名提示);
    }
    for (const p of opts.同场解析.已解析) {
      const pKeys = [normNameKey(p.规范名), normNameKey(p.输入名), p.称号 ? normNameKey(p.称号) : ''].filter(Boolean);
      if (p.身份 === 'contractor') {
        targetContractors.push(p.规范名);
        if (!pKeys.some(k => contractorKeys.has(k))) {
          errors.push(`指定同场契约者「${p.规范名}」未列入「其他契约者」名单`);
        }
      } else {
        if (!pKeys.some(k => seenInherent.has(k))) {
          errors.push(`指定同场原住民/固有角色「${p.规范名}」未列入「固有角色」名单`);
        }
      }
    }
  }

  // 5. 指定人数超额检查（去重后与名额上限比对）
  const overflow = checkDesignatedOverflow({
    build: opts.build,
    规则配置: cfg,
    队友人物: opts.队友人物,
    同场契约者: targetContractors,
  });
  if (overflow) errors.push(overflow);

  // 6. 总人数校验（按 7-6 / 新手 / 关人数骰 / 动态事件接管 / 自由文本显式完整名单 分别处理）
  const eventTookOver = Boolean(opts.有动态事件 && result.事件点名角色.length > 0);
  const is76 = cfg.mode === 'tagged' && opts.build.主标签编号 === '7-6';
  const countOn = dungeonRuleEnabled(cfg, '契约者人数');
  const total = resolveContractorCount(opts.build);
  const explicitFreeRoster = Boolean(opts.自由文本 && EXPLICIT_ROSTER_RE.test(opts.自由文本));

  if (!eventTookOver) {
    if (is76) {
      if (result.其他契约者.length !== 0) {
        errors.push(`主标签 7-6 强制不匹配其他契约者，但实际生成了 ${result.其他契约者.length} 名`);
      }
    } else if (opts.build.是新手副本) {
      if (result.其他契约者.length !== 1) {
        errors.push(`新手副本应恰好匹配 1 名其他契约者，实际生成 ${result.其他契约者.length} 名`);
      }
    } else if (countOn && total > 0) {
      const expected = total - 1;
      if (result.其他契约者.length !== expected) {
        if (explicitFreeRoster) {
          warnings.push(
            `自由文本显式指定了名单/人数：骰值为 ${total} 人（应含 ${expected} 名其他契约者），本次保留文本指定的 ${result.其他契约者.length} 名`,
          );
        } else {
          errors.push(
            `契约者人数锁定为 ${total} 人（含玩家本人），「其他契约者」应恰好为 ${expected} 名，实际生成 ${result.其他契约者.length} 名`,
          );
        }
      }
    }
  }

  // 7. 成就头衔自创告警（防止出现「探索者/史诗者/传说者/神话者」前缀）
  for (const a of result.副本成就) {
    if (FAKE_ACHIEVEMENT_TITLE_RE.test(a.名称.trim()) || FAKE_ACHIEVEMENT_TITLE_RE.test(a.难度.trim())) {
      warnings.push(`成就「${a.名称}」包含疑似自创头衔前缀，已建议保持原档位规范`);
    }
  }

  return { ok: errors.length === 0, errors, warnings };
}
