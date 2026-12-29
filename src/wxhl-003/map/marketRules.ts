import { hasDirection } from './marketWriting';
import type { Query } from './market';
import { rollDie } from '../dice';

export const dualTrack =
  '【面板文案双轨制】凡生成装备、道具、技能、职业、天赋、血统面板时，严格切割：①【效果/词条栏】极简硬核（直白写清触发条件、机制与纯数值，零文学修饰废话）；②【描述/简介栏】千物千面（紧扣物品出处与品级自由切换怪诞须知、原著批注、毒舌吐槽、考据冷知识或宿命余韵，严禁干瘪白描或套用固定句式）。';

export function marketBooks() {
  const names = new Set<string>();
  try {
    const books = getCharWorldbookNames('current');
    if (books.primary) names.add(books.primary);
    books.additional.forEach(n => names.add(n));
  } catch {
    /* 缺少角色绑定 */
  }
  try {
    const chat = getChatWorldbookName('current');
    if (chat) names.add(chat);
  } catch {
    /* 非聊天绑定 */
  }
  try {
    getGlobalWorldbookNames().forEach(n => names.add(n));
  } catch {
    /* 旧版助手 */
  }
  return [...names];
}

export function preferBook(names: string[], card: string) {
  const normalized = card.toLowerCase().replace(/\s/g, '');
  const match = names
    .filter(n => normalized.includes(n.toLowerCase().replace(/\s/g, '')))
    .sort((a, b) => b.length - a.length);
  return [...new Set([...match, ...names])];
}

