import type { IdentityId } from './identity';
import { readWorldbookRaw, resolveBoundWorldbookNames } from './worldbookSource';

export interface FanRole {
  work: string;
  name: string;
  period: string;
  note: string;
  mode: 'restart' | 'mapped';
}

export const axes = ['STR', 'AGI', 'CON', 'PER'] as const;
export interface FanDraft {
  role: FanRole;
  level: number;
  base: number[];
  body: string;
  sources: string;
}

const anchors = [
  ['薇拉角色构筑', '一阶 Lv.20 薇拉：全系魔武、多重施法与时间回溯，常态实际四维 42/39/32/104'],
  ['蕾娜角色构筑', '二阶 Lv.40 蕾娜：霜寒冻结、三次替死与完成体万解，常态实际四维 83/58/70/148'],
  ['白烬角色构筑', '三阶 Lv.58 白烬：塔盾强嘲、常驻真防与高额自愈，常态实际四维 145/25/215/35'],
];
const rules = ['技能系统', '[mvu_plot]规则系能力判定', '[mvu_plot]核心战斗系统'];

// 酒馆在 iframe 脚本运行前扫描整段 HTML。正则源码不能直接包含 EJS 起始符或酒馆宏。
const ejsStart = /<\x25/;
const hasTemplate = (text: string) => ejsStart.test(text) || /\{\{/.test(text);

// 预览请求不依赖最近聊天命中 EJS，仅读取绑定书中的构筑和结算规则，不打开条目。
export async function fanReferences() {
  const { primary, additional } = resolveBoundWorldbookNames();
  const wanted = new Set([...anchors.map(([name]) => name), ...rules]);
  const found = new Map<string, string>();
  for (const book of [primary, ...additional]) {
    if (!book) continue;
    try {
      for (const entry of await readWorldbookRaw(book)) {
        const name = entry.name.trim();
        if (!wanted.has(name) || found.has(name) || !entry.content?.trim() || ejsStart.test(entry.content)) continue;
        found.set(name, entry.content.trim().replace(/\{\{user\}\}/gi, '玩家'));
      }
    } catch (e) {
      console.warn('[同人创角] 读取参考资料失败', book, e);
    }
    if (found.size === wanted.size) break;
  }
  const missing = anchors.filter(([name]) => !found.has(name)).map(([name]) => name.replace('角色构筑', ''));
  return {
    sources: missing.length ? `${missing.join('、')}采用内置摘要` : '已读取三份世界书构筑',
    text: [...anchors.map(([name, brief]) => found.get(name) ?? brief), ...rules.map(name => found.get(name))]
      .filter(Boolean)
      .join('\n\n'),
  };
}

const privilege =
  '【同人契约者·一次性初始创角特权】原作固有天赋、血统、职业、已掌握的技能与专属装备视作既有构筑。允许银色等原作适配品质，豁免新人品质上限、获取途径、血统降白、转职前置及本人原生专装穿戴门槛。不要强行全银或凭空赠送。建档后正常成长与获取，不重复享受特权。';
function describe(role: FanRole, confirmed = false) {
  const mode =
    role.mode === 'restart'
      ? 'LV.1 重来：固定一阶 Lv.1，只压裸基础四维，保留原作已掌握的能力、品质、机制与正常加成，禁止因等级封印或弱化能力。'
      : confirmed
        ? '原作实力映射：等级与阶位已经确定，以玩家定稿为准。'
        : '原作实力映射：以指定时期实际战绩综合评定等级和阶位。';
  return `玩家扮演《${role.work.trim()}》的${role.name.trim()}，时期：${role.period.trim() || '按原作代表时期'}。\n${mode}${role.note.trim() ? '\n玩家补充设定：' + role.note.trim() : ''}`;
}

export function fanRequest(role: FanRole, references: string, id: string, preference: string): GenerateRawConfig {
  return {
    generation_id: id,
    // 让酒馆助手在请求结束（包括异常、中断）时走恢复发送键的 finally。generateRaw 仍不创建楼层。
    should_silence: false,
    should_stream: false,
    overrides: { chat_history: { with_depth_entries: false, prompts: [] } },
    ordered_prompts: [
      {
        role: 'system',
        content: `你是《无限回廊》跑团创角师。本次只为玩家设计一份可编辑的角色构筑，无剧情、无思考过程、无变量更新、无代码围栏。
以下仅供校准，参考角色的生成指令和面板锁定只属于本人。禁止将参照人物、关系、装备或剧情带入玩家档案。
${references}
【创角规则】
${privilege}
映射模式下，以一阶薇拉、二阶蕾娜、三阶白烬为各阶高端参照，匹配相近的综合强度、机制深度和联动程度，保留不同定位的优势与短板。更高阶按实际表现推导。重来模式仅参考机制设计，不套用参照者的等级和裸属性。
每20级一阶，101级起超脱。裸四维各5起，分配15点潜能，每升级+1，突破二至五阶分别额外+3/+5/+5/+8；前四阶裸属性软上限依次25/40/55/70。Lv.1裸四维总和必须为35。构筑加成单列，不重复计入基础。
只输出中文纯文本。首行严格写五个阿拉伯整数，以空格隔开，依次为等级 STR AGI CON PER，示例：1 8 10 5 12。后文不重复等级与裸值，按下列小标题写完整档案：
【原作定位】时期、身份、性格、战绩与评定依据
【天赋】【血统】【职业】分别写名称、品质、属性加成、词条与联动
【技能】列全核心招式与被动，保留标志性威能，将每项转为可执行的回廊机制，按需标明行动、消耗、伤害骰、倍率、检定、持续回合、冷却和反制，规则能力走规则对抗
【装备】按原作列专装部位、品质、阶位、加成与效果，银装保留原著专属特效
【战斗结算】常态加成来源、资源与核心循环、代价及弱点。缺项写无。末尾另起一行写【档案完】。`,
      },
      'user_input',
    ],
    user_input: describe(role) + (preference.trim() ? '\n本次构筑偏好：' + preference.trim() : ''),
  };
}

export function parseFanDraft(role: FanRole, text: string, sources: string): FanDraft {
  const clean = text
    .replace(/<(think|thinking|reasoning)>[\s\S]*?<\/\1>/gi, '')
    .replace(/^`{3}[^\n]*|`{3}\s*$/g, '')
    .trim();
  if (!clean) throw new Error('主 API 未返回构筑，请检查连接后重试。');
  const match = clean.match(/^\s*(\d+)[ ,，\t]+(\d+)[ ,，\t]+(\d+)[ ,，\t]+(\d+)[ ,，\t]+(\d+)\s*$/m);
  const values = match ? match.slice(1).map(Number) : [];
  const body = (match ? clean.slice((match.index ?? 0) + match[0].length) : clean).split('【档案完】')[0].trim();
  if (!body) throw new Error('没有收到构筑正文，请重新生成。');
  return {
    role: { ...role },
    sources,
    body,
    level: role.mode === 'restart' ? 1 : (values[0] ?? 0),
    base: match ? values.slice(1) : [0, 0, 0, 0],
  };
}

export function draftError(d: FanDraft) {
  if (!Number.isSafeInteger(d.level) || d.level < 1 || (d.role.mode === 'restart' && d.level !== 1))
    return '请检查契约者等级。';
  if (d.base.length !== 4 || d.base.some(x => !Number.isSafeInteger(x) || x < 5))
    return '请补全裸四维，每项至少为 5 的整数。';
  if (d.level === 1 && d.base.reduce((a, b) => a + b, 0) !== 35) return 'Lv.1 的裸四维总和须为 35，构筑加成另计。';
  if (!d.body.replace(/【[^】\n]*】/g, '').trim()) return '请填写构筑正文。';
  if (hasTemplate(d.body) || /<\/?(?:think(?:ing)?|reasoning|UpdateVariable|JSONPatch|script|捏人233)\b/i.test(d.body))
    return '构筑中含模板、思考或变量指令，请删除后再开局。';
  return '';
}

export function tier(level: number) {
  return level > 100 ? '超脱者' : (['一阶', '二阶', '三阶', '四阶', '五阶'][Math.ceil(level / 20) - 1] ?? '待定');
}

export function baseBudget(level: number) {
  if (!Number.isSafeInteger(level) || level < 1 || level > 100) return null;
  return 35 + level - 1 + [0, 3, 8, 13, 21][Math.ceil(level / 20) - 1];
}

export function fanOpening(d: FanDraft, identity: IdentityId) {
  const error = draftError(d);
  if (error) throw new Error(error);
  const text = `【无限回廊 · 同人契约者开局】
${describe(d.role, true)}
${privilege}
【玩家已确认的最终档案 · ${identity === 'invader' ? '红灵入侵者，独狼，授予唯一称号【入侵者】，遵循入侵者序列' : '守约者，常规试炼序列'}】
${tier(d.level)} Lv.${d.level} ｜ 裸基础属性：${axes.map((key, i) => key + ' ' + d.base[i]).join(' / ')}
${d.body.trim()}

以上定稿优先于原作默认与初评，不再重抽、降品或分配新人构筑。严格依据定稿，按现有变量结构在本轮 <UpdateVariable> 登记玩家自身的等级、阶位、裸属性、天赋、血统、职业、技能、装备与状态，按规则计算实际面板，不重复叠加。直接描写玩家被回廊接引与完成刻印的开场，保留原作记忆与经历，不复述整份档案，不代替玩家决定行动，等玩家主动进入副本。`;
  if (hasTemplate(text)) throw new Error('请移除设定中的模板指令。');
  return text;
}
