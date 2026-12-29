/**
 * 装备双轨穿戴门槛校验（对齐 07 融合优化版世界书 UID 377745）：
 * - 主属性门槛（第 1 项或标注「基础」）校验裸基础属性（属性.基础）
 * - 副属性门槛（第 2 项起或标注「实际」）校验实际属性最终值（属性.实际，缺失时回退 基础+属性修正值）
 * - 灵魂绑定 / 免门槛 / 无视门槛 / 伴生 / 压阶 / 无门槛 / 不限 自动豁免
 */

type StatKey = 'STR' | 'AGI' | 'CON' | 'PER';

const STAT_MAP: Record<string, StatKey> = {
  STR: 'STR',
  力量: 'STR',
  AGI: 'AGI',
  敏捷: 'AGI',
  CON: 'CON',
  体质: 'CON',
  PER: 'PER',
  感知: 'PER',
};

const EXEMPT_RE = /灵魂绑定|免门槛|无视门槛|伴生|压阶|无门槛|不限/;
const EMPTY_REQ_RE = /^(?:无|-|none)$/i;
const CLAUSE_RE = /(?:(裸?基础|实际)\s*)?(STR|AGI|CON|PER|力量|敏捷|体质|感知)\s*(裸?基础|实际|最终值?)?\s*(?:>=|≥|＞|>)\s*(\d+)/gi;

/** 将 targetPath 转为 lodash 数组路径，避免队友姓名含 `.` 时路径分裂 */
export function targetPathToSegments(targetPath: string): string[] {
  if (targetPath === '契约者') return ['契约者'];
  if (targetPath.startsWith('小队成员.')) {
    return ['小队成员', targetPath.slice('小队成员.'.length)];
  }
  return targetPath.split('.');
}

function readEntityStat(entity: Record<string, any> | undefined, stat: StatKey, useActual: boolean): number {
  const attrs = entity?.属性;
  if (!useActual) return Number(attrs?.基础?.[stat] ?? 0) || 0;
  const rawActual = attrs?.实际?.[stat];
  if (rawActual !== undefined && rawActual !== null && rawActual !== '') {
    const n = Number(rawActual);
    if (Number.isFinite(n)) return n;
  }
  const base = Number(attrs?.基础?.[stat] ?? 0) || 0;
  const mod = Number(attrs?.属性修正值?.[stat] ?? 0) || 0;
  return base + mod;
}

/**
 * 校验实体是否满足装备穿戴门槛。
 * @returns 未达标项说明列表；空数组表示允许穿戴。
 */
export function checkEquipThreshold(
  entity: Record<string, any> | undefined,
  item: Record<string, any> | undefined,
): string[] {
  const reqStr = String(item?.穿戴门槛 ?? '').trim();
  if (!reqStr || EMPTY_REQ_RE.test(reqStr)) return [];

  const effectText = item?.效果 ? JSON.stringify(item.效果) : '';
  const exemptSource = `${reqStr}\n${String(item?.描述 ?? '')}\n${effectText}`;
  if (EXEMPT_RE.test(exemptSource)) return [];

  const matches = Array.from(reqStr.matchAll(CLAUSE_RE));
  if (!matches.length) return [];

  const forceActualAll = /折算实际|按实际/.test(reqStr);
  const fails: string[] = [];

  matches.forEach((m, idx) => {
    const rawStat = m[2];
    const stat = STAT_MAP[rawStat.toUpperCase()] || STAT_MAP[rawStat];
    const need = Number(m[4]) || 0;
    if (!stat || need <= 0) return;

    const qual = (m[1] || m[3] || '').trim();
    let useActual: boolean;
    if (qual.includes('基础')) {
      useActual = false;
    } else if (qual.includes('实际') || qual.includes('最终')) {
      useActual = true;
    } else {
      useActual = idx > 0 || forceActualAll;
    }

    const cur = readEntityStat(entity, stat, useActual);
    if (cur < need) {
      fails.push(`${stat}≥${need}（当前${useActual ? '实际' : '基础'}${cur}）`);
    }
  });

  return fails;
}
