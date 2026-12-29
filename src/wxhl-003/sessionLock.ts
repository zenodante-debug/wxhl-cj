import { 保底等级, 位阶档, 场次合法, 日历赛季, 解析本场, type 场次, type 本场 } from './crTable';

const 初始战绩 = '【战绩 精英0 首领0 隐藏0 濒死0】';
const 机器标记 = /【(?:(?:本场|候场|战绩)[ \t　：:][^【】\r\n]*|[^【】\r\n]*已领[^【】\r\n]*|日常结算|主线完美|表现优异|重大损失|终局开启|圣杯已拒|圣杯已结|战争已拒)】/g;

export function 拆分说明(value: unknown) {
  const 标记: string[] = [];
  const 正文 = String(value ?? '').replace(机器标记, tag => {
    标记.push(tag);
    return '';
  }).trim();
  return {
    首行: 标记.find(t => /^【(?:本场|候场)/.test(t))?.replace(/[ \t　]+/g, ' '),
    战绩: 标记.find(t => t.startsWith('【战绩')),
    记录: [...new Set(标记.filter(t => !/^【(?:本场|候场|战绩)/.test(t)))],
    正文,
  };
}

export function 编辑主线说明(原文: unknown, 输入: string): string {
  const { 首行, 战绩, 记录 } = 拆分说明(原文);
  return [首行, 战绩, ...记录, 拆分说明(输入).正文].filter(Boolean).join('\n');
}

export function 场次编号(s: 场次): string {
  return `S${s.赛季} C${s.周期} ${s.类型} R${s.路线}`;
}

export function 本场首行(s: 本场): string {
  if (!场次合法(s) || !(s.CR >= 1 && s.CR <= 10) || !Number.isInteger(s.阶数) || s.阶数 < 1 || s.阶数 > 5 ||
      !Number.isSafeInteger(s.保底) || s.保底 < 1) {
    throw new Error('本场锁档参数无效，请核对赛季、周期、类型、路线及进本属性');
  }
  return `【本场 ${场次编号(s)} CR${Math.round(s.CR * 10)} T${s.阶数} L${s.保底} ${s.状态}】`;
}

function 候场信息(首行?: string): 场次 | undefined {
  if (!首行?.startsWith('【候场 ')) return;
  const m = /^【候场 S(\d+) C(10|[1-9]) (普通|战争|中期|终期) R(\d+)】$/.exec(首行);
  const s = m && { 赛季: +m[1], 周期: +m[2], 类型: m[3] as 场次['类型'], 路线: +m[4] };
  if (!s || !场次合法(s)) throw new Error('候场周期与类型、路线不符');
  return s;
}

type 进本属性 = { 等级: number; 阶位: string; CR: number };

/** 途径只决定生成方式。赛事和战争必须有真实候场或在场记录，不能从标题或资格分推断。 */
export function 入场锁档(c: any, 玩家: 进本属性, 描述: string) {
  const 旧 = 拆分说明(c?.当前副本任务?.主线任务?.说明);
  const 前场 = 解析本场(旧.首行);
  const 候场 = 候场信息(旧.首行);
  if (旧.首行 && !前场 && !候场) throw new Error('本场标记损坏，请先核对存档');
  const 赛季 = c?.赛季信息?.当前赛季 ? 日历赛季(c) : 候场?.赛季 ?? 前场?.赛季 ?? 日历赛季(c);
  const 周期 = Number(c?.赛季信息?.当前副本周期 ?? 候场?.周期 ?? 前场?.周期 ?? 1);
  const 当期 = (s: 场次) => s.赛季 === 赛季 && s.周期 === 周期;
  // 已进本时日历可跨门，真实离本会清除原首行；候场时同名旧本不能继承上期标记。
  const 同场 = 前场 && (c?.当前世界 === '副本' || 当期(前场)) ? 前场 : null;
  const 场 = 候场 && 当期(候场) ? 候场 : { 赛季, 周期, 类型: '普通' as const, 路线: 0 };
  const 锁: 本场 = 同场 ?? {
    ...场, CR: 场.类型 === '战争' ? 3 : Math.round(玩家.CR * 10) / 10,
    阶数: 位阶档(玩家.阶位), 保底: 保底等级(玩家.等级, 玩家.阶位), 状态: '在场',
  };
  const 记录 = 同场 ? 旧.记录 : 旧.记录.filter(t => t === '【终局开启】');
  const 战绩 = 同场 && 旧.战绩 ? 旧.战绩 : 初始战绩;
  const 说明 = [本场首行(锁), 战绩, ...记录, 拆分说明(描述).正文].filter(Boolean).join('\n');
  return { 锁, 说明, 同场: !!同场 };
}

