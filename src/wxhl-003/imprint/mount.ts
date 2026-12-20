import { IMPRINT_CATALOG, type ImprintCatalogEntry, type ImprintKind } from './catalog';

export interface ImprintItem extends ImprintCatalogEntry {
  attr?: string;
  effect: string;
}

export interface ImprintSheet {
  actor: any;
  owned: Set<string>;
  paid: Set<string>;
  base: number;
  slots: number;
  bank: any;
}

export interface ImprintTally {
  earned: number;
  cost: number;
  feats: number;
  left: number;
  used: number;
}

// 原卡开局目录仅提供名称、点价与检索词。以下是局中学习时可预览的 Lv.1 被动。
// 只影响指定情境下的判定，由原卡 GM 结算，不把条件加成写进常驻属性。
const IMPRINT_PASSIVES: Record<string, string> = {
  f1: 'STR 持剑正面迎击时，剑术命中检定 +2',
  f2: 'STR 持刀挥斩时，刀术命中检定 +2',
  f3: 'STR 以长兵器拦截靠近的敌人时，命中检定 +2',
  f4: 'STR 用重兵器打击格挡中的目标时，命中检定 +2',
  f5: 'STR 徒手与贴身目标交锋时，格斗命中检定 +2',
  f6: 'STR 持盾承受正面攻击时，格挡检定 +2',
  f7: 'AGI 从隐蔽处发射暗器时，命中检定 +2',
  f8: 'CON 承受钝器打击时，对震荡的抗性检定 +2',
  f9: 'AGI 未穿重甲时，闪避反应检定 +2',
  f10: 'AGI 双手稳定持枪时，射击命中检定 +2',
  f11: 'AGI 用弓弩瞄准后射击时，命中检定 +2',
  f12: 'AGI 投掷手持武器时，命中检定 +2',
  f13: 'AGI 穿轻甲贴近掩体时，潜行检定 +2',
  f14: 'CON 穿重甲站稳时，抵抗击退的检定 +2',
  f15: 'AGI 自潜行状态发起近身刺杀时，首击命中检定 +2',
  f16: 'PER 对可燃目标施放火系攻击时，命中检定 +2',
  f17: 'PER 以冰系术法攻击潮湿目标时，命中检定 +2',
  f18: 'PER 用雷系术法攻击导电目标时，命中检定 +2',
  f19: 'PER 操纵风刃攻击移动中的目标时，命中检定 +2',
  f20: 'PER 双脚接触地面时，土系术法命中检定 +2',
  f21: 'PER 在天然水源附近施展水系术法时，命中检定 +2',
  f22: 'PER 以神圣祷言抵抗诅咒时，豁免检定 +2',
  f23: 'PER 在弱光中施放暗影法术时，命中检定 +2',
  f24: 'PER 操纵亡灵攻击生者时，受控亡灵命中检定 +2',
  f25: 'PER 身处林地时，辨认潜伏目标的反隐检定 +2',
  f26: 'PER 以念动力抛射实物时，命中检定 +2',
  f27: 'PER 以阴阳术式攻击灵体时，命中检定 +2',
  f28: 'AGI 经短距离冲刺后施展忍体术时，首击命中检定 +2',
  f29: 'PER 遥控飞剑直刺时，命中检定 +2',
  f30: 'CON 调息运功时，抵抗气息紊乱的检定 +2',
  f31: 'PER 维持观想时，抵抗幻象的豁免检定 +2',
  f32: 'PER 按配方调制炼金药剂时，制造检定 +2',
  f33: 'STR 使用锻炉打造金属武器时，制造检定 +2',
  f34: 'PER 组装机械装置时，制造检定 +2',
  f35: 'AGI 缝制布甲或皮甲时，制造检定 +2',
  f36: 'PER 用符墨绘制符箓时，制造检定 +2',
  f37: 'PER 操作丹炉炼制丹药时，制造检定 +2',
  f38: 'PER 在战场上进行紧急止血时，急救检定 +2',
  f39: 'PER 将食材制成补给品时，烹饪检定 +2',
  f40: 'PER 接入终端破解电子门禁时，技术检定 +2',
  f41: 'AGI 操纵载具规避障碍时，驾驶检定 +2',
  x1: 'STR 以剑招架近身攻击时，招架检定 +4',
  x2: 'AGI 自收刀入鞘状态拔刀反击时，首击命中检定 +4',
  x3: 'STR 以枪尖封锁对手进路时，拦截命中检定 +4',
  x4: 'STR 以双手重兵击打盾牌或重甲时，命中检定 +4',
  x5: 'STR 贴身施展肘击或靠打时，命中检定 +4',
  x6: 'CON 运劲护体时，抵抗物理眩晕的检定 +4',
  x7: 'STR 成功格挡后用盾反击时，命中检定 +4',
  x8: 'AGI 同时掷出多枚暗器时，首个目标的命中检定 +4',
  x9: 'AGI 近身闪避后脱离包围时，下一次闪避检定 +4',
  x10: 'AGI 贴身缠斗中使用短枪时，射击命中检定 +4',
  x11: 'AGI 用弓弩对远处目标进行部位射击时，命中检定 +4',
  x12: 'AGI 投掷临时拾取的物体攻击时，命中检定 +4',
  x13: 'AGI 借阴影转移掩体时，潜行检定 +4',
  x14: 'CON 穿动力装甲硬抗冲击时，抵抗失衡检定 +4',
  x15: 'AGI 从目标视野外发动无声近战时，首击命中检定 +4',
  x16: 'PER 对已经燃烧的目标施放火系术法时，命中检定 +4',
  x17: 'PER 用冰系术法攻击减速目标时，命中检定 +4',
  x18: 'PER 用雷系术法追击金属护甲目标时，命中检定 +4',
  x19: 'PER 以风系术法攻击空中目标时，命中检定 +4',
  x20: 'PER 从目标脚下发动岩土攻击时，命中检定 +4',
  x21: 'PER 以水压攻击浸水目标时，命中检定 +4',
  x22: 'PER 施放经超魔调整的定向法术时，命中检定 +4',
  x23: 'PER 指挥亡灵合围同一目标时，每轮首名亡灵的命中检定 +4',
  x24: 'AGI 突变药剂生效期间以剑对付魔物时，命中检定 +4',
  x25: 'PER 式神与主人共同攻击同一目标时，式神命中检定 +4',
  x26: 'AGI 与影分身夹击时，本体首击命中检定 +4',
  x27: 'PER 以灵能对抗精神入侵时，豁免检定 +4',
  x28: 'PER 令飞剑折返突袭时，回击命中检定 +4',
  x29: 'PER 吐纳引雷攻击邪祟时，雷法命中检定 +4',
  x30: 'PER 使用自身丹火炼制丹药时，控火制造检定 +4',
  x31: 'PER 为锻造装备加装机械部件时，制造检定 +4',
  x32: 'PER 调和药性冲突的材料时，魔药制造检定 +4',
  x33: 'AGI 将符文织入防具时，裁缝制造检定 +4',
  x34: 'PER 在交战中抢救濒死队友时，急救检定 +4',
  x35: 'PER 烹制供小队共享的强化料理时，制造检定 +4',
  x36: 'PER 通过神经接口侵入防护网络时，技术检定 +4',
  x37: 'AGI 驾驶重型载具急转或规避火力时，驾驶检定 +4',
};

