/**
 * MVU 变量安全读取（支持最新楼层正在流式输出、尚未更新变量时自动回退至最近有效楼层）。
 *
 * 场景：玩家刚发消息或 AI 正文流式输出中，最新楼层（'latest' / -1）往往还没有 MVU 变量，
 * 倒数第二楼（-2）常为玩家发言也无变量，真正的最新快照在倒数第三楼（-3）或更早。
 *
 * - 只读视图（状态栏浏览、桌面待机铭牌、主城门禁）用 readLatestValidMvuData() 自动向前追溯；
 * - 写入路径（编辑数值/装备/背包、自动代算写回）必须校验最新楼层本身已就绪（hasContractorData），
 *   避免流式输出中途向未就绪楼层写入残缺数据。
 */

export interface MvuReadResult {
  data: any;
  /** 是否回退到了更早楼层（true 表示最新楼层尚无有效变量，当前为只读预览） */
  isFallback: boolean;
  /** 实际命中的 message_id（'latest' 或负深度索引 -2 / -3 / ...） */
  messageId: number | 'latest';
  /** 相对最新楼层向前跨越的楼层数（0 表示就是最新楼层） */
  backSteps: number;
}

export interface ReadMvuOptions {
  /** 最多向前追溯多少层，默认 20 层 */
  maxBackSteps?: number;
  /** 自定义有效楼层判定，默认使用 hasContractorData */
  isValid?: (data: any) => boolean;
}

function isNonEmptyPlainObject(v: unknown): v is Record<string, any> {
  return Boolean(v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v as object).length > 0);
}

/** 判定一份 MvuData 是否包含有效的契约者状态结构（过滤空对象或尚未更新的流式楼层） */
export function hasContractorData(data: any): boolean {
  const c = data?.stat_data?.契约者;
  if (!isNonEmptyPlainObject(c)) return false;
  return isNonEmptyPlainObject(c.头部) || isNonEmptyPlainObject(c.属性) || isNonEmptyPlainObject(c.衍生属性);
}

/**
 * 读取最近一个有效楼层的 MVU 数据：
 * 1. 先读 'latest'；若已包含有效结构则直接返回（isFallback: false）；
 * 2. 否则按负深度索引 -2, -3, ... 向前查找，命中第一个有效楼层即返回（isFallback: true）；
 * 3. 若全部楼层均无有效数据（如开局首楼尚未初始化），返回最新楼层原始对象（或空壳）且 isFallback: false。
 */
export function readLatestValidMvuData(options?: ReadMvuOptions): MvuReadResult {
  const maxBackSteps = Math.max(0, options?.maxBackSteps ?? 20);
  const isValid = options?.isValid ?? hasContractorData;

  if (typeof Mvu === 'undefined' || typeof Mvu.getMvuData !== 'function') {
    return { data: { stat_data: {} }, isFallback: false, messageId: 'latest', backSteps: 0 };
  }

  let latest: any = null;
  try {
    latest = Mvu.getMvuData({ type: 'message', message_id: 'latest' });
  } catch (_) {
    latest = null;
  }

  if (isValid(latest)) {
    return { data: latest, isFallback: false, messageId: 'latest', backSteps: 0 };
  }

  for (let step = 1; step <= maxBackSteps; step++) {
    const depth = -(step + 1); // -2, -3, ...
    let candidate: any = null;
    try {
      candidate = Mvu.getMvuData({ type: 'message', message_id: depth });
    } catch (_) {
      // 超出 [-chat.length, chat.length) 范围，说明已追溯到首楼
      break;
    }
    if (isValid(candidate)) {
      return { data: candidate, isFallback: true, messageId: depth, backSteps: step };
    }
  }

  return {
    data: latest ?? { stat_data: {} },
    isFallback: false,
    messageId: 'latest',
    backSteps: 0,
  };
}