/** 缺锁旧档在首次结算时补锁。已锁场次即使滞留跨门也不得改用日历场次。 */
export function 结算场次(c: any) {
  const 原文 = String(c.当前副本任务?.主线任务?.说明 ?? '');
  const 旧 = 拆分说明(原文);
  const 已锁 = 解析本场(旧.首行);
  if (旧.首行 && !已锁) throw new Error('没有有效的在场记录，不能结算');
  const 锁 = 已锁 ?? 入场锁档(c, c.头部, 原文).锁;
  const 前缀 = `【赛果 ${场次编号(锁)}】`;
  const 已归档 = Object.values(c.副本经历 ?? {}).some((v: any) =>
    String(v?.简要说明 ?? '').startsWith(`【赛果 S${锁.赛季} C${锁.周期} `));
  if (锁.状态 === '已结' || 已归档) throw new Error('本场已结，不能重复发奖');
  const 首行 = 本场首行({ ...锁, 状态: '已结' });
  const 说明 = 已锁 && 旧.首行 && 原文.startsWith(旧.首行) && /^\r?\n【战绩/.test(原文.slice(旧.首行.length))
    ? 首行 + 原文.slice(旧.首行.length)
    : [首行, 旧.战绩 ?? 初始战绩, ...旧.记录, 旧.正文].filter(Boolean).join('\n');
  const 名称 = String(c.当前副本元数据?.副本名称 ?? '');
  const 基础键 = `${名称} S${锁.赛季} C${锁.周期}`;
  let 经历键 = 基础键;
  for (let i = 2; Object.hasOwn(c.副本经历 ?? {}, 经历键); i++) 经历键 = `${基础键} (${i})`;
  return { 锁, 说明, 前缀, 经历键, 跨季: 锁.赛季 !== 日历赛季(c) };
}

/** UID 92323。只接受实际世界切换，不因挂载、读档或预览结算而清场。 */
export function 清理离本(c: any, 原世界: unknown, 原说明?: string): boolean {
  if (原世界 !== '副本' || !['现实', '回廊'].includes(c?.当前世界)) return false;
  const { 首行, 记录 } = 拆分说明(c.当前副本任务?.主线任务?.说明);
  if (原说明?.includes('【终局开启】') && !记录.includes('【终局开启】')) 记录.push('【终局开启】');
  const 保留 = [首行?.startsWith('【候场 ') && 首行, ...记录.filter(t => /终局开启|圣杯已拒|圣杯已结|战争已拒/.test(t))];
  for (const k of ['其他契约者', '副本角色', '其他契约者名单', '固有角色名单']) c[k] = {};
  c.当前副本元数据 = { 副本名称: '未生成', 副本来源: '未生成', 副本类型: '未生成', 时间限制: '未生成', 基准等级: 1 };
  c.当前副本任务 = {
    主线任务: { 名称: '无', 说明: 保留.filter(Boolean).join('\n') || '无', 奖励: '无', 状态: '进行中' },
    支线任务: {}, 世界事件: {}, 隐藏任务: {}, 副本成就: {},
  };
  if (c.特殊资源?.其他) delete c.特殊资源.其他.世界敌意;
  return true;
}
