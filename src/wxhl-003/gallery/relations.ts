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