const normalizedName = (s: string) => s.replace(/^\[mvu_\w+\]\s*/i, '').trim();
export function selectRules(entries: { name: string; content: string; enabled?: boolean }[], query: Query) {
  const texts = new Map(
    entries.filter(x => x.enabled !== false && x.content?.trim()).map(x => [normalizedName(x.name), x.content.trim()]),
  );
  const equipment = query.kind === '装备',
    skill = query.kind === '卷轴';
  const keys = ['总纲与GM准则', '主城设施_高级市场', '经济系统', '品质稀有度规范', '军衔系统'];
  if (equipment || skill) keys.push('战斗名词解释规范', '随机装备与技能产出铁律');
  if (equipment) keys.push('装备与消耗品系统');
  if (skill) keys.push('技能系统', '技能模版和限制');
  if (skill && !query.custom) keys.push('特殊技能模版');
  if (query.kind === '职业书') keys.push('职业系统');
  if (equipment && /枪械|霰弹|科技|步枪|手枪|狙击|机甲|机械|动力甲|冲锋枪/.test(query.need)) keys.push('科技装备系统');
  const excerpts: string[] = [];
  for (const key of keys) {
    const body = texts.get(key);
    if (!body) continue;
    const lines = body.split(/\r?\n/).filter(l => {
      if (!l.trim() || /^<|^##|畸变|不可净化|诅咒|黑装|黑色|负面效果|银色特例|\{\{|<\x25/.test(l)) return false;
      switch (key) {
        case '总纲与GM准则':
          return /面板文案双轨制|效果\/词条栏|描述\/简介栏/.test(l);
        case '经济系统':
          return /一阶基础\/高级卷轴|基础治疗药|普通\/穿甲|一阶装备/.test(l);
        case '军衔系统':
          return /少校.*高级市场9折/.test(l);
        case '主城设施_高级市场':
          return /解锁条件|出售范围|不出售项目/.test(l);
        case '品质稀有度规范':
          return /分级与生态/.test(l);
        case '装备与消耗品系统':
          return /【复合与变形】|切换或复原|复合保留|每个额外形态|魔弹|盾体不可|箭|弓弩|上弦|蓄力|主属性门槛|消耗类|常驻数值/.test(l);
        case '战斗名词解释规范':
          return /防御与减伤|增益\/减益|连击|追击|跨属性转化/.test(l);
        case '随机装备与技能产出铁律':
          return !hasDirection(query) && !query.need && /禁止按主角画风|禁止按主角加点/.test(l);
        case '技能系统':
          return /专长|学习|槽位/.test(l) && !/生成流程/.test(l);
        case '特殊技能模版':
          return !/背水/.test(l) || l.includes('架势类');
        case '技能模版和限制':
          if (!query.custom && l.includes('条件触发类数值上限')) return true;
          return !/极意|升级|Lv.5|字段：/.test(l);
        case '职业系统':
          return !/获取：|银色/.test(l);
        default:
          return true;
      }
    });
    const paragraph = lines
      .map(x => {
        if (!query.custom && key === '特殊技能模版') return x.trim().replace(/\s*\/\s*背水.*$/, '');
        if (!query.custom && key === '技能模版和限制' && x.includes('条件触发类数值上限'))
          return x.trim().split('；顶层词条')[0];
        return x.trim();
      })
      .join('\n');
    if (paragraph) excerpts.push('【' + key + '】\n' + paragraph);
  }
  return {
    text: excerpts.join('\n'),
    missing: keys.filter(k => !texts.has(k)),
    count: keys.filter(k => texts.has(k)).length,
  };
}

export async function readMarketRules(query: Query, selected: string, bindings = marketBooks()) {
  const ctx = (window.parent as any).SillyTavern?.getContext?.();
  const names = selected ? bindings.filter(n => n === selected) : preferBook(bindings, ctx?.name2 ?? '');
  let best: ReturnType<typeof selectRules> & { source: string } = {
    source: '内置规则',
    text: '',
    missing: [],
    count: 0,
  };
  for (const name of names) {
    try {
      const result = selectRules(await getWorldbook(name), query);
      if (result.count > best.count) best = { ...result, source: name };
      if (!result.missing.length) break;
    } catch {
      /* 自动模式按整本切换，绝不拼接新旧版本 */
    }
  }
  if (selected && !best.count) throw Error('指定规则书不可用，请重新选择');
  return best;
}

const systems = [
  '冷兵器与传统武道',
  '西幻魔法与炼金',
  '东方修真与符箓',
  '科幻枪械与机械',
  '生化与基因',
  '神圣与深渊',
  '诡秘与灵能',
  '现代战术与奇物',
];
const slots = ['头部', '躯干', '手部', '下装', '饰品', '近战武器', '远程物理武器', '法系武器'];
const skills = ['近战体术', '远程射击或投掷', '防御或护盾', '元素与法术', '潜行侦查或控制', '治疗召唤或增益'];
export interface Lot {
  序号: number;
  体系: string;
  方向: string;
  属性: string;
  骰点: string;
}
export function drawLots(query: Query, smart: boolean, roll = rollDie): Lot[] {
  if (hasDirection(query) || query.need.trim() || Object.keys(query.tags ?? {}).length || smart || !['装备', '卷轴'].includes(query.kind))
    return [];
  const request = roll(1000000);
  const cursor: Record<number, number> = {};
  return Array.from({ length: 6 }, (_, i) => {
    const trace: string[] = [];
    function take(faces: number) {
      const value = roll(faces);
      cursor[faces] = (cursor[faces] ?? 0) + 1;
      trace.push('D' + faces + '-' + String(cursor[faces]).padStart(2, '0') + '=' + value);
      return value - 1;
    }
    const 体系 = systems[take(8)],
      方向 = query.kind === '装备' ? slots[take(8)] : skills[take(6)],
      属性 = ['STR', 'AGI', 'CON', 'PER'][take(4)];
    return { 序号: i + 1, 体系, 方向, 属性, 骰点: 'R' + request + '/A/' + trace.join(' ') };
  });
}

export function checkLot(lot: Lot, raw: any) {
  const matches: Record<string, RegExp> = {
    近战武器: /^(匕首|短棍|短剑|长剑|战斧|巨剑|(?:微|轻|中|大|重|超重)型近战)$/,
    远程物理武器: /^((?:微型|轻型|中型|大型|重型|超重型)?[弓弩]|手枪|冲锋枪|突击步枪|霰弹枪|精确射手步枪|重狙)$/,
    法系武器: /^(魔杖|法杖|(?:微|轻|中|大|重|超重)型魔法)$/,
  };
  const ok =
    raw.类型 === '卷轴'
      ? raw.技能?.关联属性 === lot.属性
      : raw.主属性 === lot.属性 &&
        (/^(?:微|轻|中|大|重|超重)型盾牌$/.test(raw.型号)
          ? lot.方向 === '法系武器' && lot.属性 === 'CON'
          : (matches[lot.方向]?.test(raw.型号) ?? raw.部位 === lot.方向)) &&
        (!/[弓弩]$/.test(raw.型号) || lot.属性 === 'AGI');
  if (!ok) throw Error('须遵守锁定格号的部位、方向及属性，非AGI远程请用枪械');
}
