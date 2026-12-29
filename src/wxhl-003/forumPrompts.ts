import {
  BUILD_MECHANICS,
  CAREER_SYSTEM_RULES,
  CORE_WORLD,
  DUNGEON_GENERATION_RULES,
  FACTION_PROFILES,
  FORUM_SECTION_PROMPTS,
  MODULE_TABLES,
  PERSONA_MATRIX,
  RANK_BOARDS,
  TIEBA_STYLE,
  TRADE_MECHANICS,
} from './data';
import { forumText, validInfluenceEvents, type InfluenceEvent, type PlayerSlot } from './forumParser';

// ================================================================
// 论坛提示词组装（纯函数, 零酒馆依赖, 便于单测）
// 分层: 分区专属体裁(FORUM_SECTION_PROMPTS) + 共用贴吧风格(TIEBA_STYLE)
//       + 共用人格要求(PERSONA_MATRIX) + 该分区的专属参考 + 上下文
// ================================================================

export type ForumSectionKey = 'complaints' | 'intel' | 'dungeon' | 'build' | 'trade';

export const STYLE_LIMIT = 1500;
export const FORUM_STYLES = [
  { label: '贴吧风格（默认）', text: TIEBA_STYLE },
  { label: '战术复盘', text: '像资深契约者在战后复盘。用具体细节说明判断，区分见闻和推测，回帖多追问依据。' },
  { label: '茶馆闲聊', text: '像老熟人在茶馆闲聊。语气轻松，短句接话，偶尔打趣，人物各有口头习惯。' },
];

export function normalizeForumStyle(style?: string) {
  const text = style?.trim().slice(0, STYLE_LIMIT) ?? '';
  return text === TIEBA_STYLE ? '' : text;
}

function forumStyle(style?: string) {
  const custom = normalizeForumStyle(style);
  return custom ? '【论坛文风】\n' + custom : TIEBA_STYLE;
}

/** 从可公开讨论的档案字段中提取识别词，不用等级、阶位等通用词认定玩家身份。 */
export function buildPlayerSlots(events: InfluenceEvent[], character: any, recent: string): PlayerSlot[] {
  const head = character?.头部;
  const title = head?.称号 ?? character?.称号;
  const identity = [head?.姓名, title?.当前称号?.名称, title?.当前称号, title?.名称, title, character?.职业?.名称]
    .map(forumText)
    .filter(word => word && !/^(?:未知|未命名|未觉醒|无名契约者|契约者|玩家|我|user)$/i.test(word))
    .map(word => word.slice(0, 48));
  const sources = validInfluenceEvents(events).slice(0, 2);
  const story = forumText(recent).slice(-700);
  if (!sources.length && !identity.length && !story) throw new Error('缺少玩家事迹、档案或近期剧情，无法生成玩家帖');
  return ['围观者视角，讨论细节', '分析者视角，质疑或评估影响'].map((angle, index) => {
    const source = sources[index] ?? sources[0];
    const names = [...identity, source?.nickname].filter((s): s is string => !!s);
    return { angle, names, event: source?.event ?? '', impact: source?.impact ?? '', story: source ? '' : story };
  });
}

interface RefreshOptions {
  style?: string;
  players?: PlayerSlot[];
  /** 一基槽位号，按要求的返回顺序排列。 */
  missing?: number[];
  acceptedTitles?: string[];
}

function slotInstructions({ players = [], missing, acceptedTitles }: RefreshOptions) {
  const slots = missing ?? [1, 2, 3, 4, 5, 6, 7, 8];
  const playerSlots = slots.filter(i => players[i - 1]);
  const lines = missing
    ? [`定向补缺：仅生成 ${slots.length} 条帖子，按槽位 ${slots.join('、')} 的顺序返回。不要重复已通过的帖子。`,
        '已通过标题：' + acceptedTitles?.map(s => s.slice(0, 48)).join(' / ')]
    : ['要求生成 8 条帖子。'];
  if (playerSlots.length) {
    lines.push('玩家帖计入总数。仅依据以下真实素材，从其他契约者视角讨论，不得捏造事实或扮演玩家。标题或正文须原样引用对应事件的关键事迹，无事件则引用姓名、称号或档案关键词。');
    const story = players[playerSlots[0] - 1].story;
    if (story) lines.push('近期剧情摘要：' + story);
    for (const slot of playerSlots) {
      const p = players[slot - 1];
      lines.push(`第 ${slot} 条（玩家帖）：${p.angle}。玩家档案与称呼：${p.names.join('、') || '见素材'}。`);
      if (p.event) lines.push('玩家影响事件：' + p.event + (p.impact ? '（' + p.impact + '）' : ''));
    }
  }
  if (players.length && slots.length > playerSlots.length) lines.push('第 3 条起均为与玩家无关的普通分区帖。');
  return lines.join('\n');
}

/** JSON 输出格式说明（全分区一致） */
const OUTPUT_FORMAT =
  '【输出格式】返回一个 JSON 对象, 包含 threads 数组, 每个元素有 ' +
  '标题 / preview / author / replies / time / tag / hotComment / hotAuthor / hotLikes 字段。' +
  '标题和正文均必填，标题使用中文键「标题」，preview 是正文开头两三百字，author 是楼主昵称。' +
  'replies 是回复数（数字），time 是相对时间，tag 是简短分类标签。' +
  'hotComment 是最热评论, hotAuthor 是热评作者昵称, hotLikes 是热评点赞数(数字)。' +
  '不要输出 markdown 代码块, 不要任何解释文字。';

