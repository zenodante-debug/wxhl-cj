// 顺序与地图各房间的服务列表一致。只接受设施和操作编号，不执行 iframe 传来的任意文本。
const services = [
  ['前往回廊广场集合，等待副本传送', '前往回廊广场摆摊', '前往回廊广场进行物品面交'],
  ['前往住宅区，传送到自己的房门前', '前往住宅区查看当前军衔可选的房型'],
  ['前往回廊商业区的特管局后勤总署', '前往回廊商业区的天师阁', '从商业区下行至猩红暗巷'],
  [
    '前往世界调度室进行三选一调度',
    '前往世界调度室刷新副本列表',
    '前往世界调度室申请回归已经历的副本',
    '前往世界调度室指定副本世界和时间点',
  ],
  ['前往回廊竞技场随机匹配对手', '前往回廊竞技场自行选择对手'],
  ['前往回廊密库查看传说职业书', '前往回廊密库查看天赋试炼入场券', '前往回廊密库查看属性突破药剂'],
  ['人', '黄', '玄', '地', '天'].map(rank => '前往排行榜石碑查看' + rank + '榜'),
  ['前往回廊悬赏板查看定向清剿任务', '前往回廊悬赏板查看素材收集任务'],
  ['基础治疗药剂', '强效治疗药剂', '急救包'].map(item => '前往基础商店购买' + item),
  [], // 高级市场由独立终端接管。
  ['前往医疗中心恢复全部生命值', '前往医疗中心解除异常状态', '前往医疗中心进行肢体修复'],
  ['前往强化室进行技能升级'],
  ['白色基础职业', '绿色基础职业', '一转职业书'].map(item => '前往职业馆查看' + item),
  ['前往回廊铸造室选择装备特效进行重铸'],
  ['前往个人储藏室存入物品', '前往个人储藏室取出物品'],
  ['前往军衔商店查看可兑换的军衔物资'],
  ['前往猩红暗巷解封血腥钥匙', '前往猩红暗巷进行红装交易', '前往猩红暗巷查看暗杀悬赏'],
];

export function facilityAction(room: number, action: number): string | undefined {
  if (!Number.isInteger(room) || !Number.isInteger(action)) return;
  return services[room]?.[action];
}

export function appendAction(field: HTMLTextAreaElement, text: string) {
  const draft = field.value;
  if (draft.trimEnd().split('\n').pop() === text) return;
  field.value = draft + (draft && !draft.endsWith('\n') ? '\n' : '') + text;
  const InputEvent = field.ownerDocument.defaultView!.Event;
  field.dispatchEvent(new InputEvent('input', { bubbles: true }));
}
