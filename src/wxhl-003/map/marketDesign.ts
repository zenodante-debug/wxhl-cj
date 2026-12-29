import { hasDirection } from './marketWriting';
import { weaponTemplates, isShieldTemplate } from '../crafting/equipTables';
import { discoveryBrief, flavorBrief } from './marketInspiration';
import type { Query } from './market';
import { dualTrack, type Lot } from './marketRules';

const axes = ['STR', 'AGI', 'CON', 'PER'];
// 依次为常规倍率、被动、机动、反应的上下限，消耗基数，基础/高级学习门槛下限。
const bands = [
  [0.3, 0.9, 0.05, 0.2, 5, 10, 10, 20, 50, 5, 11],
  [0.9, 1.8, 0.1, 0.3, 10, 15, 15, 25, 100, 20, 26],
  [1.8, 3, 0.15, 0.4, 15, 20, 20, 30, 150, 35, 41],
  [3, 4.2, 0.2, 0.5, 20, 25, 25, 40, 250, 50, 56],
  [4.2, 6, 0.3, 0.6, 25, 30, 30, 50, 400, 65, 71],
];
const damage = [
  [7, 13],
  [10, 20],
  [13, 27],
  [17, 33],
  [20, 40],
];
const accuracy = [
  [3, 6],
  [5, 10],
  [7, 13],
  [8, 17],
  [10, 20],
];
const resources: Record<string, number> = { 单体: 1, 范围: 1.25, 软控: 1.25, 硬控: 1.5, 领域: 2 };
const badCost =
  /反噬|自损|自残|自伤|诅咒缠身|不可(?:驱散|净化)|禁卸|副作用|负面词条|(?:自身|自己|使用者|持有者|穿戴者|施术者|施法者|佩戴者|装备者)(?:的|将|会|进入|陷入|受到|额外|每回合|每大回合|最大|全)?(?:受到伤害增加|承伤[+＋]|虚弱|眩晕|麻痹|沉默|流血|失明|中毒|僵直|损失|扣除|降低|减少|[^\s，。；]{0,8}(?:下降|降低|减少|[-−－]\d))|(?:扣除|流失|损失|消耗|牺牲|献祭|扣减|扣血|消减)(?!目标|敌方|敌人)[^。；，]{0,10}(?:生命|气血|HP|血量)|(?:每回合|每次使用|使用后)(?:扣血|掉血|虚弱|陷入)|(?:^|[；，。 ])(?:防御|攻击|命中|闪避|STR|AGI|PER|CON|HP|生命值)[-−－]\d/i;
const forbidden =
  /免死|锁血|无敌|即死|必[中闪]|额外行动轮|斩杀|真实伤害|真实防御|真伤|真防|霸体|不可选中|永久(?:增加|提升|叠加)|无条件免疫|无视(?:一切|全部|所有)|无限(?:叠加|触发|使用)|无视门槛|免专长/;
const mechanism =
  /追击|反击|连击|叠层|层|标记|引爆|破甲|穿甲|破势|护盾|位移|移[动速]|瞬移|净化|驱散|治疗|回复|恢复|回收|蓄力|打断|击退|格挡|招架|闪避后|破盾|减伤|反伤|架势|冷却缩短|转化|切换|吸收|替换|转移|冲刺|护甲|暴击|施加|消耗印记|弹射|减速|燃烧|流血|冻结|反弹|缴械|隐身|侦查|召唤|嘲讽|撕裂|连锁|穿透|装填|换弹|偏转|束缚|定身|眩晕|致盲|沉默|缠绕|牵引|显形|援护|反制|潜行|突进|闪现|重置/;
