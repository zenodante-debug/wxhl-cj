/** 预设/自定义/元旦后宫背景的初始变量提取、白名单过滤、摘要汇总与 MVU 回写 */

export interface InitialRelation {
  name: string;
  relation: string;
  affection: number;
}

export type PatchCategory = 'relation' | 'squad' | 'time';

export interface SafePatchOp {
  op: 'replace' | 'insert' | 'add';
  path: string;
  value: unknown;
  category: PatchCategory;
}

export interface BackgroundStateSummary {
  relations: InitialRelation[];
  squadName?: string;
  squadMembers: string[];
  timeParts: Record<string, string>;
}

const ALLOWED_TIME_KEYS = new Set(['现实日期', '现实时间', '副本日期', '副本时间', '客观时间', '地点']);

/** 对 JSONPatch 做轻量容错修复（如 swipe 17 对象间漏逗号、尾部多余逗号），零外部依赖 */
export function parseTolerantJsonPatch(raw: string): Array<Record<string, unknown>> {
  const trimmed = raw.trim();
  if (!trimmed) return [];
  const candidates = [
    trimmed,
    trimmed.replace(/\}\s*\{/g, '},{').replace(/,\s*([\]}])/g, '$1'),
  ];
  for (const text of candidates) {
    try {
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed)) {
        return parsed.filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object');
      }
    } catch {
      /* 继续尝试容错修复 */
    }
  }
  return [];
}

/** 仅放行人际关系、小队与 12.0 合法时间路径，严格过滤构筑/等级/UP/任务覆盖 */
export function classifySafePath(path: string): PatchCategory | null {
  if (path.startsWith('/契约者/人际关系/') && path.length > '/契约者/人际关系/'.length) return 'relation';
  if (path === '/契约者/小队/名称' || path.startsWith('/契约者/小队/成员/')) return 'squad';
  if (path.startsWith('/契约者/当前时间/')) {
    const key = path.slice('/契约者/当前时间/'.length);
    if (ALLOWED_TIME_KEYS.has(key)) return 'time';
  }
  return null;
}

/** 从单条 swipe 原文的 <UpdateVariable><JSONPatch> 中提取白名单状态补丁 */
export function extractSafePatchesFromSwipe(raw: string): SafePatchOp[] {
  if (!raw || !raw.includes('<UpdateVariable>')) return [];
  const out: SafePatchOp[] = [];
  const uvRe = /<UpdateVariable>([\s\S]*?)<\/UpdateVariable>/g;
  let uvMatch: RegExpExecArray | null;
  while ((uvMatch = uvRe.exec(raw)) !== null) {
    const jpMatch = uvMatch[1].match(/<JSONPatch>([\s\S]*?)<\/JSONPatch>/);
    if (!jpMatch) continue;
    const ops = parseTolerantJsonPatch(jpMatch[1]);
    for (const op of ops) {
      const kind = op.op;
      const path = typeof op.path === 'string' ? op.path.trim() : '';
      if ((kind !== 'replace' && kind !== 'insert' && kind !== 'add') || !path) continue;
      const category = classifySafePath(path);
      if (!category) continue;
      out.push({ op: kind, path, value: op.value, category });
    }
  }
  return out;
}

/** 把人际关系列表转为标准 SafePatchOp */
export function relationsToPatches(relations: InitialRelation[]): SafePatchOp[] {
  return relations
    .filter(r => r.name.trim().length > 0)
    .map(r => ({
      op: 'insert' as const,
      path: `/契约者/人际关系/${r.name.trim().replace(/~/g, '~0').replace(/\//g, '~1')}`,
      value: {
        关系: r.relation.trim() || '初识羁绊',
        好感度: Math.max(-100, Math.min(100, Math.round(Number(r.affection) || 0))),
      },
      category: 'relation' as const,
    }));
}

/** 把元旦后宫/自定义时间字段转为 SafePatchOp */
export function timeToPatches(time: Partial<Record<'现实日期' | '现实时间' | '客观时间' | '地点', string>>): SafePatchOp[] {
  const ops: SafePatchOp[] = [];
  for (const [k, v] of Object.entries(time)) {
    if (!ALLOWED_TIME_KEYS.has(k) || !v?.trim()) continue;
    ops.push({
      op: 'replace',
      path: `/契约者/当前时间/${k}`,
      value: v.trim(),
      category: 'time',
    });
  }
  return ops;
}

/** 汇总某背景需要同步的全部白名单补丁（去重，可按红灵冲突选择跳过小队） */
export function collectBackgroundPatches(
  bg:
    | {
        initialPatches?: SafePatchOp[];
        initialRelations?: InitialRelation[];
        haremConfig?: {
          characters: Array<{ name: string; title: string; affection: number }>;
          date: string;
          time: string;
          location: string;
        };
      }
    | null
    | undefined,
  options: { skipSquad?: boolean } = {},
): SafePatchOp[] {
  if (!bg) return [];
  const byPath = new Map<string, SafePatchOp>();
  const push = (op: SafePatchOp) => {
    if (options.skipSquad && op.category === 'squad') return;
    byPath.set(op.path, op);
  };

  for (const op of bg.initialPatches ?? []) {
    push(op);
  }
  if (bg.initialRelations?.length) {
    for (const op of relationsToPatches(bg.initialRelations)) {
      if (!byPath.has(op.path)) push(op);
    }
  }
  if (bg.haremConfig) {
    for (const op of timeToPatches({
      现实日期: bg.haremConfig.date,
      现实时间: bg.haremConfig.time,
      地点: bg.haremConfig.location,
    })) {
      push(op);
    }
    for (const c of bg.haremConfig.characters) {
      for (const op of relationsToPatches([
        {
          name: c.name,
          relation: c.title
            ? `情愫暗生·元旦通讯录（${c.title}，共历半年风雨，好感临界${c.affection}）`
            : `情愫暗生·元旦通讯录（共历半年风雨，好感临界${c.affection}）`,
          affection: c.affection,
        },
      ])) {
        push(op);
      }
    }
  }
  return [...byPath.values()];
}