const IMPRINT_LABELS: Record<ImprintKind | 'owned', string> = {
  negative: '负面特质',
  positive: '正面特质',
  feat: '专长',
  owned: '已拥有',
};

const IMPRINT_BARRED: Record<string, string[]> = {
  n10: ['f29', 'f30', 'f31', 'f36', 'f37', 'x28', 'x29', 'x30'],
  n11: [
    'f16',
    'f17',
    'f18',
    'f19',
    'f20',
    'f21',
    'x16',
    'x17',
    'x18',
    'x19',
    'x20',
    'x21',
    'f29',
    'f30',
    'f31',
    'f36',
    'f37',
    'x28',
    'x29',
    'x30',
  ],
  n22: ['f10', 'f11', 'x10', 'x11'],
  n23: ['f1', 'f2', 'f3', 'x1', 'x2', 'x3', 'x24'],
};

const IMPRINT_PERCENTAGES: Record<string, Record<string, number>> = {
  p1: { 负重: 25 },
  p2: { 负重: 50 },
  p3: { 负重: 100 },
  p4: { 移动距离: 15, 闪避: 8 },
  p5: { 移动距离: 30, 闪避: 15 },
  p6: { 移动距离: 50, 闪避: 25 },
  p7: { HP: 12, 防御: 10, 耐力: 15 },
  p8: { HP: 25, 防御: 20 },
  p9: { HP: 45, 防御: 30 },
  p10: { MP: 15 },
  p11: { MP: 30 },
  p12: { MP: 55 },
  p15: { HP: 20 },
  p19: { 耐力: 40 },
  p23: { 耐力: 18, MP: 18 },
  p24: { 耐力: 35, MP: 35 },
  p25: { 耐力: 50, MP: 50 },
  p26: { 闪避: 14 },
  p45: { MP: 18 },
  p46: { MP: 35 },
  p47: { MP: 60 },
  p53: { HP: 35 },
  p69: { HP: 20, 防御: 18 },
  p71: { 负重: 35 },
  p124: { MP: 25, 耐力: 25 },
  n1: { 负重: -25 },
  n2: { 负重: -45 },
  n3: { 移动距离: -20, 闪避: -12 },
  n4: { 移动距离: -35, 闪避: -22 },
  n5: { HP: -20, 防御: -18 },
  n6: { HP: -35, 防御: -30 },
  n7: { 耐力: -25 },
  n8: { 耐力: -40 },
  n10: { MP: -20, 耐力: -20 },
  n11: { MP: -50 },
  n18: { HP: -12 },
  n26: { MP: -25 },
  n27: { MP: -45 },
};

const IMPRINT_STATIC_ADDS: Record<string, Record<string, number>> = {
  p6: { 暴击率: 10, 暴击倍率: 0.3 },
  p9: { 韧性: 15, 减伤率: 12 },
  n50: { 韧性: -15 },
};

const STAT_FIELDS: Record<string, string> = {
  HP: 'HP_最大',
  MP: 'MP_最大',
  耐力: '耐力_最大',
  闪避: '闪避值',
  负重: '负重_上限',
};

const grade = (item: ImprintCatalogEntry) => (item.tier === 2 ? '二阶' : '一阶');
const signed = (n: number) => (n > 0 ? '+' : '') + n;
const isMap = (v: unknown): v is Record<string, any> => !!v && typeof v === 'object' && !Array.isArray(v);
const ensure = (ok: unknown, message: string): void => {
  if (!ok) throw new Error(message);
};
const round4 = (n: number) => Math.round(n * 10000) / 10000;

export const IMPRINT_ITEMS: ImprintItem[] = IMPRINT_CATALOG.map(row => {
  if (!row.tier) return { ...row, effect: row.effect || '' };
  const passive = IMPRINT_PASSIVES[row.id] || '';
  return { ...row, attr: passive.slice(0, 3), effect: passive.slice(4) };
});

export const IMPRINT_BY_ID = new Map<string, ImprintItem>(IMPRINT_ITEMS.map(x => [x.id, x]));

export function normalizeImprintName(name: unknown): string {
  return String(name)
    .normalize('NFKC')
    .toLowerCase()
    .replace(/【(?:正面特质|负面特质|专长|先天特质|一阶|二阶)[^】]*】/g, '')
    .replace(/^(?:(?:正面|负面|先天)?特质|(?:一阶|二阶)?(?:基础|进阶)?专长)[ ·:：_-]+/, '')
    .replace(/[\s_·「」《》【】()：:，,。-]/gu, '');
}

const IMPRINT_NAMES = new Map<string, ImprintItem>();
for (const row of IMPRINT_ITEMS) {
  IMPRINT_NAMES.set(normalizeImprintName(row.name), row);
  if (row.short) IMPRINT_NAMES.set(normalizeImprintName(row.short), row);
}