function must(ok: unknown, msg: string): asserts ok {
  if (!ok) throw Error(msg);
}
function line(s: unknown, title: string, max = 150) {
  must(
    typeof s === 'string' &&
      s.trim() &&
      s.length <= max &&
      !/[<>\p{Cc}]|\{\{|__proto__|prototype|constructor|【市场|修改变量|灵魂绑定|血腥钥匙|天赋升阶|剧情装备|灰色封印/iu.test(
        s,
      ),
    title + '缺失或格式非法',
  );
  return s.trim();
}
function cleanPower(s: string) {
  must(
    !badCost.test(s) &&
      !/(?:自身|使用者|佩戴者|穿戴者|装备者|持有者|自己).{0,8}(?:承伤增加|损失|扣减|虚弱|[-−－]#)|(?:HP|生命值)[-−－]#|(?:扣除|损失|牺牲|献祭|消耗|支付)(?:自身|使用者|持有者)?(?:最大)?(?:生命值?|HP|血量)/i.test(
        s,
      ),
    '常规商品禁止自损、反噬或强制负面',
  );
  must(!forbidden.test(s), '不可随意授予顶层效果或绕过门槛');
}
export function validateCopy(raw: any, query: Query) {
  const desc = line(raw.描述, '简介', 240);
  must(hasDirection(query) || desc.length >= 9 && !/^(?:一[把个件枚张本支瓶]|这是).{0,9}[。.]?$/.test(desc), '简介须有契合出处的趣味细节');
  must(
    !/(?:冷却|持续|消耗|倍率|造成|回复|恢复|提升|降低|伤害|命中|闪避|防御|力量|护盾|耐力|MP|STR|AGI|CON|PER)[：:为 +×-]*\d|[+＋]\d|\d[%％]|【效果】|【词条】|火力D|命中H/i.test(
      desc,
    ),
    '数值和结算请移至效果栏',
  );
  const full = [
    raw.名称,
    desc,
    raw.理由,
    raw.效果,
    raw.技能?.机制,
    ...(Array.isArray(raw.词条) ? raw.词条.map((e: any) => [e?.名称, e?.条件, e?.机制].join(' ')) : []),
  ].join(' ');
  must(!badCost.test(full), '文案不得附加惩罚');
  if (
    query.need &&
    /普通(?!攻击|命中|伤害|闪避)|朴素|传统|制式|写实|常规(?!攻击|闪避|命中|伤害)|无魔/.test(query.need) &&
    !/科幻|赛博|机甲|修真|仙侠|道术|科技|古风|国风/.test(query.need)
  ) {
    must(!/赛博|纳米|量子|义体|仙灵|灵力|修真|御剑|灵脉|全息|经脉|灵气/.test(full), '普通制式检索不可强行跨体系');
  }
  if (query.kind === '职业书' || query.kind === '消耗品') {
    const effect = line(raw.效果, '使用效果', 500);
    cleanPower(effect);
    must(!/据说|仿佛|相传|传说中|[“”]/.test(effect) && effect.length >= 8, '效果栏请写实际用途与使用条件');
    if (query.kind === '消耗品') must(/[1-9]|清除|解除|净化|驱散/.test(effect), '消耗品缺少具体收益');
  }
}

const units = ['伤害', '命中', '闪避', '防御', ...axes];
function amount(stat: string, t: number, q: number, conditional: boolean) {
  const range = stat === '伤害' ? damage[t] : ['命中', '闪避'].includes(stat) ? accuracy[t] : null;
  const val = range ? Math.round(range[0] + ((range[1] - range[0]) * q) / 3) : [1, 2, 3, 4, 6][t];
  return Math.floor(val * (conditional ? 1.5 : 1)) + (range ? '%' : '');
}

// 定制允许同一机制在不同判定阶段各取一次系数。只插入本地数值，不执行模型的公式。
function inspectMechanism(text: string, custom: boolean) {
  if (!custom) return text;
  must((text.match(/@/g) ?? []).length <= 1, '辅助系数只能使用一次');
  must(
    !/强制成功|无条件成功|失败改为成功|无视自然|必定成功|无限行动|免除检定|必定闪避|自动成功|无条件闪避/.test(text),
    '不能改写自然骰或保证成功',
  );
  return text.replace(/1?d20/gi, '骰').replace(/@/g, '辅助系数');
}

function renderMechanism(text: string, full: string, half: string, custom: boolean) {
  if (!custom) return text.replace('#', full);
  const result = text.replace('#', full).replace('@', half);
  return /d20/i.test(result) && /增益骰|步伐|步法|临时|[×*]\s*m\b|\bm\s*[×*]/i.test(result)
    ? result + '（m=(d20−1)/19+0.5，保留两位小数，临时加值不回写、不递归，保留自然骰优先级）'
    : result;
}

export function equipmentEffects(raw: any, t: number, q: number, custom = false) {
  must(Array.isArray(raw.词条) && raw.词条.length === 2, '需要恰好两条效果');
  const effects: Record<string, string> = {};
  let special = 0;
  for (const e of raw.词条) {
    const name = line(e.名称, '词条名', 16);
    must(!Object.hasOwn(effects, name) && !/[.。/【】]/.test(name), '词条名须唯一');
    const kind = e.类型;
    const form = e.形态;
    if (kind === '导魔' || form != null) {
      must(raw.类型 === '武器' && weaponTemplates.includes(raw.型号), '复合和变形须先定基础武器模板');
      if (kind === '导魔') {
        must(form == null && !isShieldTemplate(raw.型号) && !raw.型号.endsWith('魔法'), '导魔须依附非魔法攻击武器');
        const effect = '导魔，按PER传导已学法术，取本体武器段60%，不可聚魔。';
        must(!Object.values(effects).includes(effect), '导魔不可重复');
        effects[name] = effect;
        special++;
        continue;
      }
      must(weaponTemplates.includes(form) && (!isShieldTemplate(form) || raw.主属性 === 'CON'), '变形目标须用武器模板，变盾须主CON');
    }
    must(['常驻', '触发', '消耗'].includes(kind), '词条类型限常驻/触发/消耗');
    const trigger = kind === '常驻' ? '' : line(e.条件, '触发条件', 45);
    if (kind !== '常驻') must(!/^(无|常驻|任意|一直|战斗中)$/.test(trigger), '写清具体触发条件');
    const desc = line(e.机制, '机制', custom ? 320 : 150).replace(/([#@])[%％]/g, '$1');
    const numeric = inspectMechanism(desc, custom);
    must(
      desc.length >= 3 && !/[-−－][#@]/.test(desc.replace(/(?:敌人|敌方|目标)[^，。；]{0,10}[-−－][#@]/g, '')),
      '效果须为正向，敌方减益须明确对象',
    );
    cleanPower([name, trigger, desc].join(' '));
    must(!/[“”「」]|据说|仿佛|传说中|宛如|似乎|相传/.test(desc), '机制栏不要文学修饰');
    must(
      !/[+＋%％]|(?:造成|获得|提高|提升|降低|减少|额外|支付|损失|消耗)\d/.test(trigger),
      '触发条件不得夹带收益或代价',
    );
    must(units.includes(e.标尺) && desc.split('#').length === 2, '标尺须合法且机制中仅有一个#占位');
    must(
      !/[\d#][%％]|[+＋×x-]\s*\d|\d{2,}|无限|翻倍|每秒|每次攻击后再次|[4-9]次/.test(numeric),
      '核心数值用#，辅助次数/层数/回合限制在1~3',
    );
    if (
      form || (mechanism.test(desc) || (custom && /检定|投骰|改为|替换/.test(desc))) &&
      !/^(?:自身|本次)?(?:伤害|防御|闪避|命中|护甲|移动速度|暴击率)[+＋]?#$/.test(desc)
    )
      special++;
    if (kind === '常驻')
      must(!/眩晕|冻结|击退|禁锢|沉默|定身|缴械|打断|追击|反击/.test(desc), '控制、追击与反击需实际触发条件');
    const limited = kind !== '常驻';
    const cost = kind === '消耗' ? line(e.消耗, '消耗', 22) : '';
    if (cost) must(/^(?:[1-9]\d{0,3}(?:MP|耐力)|(?:主要|次要|反应)行动)$/i.test(cost), '消耗填写正整数MP/耐力或行动');
    if (limited) must(Number.isInteger(e.冷却) && e.冷却 >= 0 && e.冷却 <= 5, '触发或消耗词条写0~5整数冷却');
    const cap = limited ? (e.冷却 ? '，冷却' + e.冷却 + '大回合' : '，每大回合限1次') : '';
    const action = /反击|追击/.test(desc) ? '，不可递归触发' : '';
    const value = amount(e.标尺, t, q, limited);
    const half = String(Math.max(1, Math.floor(parseInt(value, 10) / 2))) + (value.endsWith('%') ? '%' : '');
    const effect =
      (form ? '变形为' + form + '，切换或复原各耗1次要行动，仅该形态下生效，' : '') +
      (trigger ? trigger.replace(/[，。]$/, '') + '，' : '') +
      (cost ? '消耗' + cost + '，' : '') +
      renderMechanism(desc, value, half, custom).replace(/[。；]$/, '') +
      cap +
      action;

    must(!Object.values(effects).includes(effect), '两条效果不能重复');
    effects[name] = effect;
  }
  must(special >= Math.min(q, 2), '蓝装至少一条特色机制，金紫两条均须有具体玩法');
  return effects;
}

export function skillEffect(s: any, t: number, q: number, custom = false) {
  must(s && typeof s === 'object', '卷轴缺少结构化技能');
  const type = s.类型,
    action = s.行动类型,
    attr = s.关联属性;
  const active = type !== '被动';
  must(['主动', '被动', '光环', '辅助', '制造系'].includes(type) && axes.includes(attr), '技能类型或关联属性错误');
  must(active ? ['主要', '次要', '反应', '免费'].includes(action) : action === '无', '技能行动类型错误');
  must(Object.hasOwn(resources, s.范围), '范围限单体、范围、软控、硬控、领域');
  const band = bands[t],
    advanced = q >= 2,
    min = band[advanced ? 10 : 9];
  const limit = min + (advanced ? (t === 4 ? 7 : 4) : 5);
  must(Number.isInteger(s.门槛) && s.门槛 >= min && s.门槛 <= limit, '裸属性门槛应为' + min + '~' + limit);
  must(Number.isInteger(s.冷却) && s.冷却 >= 0 && s.冷却 <= 12, '冷却填0至12整数');
  const feat = line(s.前置专长, '前置专长', 32),
    target = line(s.目标, '目标', 30),
    distance = line(s.射程, '射程', 24);
  must(!/^(无|无需|任意|不限|免)/.test(feat), '需指定学习专长');
  const effect = line(s.机制, '技能机制', custom ? 400 : 200).replace(/([#@])[%％]/g, '$1');
  const numeric = inspectMechanism(effect, custom);
  if (custom)
    must(
      !/[-−－]\s*[#@]/.test(effect.replace(/(?:敌人|敌方|目标)[^，。；]{0,10}[-−－]\s*[#@]/g, '')),
      '效果不得扣减自身数值',
    );
  cleanPower([feat, target, distance, effect].join(' '));
  must(
    !/传说中|仿佛|据说|[“”]|极意|[+＋×]\s*\d|\d[%％]|#%|\d{2,}/.test(numeric) && effect.split('#').length === 2,
    '只用一个#标注主效果，不写额外数值加成',
  );
  must(
    effect.length >= 9 &&
      /弹反|招架|架势|格挡|卸力|硬直|反伤|闪烁|破势|返还|净化|驱散|显形|蓄力|援护|命中|攻击|受击|造成|治疗|打断|触发|施放|移动|施加|护盾|反击|闪避|释放|持续|叠加|回复|追击|转化|侦查|制造|召唤|进入|命令|豁免|判定|检定|投骰|成功|消耗|陷入/.test(
        effect,
      ),
    '技能须说明实际机制，拒绝白板',
  );
  const style = s.标尺;
  const i = ['倍率', '被动', '机动', '反应'].indexOf(style) * 2;
  must(
    i >= 0 && (active ? style !== '被动' : style === '被动') && (style !== '反应' || action === '反应'),
    '标尺不匹配技能类型',
  );
  if (!active) must(!/眩晕|定身|禁锢|沉默|冻结/.test(effect), '常驻被动禁带控制');
  const factor = !active && (custom || s.倍率 == null) ? band[0] : Number(s.倍率);
  must(factor >= band[0] && factor <= band[1], '倍率须在' + band[0] + '~' + band[1]);
  const cost = active ? Math.ceil(Number((factor * band[8] * resources[s.范围]).toFixed(6))) : 0;
  const limited = !custom && s.限次强化 === true;
  // 技能模版和限制中的条件触发例外。只放宽成功后、限次结算的被动收益，不抬高判定本身。
  if (limited)
    must(
      !active &&
        /^(?:自身|自己)?(?:招架|弹反|格挡|卸力|闪避|打断|反击|追击)(?:判定|检定)?成功(?:后|时|，)/.test(effect) &&
        !/常驻|每次|始终|失败|无论|不限次数|每轮|每回合/.test(effect),
      '限次强化只用于防御、打断或反击追击成功后的被动收益',
    );
  const base = i === 0 ? factor : Math.round((band[i] + ((band[i + 1] - band[i]) * (q + 1)) / 4) * 100) / 100;
  const power = limited ? base * 1.5 : base;
  const formatPower = (n: number) => (i >= 4 ? Math.round(n) + '%' : attr + '修正×' + Number(n.toFixed(3)));
  const rendered = renderMechanism(effect, formatPower(power), formatPower(power / 2), custom);
  return [
    (advanced ? '高级' : '基础') + ' · Lv.1 · ' + type,
    action === '无' ? '无行动' : action + '行动',
    '裸' + attr + '≥' + s.门槛 + '，前置' + feat + '（已走过的同源职业路径可豁免专长）',
    distance === target ? s.范围 + ' · ' + target : s.范围 + ' · ' + distance + ' · ' + target,
    active
      ? '消耗' + cost + (attr === 'PER' ? 'MP' : '耐力') + '，冷却' + s.冷却 + '大回合'
      : limited
        ? '条件触发'
        : '常驻',
    rendered + (limited ? '（每大回合限1次，不递归）' : ''),
  ].join(' ｜ ');
}

export function designSpec(query: Query, t: number, q: number) {
  if (query.kind === '装备')
    return [
      '非魔法攻击武器可用一槽直接填{"名称":"导魔","类型":"导魔"}，免填其余字段。额外形态每个占一槽，在普通词条加“形态”填目标规格和武器大类，机制限该形态。随机仅法系武器且主CON可出盾。',
      '词条为恰好两项的数组。每项结构 {"名称":"回锋","类型":"触发","条件":"成功招架后","标尺":"伤害","机制":"对攻击者反击一次，造成普通攻击#的伤害","冷却":1}。词条名称按文风拟定。类型选常驻、触发、消耗；常驻条件留空且不得控制。触发与消耗须有具体条件及整数冷却0~5大回合（0代表每大回合限1次）。消耗型另填消耗如20MP、15耐力或次要行动。',
      '数值标尺按效果对应，可写“命中+#”“获得#点防御”“以普通攻击的#追击”“使目标护甲降低#”。标尺限' +
        units.join('/') +
        '。每个机制恰用一个#代替核心数值，程序自动填入含百分号的伤害/命中/闪避，或整数属性/防御，不要再写百分号；其他辅助次数、回合、层数只用1~3，不另塞收益。触发/消耗按常驻1.5倍，追击反击不递归。不要把额外数值写进条件。',
      ['绿色两条实用效果', '蓝色至少一条玩法机制', '金色两条联动机制', '紫色两条流派核心联动机制'][q] +
        '。选破甲、招架、蓄力、追击、护盾、标记引爆、叠层、位移、装填、资源回复等贴合本品的玩法，写明对象、触发、持续及上限，不能只换个词条名。',
    ].join('\n');
  if (query.kind === '卷轴') {
    const b = bands[t],
      lo = b[q < 2 ? 9 : 10];
    const skill = {
      类型: '主动',
      行动类型: '主要',
      关联属性: 'STR',
      门槛: lo,
      前置专长: '剑术',
      范围: '单体',
      射程: '武器范围',
      目标: '单体',
      倍率: b[1],
      冷却: 2,
      标尺: '倍率',
      机制: '攻击目标造成#物理伤害，若目标已耗反应则击退1米',
    };
    return (
      '技能卷轴仅一项Lv.1核心技能，分类' +
      (q < 2 ? '基础' : '高级') +
      '。必须提供「技能」对象，示例' +
      JSON.stringify(skill) +
      '。类型选主动/被动/辅助/光环/制造系；行动类型选主要/次要/反应/免费，被动填无；关联属性STR/AGI/CON/PER，裸门槛整数' +
      lo +
      '~' +
      (lo + (q < 2 ? 5 : t === 4 ? 7 : 4)) +
      '，写具体前置专长。范围选单体/范围/软控/硬控/领域。倍率填' +
      b[0] +
      '~' +
      b[1] +
      '内数字用于计算消耗，高品质贴近上限。冷却0~12大回合整数。标尺选倍率/被动/机动/反应，机制只用一次#代表属性修正×倍率（机动或反应为百分比），不另写倍率、百分号、消耗、极意或第二词条。不得只有加成，须有具体玩法。被动不耗资源，倍率可省略。只有在招架、弹反、格挡、卸力、闪避、打断、反击或追击成功后才触发的被动可填技能.限次强化=true，机制以“招架成功后”等明确时机开头。程序按被动系数1.5倍且每大回合限1次结算，禁止常驻或检定本身使用。'
    );
  }
  return '提供「效果」字符串，极简写明使用条件、实际收益数值与单位、消耗、次数及冷却；职业书须写职业定位、入职条件与核心机制。';
}

export function instructions(query: Query, smart: boolean, lots: Lot[], hasCopyRule = false, count = 6, copy = '') {
  const mode = lots.length
    ? '按已锁定骰位逐格供货，每件按原序号填「序号」，不得改骰或交换格号。体系只约束出处，遵守部位和属性；远程非AGI用枪械。' +
      JSON.stringify(lots.map(({ 序号, 体系, 方向, 属性 }) => ({ 序号, 体系, 方向, 属性 })))
    : smart
      ? '智能配装：只在符合需求的合法商品中按适配性排序，说明替换部位与现有配置的具体联动，不改门槛或取消专长。'
      : '按明确需求检索，没指定的细节自然补齐，不凭空推测玩家加点。';
  return [
    copy ? '' : hasCopyRule ? '按总纲【面板文案双轨制】分别填写效果与描述。' : dualTrack,
    copy ? '' : '同批每条简介须有专属细节，轮换不同口吻，至少9字。不标注文案体裁，不复述效果，不在简介写面板、数值、冷却、推荐理由或价格。以出处为准，不强套国风、仙侠、赛博、科幻意象，不拼贴无关体系；明确点名的作品、题材与武器优先。不要杜撰原著引文。',
    copy ? '' : flavorBrief(count),
    discoveryBrief(query),
    '绿蓝金紫均为正常流通品，禁止自损、强制减益、诅咒、反噬、永久惩罚或借简介/条件/理由暗塞副作用。保留合规的MP或耐力消耗、使用次数、冷却及防具正常面板差异。商品以功能和战术定位区分。常规新货不出锁血、必中、即死、无敌、真实伤害等顶层或越权效果。',
    mode,
    '玩家检索词：' + JSON.stringify(query.need),
    copy,
  ].join('\n');
}