function decodePointerSegment(seg: string): string {
  return seg.replace(/~1/g, '/').replace(/~0/g, '~');
}

/** 把补丁清单整理为可读摘要（供 UI 展示与契约文本注入） */
export function summarizeInitialPatches(patches: SafePatchOp[]): BackgroundStateSummary {
  const relations: InitialRelation[] = [];
  const squadMembers: string[] = [];
  const timeParts: Record<string, string> = {};
  let squadName: string | undefined;

  for (const op of patches) {
    if (op.category === 'relation' && op.path.startsWith('/契约者/人际关系/')) {
      const name = decodePointerSegment(op.path.slice('/契约者/人际关系/'.length));
      const val = (op.value && typeof op.value === 'object' ? op.value : {}) as Record<string, unknown>;
      relations.push({
        name,
        relation: typeof val.关系 === 'string' ? val.关系 : '初始羁绊',
        affection: typeof val.好感度 === 'number' && Number.isFinite(val.好感度) ? val.好感度 : 0,
      });
    } else if (op.category === 'squad') {
      if (op.path === '/契约者/小队/名称' && typeof op.value === 'string') {
        squadName = op.value;
      } else if (op.path.startsWith('/契约者/小队/成员/')) {
        const segs = op.path.slice('/契约者/小队/成员/'.length).split('/');
        const memberName = decodePointerSegment(segs[0]);
        if (memberName && !squadMembers.includes(memberName)) squadMembers.push(memberName);
      }
    } else if (op.category === 'time' && op.path.startsWith('/契约者/当前时间/')) {
      const key = op.path.slice('/契约者/当前时间/'.length);
      if (typeof op.value === 'string' && op.value.trim()) timeParts[key] = op.value.trim();
    }
  }

  return { relations, ...(squadName ? { squadName } : {}), squadMembers, timeParts };
}

/** 纯函数：将 SafePatchOp 写入 stat_data 克隆副本 */
export function applyPatchesToStatData(statData: Record<string, any>, patches: SafePatchOp[]): number {
  let count = 0;
  for (const op of patches) {
    const segs = op.path
      .split('/')
      .filter(Boolean)
      .map(decodePointerSegment);
    if (segs.length < 2) continue;
    let cursor: Record<string, any> = statData;
    for (let i = 0; i < segs.length - 1; i++) {
      const key = segs[i];
      if (!cursor[key] || typeof cursor[key] !== 'object' || Array.isArray(cursor[key])) {
        cursor[key] = {};
      }
      cursor = cursor[key];
    }
    const leaf = segs[segs.length - 1];
    cursor[leaf] = op.value && typeof op.value === 'object' ? JSON.parse(JSON.stringify(op.value)) : op.value;
    count++;
  }
  return count;
}

interface MvuBridge {
  getMvuData?: (scope: { type: 'message'; message_id: number | 'latest' }) => any;
  replaceMvuData?: (data: any, scope: { type: 'message'; message_id: number | 'latest' }) => Promise<void> | void;
}

/** 在发送契约前将初始人际关系/小队/时间直接写入 MVU（无 MVU 时降级为提示，不阻塞发信） */
export async function applyBackgroundPatchesToMvu(
  patches: SafePatchOp[],
): Promise<{ applied: number; skippedReason?: string }> {
  if (patches.length === 0) return { applied: 0 };
  const host = (typeof window !== 'undefined' ? window.parent || window : {}) as Record<string, any>;
  const api: MvuBridge | undefined = typeof (globalThis as any).Mvu !== 'undefined' ? (globalThis as any).Mvu : host.Mvu;
  if (!api || typeof api.getMvuData !== 'function' || typeof api.replaceMvuData !== 'function') {
    return { applied: 0, skippedReason: 'MVU 接口未就绪，已通过契约指令交由 AI 同步初始关系与时间。' };
  }
  try {
    const scope = { type: 'message' as const, message_id: 0 as const };
    const current = api.getMvuData(scope);
    if (!current || typeof current !== 'object' || !current.stat_data || typeof current.stat_data !== 'object') {
      return { applied: 0, skippedReason: '消息 0 尚未初始化 MVU stat_data，已通过契约指令交由 AI 同步。' };
    }
    const next = JSON.parse(JSON.stringify(current));
    const applied = applyPatchesToStatData(next.stat_data, patches);
    await api.replaceMvuData(next, scope);
    return { applied };
  } catch (error) {
    console.warn('[捏人] 写入初始背景变量到 MVU 失败，已降级为契约文本同步', error);
    return { applied: 0, skippedReason: `MVU 写入异常（${error}），已通过契约指令交由 AI 同步。` };
  }
}