/** 情报区与论坛页面使用同一份公开终榜。 */
function renderLeaderboard(): string {
  return '第49季中期结算前沿用第48季终榜，后续以存档实际赛果为准。仅公开名次、称号、等级和小队，禁止据此披露真名、职业、军衔或 CR。\n' +
    RANK_BOARDS.map(b => b.title + '\n' + b.items.map(i =>
      '第' + i.rank + '名 ' + i.name + ' Lv.' + i.lv + ' 小队：' + i.team,
    ).join('\n')).join('\n\n');
}

/** 按分区挑出该分区该读的参考 */
function referencesFor(sectionKey: ForumSectionKey): string {
  switch (sectionKey) {
    case 'complaints':
      return [CORE_WORLD, MODULE_TABLES, FACTION_PROFILES].join('\n\n');
    case 'intel':
      return [CORE_WORLD, FACTION_PROFILES, renderLeaderboard()].join('\n\n');
    case 'dungeon':
      return [CORE_WORLD, MODULE_TABLES, DUNGEON_GENERATION_RULES].join('\n\n');
    case 'build':
      return [CORE_WORLD, CAREER_SYSTEM_RULES, BUILD_MECHANICS].join('\n\n');
    case 'trade':
      return [CORE_WORLD, TRADE_MECHANICS].join('\n\n');
  }
}

function forumWorldbook(text: string) {
  return text ? '\n【世界观参考】\n' + text.slice(0, 12000) : '';
}

/** 分区刷新：生成 8 条分区帖子 */
export function buildRefreshPrompt(
  sectionKey: ForumSectionKey,
  worldbookText: string,
  influenceContext: string,
  options: RefreshOptions = {},
): string {
  const 体裁 = FORUM_SECTION_PROMPTS[sectionKey] ?? '';
  const 世界书 = forumWorldbook(worldbookText);
  const 影响 = influenceContext ? '\n' + influenceContext.slice(0, 1500) : '';
  return `${体裁}

${options.missing ? '补位作者须有不同的人格、语气与昵称，符合分区体裁。' : PERSONA_MATRIX}

${forumStyle(options.style)}

${OUTPUT_FORMAT}
${slotInstructions(options)}

【参考设定】
${referencesFor(sectionKey)}
${世界书}${影响}`;
}

/** 帖子详情：把预览扩写成完整帖 + 4~6 条评论 */
export function buildThreadDetailPrompt(
  sectionKey: ForumSectionKey,
  thread: { title: string; preview: string; author: string; replies: number },
  worldbookText: string,
  style?: string,
): string {
  const 世界书 = forumWorldbook(worldbookText);
  return `你在补全无限回廊论坛「${sectionKey}」分区的一个帖子。

【帖子信息】
标题: ${thread.title}
预览: ${thread.preview.slice(0, 1200)}
楼主昵称: ${thread.author}
已有回复数: ${thread.replies}

【体裁要求 —— 必须与所在分区一致】
${FORUM_SECTION_PROMPTS[sectionKey] ?? ''}

【人格要求】
楼主的人格必须与昵称「${thread.author}」给人的印象一致, 全帖保持同一人格与语气, 不要中途变形。

${forumStyle(style)}

【任务要求】
1. fullContent: 帖子的完整正文（300~600 字）。要像真人发的帖, 不要工整分段、不要小标题。
2. comments: 4~6 条评论。每条 1~2 条子回复。评论者的昵称与人格要各不相同, 且要有人抬杠、有人玩梗、有人认真回复。评论内容要针对帖子本身, 不要泛泛而谈。
只返回 JSON: { "fullContent": "…", "comments": [ { "author": "…", "content": "…", "replies": [ { "author": "…", "content": "…" } ] } ] }
不要 markdown 代码块, 不要解释文字。${世界书}

【参考设定】
${referencesFor(sectionKey)}`;
}

/** 追加回复：以帖内已出现的其他契约者身份回帖 */
export function buildRepliesPrompt(
  sectionKey: ForumSectionKey,
  thread: { title: string },
  context: string,
  worldbookText: string,
  style?: string,
): string {
  const 世界书 = forumWorldbook(worldbookText);
  return `无限回廊论坛「${sectionKey}」分区的帖子「${thread.title}」当前讨论:

${context.slice(-3600)}

${forumStyle(style)}

【任务要求】
有契约者刚发表了新回复（上面最后一条）。请以**帖子里已经出现过的其他契约者**的身份,
生成 2~3 条回应。要求:
- **不要扮演楼主**, 也不要扮演刚回复的那位。
- 只使用上面讨论中**已出现的昵称**, 并延续各自原有的人格与语气。
- 回应要针对上面的讨论内容, 可以有抬杠、补充、玩梗、站队。
只返回 JSON: { "replies": [ { "author": "…", "content": "…" } ] }
不要 markdown 代码块, 不要解释文字。${世界书}`;
}