export function identifyImprint(key: string, value?: any): ImprintItem | undefined {
  for (const name of [key, value?.名称, value?.技能名称, value?.特质名]) {
    if (!name) continue;
    const match =
      IMPRINT_NAMES.get(normalizeImprintName(name)) ||
      IMPRINT_NAMES.get(normalizeImprintName(String(name).replace(/[（(](?:[一二]阶|Lv\.|[+-]\d).*$/i, '')));
    if (match) return match;
  }
  return undefined;
}

export function imprintConflict(a: ImprintItem, b: ImprintItem): string {
  if (a.chainId && a.chainId === b.chainId) return '同链只能选一项';
  if (
    a.exclusive?.includes(b.id) ||
    b.exclusive?.includes(a.id) ||
    IMPRINT_BARRED[a.id]?.includes(b.id) ||
    IMPRINT_BARRED[b.id]?.includes(a.id)
  ) {
    return '互斥';
  }
  return '';
}

export function readImprintSheet(data: any): ImprintSheet {
  const actor = data?.stat_data?.契约者;
  ensure(
    isMap(actor?.头部) && isMap(actor.属性) && isMap(actor.通用技能) && isMap(actor.特殊资源),
    '当前楼层还没有完整的契约者档案。请等捏人和变量更新结束后刷新。',
  );
  const { 特质: traits = {}, 其他: other = {} } = actor.特殊资源;
  ensure(isMap(traits) && isMap(other), '特殊资源的格式与 12.1 不符，已停止写入。');
  const bank = other.刻印点;
  if (bank !== undefined) {
    ensure(
      isMap(bank) &&
        bank.来源 === '回廊刻印' &&
        Number.isSafeInteger(bank.当前) &&
        bank.当前 >= 0 &&
        Number.isSafeInteger(bank.上限) &&
        bank.上限 >= bank.当前 &&
        Array.isArray(bank.已结算负面) &&
        bank.已结算负面.every((id: string) => IMPRINT_BY_ID.get(id)?.kind === 'negative') &&
        new Set(bank.已结算负面).size === bank.已结算负面.length &&
        bank.上限 === bank.已结算负面.reduce((n: number, id: string) => n + (IMPRINT_BY_ID.get(id)?.points || 0), 0),
      '刻印点记录与发放明细不符。请检查当前楼层的特殊资源，插件不会覆盖原记录。',
    );
  }
  const owned = new Set<string>();
  for (const pool of [traits, actor.通用技能]) {
    for (const [k, v] of Object.entries(pool)) {
      const item = identifyImprint(k, v);
      if (item) owned.add(item.id);
    }
  }
  return {
    actor,
    owned,
    paid: new Set<string>(bank?.已结算负面 || []),
    base: bank?.当前 ?? 0,
    slots: Object.keys(actor.通用技能).length,
    bank,
  };
}

export function tallyImprint(sheet: ImprintSheet, chosen: ImprintItem[]): ImprintTally {
  let earned = 0;
  let cost = 0;
  let feats = 0;
  for (const row of chosen) {
    if (row.points > 0) earned += row.points;
    else cost -= row.points;
    if (row.tier) feats++;
  }
  return { earned, cost, feats, left: sheet.base + earned - cost, used: sheet.slots + feats };
}

export function blockedImprint(sheet: ImprintSheet, chosen: ImprintItem[], item: ImprintItem): string {
  if (sheet.owned.has(item.id)) return '已拥有';
  if (sheet.paid.has(item.id)) return '已领取过点数';
  const priors = [...sheet.owned]
    .map(id => IMPRINT_BY_ID.get(id))
    .filter((x): x is ImprintItem => Boolean(x))
    .concat(chosen);
  for (const prior of priors) {
    if (prior === item) return '已勾选';
    const why = imprintConflict(item, prior);
    if (why) return why + ' · ' + prior.name;
  }
  const total = tallyImprint(sheet, chosen);
  if (item.tier && total.used >= 8) return '通用技能槽已满';
  if (item.points < 0 && total.left + item.points < 0) return '还差 ' + (-item.points - total.left) + ' 点';
  return '';
}

export function checkImprintOrder(sheet: ImprintSheet, chosen: ImprintItem[]): ImprintTally {
  ensure(chosen.length > 0, '请先选择一项。');
  const accepted: ImprintItem[] = [];
  for (const row of [...chosen].sort((a, b) => b.points - a.points)) {
    ensure(IMPRINT_BY_ID.get(row.id) === row, '条目不存在。');
    const reason = blockedImprint(sheet, accepted, row);
    ensure(!reason, row.name + ' · ' + reason);
    accepted.push(row);
  }
  return tallyImprint(sheet, chosen);
}

function makeImprintSkill(row: ImprintItem) {
  return {
    分类: '基础',
    类型: '被动',
    行动类型: '无',
    关联属性: row.attr,
    消耗: '无',
    冷却: '无',
    射程: '自身',
    目标: '自身',
    阶位: grade(row),
    属性要求: '刻印习得，无前置专长',
    等级: 1,
    效果: { [grade(row) + '专长']: row.effect },
    来源: '回廊刻印',
    专长体系: row.advancesFrom?.length ? row.advancesFrom.join('、') : row.name,
  };
}

export function applyImprintStats(actor: any, chosen: ImprintItem[]): string[] {
  const stats: Record<string, any> = { ...actor.衍生属性 };
  const read = (k: string): number => {
    ensure(Number.isFinite(stats[k]), '缺少有效的「' + k + '」，请先用小手机检查面板。');
    return stats[k];
  };
  const extra = (k: string): number => (stats[k + '额外加成'] === undefined ? 0 : read(k + '额外加成'));
  const diff: Record<string, number> = {};
  const add = (k: string, n: number) => {
    diff[k] = (diff[k] || 0) + n;
  };

  const base = (k: string): number => {
    if (k === '防御' && stats.重装势能) {
      const con = actor.属性.属性修正值?.CON;
      ensure(Number.isFinite(con) && isMap(actor.装备), '请先刷新小手机的装备和属性。');
      return (
        Math.floor((con + 5) * 0.2) +
        Object.values(actor.装备).reduce((n: number, v: any) => n + (Number(v?.装备防御) || 0), 0)
      );
    }
    return read(STAT_FIELDS[k] || k) - extra(k);
  };

  for (const row of chosen) {
    for (const [k, p] of Object.entries(IMPRINT_PERCENTAGES[row.id] || {})) {
      add(k, Math.floor((base(k) * p) / 100));
    }
    for (const [k, v] of Object.entries(IMPRINT_STATIC_ADDS[row.id] || {})) {
      add(k, k === '减伤率' ? ((100 - extra(k)) * v) / 100 : v);
    }
  }

  if (chosen.some(row => row.id === 'n29')) {
    diff.暴击率 = Math.floor((read('暴击率') + (diff.暴击率 || 0)) / 2) - read('暴击率');
  } else if (
    diff.暴击率 &&
    Object.keys(actor.特殊资源.特质 || {}).some(k => identifyImprint(k)?.id === 'n29')
  ) {
    diff.暴击率 = Math.floor(diff.暴击率 / 2);
  }

  const changes: string[] = [];
  for (const [k, v] of Object.entries(diff)) {
    const key = STAT_FIELDS[k] || k;
    const delta = round4(
      Math.min(k === '暴击率' ? 100 - read(key) : Infinity, Math.max(v, (k === '移动距离' || k === 'HP' ? 1 : 0) - read(key))),
    );
    if (!delta && !(k === '韧性' && v < 0)) continue;
    stats[k + '额外加成'] = round4(extra(k) + (k === '韧性' ? v : delta));
    stats[key] = round4(read(key) + delta);
    if (['HP', 'MP', '耐力'].includes(k)) {
      stats[k + '_当前'] = Math.min(read(k + '_当前'), stats[key]);
    }
    if (k === '防御' && stats.重装势能) {
      stats[key] = Math.floor((base(k) + extra(k)) * (1 + read('重装势能') / 100));
    }
    changes.push(
      k === '韧性' ? '韧性额外加成' + signed(v) : key + signed(round4(stats[key] - actor.衍生属性[key])),
    );
  }
  if ('防御' in diff || '减伤率' in diff) {
    stats.减伤率 = Math.min(90, round4(100 - ((100 - extra('减伤率')) * 100) / (100 + read('防御'))));
  }
  if (changes.length) actor.衍生属性 = stats;
  return changes;
}

export function makeImprintOrder(data: any, chosen: ImprintItem[]) {
  const sheet = readImprintSheet(data);
  const total = checkImprintOrder(sheet, chosen);
  const resources = { ...sheet.actor.特殊资源 };
  const actor = { ...sheet.actor, 特殊资源: resources, 通用技能: { ...sheet.actor.通用技能 } };
  const paid = [...sheet.paid];
  const log = data.stat_data.系统日志 ?? [];
  ensure(Array.isArray(log), '系统日志格式异常，未写入。');
  for (const row of chosen) {
    if (row.tier) {
      actor.通用技能[row.name] = makeImprintSkill(row);
    } else {
      const points = Math.abs(row.points);
      resources.特质 = {
        ...resources.特质,
        [row.name]: {
          当前: points,
          上限: points,
          说明: '【' + IMPRINT_LABELS[row.kind] + '·' + signed(row.points) + '点】' + row.effect,
          来源: '先天特质',
          恢复方式: '常驻生效',
        },
      };
      if (row.points > 0) paid.push(row.id);
    }
  }
  resources.其他 = {
    ...resources.其他,
    刻印点: {
      ...sheet.bank,
      当前: total.left,
      上限: (sheet.bank?.上限 || 0) + total.earned,
      说明: '上限为累计取得点数，余额仅随面板兑换变动，不折算UP。',
      来源: '回廊刻印',
      恢复方式: '仅限首次刻印负面特质',
      已结算负面: paid,
    },
  };
  const adjustments = applyImprintStats(actor, chosen);
  const note =
    '[前端面板交互：契约者已确认局中刻印，新增' +
    chosen.map(x => IMPRINT_LABELS[x.kind] + '「' + x.name + '」').join('、') +
    '。余' +
    total.left +
    '点，未变更UP。已写入特质、专长及常驻数值' +
    (adjustments.length ? '（' + adjustments.join('、') + '）' : '') +
    '，不要重复发放或叠加。按面板落实正负效果及情境判定。]';
  return {
    next: { ...data, stat_data: { ...data.stat_data, 契约者: actor, 系统日志: [...log, note] } },
    adjustments,
    total,
  };
}

const IMPRINT_STYLES = `
:host{all:initial;color-scheme:dark;--gold:#f2cc88;--line:#a985513e;--muted:#c5b39e;--red:#ff9e87;--teal:#91d6c8;--ink:#f6edda;--serif:"Noto Serif SC","Songti SC",SimSun,serif;font:14px/1.55 "Microsoft YaHei","PingFang SC",system-ui,sans-serif;color:var(--ink);letter-spacing:.02em}
*,*::before,*::after{box-sizing:border-box}
[hidden]{display:none!important}
:focus-visible{outline:2px solid var(--gold);outline-offset:-3px}
button,input,select{font:inherit;color:inherit;background:none;border:0;min-width:0;padding:0;margin:0}
button,select{cursor:pointer}
button:disabled{cursor:default}
button{touch-action:manipulation}
svg{display:block;width:19px;height:19px;flex:none}
dialog{margin:auto;border:0;padding:0;background:transparent;overflow:visible;color:var(--ink);width:min(1050px,96vw);max-width:none;max-height:none;height:min(774px,93vh);height:min(774px,93dvh)}
.panel{width:100%;height:100%;display:flex;flex-direction:column;overflow:hidden;isolation:isolate;position:relative;border:none;box-shadow:none;border-radius:0;background:radial-gradient(ellipse 80% 28% at 0 0,#52211570,transparent),linear-gradient(120deg,#211915,#171312 70%,#1b1412);animation:lift .2s ease-out}
@keyframes lift{from{opacity:0;transform:translateY(8px)}}
header,footer,.heading,.points,.slots,.tools,.tools label,nav,nav button,.price,.icon,.basketRow,.rowname,.mark{display:flex;align-items:center}
header{position:relative;padding:10px 60px 10px 24px;gap:14px;border-bottom:1px solid var(--line);background:linear-gradient(100deg,#71312342,#41211c33,transparent);isolation:isolate}
header::before{content:"";position:absolute;z-index:-1;inset:0;background:repeating-radial-gradient(circle at 47% 110%,transparent 0 35px,#c8934f24 36px,transparent 37px 40px);mask-image:linear-gradient(90deg,transparent 15%,black 50%,transparent 72%)}
.sigil{width:50px;height:50px;color:var(--gold)}
.identity{margin-right:auto;min-width:0}
h1,h2,p,dl,dd{margin:0}
h1,h2,.rowname,.nothing strong,.detail b,#action{font-family:var(--serif);font-weight:700}
h1{color:#ffe3a9;font-size:22px;letter-spacing:5px;line-height:1.4;white-space:nowrap}
#player{font-size:13px;color:var(--muted);overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.points{flex-direction:column;min-width:76px;color:var(--gold);font-size:12px;gap:2px;border-right:1px solid var(--line);padding-right:20px;white-space:nowrap}
.points b{font:600 32px/1.05 Georgia,serif;font-variant-numeric:lining-nums}
.icon{color:#ceb994;justify-content:center;width:38px;height:38px;border-radius:8px;flex:none}
.icon:hover,.link:hover:not(:disabled){color:#ffe7c1;background:#c7904118}
#notice{padding:10px 24px;background:#803c2938;color:#ffc1a3;flex:none;font-size:14px;max-height:18%;overflow:auto}
#notice.success{color:#a3e1c9;background:#2e746133}
main{display:grid;grid-template-columns:minmax(0,1fr) minmax(258px,29%);min-height:0;flex:1}
.library,aside,.review{display:flex;flex-direction:column;min-height:0;min-width:0}
nav{gap:6px;padding:0 20px;border-bottom:1px solid var(--line);justify-content:space-between}
nav button{position:relative;padding:17px 8px;gap:7px;justify-content:center;color:var(--muted);white-space:nowrap;border-bottom:2px solid transparent;font-size:15px}
nav small,.heading span{font:14px Georgia,serif;opacity:.85}
nav button[aria-pressed=true]{color:var(--gold);border-color:var(--gold);background:linear-gradient(transparent,#dd9b3312)}
nav button[aria-pressed=true]::after{content:"";position:absolute;bottom:-4px;left:calc(50% - 3px);background:var(--gold);transform:rotate(45deg);width:6px;height:6px}
.tools{padding:15px 21px;gap:12px}
.tools label,select{background:#100e0c8f;border:1px solid #6c554268;border-radius:6px;height:40px;color:#eadaca}
.tools label{gap:9px;padding:0 12px;flex:1;min-width:0}
.tools svg{width:17px;color:#c9a879}
.tools label:focus-within{border-color:#c19c67}
input{flex:1;outline:none!important;height:100%}
input::placeholder{color:#b1a08f}
select{padding:0 9px;max-width:45%;text-overflow:ellipsis}
option{background:#211915}
.list{min-height:0;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#98774f66 transparent;flex:1}
#list{padding:0 18px 16px 21px;scroll-padding:8px}
.negative{--accent:var(--red)}
.positive{--accent:var(--teal)}
.feat{--accent:var(--gold)}
.row{position:relative;width:100%;display:grid;grid-template-columns:minmax(0,1fr) auto 28px;text-align:left;align-items:center;gap:16px;padding:14px 14px 14px 17px;border-radius:6px;background:linear-gradient(108deg,#ffffff07,#ffffff03);border:1px solid #a17c5136;margin-bottom:8px}
.row::before{content:"";position:absolute;top:18px;left:-1px;width:2px;height:16px;background:var(--accent);opacity:.65}
.rowname{gap:4px 12px;font-size:17px;line-height:1.45;flex-wrap:wrap}
small,.rowname small{font:12px/1.4 "Microsoft YaHei",sans-serif;color:#beaa95}
.effect,.lock{display:block;line-height:1.7;font-size:14px;margin-top:4px;color:#cec3b6;overflow-wrap:anywhere}
.lock{color:#e6ad8b;font-size:12px}
.price{font-size:14px;font-weight:600;white-space:nowrap;color:var(--accent)}
.mark{width:28px;height:28px;justify-content:center;color:var(--accent);border:1px solid #ae875558;border-radius:50%}
.mark svg{height:16px;width:16px}
.row:disabled .mark{border-color:transparent;color:#aa9580}
.row:disabled .rowname{color:#ccbeab}
.row:disabled .effect{color:#b7a797}
.row.picked{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 8%,#1b1512)}
.picked .mark{background:var(--accent);color:#251816}
@media(hover:hover){.row:hover:not(:disabled),.basketRow:hover{background-color:#ffbc6420;border-color:#dfbb7e99}nav button:hover{color:#ffe4ae}#action:hover:not(:disabled){filter:brightness(1.08)}}
aside{background:#0d0b0a54;border-left:1px solid var(--line);padding:0 19px 15px}
.heading{justify-content:space-between;min-height:59px;border-bottom:1px solid var(--line)}
h2{font-size:18px;letter-spacing:1px;color:#f3d39e}
h2 span{margin-left:6px}
.link{font-size:13px;color:var(--gold);padding:9px}
.link:disabled{color:#948474}
.nothing{min-height:100%;display:flex;align-items:center;justify-content:center;padding:16px 4px;flex-direction:column;text-align:center;gap:9px;color:#bfae9b;font-size:13px;line-height:1.85}
.nothing strong{color:#eee0ca;font-size:16px}
.nothing .sigil{width:83px;height:83px;opacity:.68;margin-bottom:4px}
.basketRow{gap:9px;width:100%;padding:12px 5px;text-align:left;border-bottom:1px solid #a9845021}
.basketRow span{margin-right:auto}
.basketRow b,.detail small{color:var(--accent)}
.basketRow svg{width:15px;color:var(--muted)}
#ledger{margin-top:10px;font-size:13px}
.slots{color:var(--muted);justify-content:space-between}
.slots b{color:#e9d4ad}
.bars{display:flex;gap:5px;margin:8px 0 14px}
.bars i{flex:1;height:7px;background:#49382d;border-radius:1px}
.bars .full{background:#c99859}
.bars .added{background:var(--teal)}
dl{display:grid;grid-template-columns:1fr auto;border-top:1px solid var(--line);padding-top:8px;line-height:2;color:#cbb8a2}
dd{text-align:right;font-variant-numeric:tabular-nums;color:var(--ink)}
footer{justify-content:space-between;gap:8px;padding:14px 22px;border-top:1px solid var(--line);background:linear-gradient(95deg,#2c1c1680,#3f281880)}
#title:focus{outline:none}
#summary{color:#e0c6a0;font-size:14px;text-align:left;min-height:40px}
#summary:not(:disabled){color:#f9d396;text-decoration:underline;text-underline-offset:5px;text-decoration-color:#9c784980}
.tools[hidden]+.list{padding-top:12px}
.rowname small,nav small{font-variant-numeric:lining-nums}
#action{background:linear-gradient(100deg,#e8bd7c,#ffdf9e 55%,#dfaf6a);border:1px solid #ffe2a5;box-shadow:inset 0 0 0 3px #b081494f;color:#2c1c13;padding:12px 28px;font-size:16px;letter-spacing:2px;border-radius:6px;white-space:nowrap}
#action:disabled{background:#443428;color:#beaa93;border-color:#68503c;box-shadow:none}
.review{flex:1;padding:0 24px}
.detail{padding:15px 0;border-bottom:1px solid var(--line)}
.detail b{font-size:17px;margin-right:12px}
.detail p{margin-top:4px;color:#d5c8ba}
#warning{color:#f1ba97;line-height:1.7;padding:14px 0;max-height:35%;overflow:auto}
.debt{color:var(--red)}
:host{display:block;flex:1;min-height:0;min-width:0;width:100%;height:100%;container-type:size;font-family:var(--wxhl-font,"Microsoft YaHei",system-ui,sans-serif)}
dialog[open]{position:static;margin:0;width:100%;height:100%;padding:0;overflow:hidden}
@container(max-width:860px){nav svg{display:none}nav button{padding-inline:3px;font-size:14px;gap:4px}.row{gap:10px}}
@container(max-width:720px){
  main{grid-template-columns:100%}aside{display:none}
  header{padding:7px 12px;gap:6px}.sigil{width:42px;height:42px}h1{font-size:18px;letter-spacing:2px}
  .points{border:0;font-size:11px;min-width:52px;padding:0}.points b{font-size:24px}
  .icon{height:38px;width:34px}
  #player{font-size:11px}nav{padding:0 10px;gap:1px}nav button{padding:13px 3px;font-size:14px}
  nav small{font-size:11px}.tools{padding:12px;gap:8px}.tools label{padding:0 8px;gap:6px}select{max-width:41%;font-size:13px}
  input{font-size:16px}input::placeholder{font-size:13px}
  #list{padding:0 11px 12px}.row{gap:6px;padding:12px;grid-template-columns:minmax(0,1fr) auto 25px}
  .rowname{font-size:16px;max-width:100%;display:block}.rowname small{display:block;margin-top:3px}
  .row .copy{display:contents}.rowname{grid-area:1/1}.effect{grid-area:2/1/3/-1;margin:0;font-size:14px}
  .lock{grid-area:3/1/4/-1;margin:0}.price{grid-area:1/2;font-size:13px}.mark{grid-area:1/3;width:24px;height:24px}
  footer{padding:12px}#summary{font-size:12px}#action{padding:12px 14px;font-size:15px;letter-spacing:1px}
  .review{padding:0 15px}#notice{padding:8px 12px}#warning{font-size:13px}
}
@container(max-width:380px){
  header{padding-inline:6px}
  header .sigil,nav small{display:none}
  nav{padding-inline:6px}
  nav button{padding:12px 2px;font-size:13px}
  #action{padding:10px;font-size:14px}
  #summary{line-height:1.6}
  select{max-width:38%}
  footer{padding:8px 11px}
}
@container(max-width:286px){
  .points{min-width:34px}
  .points span{display:none}
  .points b{font-size:20px}
  header h1{letter-spacing:1px;font-size:16px}
  .icon{width:29px}
  nav{display:grid;grid-template-columns:repeat(2,1fr)}
  nav button{padding:5px}
  .tools label svg{display:none}
  .row{padding:10px 8px}
  .rowname{font-size:14px}
}
@container(max-height:440px){
  header{padding:5px 12px}
  .tools,footer{padding:5px 10px}
  .points span,#player,header .sigil{display:none}
  nav button{padding-block:8px}
  .icon{height:30px}
  .heading{min-height:33px}
  #warning{padding:4px 0}
}
@media(prefers-reduced-motion:reduce){.panel{animation:none}}
`;

function findLastNonSystemIndex(chat: any[]): number {
  for (let i = chat.length - 1; i >= 0; i--) {
    if (chat[i] && !chat[i].is_system) return i;
  }
  return -1;
}

/** 在小手机页容器内挂载「回廊刻印」Shadow DOM 应用，返回清理函数 */
export function mountImprint(container: HTMLElement, onBack: () => void): () => void {
  const host: any = window.parent || window;
  const doc: Document = container.ownerDocument || host.document || document;
  const cleanup = new AbortController();
  const signal = cleanup.signal;
  let generating = false;

  function context() {
    const ctx = host.SillyTavern?.getContext?.();
    ensure(ctx && Array.isArray(ctx.chat), '请在酒馆助手的角色脚本中使用「回廊刻印」。');
    return ctx;
  }

  function current() {
    const ctx = context();
    ensure(!ctx.groupId, '请在无限回廊的单人聊天中使用。');
    const chat = ctx.chatId ?? ctx.getCurrentChatId?.();
    ensure(chat, '请先打开无限回廊的聊天。');
    const floor = findLastNonSystemIndex(ctx.chat);
    const msg = ctx.chat[floor];
    ensure(
      msg && !msg.is_user && !generating && ctx.streamingProcessor?.isFinished !== false,
      '请等本轮回复和变量更新结束，再刷新面板。',
    );
    ensure(!String(msg.mes || '').trim().startsWith('<捏人233>'), '请先完成开局捏人并等到第一轮回复。');
    const api = typeof Mvu !== 'undefined' ? Mvu : host.Mvu;
    ensure(
      typeof api?.getMvuData === 'function' && typeof api?.replaceMvuData === 'function',
      'MVU 未就绪。请确认角色脚本中的 mvu 和变量结构已开启，再刷新面板。',
    );
    const scope = { type: 'message', message_id: floor };
    const data = api.getMvuData(scope);
    const sheet = readImprintSheet(data);
    const key = JSON.stringify([ctx.characterId, chat, floor, msg.swipe_id ?? 0, msg.send_date]);
    const signature = JSON.stringify([
      key,
      msg.mes,
      sheet.actor.头部.姓名,
      sheet.actor.特殊资源,
      sheet.actor.通用技能,
      sheet.actor.衍生属性,
      sheet.actor.属性,
      sheet.actor.装备,
    ]);
    return { key, signature, scope, data, api, sheet };
  }

  async function commit(seen: ReturnType<typeof current>, chosen: ImprintItem[]) {
    ensure(!signal.aborted, '脚本已经关闭。');
    const fresh = current();
    ensure(fresh.signature === seen.signature, '楼层、回复或角色数据已改变，请刷新核对后再选择。');
    const { next, total } = makeImprintOrder(fresh.data, chosen);
    await fresh.api.replaceMvuData(next, fresh.scope);
    let result: ReturnType<typeof current>;
    try {
      result = current();
      const a = result.sheet;
      ensure(
        result.key === fresh.key &&
          total.left === a.base &&
          chosen.every(
            row =>
              a.owned.has(row.id) &&
              (row.points <= 0 || a.paid.has(row.id)) &&
              (row.tier
                ? a.actor.通用技能[row.name]?.类型 === '被动'
                : a.actor.特殊资源.特质[row.name]?.说明?.includes(row.effect)),
          ),
        '',
      );
    } catch {
      throw new Error('已提交但无法核实当前楼层，请刷新查看实际记录，勿重复提交。');
    }
    return result;
  }

  function listenHost(close: () => void) {
    const ctx = host.SillyTavern?.getContext?.();
    const bus = ctx?.eventSource;
    if (!bus?.on || !bus?.off) return;
    for (const key of ['GENERATION_STARTED', 'GENERATION_ENDED', 'GENERATION_STOPPED', 'CHAT_CHANGED']) {
      const event = ctx.eventTypes?.[key];
      if (!event) continue;
      const fn = () => {
        generating = key === 'GENERATION_STARTED';
        if (key === 'CHAT_CHANGED') close();
      };
      bus.on(event, fn);
      signal.addEventListener('abort', () => bus.off(event, fn), { once: true });
    }
  }

  const root = doc.createElement('div');
  root.id = 'wxhl-phone-imprint';
  const dom = root.attachShadow({ mode: 'open' });
  const svg = (d: string, cls = '') =>
    `<svg aria-hidden="true" class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
  const glyph: Record<string, string> = {
    cross: 'M5 5l14 14M19 5L5 19',
    plus: 'M12 4v16M4 12h16',
    tick: 'M4 12l5 5L20 6',
    back: 'M20 12H4m7-7-7 7 7 7',
    lock: 'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
    search: 'M17 17l5 5M18 10A8 8 0 1 1 2 10a8 8 0 1 1 16 0',
    refresh: 'M20 4v6h-6M4 20v-6h6M4 9a8.5 8.5 0 0 1 16-1M20 15a8.5 8.5 0 0 1-16 1',
    negative: 'M11 3 4 7v5c0 4 4 8 8 10l2-6-5-3 5-6-1-4m3 2 4 2v5q0 4-4 7l1-5-4-2 4-4',
    positive: 'M12 1 9 9 2 12l7 3 3 8 3-8 7-3-7-3zM12 8v8M8 12h8M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
    feat: 'M8 13 17 4l5-2-2 5-9 9M5 11l8 8M4 20l5-5M2 18l4 4',
    owned: 'M12 5c-3-2-6-2-10-2v16q6-1 10 2 4-3 10-2V3c-4 0-7 0-10 2v16M5 8l4 1m6 0 4-1M5 12l4 1m6 0 4-1',
  };
  const sigil = `<svg viewBox="0 0 80 80" class="sigil" aria-hidden="true" fill="none" stroke="currentColor">
    <circle cx="40" cy="40" r="31" stroke-dasharray="1 2.4"/><circle cx="40" cy="40" r="26"/>
    <path d="M40 2 60 40 40 78 20 40Z M40 13 76 40 40 67 4 40Z M40 5V75 M7 40H73"/>
    <path d="M40 17 51 40 40 63 29 40Z" fill="#30151a" stroke-width="2"/>
    <path d="M40 22 48 40 40 56 32 40Z" fill="#922e31" stroke="none"/>
    <path d="M40 22 40 42 32 40Z" fill="#fa9d82" stroke="none"/><path d="M40 42 48 40 40 56Z" fill="#50121d" stroke="none"/>
    <path d="M4 37l3 3-3 3-3-3Zm72 0 3 3-3 3-3-3Z" fill="currentColor"/></svg>`;
  const icon = (k: string) => svg(glyph[k]);
  const esc = (s: unknown) =>
    String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  const displayName = (x: ImprintItem) => esc(x.name.replace(/_/g, ' · '));
  const badge = (x: ImprintItem) => (x.tier ? grade(x) + '专长' : IMPRINT_LABELS[x.kind]);
  const sub = (x: ImprintItem) =>
    x.tier ? grade(x) + ' · ' + x.attr + ' · ' + (x.advancesFrom?.join('/') || x.group) : x.group;

  dom.innerHTML = `<style>${IMPRINT_STYLES}</style>
    <dialog aria-labelledby="title">
      <div class="panel">
        <header><button class="icon" data-do="close" aria-label="返回小手机桌面" title="返回小手机桌面">${icon('back')}</button>${sigil}<div class="identity"><h1 tabindex="-1" autofocus id="title">回廊刻印</h1><div id="player"></div></div>
          <div class="points"><span>可用点数</span><b id="left">—</b></div>
          <button class="icon" data-do="refresh" title="刷新档案" aria-label="刷新档案">${icon('refresh')}</button>
        </header>
        <div id="notice" role="status" hidden></div>
        <main>
          <section class="library">
            <nav>${Object.entries(IMPRINT_LABELS)
              .map(([k, v]) => `<button data-tab="${k}">${icon(k)}${v}<small></small></button>`)
              .join('')}</nav>
            <div class="tools"><label>${icon('search')}<input type="search" aria-label="搜索名称或效果" placeholder="搜索名称或效果" maxlength="50"></label>
            <select aria-label="筛选分组"></select></div>
            <div class="list" id="list" tabindex="0"></div>
          </section>
          <aside>
            <div class="heading"><h2>本次刻印 <span id="count"></span></h2><button class="link" data-do="clear">清空</button></div>
            <div id="basket" class="list"></div>
            <div id="ledger"></div>
          </aside>
        </main>
        <div class="review" hidden>
          <div class="heading"><h2>核对刻印</h2><button class="link" data-do="edit">返回修改</button></div>
          <div class="list" id="details"></div>
          <div id="warning"></div>
        </div>
        <footer><button id="summary" data-do="picks"></button><button id="action" data-do="apply">核对刻印</button></footer>
      </div>
    </dialog>`;
  container.append(root);

  const q = <T extends HTMLElement = HTMLElement>(s: string) => dom.querySelector(s) as T;
  const dialog = q<HTMLDialogElement>('dialog');
  const list = q('#list');
  const search = q<HTMLInputElement>('input');
  const group = q<HTMLSelectElement>('select');
  let seen: ReturnType<typeof current> | null = null;
  let chosen: ImprintItem[] = [];
  let tab: ImprintKind | 'owned' | 'picks' = 'negative';
  let review = false;
  let busy = false;
  let stale = false;

  const on = (el: EventTarget, evt: string, fn: EventListener) => el.addEventListener(evt, fn, { signal });

  function notice(msg = '', ok = false) {
    const box = q('#notice');
    box.hidden = !msg;
    box.textContent = msg;
    box.className = ok ? 'success' : '';
  }

  function chooseTab(k: ImprintKind | 'owned' | 'picks') {
    tab = k;
    search.value = '';
    const groups =
      tab === 'feat'
        ? ['一阶', '二阶', ...new Set(IMPRINT_ITEMS.filter(x => x.tier).map(x => x.group))]
        : tab === 'owned'
          ? ['负面特质', '正面特质', '专长']
          : [...new Set(IMPRINT_ITEMS.filter(x => x.kind === tab).map(x => x.group))];
    group.innerHTML = ['全部分类', ...groups].map(g => `<option>${esc(g)}</option>`).join('');
    list.scrollTop = 0;
  }

  function existingEffect(pool: Record<string, any>, row: ImprintItem): string {
    const skill = Object.entries(pool).find(([k, v]) => identifyImprint(k, v) === row)?.[1];
    if (typeof skill?.效果 === 'string') return skill.效果;
    return Object.values(skill?.效果 || {})
      .filter((v): v is string => typeof v === 'string')
      .join(' · ');
  }

  function renderList() {
    const sheet = seen?.sheet;
    const owned = IMPRINT_ITEMS.filter(x => sheet?.owned.has(x.id));
    for (const b of Array.from(dom.querySelectorAll<HTMLButtonElement>('[data-tab]'))) {
      const kind = b.dataset.tab as ImprintKind | 'owned';
      b.setAttribute('aria-pressed', String(kind === tab));
      const sm = b.querySelector('small');
      if (sm) sm.textContent = String(kind === 'owned' ? owned.length : IMPRINT_ITEMS.filter(x => x.kind === kind).length);
    }
    const text = normalizeImprintName(search.value);
    const selected = group.selectedIndex > 0 ? group.value : '';
    const filtered = (tab === 'picks' ? chosen : tab === 'owned' ? owned : IMPRINT_ITEMS.filter(x => x.kind === tab)).filter(
      row => {
        if (selected && ![row.group, row.tier ? grade(row) : '', IMPRINT_LABELS[row.kind]].includes(selected)) return false;
        return !text || normalizeImprintName([row.name, row.effect, sub(row), badge(row)].join(' ')).includes(text);
      },
    );
    list.innerHTML =
      filtered
        .map(row => {
          const picked = chosen.includes(row);
          const reason = picked ? '' : sheet ? blockedImprint(sheet, chosen, row) : '等待档案';
          const already = sheet?.owned.has(row.id);
          const present = already && row.tier ? existingEffect(sheet!.actor.通用技能, row) : null;
          const state = picked ? 'tick' : already ? 'owned' : reason ? 'lock' : 'plus';
          return `<button class="row ${row.kind} ${picked ? 'picked' : ''}" data-id="${row.id}" aria-pressed="${picked}" ${reason ? 'disabled' : ''}>
        <span class="copy"><span class="rowname">${displayName(row)}<small>${esc(sub(row))}</small></span>
        <span class="effect">${esc(present || row.effect)}</span>${reason && !already ? `<span class="lock">${esc(reason)}</span>` : ''}</span>
        <span class="price">${already ? '已拥有' : signed(row.points) + ' 点'}</span><span class="mark">${icon(state)}</span></button>`;
        })
        .join('') ||
      `<div class="nothing">${sigil}<strong>${tab === 'owned' && !owned.length ? '还没有收录的刻印' : '没有匹配的条目'}</strong><span>${tab === 'owned' && !owned.length ? '这里显示原卡目录中已获得的特质与专长。' : '试试其他名称或分类。'}</span></div>`;
  }

  function render() {
    const sheet = seen?.sheet;
    const t = sheet ? tallyImprint(sheet, chosen) : null;
    const num = chosen.length;
    q('#player').textContent = sheet
      ? [sheet.actor.头部.姓名, sheet.actor.头部.阶位, 'Lv.' + sheet.actor.头部.等级].filter(Boolean).join('  ·  ')
      : '未连接档案';
    q('#left').textContent = t ? String(t.left) : '—';
    q('#left').className = t && t.left < 0 ? 'debt' : '';
    q('main').hidden = review;
    q('.review').hidden = !review;
    q('#count').textContent = String(num);
    (q('[data-do="clear"]') as HTMLButtonElement).disabled = !num;
    q('#basket').innerHTML = num
      ? chosen
          .map(
            x =>
              `<button class="basketRow ${x.kind}" data-id="${x.id}" title="撤下${displayName(x)}"><span>${displayName(x)}</span><b>${signed(x.points)}</b>${icon('cross')}</button>`,
          )
          .join('')
      : `<div class="nothing">${sigil}<strong>${sheet?.base ? '选择想要的刻印' : '从负面特质开始'}</strong><span>承担负面效果获得点数，<br>再换取正面特质或专长。<br>余点可留到下次使用。</span></div>`;
    q('#ledger').innerHTML = t
      ? `<div class="slots"><span>通用技能槽</span><b>${t.used} / 8</b></div>
      <div class="bars">${Array.from({ length: 8 }, (_, i) => `<i class="${i < sheet!.slots ? 'full' : i < t.used ? 'added' : ''}"></i>`).join('')}</div>
      <dl><dt>原有点数</dt><dd>${sheet!.base}</dd><dt>负面特质</dt><dd>+${t.earned}</dd><dt>兑换消耗</dt><dd>−${t.cost}</dd></dl>`
      : '';
    const summaryBtn = q<HTMLButtonElement>('#summary');
    summaryBtn.disabled = !num || busy || !sheet || review || stale;
    summaryBtn.textContent = !t
      ? '请先刷新档案'
      : num
        ? (tab === 'picks' && !review ? '‹ 返回目录' : `已选 ${num} 项${review ? '' : ' ›'}`) +
          (t.left < 0 ? '　差 ' + -t.left + ' 点' : `　余 ${t.left} 点`) +
          `　技能 ${t.used}/8`
        : (sheet!.base ? '一阶 2 点 · 二阶 5 点' : '选负面特质得点') + `　技能 ${t.used}/8`;
    q('.tools').hidden = tab === 'picks';
    const actionBtn = q<HTMLButtonElement>('#action');
    actionBtn.textContent = busy ? '写入中…' : stale || !sheet ? '刷新档案' : review ? '确认刻印' : '核对刻印';
    actionBtn.disabled = busy || Boolean(!stale && sheet && (!num || (t && t.left < 0)));
    if (!review) renderList();
  }

  function reset() {
    seen = null;
    chosen = [];
    review = false;
    stale = false;
    notice();
    try {
      seen = current();
    } catch (e: any) {
      notice(e?.message || String(e));
    }
    chooseTab(seen?.sheet.base ? 'positive' : 'negative');
    render();
  }

  function shut() {
    if (dialog.open) dialog.close();
    chosen = [];
    seen = null;
    review = false;
    if (!signal.aborted) onBack();
  }

  function reviewOrder() {
    try {
      ensure(seen && current().signature === seen.signature, '档案有变化，请刷新后再选择。');
      const order = makeImprintOrder(seen!.data, chosen);
      q('#details').innerHTML = chosen
        .map(
          x =>
            `<div class="detail ${x.kind}"><b>${displayName(x)}</b> <small>${badge(x)} · ${signed(x.points)} 点</small><p>${esc(x.effect)}</p></div>`,
        )
        .join('');
      const readable = order.adjustments
        .join('，')
        .replace(/(HP|MP|耐力)_最大/g, '$1 上限 ')
        .replace(/负重_上限/g, '负重上限 ');
      q('#warning').textContent =
        (readable ? '本次面板变化　' + readable + '。 ' : '') +
        '确认后写入当前回复。特质常驻，负面惩罚同时生效。面板不提供洗点。';
      review = true;
      render();
      q('#details').scrollTop = 0;
      (q('[data-do="edit"]') as HTMLButtonElement)?.focus();
    } catch (e: any) {
      stale = true;
      notice(e?.message || String(e));
      render();
    }
  }

  async function save() {
    if (!seen) return;
    busy = true;
    render();
    try {
      const next = await commit(seen, chosen);
      if (!dialog.open || signal.aborted) return;
      const count = chosen.length;
      seen = next;
      chosen = [];
      review = false;
      chooseTab('owned');
      notice(`已刻印 ${count} 项，剩余 ${next.sheet.base} 点。`, true);
    } catch (e: any) {
      review = false;
      stale = true;
      notice('请核对存档。' + (e?.message || String(e)));
    } finally {
      busy = false;
      if (dialog.open && !signal.aborted) render();
    }
  }

  on(dom, 'click', (e: Event) => {
    const b = (e.target as HTMLElement | null)?.closest('button') as HTMLButtonElement | null;
    if (!b || busy || b.disabled) return;
    const action = b.dataset.do;
    if (action === 'close') return shut();
    if (action === 'refresh' || (action === 'apply' && (stale || !seen))) return reset();
    if (stale || !seen) return;
    notice();
    if (action === 'apply') return review ? void save() : reviewOrder();
    if (action === 'edit') review = false;
    if (action === 'clear') chosen = [];
    if (action === 'picks') chooseTab(tab === 'picks' ? 'negative' : 'picks');
    if (b.dataset.tab) chooseTab(b.dataset.tab as ImprintKind | 'owned');
    if (b.dataset.id) {
      const row = IMPRINT_BY_ID.get(b.dataset.id);
      if (row) {
        if (chosen.includes(row)) chosen = chosen.filter(x => x !== row);
        else if (!blockedImprint(seen.sheet, chosen, row)) chosen.push(row);
      }
    }
    if (!chosen.length && tab === 'picks') chooseTab('negative');
    const focusId = b.dataset.id;
    render();
    if (focusId) (dom.querySelector(`#list [data-id="${focusId}"]`) as HTMLElement | null)?.focus({ preventScroll: true });
  });

  on(search, 'input', () => {
    renderList();
    list.scrollTop = 0;
  });
  on(group, 'change', () => {
    renderList();
    list.scrollTop = 0;
  });
  on(dialog, 'cancel', (e: Event) => {
    e.preventDefault();
    if (!busy) {
      if (review) {
        review = false;
        render();
      } else shut();
    }
  });
  on(dialog, 'keydown', (e: Event) => {
    const ke = e as KeyboardEvent;
    ke.stopPropagation();
    if (ke.key === 'Escape' && !busy) {
      if (review) {
        review = false;
        render();
      } else shut();
    }
  });
  on(dialog, 'click', (e: Event) => {
    if (e.target === dialog && !busy) shut();
  });

  function destroy() {
    cleanup.abort();
    if (dialog.open) dialog.close();
    chosen = [];
    seen = null;
    review = false;
    root.remove();
  }

  on(window, 'pagehide', destroy);
  listenHost(shut);
  reset();
  dialog.show();
  return destroy;
}
