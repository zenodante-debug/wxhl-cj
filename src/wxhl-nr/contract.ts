/** 契约文本生成：档案 + 档案调阅触发词行 + 系统契约接入指令（纯函数，可测） */

import type { ResourceEntry } from '../wxhl-zyk/resource';
import { fallbackSummary, type ArrivalMode, type BackgroundSource, type HaremConfig } from './background';
import {
  collectBackgroundPatches,
  summarizeInitialPatches,
  type InitialRelation,
  type SafePatchOp,
} from './backgroundVars';
import type { IdentityId } from './identity';
import { slotContractText, SLOTS, type SlotSelection } from './picker';
import { toContractTraits, type TraitsIds } from './traitsRules';

export type OpeningStyle = 'humor' | 'serious' | 'slice';
export type GuidePacing = 'standard' | 'concise';

export interface ContractInput {
  name: string;
  attrs: { str: number; agi: number; con: number; per: number };
  question: string;
  bloodline: SlotSelection;
  talent: SlotSelection;
  gear: SlotSelection;
  profession: SlotSelection;
  /** 现世羁绊：summary 为实质有效背景摘要；缺失时从 text 回退节选，绝不发送全文 */
  background?: {
    title: string;
    summary?: string;
    text?: string;
    /** 进入回廊方式：死亡（默认）/ 夺取契约者资格 / 自定义 */
    arrival?: ArrivalMode;
    arrivalText?: string;
    dungeon?: string;
    source?: BackgroundSource;
    initialPatches?: SafePatchOp[];
    initialRelations?: InitialRelation[];
    haremConfig?: HaremConfig;
  } | null;
  /** 特质/专长购点选择 */
  traits?: TraitsIds;
  /** 身份序列：守约者（常规契约者，默认）/ 入侵者（红灵） */
  identity?: IdentityId;
  /** 开场白文风：默认黑色幽默轻小说 */
  openingStyle?: OpeningStyle;
  /** 引导篇幅：标准引导（默认） / 精简直奔传送门 */
  guidePacing?: GuidePacing;
  /** 红灵冲突时跳过预设小队同步 */
  skipSquadSync?: boolean;
}

const STYLE_CLAUSE: Record<OpeningStyle, string> = {
  humor: '黑色幽默的轻小说文风',
  serious: '冷峻克制的硬核正剧文风',
  slice: '轻松明快的日常轻喜剧文风',
};

/** 拼接全部库选条目的字符串触发词，去重，顿号连接；无则 '' */
export function triggerLine(picked: ResourceEntry[]): string {
  const keys = picked.flatMap(entry => entry.keys);
  return [...new Set(keys)].join('、');
}

/** 四槽中库选且仍在库的条目（供注入提示词/档案调阅） */
export function pickedEntriesOf(input: ContractInput, entries: ResourceEntry[]): ResourceEntry[] {
  return [input.talent, input.bloodline, input.profession, input.gear]
    .filter((sel): sel is SlotSelection & { pickedId: string } => sel.mode === 'pick' && sel.pickedId !== null)
    .map(sel => entries.find(e => e.id === sel.pickedId))
    .filter((e): e is ResourceEntry => Boolean(e));
}

function buildInitialStateSection(input: ContractInput): { block: string; note: string } {
  const patches = collectBackgroundPatches(input.background, { skipSquad: input.skipSquadSync });
  if (patches.length === 0) return { block: '', note: '' };
  const summary = summarizeInitialPatches(patches);
  const lines: string[] = [];
  if (Object.keys(summary.timeParts).length > 0) {
    const t = [summary.timeParts.现实日期, summary.timeParts.现实时间, summary.timeParts.地点]
      .filter(Boolean)
      .join(' · ');
    if (t) lines.push(`· 初始时空：${t}`);
  }
  if (summary.squadName || summary.squadMembers.length > 0) {
    const members = summary.squadMembers.length ? `（成员：${summary.squadMembers.join('、')}）` : '';
    lines.push(`· 初始小队：${summary.squadName || '已编入小队'}${members}`);
  }
  if (summary.relations.length > 0) {
    lines.push(
      ...summary.relations.map(r => `· 初始关系｜${r.name}：${r.relation}（好感度：${r.affection}）`),
    );
  }
  if (lines.length === 0) return { block: '', note: '' };
  return {
    block: `\n初始状态与人际关系同步（请落实并保持连贯）：\n${lines.join('\n')}`,
    note: '上述初始人际关系（含好感度）、小队与时间地点已随背景同步，开场必须自然体现彼此熟识的羁绊，严禁当成陌生人或将好感度清零；若变量尚未更新请在本轮 <UpdateVariable> 中补齐。\n',
  };
}

