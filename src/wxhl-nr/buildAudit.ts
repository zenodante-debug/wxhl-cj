/** 最终封印前的构筑合规与冲突体检（07 融合优化版双轨穿戴门槛 + 红灵独狼冲突 + 配点校验） */

import { extractAttrGates, type AttrKey, type ResourceEntry } from '../wxhl-zyk/resource';
import { collectBackgroundPatches, summarizeInitialPatches } from './backgroundVars';
import type { FormState } from './store';
import { pointsSummary } from './traitsRules';

export type AuditSeverity = 'error' | 'warn' | 'info';

export interface AuditIssue {
  id: string;
  severity: AuditSeverity;
  title: string;
  detail: string;
  /** 可供 UI 渲染一键修复动作 */
  fixAction?: 'skip-squad' | 'switch-contractee';
}

const EXEMPT_RE = /灵魂绑定|免门槛|无视门槛|伴生|压阶|无门槛|不限/;
const THRESHOLD_LINE_RE = /穿戴门槛\s*[：:]\s*([^\n]+)/;
const CLAUSE_RE =
  /(?:(裸?基础|实际)\s*)?(STR|AGI|CON|PER|力量|敏捷|体质|感知)\s*(裸?基础|实际|最终值?)?\s*(?:>=|≥|＞|>)\s*(\d+)/gi;

const STAT_MAP: Record<string, AttrKey> = {
  STR: 'STR',
  力量: 'STR',
  AGI: 'AGI',
  敏捷: 'AGI',
  CON: 'CON',
  体质: 'CON',
  PER: 'PER',
  感知: 'PER',
};

function statValue(attrs: FormState['attrs'], key: AttrKey): number {
  switch (key) {
    case 'STR':
      return attrs.str;
    case 'AGI':
      return attrs.agi;
    case 'CON':
      return attrs.con;
    case 'PER':
      return attrs.per;
  }
}

/** 检查单件库选装备的 07 双轨穿戴门槛（Lv.1 裸基础=当前分配四维） */
export function checkEntryWearThreshold(entry: ResourceEntry, attrs: FormState['attrs']): string[] {
  if (EXEMPT_RE.test(entry.content)) return [];
  const fails: string[] = [];
  const seen = new Set<string>();

  // 1. 显式「穿戴门槛: ...」行（按 07 双轨规则：第 1 项裸基础，第 2 项起实际；捏人阶段均以初始四维评估）
  const lineMatch = entry.content.match(THRESHOLD_LINE_RE);
  if (lineMatch) {
    const reqText = lineMatch[1].trim();
    if (reqText && !/^(?:无|-|none)$/i.test(reqText)) {
      const matches = Array.from(reqText.matchAll(CLAUSE_RE));
      matches.forEach((m, idx) => {
        const stat = STAT_MAP[m[2].toUpperCase()] || STAT_MAP[m[2]];
        const need = Number(m[4]) || 0;
        if (!stat || need <= 0) return;
        const qual = (m[1] || m[3] || '').trim();
        const isActual = qual.includes('实际') || qual.includes('最终') || (!qual.includes('基础') && idx > 0);
        const cur = statValue(attrs, stat);
        const key = `${stat}:${need}`;
        if (cur < need && !seen.has(key)) {
          seen.add(key);
          fails.push(`${stat}≥${need}（${isActual ? '副项实际' : '主项裸基础'}，当前 ${cur}）`);
        }
      });
    }
  }

  // 2. 资源库元数据通用属性门槛（extractAttrGates）
  const { gates } = extractAttrGates(entry.content);
  for (const [attr, min] of Object.entries(gates) as Array<[AttrKey, number]>) {
    if (!Number.isFinite(min) || min <= 0) continue;
    const cur = statValue(attrs, attr);
    const key = `${attr}:${min}`;
    if (cur < min && !seen.has(key)) {
      seen.add(key);
      fails.push(`${attr}≥${min}（当前 ${cur}）`);
    }
  }
  return fails;
}

/** 对当前捏人表单执行全面合规体检 */
export function auditBuild(form: FormState, entries: ResourceEntry[]): AuditIssue[] {
  const issues: AuditIssue[] = [];

  // 1. 四维未分配提示
  const usedPoints = form.attrs.str - 5 + (form.attrs.agi - 5) + (form.attrs.con - 5) + (form.attrs.per - 5);
  const remPoints = 15 - usedPoints;
  if (remPoints > 0) {
    issues.push({
      id: 'attr-unused',
      severity: 'info',
      title: `仍有 ${remPoints} 点四维潜能未分配`,
      detail: '返回修改可继续把剩余潜能点加到 STR/AGI/CON/PER，避免白白浪费开局属性。',
    });
  }

  // 2. 特质点数超额
  const traitSummary = pointsSummary(form.traits);
  if (!traitSummary.valid) {
    issues.push({
      id: 'traits-over-budget',
      severity: 'error',
      title: `特质配点超额 ${-traitSummary.remaining} 点`,
      detail: '请返回「特质与专长」补选负面特质或取消部分正面特质/专长。',
    });
  }

  // 3. 四槽位库选门槛 & 缺失快照检查
  const slotList = [
    { key: 'gear', label: '具现装备', sel: form.gear },
    { key: 'profession', label: '职业取向', sel: form.profession },
    { key: 'bloodline', label: '血统溯源', sel: form.bloodline },
    { key: 'talent', label: '初始天赋', sel: form.talent },
  ] as const;

  for (const { key, label, sel } of slotList) {
    if (sel.mode !== 'pick' || !sel.pickedId) continue;
    const entry = entries.find(e => e.id === sel.pickedId);
    if (!entry) {
      if (entries.length > 0) {
        issues.push({
          id: `missing-entry-${key}`,
          severity: 'warn',
          title: `${label}「${sel.pickedName}」不在当前资源库中`,
          detail: '资源库版本可能已变更，建议返回重选或改为自由填写。',
        });
      }
      continue;
    }
    const fails = checkEntryWearThreshold(entry, form.attrs);
    if (fails.length > 0) {
      issues.push({
        id: `threshold-${key}`,
        severity: 'warn',
        title: `${label}「${entry.name}」开局属性门槛未达标`,
        detail: `07 双轨门槛校验未通过：${fails.join('、')}。进本前可能无法穿戴或触发，建议调整四维或更换装备。`,
      });
    }
  }

  // 4. 红灵入侵者 vs 小队背景 / 元旦后宫 冲突检查
  if (form.identity === 'invader' && form.background) {
    const rawPatches = collectBackgroundPatches(form.background, { skipSquad: false });
    const rawSummary = summarizeInitialPatches(rawPatches);
    if ((rawSummary.squadName || rawSummary.squadMembers.length > 0) && !form.skipSquadSync) {
      const who = rawSummary.squadMembers.join('、') || rawSummary.squadName || '预设小队';
      issues.push({
        id: 'invader-squad-conflict',
        severity: 'warn',
        title: `红灵入侵者与预设小队（${who}）存在法则冲突`,
        detail:
          '红灵序列规定「绝对独狼，严禁创建或加入任何小队」。建议勾选跳过小队写入，或切回常规守约者身份。',
        fixAction: 'skip-squad',
      });
    }
    if (form.background.source === 'harem') {
      issues.push({
        id: 'invader-harem-notice',
        severity: 'info',
        title: '红灵入侵者 × 元旦后宫开场白提醒',
        detail:
          '红灵在主城与现实可隐匿身份并维持 79 好感羁绊，但进本后不可组队作战。若希望与后宫并肩打本，可切回守约者。',
        fixAction: 'switch-contractee',
      });
    }
  }

  return issues;
}
