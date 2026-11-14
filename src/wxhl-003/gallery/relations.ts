/** 读 MVU 变量里的人际关系（契约者.人际关系.<角色名> = { 关系, 好感度 }）。
 *  键名与 statusbar/core.ts 在用的一致；读不到（不在酒馆环境/结构不符/无记录）一律返回空表。 */

export interface Relation {
  好感度: number;
  关系: string;
}

export function readRelations(): Record<string, Relation> {
  try {
    const mvu = (globalThis as any).Mvu;
    const vars = mvu?.getMvuData?.({ type: 'message', message_id: 'latest' });
    const rel = vars?.stat_data?.契约者?.人际关系;
    return rel && typeof rel === 'object' ? rel : {};
  } catch {
    return {};
  }
}

/** 按图鉴名查关系记录：精确匹配优先；匹配不上走简写匹配——变量键与图鉴名互为前缀且候选唯一才采用
 *  （如 爱丽丝 ↔ 爱丽丝·皮尔斯）。候选不唯一返回 null：宁可显示「没有」也不张冠李戴。 */
export function findRelation(relations: Record<string, Relation>, name: string): Relation | null {
  if (!name) return null;
  const exact = relations[name];
  if (exact) return exact;
  const candidates = Object.keys(relations).filter(k => k.startsWith(name) || name.startsWith(k));
  return candidates.length === 1 ? relations[candidates[0]] : null;
}