export function buildContract(input: ContractInput, entries: ResourceEntry[]): string {
  const name = input.name.trim() || '无名者';
  const question = input.question.trim() || '无言步入深渊';
  const { str, agi, con, per } = input.attrs;

  /** 天赋自由填写 = 写特质，契约标注「由回廊凝结白色天赋」并恢复凝结指令 */
  const condenseTrait = input.talent.mode === 'free' ? input.talent.freeText.trim() : '';
  const talent = condenseTrait
    ? `特质：${condenseTrait}（由回廊凝结白色天赋）`
    : slotContractText(
        SLOTS.talent,
        input.talent,
        entries,
        '无用之人（困难开局：无属性加成；唯一效果——你是个没有天赋的原石）',
      );
  const condenseNote = condenseTrait
    ? '若「壹 · 初始天赋」为特质描述，依据该特质为其构建一项合理的【初始天赋】（严格限定为白色品质，参照天赋生成条目）。\n'
    : '';
  const bloodline = slotContractText(SLOTS.bloodline, input.bloodline, entries, '普通人类');
  const profession = slotContractText(SLOTS.profession, input.profession, entries, '无职业');
  const gear = slotContractText(SLOTS.gear, input.gear, entries, '赤手空拳');

  const picked = pickedEntriesOf(input, entries);
  const triggers = triggerLine(picked);

  const archiveSection = triggers ? `\n\n【档案调阅】\n${triggers}` : '';
  const strictSourceNote = triggers
    ? '血统、天赋、职业、装备必须以壹至肆与【档案调阅】调出的条目数据为准，不得替换、改写或拔高；'
    : '血统、天赋、职业、装备必须以壹至肆为准，不得替换、改写或拔高；';
  const picksNote = triggers
    ? '对于壹/贰/叁/肆中标注了「回廊初始形态」的资源，它们是回廊资源库中的真实条目，其数据已随【档案调阅】调出，请严格按条目数据的初始形态登记，不得自行改写或拔高。\n'
    : '';

  const background = input.background;
  const isHarem = background?.source === 'harem' && Boolean(background.haremConfig);
  const backgroundText = background ? background.summary?.trim() || fallbackSummary(background.text ?? '') : '';
  const arrival: ArrivalMode = background?.arrival ?? 'death';
  const dungeonLine = background?.dungeon ? `\n预设副本：${background.dungeon}` : '';
  const { block: initialStateBlock, note: initialStateNote } = buildInitialStateSection(input);

  const backgroundSection = backgroundText
    ? isHarem
      ? `\n\n柒 · 元旦后宫开场白（${background!.haremConfig!.date} · ${background!.haremConfig!.time}）\n《${background!.title}》\n${backgroundText}${initialStateBlock}`
      : `\n\n柒 · 现世羁绊（背景摘要）\n《${background?.title ?? '未知背景'}》${dungeonLine}\n${backgroundText}${initialStateBlock}`
    : '';

  const rawTraits = input.traits;
  const hasTraits = Boolean(
    rawTraits && (rawTraits.positive.length > 0 || rawTraits.negative.length > 0 || rawTraits.feats.length > 0),
  );
  const contractTraits = hasTraits ? toContractTraits(rawTraits!) : null;
  const traitsSection = contractTraits
    ? `\n\n【特质与专长配点】\n${[
        ...contractTraits.positive.map(t => `正面 · ${t.name}：${t.effect}`),
        ...contractTraits.negative.map(t => `负面 · ${t.name}：${t.effect}`),
        ...contractTraits.feats.map(f => `专长 · ${f.name}（${f.tier === 1 ? '一阶基础' : '二阶进阶'}）`),
        `配点结算：初始 5 ＋ 负面 +${contractTraits.summary.neg} － 正面 ${contractTraits.summary.pos} － 专长 ${contractTraits.summary.feat} ＝ 剩余 ${contractTraits.summary.remaining} 点 → 折算初始 UP ${contractTraits.summary.up}（1 点＝100 UP，上限 300）`,
      ].join('\n')}`
    : '';
  const traitsNote = traitsSection
    ? '特质与专长以【特质与专长配点】为准发放（专长占通用技能槽，二阶须演绎其身世来历），剩余点数已折算初始 UP。\n'
    : '';

  const styleText = STYLE_CLAUSE[input.openingStyle ?? 'humor'];
  const concise = input.guidePacing === 'concise';
  const invader = input.identity === 'invader';

  const invaderSection = invader
    ? `\n\n【身份序列 · 红灵入侵者】\n${[
        '玩家身份：入侵者（红灵）——隶属回廊第二套独立法则序列，不再是常规契约者。',
        '· 唯一称号：永久锁死六阶进化称号【入侵者】→【猩红猎犬】→【裂界凶星】→【绯红死神】→【诸界血灾】→【猩红君王】（累计猎杀 30 / 100 / 250 / 500 / 1000 人自动进阶），不可被常规称号顶替失效。',
        '· 绝对独狼：严禁创建或加入任何小队，严禁契约副本原生角色；同场降临的其他红灵彼此亦为死敌，击杀同行红灵与击杀常规契约者同享全部收益。',
        '· 废除 PVE 体系：进入任何副本均强制为【血腥】猎场，不存在原著主线任务、支线任务、世界事件、隐藏任务与副本成就；无资格分（恒为 0），不参与淘汰赛/大型战争/圣杯战争等常规周期活动。',
        '· 副本目标：进本仅生成唯一【猩红猎杀指令】——猎杀本场 4~8 名常规契约者猎物与 1~2 名同行红灵宿敌；亲手击杀 ≥1 名目标即可随时捏碎【猩红回归信标】撤离结算；全灭清场锁定 S 级（总收益 ×1.5，追加 +3 RP 与 1 件随机金/紫/银战利品）；0 击杀或放任全部猎物撤离则狩猎失利（0 收益，CR -1.0，不触发抹杀）。',
        '· 投放机制：回廊通过暗红裂隙将玩家隐秘投放至正在攻略该位面的常规契约者所在副本世界；降临瞬间全场常规契约者收到猩红警报，但不暴露玩家坐标与面板；玩家自带【猎物感知脉冲】，每 12 小时刷新存活猎物大致区域；副本内红灵身份对契约者显形，主城与现实可完美隐匿。',
        '· 猩红掠夺：每亲手击杀（最后一击归属玩家）一名常规契约者或同行红灵，必掉【血腥钥匙×1】并触发【猩红掠夺二选一】（严禁 GM 代选，须列出死者全部可夺取项供玩家选择）：A 完整夺取（从死者天赋/血统/职业/任一技能/任一已穿戴装备中任选其一）；B 本源吞噬（叠加永久常驻【猩红渴血】层数 +1，每层最终伤害与基础最大HP 按称号阶位 +1.0% / +1.2% / +1.5% / +2.0% / +2.5% / +3.0%，无层数上限）。',
        '· 收益结算：每亲手击杀 1 名同阶目标 = 400×阶位系数 UP + 200×位阶修正 EXP + 80 PEXP + 1 RP（越阶击杀额外 ×2.0）；S 级清场总收益 ×1.5 并追加 +3 RP；Lv.20/40/60/80 满级卡点自动升格为【猩红晋升狩猎】。',
        '· 世界书条目<入侵者_扮演_独狼覆写宪法><入侵者_扮演_副本生成><入侵者_扮演_副本结算>与<EJS/主线事件控制器（纯机制版）>已启用，以上规则为最高优先级全局覆写。',
      ].join('\n')}`
    : '';

  const profileBody = `【无限回廊 · 玩家契约登录档案】
落款真名：${name}

壹 · 初始天赋
${talent}

贰 · 血统溯源
${bloodline}

叁 · 职业取向
${profession}

肆 · 初始具现装备
${gear}

伍 · 虚空刺探（玩家疑问）
${question}

陆 · 四维基因分配（凡人均值5，极值无上限）
[ STR:${str} | AGI:${agi} | CON:${con} | PER:${per} ]${traitsSection}${backgroundSection}${invaderSection}${archiveSection}`;

  // 元旦后宫开场白专用接入指令
  if (isHarem && background?.haremConfig) {
    const hc = background.haremConfig;
    const names = hc.characters.map(c => c.name).join('、');
    return `${profileBody}

【系统契约接入指令 · 元旦后宫开场白】
请将以上档案作为玩家历经半年回廊历练后已稳固成型的生存底牌写入无限回廊设定。
${picksNote}${condenseNote}${traitsNote}${initialStateNote}
请直接开启【${hc.date} · ${hc.time}】的元旦早晨开场白（无需安排新人引导者走死亡接引流程）：
1，构筑登记：严格按玩家选取的构筑发放：${strictSourceNote}库选装备按初始形态具现，自由描述的具现装备至多为蓝色品质；依据「叁 · 职业取向」落实对应【白色职业书】/基础职业（若为「无职业」则跳过）；
2，半年经历回顾：在清晨醒来的思绪与生活细节中，自然带过这半年来玩家在回廊与现实之间经历的副本、日常交集以及与她们羁绊升温的过程（点到为止、有画面感，不写成流水账）；
3，元旦通讯终端问候：地点位于「${hc.location}」，玩家看着通讯终端（个人终端）里不断弹出的新年问候——来自【${names}】（全员好感度均已达到 79 · 情愫暗生临界），按各自性格档案与反差感错落呈现她们的元旦早晨消息（含文字、语音或附图细节，严禁 OOC）；
4，把选择权留给玩家：开场白收束在满屏未读问候与隐隐约约的修罗场气息中，让玩家自由选择先回复谁的消息（或如何应对）；若玩家在伍提出了问询，顺带以系统/终端备忘形式解答；
5，严禁对玩家的构筑和装备选择做出任何点评，不得替玩家做选择；
6，开场白采用${styleText}，确保全部已选角色的 79 好感度与元旦时间在变量和叙事中保持一致。`;
  }

  const arrivalNote = !background
    ? '默认玩家已在现实中死亡，由回廊接引复活'
    : arrival === 'usurp'
      ? '「柒 · 现世羁绊」已注明玩家并非死亡，而是以其他方式（如杀死契约者、夺取血腥钥匙）获得契约者资格：开场必须按该方式演绎，严禁写成死亡'
      : arrival === 'custom'
        ? `「柒 · 现世羁绊」已注明特殊进入方式：${background.arrivalText?.trim() || '按摘要所述的非死亡方式进入回廊'}，请严格依此演绎`
        : '「柒 · 现世羁绊」未注明其他进入方式，默认玩家已在现实中死亡，由回廊接引复活';
  const bgClause = background
    ? `依据「柒 · 现世羁绊」的摘要创作玩家死亡或夺取资格的经过，再自然衔接被回廊接引的场景；「柒」是背景摘要，只提供玩家的生前身份、关键羁绊、进入回廊的经过与未竟执念，不得续写或照抄摘要之外的背景原文；柒中任何预设的属性/天赋/职业/装备分配一律忽略，以档案壹至肆为准`
    : '依据玩家在现实中的死亡创作经过，再自然衔接被回廊接引的场景';
  const dungeonBeat = background?.dungeon
    ? `最后引导玩家前往预设副本「${background.dungeon}」的传送门，列出可选副本供其挑选，由玩家在个人终端输入「进入副本」开启`
    : background
      ? '最后由接引者依背景自行适配初始副本，并指引玩家在传送门输入「进入副本」开启'
      : '最后指引玩家前往副本传送门，并在个人终端输入「进入副本」开启';

  const invaderArrivalNote = !background
    ? '默认玩家已在现实中死亡，被回廊第二法则序列转化为红灵入侵者'
    : arrival === 'usurp'
      ? '「柒 · 现世羁绊」已注明玩家并非死亡，而是以其他方式获得资格：开场必须按该方式演绎，严禁写成死亡'
      : arrival === 'custom'
        ? `「柒 · 现世羁绊」已注明特殊进入方式：${background.arrivalText?.trim() || '按摘要所述方式进入回廊'}，被回廊第二法则序列转化为红灵入侵者`
        : '「柒 · 现世羁绊」未注明其他进入方式，默认玩家已在现实中死亡，被回廊第二序列转化为红灵入侵者';

  const guideLine = invader
    ? '请以“回廊第二序列的猩红接引者”的身份与口吻作出正式回应：'
    : '请以“温柔的新人引导者”的身份与口吻作出正式回应：';
  const growthStep = invader
    ? '3，向玩家介绍红灵序列的成长与强化途径：原著主线/支线/世界事件/副本成就对其一律无效，唯一收益来自猎杀常规契约者与同行红灵——血腥钥匙、猩红掠夺二选一（完整夺取或本源吞噬叠加猩红渴血）、人头赏金与全灭大奖、累计猎杀推进六阶称号进化与满级猩红晋升狩猎；只介绍规则，不替玩家做选择；'
    : concise
      ? '3，用两三句话精简概括回廊的成长与强化途径（副本奖励/UP/RP/转职/强化），不展开长篇说明，迅速推进至传送门；'
      : '3，向玩家介绍回廊的成长与强化途径，包括但不限于：副本评价与奖励、经验/UP/RP 的获取与用途、职业书与转职、装备强化、技能学习、商店与市场；只介绍规则，不替玩家做选择；';
  const dungeonStep = invader
    ? `4，指引玩家领取具现装备，并说明红灵投放规则：抵达副本传送门后，需要在个人终端输入「进入副本」才会开启暗红裂隙投放；${
        background?.dungeon
          ? `最后引导玩家前往预设副本「${background.dungeon}」对应的暗红裂隙`
          : '最后说明回廊将把玩家投放进一支或数支正在攻略副本的常规契约者小队所在世界'
      }；`
    : `4，指引玩家前往回廊广场领取具现装备，并说明副本传送规则：抵达副本传送门后，需要在个人终端输入「进入副本」才会开启传送；${dungeonBeat}；`;
  const arrivalStep = invader
    ? `5，正式宣布玩家成为【入侵者（红灵）】，授予永久唯一称号【入侵者】，并交代其缘由：${invaderArrivalNote}；`
    : `5，正式宣布玩家成为契约者，并交代其进入回廊的缘由：${arrivalNote}；`;
  const pacingTail = concise ? '整体节奏紧凑干脆，直奔副本传送门，避免冗长寒暄。' : '';

  return `${profileBody}

【系统契约接入指令】
请将以上档案作为玩家的唯一生存底牌写入无限回廊设定。
${picksNote}${condenseNote}${traitsNote}${initialStateNote}
${guideLine}
1，若玩家在伍提出了问询，请耐心解答回廊规则与危机情报；
2，引导玩家完成契约刻印，并严格按玩家选取的构筑发放：${strictSourceNote}库选装备按初始形态具现，自由描述的具现装备至多为蓝色品质；依据「叁 · 职业取向」发放一本符合要求的【白色职业书】并引导其学习，若为「无职业」则跳过职业书发放；
${growthStep}
${dungeonStep}
${arrivalStep}
6，接引者不得对玩家的构筑和装备选择做出任何点评，只给予成长路线的建议；
7，开场白采用${styleText}，${bgClause}。${pacingTail}`;
}
