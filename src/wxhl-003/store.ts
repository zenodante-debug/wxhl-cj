import {
  type ForumThread,
  type ForumPost,
  DUNGEON_MATCH_POOL,
  type CareerPlan,
  type CareerRoadmap,
  type PlanType,
  type DungeonStrategy,
  type Faction,
  type DungeonMode,
  CAREER_SYSTEM_RULES,
  CORE_WORLD,
} from './data';
import { personalStanding } from './forumRank';
import {
  buildPlayerSlots,
  buildRefreshPrompt,
  buildRepliesPrompt,
  buildThreadDetailPrompt,
  normalizeForumStyle,
  type ForumSectionKey,
} from './forumPrompts';
import {
  duplicateThread, forumText, matchesPlayer, parseForumSlots, parseForumThreads,
  THREAD_MIN, THREAD_TARGET, validInfluenceEvents, type ForumDraft, type InfluenceEvent,
} from './forumParser';
import {
  hasPlayerContent, loadForumCache, saveForumCache, type CachedThread, type ForumCache,
} from './forumStorage';
import { WORKSHOP_WORLDBOOK_NAME, PvPSaveSchema, type WorkshopCard, type PvPSave } from './data';
import {
  extractContractSave,
  buildIntroPrompt,
  tierOf,
  generateDefaultAppearance,
  buildBattleIntroMessage,
} from './workshop';
import {
  CONTRACTOR_COUNTS,
  rollRewards,
  rollDie,
  归一位阶,
  applyBuildOverrides,
  type BuildOverrides,
  type BuildRoll,
  type RewardSet,
  type RollRecord,
} from './dice';
import {
  DUNGEON_RULE_KEYS,
  PARTIAL_KEEP_RULE_KEYS,
  applyTaggedOverrides,
  dungeonRuleConfigFromRecord,
  dungeonRuleEnabled,
  normalizeDungeonRuleConfig,
  rollBuildWithRules,
  type DungeonRuleConfig,
  type DungeonRuleFieldKey,
  type TaggedOverrides,
} from './dungeonTagged';
import { 成长定级, 生机评估, 解析本场 } from './crTable';
import { 入场锁档, 结算场次 } from './sessionLock';
import { validateDrops, validateDungeonRewards } from './settlementValidation';
import {
  DungeonGenResultSchema,
  ThreeChoiceResultSchema,
  assemblePanelText,
  mapToVariables,
  parsePastDungeons,
  军衔档位,
  点名缺席者,
  剥离成就前缀,
  ALIGNMENTS,
  默认阵营偏向,
  type Alignment,
  type DungeonGenResult,
  type DungeonRouteKey,
  type PastDungeonRecord,
  type PlayerBrief,
  type RouteMetaInfo,
  CURRENCY_PER_UP,
  currencyItemName,
} from './dungeonRules';
import {
  buildDungeonPrompt,
  buildEnterPrompt,
  buildEnemyPrompt,
  buildFreeTextPrompt,
  buildThreeChoicePrompt,
} from './dungeonGen';
import {
  normalizeSameSessionTarget,
  resolveSameSessionTargets,
  type SameSessionTarget,
  type TargetLookupResult,
} from './dungeonTarget';
import { checkDesignatedOverflow, validateDungeonRoster } from './dungeonRoster';
import { buildEventSection } from './dungeonEvents';
import {
  EnemyGenResultSchema,
  EnemyGenRequestSchema,
  mapEnemyToVariables,
  assembleEnemyPanelFromEntity,
  前端已代算,
  assertRawAttributes,
  normalizeEnemyEquipment,
  prepareEnemyResponse,
  planEmptySlotRepair,
  applyEmptySlotRepair,
  应用世界敌意到敌人变量,
  type GeneratedEnemy,
} from './enemyRules';
import {
  SettlementItemsSchema,
  computeSettlement,
  parseBattleRecord,
  汇总基础奖励,
  assembleSettlementPanel,
  buildSettlementWrites,
  存在条目数,
  评定通关,
  type SettlementGenResult,
  type SettlementSnapshot,
  type SettlementComputed,
} from './settlementRules';
import { buildItemGenPrompt, buildSettlementEnterPrompt } from './settlementGen';
import { sanitizeJsonSchema, 结构化输出被拒 } from './schemaSanitize';
import { directFetchChat, type DirectFetchError } from './aiTransport';
import { copyText } from './clipboard';
import { pushSyslog } from './syslog';

const SK = 'wxhl003_settings';

export interface ApiConfig {
  url: string;
  apiKey: string;
  model: string;
  timeout: number;
  maxRetries: number;
}

/** 具名方案: 一个名字 + 一份快照值 */
export interface Profile<T> {
  name: string;
  value: T;
}

export interface Settings {
  forumStylePrompt: string;
  apiMode: 'single' | 'multi';
  primary: ApiConfig;
  secondary: ApiConfig;
  /** API 方案（快照 = apiMode + primary + secondary） */
  apiProfiles: Profile<{ apiMode: 'single' | 'multi'; primary: ApiConfig; secondary: ApiConfig }>[];
  activeApiProfile: string; // 方案名; '' = 未使用方案
  selectedWorldbooks: string[];
  /** 世界书条目级筛选: 世界书名 -> 条目名数组; null/缺省 = 整本全取, [] = 一条不取 */
  worldbookEntryFilter: Record<string, string[] | null>;
  /** 世界书方案（快照 = selectedWorldbooks + worldbookEntryFilter） */
  worldbookProfiles: Profile<{ selectedWorldbooks: string[]; worldbookEntryFilter: Record<string, string[] | null> }>[];
  activeWorldbookProfile: string; // 方案名; '' = 未使用方案
  wallpaper: string;
  /** 手机界面字体（CSS font-family 串；'' = 用默认黑体栈）。只影响小手机内部，与酒馆页面隔离 */
  fontFamily: string;
  /** 手机框尺寸缩放（0.8 ~ 1.5，1 = 默认 320×640） */
  phoneScale: number;
  /** 字体缩放（0.85 ~ 1.4，1 = 默认）——只缩放手机内文字，不改手机框尺寸 */
  fontScale: number;
}

/**
 * 按条目筛选世界书内容。
 * @param filter null / undefined = 整本全取; 数组 = 只取这些条目名（空数组 = 一条不取）
 */
export function filterWorldbookEntries(
  entries: { name: string; content: string; enabled?: boolean }[],
  filter: string[] | null | undefined,
): { name: string; content: string }[] {
  return entries
    .filter(e => e.enabled !== false)
    .filter(e => !filter || filter.includes(e.name))
    .map(e => ({ name: e.name, content: e.content }))
    .filter(e => Boolean(e.content));
}

function defApi(): ApiConfig {
  return { url: '', apiKey: '', model: '', timeout: 30000, maxRetries: 3 };
}

function load(): Settings {
  try {
    const r = localStorage.getItem(SK);
    if (r) {
      const p = JSON.parse(r);
      return {
        forumStylePrompt: normalizeForumStyle(typeof p.forumStylePrompt === 'string' ? p.forumStylePrompt : ''),
        apiMode: p.apiMode || 'single',
        primary: { ...defApi(), ...p.primary },
        secondary: { ...defApi(), ...p.secondary },
        apiProfiles: p.apiProfiles || [],
        activeApiProfile: p.activeApiProfile || '',
        selectedWorldbooks: p.selectedWorldbooks || [],
        worldbookEntryFilter: p.worldbookEntryFilter || {},
        worldbookProfiles: p.worldbookProfiles || [],
        activeWorldbookProfile: p.activeWorldbookProfile || '',
        wallpaper: p.wallpaper || '',
        fontFamily: typeof p.fontFamily === 'string' ? p.fontFamily : '',
        phoneScale: typeof p.phoneScale === 'number' && p.phoneScale > 0 ? p.phoneScale : 1,
        fontScale: typeof p.fontScale === 'number' && p.fontScale > 0 ? p.fontScale : 1,
      };
    }
  } catch (_) {}
  return {
    forumStylePrompt: '',
    apiMode: 'single',
    primary: defApi(),
    secondary: defApi(),
    apiProfiles: [],
    activeApiProfile: '',
    selectedWorldbooks: [],
    worldbookEntryFilter: {},
    worldbookProfiles: [],
    activeWorldbookProfile: '',
    wallpaper: '',
    fontFamily: '',
    phoneScale: 1,
    fontScale: 1,
  };
}

function save(s: Settings) {
  try {
    localStorage.setItem(SK, JSON.stringify(s));
  } catch (_) {}
}

/** 当前生效的 API 配置（多路模式且副路已配 → 副路，否则主路）。市场 AI 审核等跨模块复用 */
export function getActiveCfg(s: Settings): ApiConfig {
  return s.apiMode === 'multi' && s.secondary.url ? s.secondary : s.primary;
}

// ================================================================
// JSON Schema 定义
// ================================================================
const THREAD_LIST_SCHEMA = {
  name: 'forum_threads',
  value: {
    type: 'object',
    properties: {
      threads: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            // 公共 schema 净化器会递归移除 title 元数据，论坛在传输层使用中文别名。
            标题: { type: 'string' },
            preview: { type: 'string' },
            author: { type: 'string' },
            replies: { type: 'number' },
            time: { type: 'string' },
            tag: { type: 'string' },
            hotComment: { type: 'string' },
            hotAuthor: { type: 'string' },
            hotLikes: { type: 'number' },
          },
          required: ['标题', 'preview', 'author', 'replies', 'time', 'tag', 'hotComment', 'hotAuthor', 'hotLikes'],
        },
      },
    },
    required: ['threads'],
  },
};

const THREAD_DETAIL_SCHEMA = {
  name: 'thread_detail',
  value: {
    type: 'object',
    properties: {
      fullContent: { type: 'string' },
      comments: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            author: { type: 'string' },
            content: { type: 'string' },
            replies: {
              type: 'array',
              items: {
                type: 'object',
                properties: { author: { type: 'string' }, content: { type: 'string' } },
                required: ['author', 'content'],
              },
            },
          },
          required: ['author', 'content'],
        },
      },
    },
    required: ['fullContent', 'comments'],
  },
};

const REPLY_LIST_SCHEMA = {
  name: 'thread_replies',
  value: {
    type: 'object',
    properties: {
      replies: {
        type: 'array',
        items: {
          type: 'object',
          properties: { author: { type: 'string' }, content: { type: 'string' } },
          required: ['author', 'content'],
        },
      },
    },
    required: ['replies'],
  },
};

// 玩家影响事件筛选
const INFLUENCE_SCHEMA = {
  name: 'player_influence',
  value: {
    type: 'object',
    properties: {
      events: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            event: { type: 'string' }, // 事件一句话描述
            impact: { type: 'string' }, // 影响力评估
            section: { type: 'string' }, // 建议影响的论坛分区
            nickname: { type: 'string' }, // 其他契约者对该玩家的称呼/称号
          },
          required: ['event', 'impact', 'section'],
        },
      },
    },
    required: ['events'],
  },
};

// ================================================================
// JSON 提取：支持直接、markdown 代码块、裸 JSON
// ================================================================
/** 从 AI 回复文本中抠出 JSON（直接 parse → 代码围栏 → 首个平衡括号段）。市场 AI 审核等跨模块复用 */
export function extractJSON(text: string): any {
  try {
    return JSON.parse(text.trim());
  } catch (_) {}
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fence) {
    try {
      return JSON.parse(fence[1].trim());
    } catch (_) {}
  }
  const first = text.search(/[\{\[]/);
  if (first >= 0) {
    const chars = [...text.slice(first)];
    let d = 0,
      inS = false,
      esc = false,
      end = -1;
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      if (esc) {
        esc = false;
        continue;
      }
      if (ch === '\\') {
        esc = true;
        continue;
      }
      if (ch === '"') {
        inS = !inS;
        continue;
      }
      if (inS) continue;
      if (ch === '{' || ch === '[') d++;
      else if (ch === '}' || ch === ']') {
        d--;
        if (d === 0) {
          end = i;
          break;
        }
      }
    }
    if (end > 0) {
      try {
        return JSON.parse(text.slice(first, first + end + 1));
      } catch (_) {}
    }
  }
  throw new Error('AI 回复中未找到有效 JSON，原始回复: ' + text.slice(0, 300));
}

// ================================================================
// AI 生成（内置 JSON 验证 + 格式重试）。市场 AI 审核等跨模块复用
// - 请求侧 schema 先经 sanitizeJsonSchema 净化（zod 的 record/prefault/min 产物 Gemini 不收）
// - API 拒收 schema 时自动降级为纯提示词重试（部分模型/中转不支持结构化输出）——
//   判定在 `@/wxhl-003/schemaSanitize.结构化输出被拒`，**与战斗脚本共用一份**
// ================================================================

/**
 * 「这个端点上次就拒收过结构化输出」的记忆（`url::model` → true）。
 *
 * 为什么需要：`schema已降级` 是**每次调用**的局部变量 —— 不记这一笔，DeepSeek 用户
 * **每一次** aiGenerate 都要先白撞一次失败的请求（翻译一批一条、敌方意图一条、收尾一条…），
 * 一场战斗下来白烧十来个请求、还每次多等一秒。记下来之后第二次起直接不带 schema。
 *
 * 键里带 `model`：换模型（或换中转）就是新键，不会把"这个模型不行"错记到别的模型头上。
 * 上游哪天支持了、想立刻恢复：刷新页面即可（也可调 `重置端点拒收记忆`）。
 */
const 端点拒收过子schema = new Set<string>();

const 端点键 = (cfg: ApiConfig): string => `${cfg.url}::${cfg.model}`;

/** 清掉"端点拒收过 schema"的记忆（测试用；也留给"换了 API 想重来一次"的场景） */
export function 重置端点拒收记忆(): void {
  端点拒收过子schema.clear();
}

export async function aiGenerate(
  cfg: ApiConfig,
  userInput: string,
  jsonSchema?: { name: string; value: Record<string, any> },
  isCurrent?: () => boolean,
): Promise<string> {
  if (!cfg.url || !cfg.apiKey) throw new Error('API 未配置');

  let prompt = userInput;
  if (jsonSchema) {
    prompt = `【死命令】你只能返回一个合法的 JSON，不能包含任何 markdown、标题、解释性文字。直接输出 JSON。\n\n${userInput}`;
  }

  let lastErr = '';
  let schema已降级 = 端点拒收过子schema.has(端点键(cfg));
  for (let attempt = 0; attempt < 3; attempt++) {
    if (isCurrent && !isCurrent()) throw new Error('论坛请求已失效');
    try {
      console.info('[wxhl003] 第' + (attempt + 1) + '次调用(直连) model:', cfg.model);
      let text = '';
      try {
        text = await directFetchChat(cfg, prompt, jsonSchema && !schema已降级 ? jsonSchema : null);
      } catch (fetchErr: any) {
        if (isCurrent && !isCurrent()) throw fetchErr;
        if (!fetchErr?.__wxhlNetworkErr || typeof generateRaw !== 'function') throw fetchErr;
        console.warn('[wxhl003] 直连 fetch 受 CORS/网络限制，回退 generateRaw:', fetchErr.message);
        const config: any = {
          user_input: prompt,
          custom_api: { apiurl: cfg.url, key: cfg.apiKey, model: cfg.model },
          ordered_prompts: ['user_input'],
          should_silence: true,
          max_chat_history: 0,
        };
        if (jsonSchema && !schema已降级) {
          config.json_schema = { name: jsonSchema.name, strict: true, value: sanitizeJsonSchema(jsonSchema.value) };
        }
        try {
          const result = await generateRaw(config);
          text = typeof result === 'string' ? result : (result as any).content || '';
        } catch (rawErr: any) {
          const rawMsg = rawErr?.message || String(rawErr);
          if (/向量召回|尚未完成/.test(rawMsg)) {
            const fatal = new Error(
              `直连 API 被浏览器跨域(CORS)或网络拦截(${fetchErr.message})，回退酒馆 generateRaw 时又被数据库插件拦截(${rawMsg})。请检查 API 地址是否正确、中转站是否允许浏览器跨域(CORS)。`,
            ) as DirectFetchError;
            fatal.__wxhlFatal = true;
            throw fatal;
          }
          throw rawErr;
        }
      }
      if (isCurrent && !isCurrent()) throw new Error('论坛请求已失效');
      console.info('[wxhl003] 返回长度:', text.length);

      // 论坛列表自行抢救残缺数组并按槽补缺，不能在公共 JSON 校验处整批重发。
      if (!jsonSchema || jsonSchema === THREAD_LIST_SCHEMA) return text;

      try {
        extractJSON(text);
        return text;
      } catch (_) {
        console.warn('[wxhl003] JSON格式错误，重试...');
        if (attempt < 2) {
          const warnings = [
            '【第一次警告】上次返回不是合法JSON。这次必须只输出JSON，不要任何其他内容。',
            '【最后一次警告】绝对只输出 {} 或 [] 包裹的 JSON。不要 markdown。不要解释。不要标题。只要 JSON。',
          ];
          prompt = warnings[attempt] + '\n\n' + userInput;
          await new Promise(r => setTimeout(r, 1500));
          continue;
        }
        throw new Error('AI 连续3次返回了非 JSON 格式。可能此 API 不支持 json_schema。原始回复: ' + text.slice(0, 300));
      }
    } catch (e: any) {
      if (isCurrent && !isCurrent()) throw e;
      lastErr = e?.message || String(e);
      if (e?.__wxhlFatal || e?.__wxhlStatus === 401 || e?.__wxhlStatus === 403) break;
      if (jsonSchema && !schema已降级 && (结构化输出被拒(lastErr) || /\b422\b|json_schema|additionalProperties/i.test(lastErr))) {
        console.warn('[wxhl003] API 拒收结构化 schema, 降级为纯提示词重试:', lastErr.slice(0, 200));
        schema已降级 = true;
        端点拒收过子schema.add(端点键(cfg));
        continue;
      }
      if (attempt < 2 && !jsonSchema) {
        await new Promise(r => setTimeout(r, 2000));
        continue;
      }
    }
  }
  throw new Error(lastErr || '生成失败');
}

// ================================================================
// PINIA STORE
// ================================================================
export const useForumStore = defineStore('forum', () => {
  const settings = reactive<Settings>(load());
  watchEffect(() => save({ ...settings }));

  const activeSection = ref('complaints');
  const threads = ref<CachedThread[]>([]);
  const rankIndex = ref(0);
  const playerRank = ref('');
  const rankRefreshing = ref(false);
  const refreshing = ref(false);
  const generating = ref(false);
  const replying = ref(false);
  const lastError = ref('');
  const testing = ref(false);
  const testResult = ref('');
  const models = ref<string[]>([]);
  const loadingModels = ref(false);
  const allWorldbookNames = ref<string[]>([]);
  const worldbookLoaded = ref(false);
  const influenceEvents = ref<InfluenceEvent[]>([]);
  const influenceAnalyzing = ref(false);
  const influenceError = ref('');
  const requirePlayerPosts = ref(false);
  const storageError = ref('');
  const ready = ref(false);
  let chatId = '';
  let switchEpoch = 0;
  let listener: EventOnReturn | undefined;
  const requests = { refresh: 0, detail: 0, replies: 0, influence: 0 };

  function currentChat() {
    return SillyTavern.getCurrentChatId() || '';
  }

  function startRequest(kind: keyof typeof requests) {
    const id = chatId;
    const epoch = switchEpoch;
    const requestId = ++requests[kind];
    return () => ready.value && epoch === switchEpoch && id === currentChat() && requestId === requests[kind];
  }

  function resetForum() {
    ready.value = false;
    ++switchEpoch;
    chatId = '';
    threads.value = [];
    influenceEvents.value = [];
    requirePlayerPosts.value = false;
    refreshing.value = generating.value = replying.value = influenceAnalyzing.value = false;
    playerRank.value = lastError.value = influenceError.value = storageError.value = '';
  }

  function loadChat() {
    resetForum();
    try {
      chatId = currentChat();
      if (!chatId) throw new Error('请先打开聊天');
      const cache = loadForumCache();
      threads.value = cache.threads;
      influenceEvents.value = cache.influenceEvents;
      requirePlayerPosts.value = cache.requirePlayerPosts;
      ready.value = true;
    } catch (e: any) {
      storageError.value = '论坛读取失败：' + e.message;
    }
  }

  function init(onChatChanged?: () => void) {
    if (listener) return;
    loadChat();
    listener = eventOn(tavern_events.CHAT_CHANGED, () => {
      loadChat();
      onChatChanged?.();
    });
  }

  function disposeForum() {
    listener?.stop();
    listener = undefined;
    resetForum();
  }

  // 先保存候选快照，再发布给界面。保留已打开帖子的引用，避免裁剪后详情和列表分叉。
  function commit(patch: Partial<ForumCache>, validate?: (cache: ForumCache) => void): boolean {
    if (!ready.value || chatId !== currentChat()) return false;
    try {
      const cache = saveForumCache({
        version: 1, threads: threads.value, influenceEvents: influenceEvents.value,
        requirePlayerPosts: requirePlayerPosts.value, ...patch,
      }, validate);
      const existing = new Map(threads.value.map(t => [t.id, t]));
      threads.value = cache.threads.map(t => {
        const prior = existing.get(t.id);
        if (!prior || prior === t) return t;
        if (!t.posts) delete prior.posts;
        return Object.assign(prior, t);
      });
      influenceEvents.value = cache.influenceEvents;
      requirePlayerPosts.value = cache.requirePlayerPosts;
      storageError.value = '';
      return true;
    } catch (e: any) {
      storageError.value = '论坛保存失败：' + e.message;
      return false;
    }
  }

  function setRequirePlayerPosts(enabled: boolean) {
    if (enabled !== requirePlayerPosts.value && commit({ requirePlayerPosts: enabled })) {
      ++requests.refresh;
      refreshing.value = false;
    }
  }

  function setForumStyle(style: string) {
    settings.forumStylePrompt = normalizeForumStyle(style);
    save(settings);
  }

  // ---- Models & Test ----
  async function fetchModels(cfg: ApiConfig) {
    if (!cfg.url || !cfg.apiKey) {
      testResult.value = '请先填写 API URL 和 Key';
      return;
    }
    if (typeof getModelList !== 'function') {
      testResult.value = 'getModelList 不可用';
      return;
    }
    loadingModels.value = true;
    try {
      const list = await getModelList({ apiurl: cfg.url, key: cfg.apiKey });
      models.value = list.length > 0 ? list : cfg.model ? [cfg.model] : [];
      testResult.value = '成功获取 ' + models.value.length + ' 个模型';
    } catch (e: any) {
      if (cfg.model) models.value = [cfg.model];
      testResult.value = '(使用手动输入的模型名) ' + (e.message || e);
    } finally {
      loadingModels.value = false;
    }
  }

  async function testConnection(cfg: ApiConfig) {
    if (!cfg.url || !cfg.apiKey) {
      testResult.value = '请先填写 API URL 和 Key';
      return;
    }
    testing.value = true;
    testResult.value = '';
    try {
      const content = await aiGenerate(cfg, '请回复"连接成功"这四个字，不要任何其他内容。');
      testResult.value = '连接成功 -> "' + content.slice(0, 80) + '"';
    } catch (e: any) {
      testResult.value = '失败: ' + (e.message || e);
    } finally {
      testing.value = false;
    }
  }

  // ---- World book ----
  function loadWorldbookList() {
    try {
      allWorldbookNames.value = getWorldbookNames?.() ?? [];
      worldbookLoaded.value = true;
    } catch (_) {
      allWorldbookNames.value = [];
    }
  }

  async function getWorldbookContent(): Promise<string> {
    const sel = settings.selectedWorldbooks;
    if (sel.length === 0) return '';
    const parts: string[] = [];
    for (const name of sel) {
      try {
        const entries = await getWorldbook(name);
        if (entries && entries.length > 0) {
          const picked = filterWorldbookEntries(
            entries as { name: string; content: string; enabled?: boolean }[],
            settings.worldbookEntryFilter?.[name],
          );
          const text = picked.map(e => e.content).join('\n\n');
          if (text) parts.push('【' + name + '】\n' + text);
        }
      } catch (_) {}
    }
    return parts.join('\n\n');
  }

  /**
   * 读**卡绑定 + 全局开启**的世界书条目（只读, 不筛条目级 filter）。
   *
   * 专供 EJS 控制器用: 控制器与事件条目在卡绑定世界书里, 而玩家的「设置 → 世界书」
   * 勾选是另一回事（spec §一 要求「不管有没有勾选都要能读」）。
   * **只读这几本** —— 用户卡上有 91 本世界书, 全量扫描太慢。
   */
  async function getCardWorldbookEntries(): Promise<{ 名称: string; 正文: string }[]> {
    const 名单 = new Set<string>();
    try {
      const cb = getCharWorldbookNames('current');
      if (cb.primary) 名单.add(cb.primary);
      for (const w of cb.additional ?? []) 名单.add(w);
    } catch (_) {}
    try {
      for (const w of getGlobalWorldbookNames?.() ?? []) 名单.add(w);
    } catch (_) {}

    const 出: { 名称: string; 正文: string }[] = [];
    const 已见 = new Set<string>();
    for (const 名 of 名单) {
      try {
        const entries = await getWorldbook(名);
        for (const e of entries) {
          if (已见.has(e.name)) continue; // 同名的取先出现的
          已见.add(e.name);
          出.push({ 名称: e.name, 正文: e.content ?? '' });
        }
      } catch (_) {}
    }
    return 出;
  }

  function recentForumStory(count: number) {
    try {
      const last = typeof getLastMessageId === 'function' ? getLastMessageId() : -1;
      const range = last < 0 ? -1 : Math.max(0, last - count + 1) + '-' + last;
      return getChatMessages(range)
        .filter(m => m.role !== 'system')
        .map(m => m.message.replace(/<(think|thinking|UpdateVariable)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
          .replace(/<[^>]*>/g, '').trim().slice(0, 350))
        .filter(Boolean).join('\n');
    } catch {
      return '';
    }
  }

  // ---- 读取最近聊天记录 ----
  function readRecentChat(count = 20): string {
    try {
      if (typeof getChatMessages !== 'function') return '';
      const msgs = getChatMessages(-count);
      if (!msgs || msgs.length === 0) return '';
      const lines = msgs.map(m => {
        const role = m.role === 'user' ? '玩家' : m.role === 'system' ? '系统' : m.name || 'AI';
        const text = (m.message || '').replace(/<[^>]*>/g, '').slice(0, 500);
        return '[' + role + ']: ' + text;
      });
      return lines.join('\n');
    } catch (_) {
      return '';
    }
  }

  // ---- 提取玩家影响事件 ----
  async function extractInfluence() {
    if (!ready.value || currentChat() !== chatId) return;
    const cfg = getActiveCfg(settings);
    if (!cfg.url || !cfg.apiKey) {
      influenceError.value = '请先在设置中配置API';
      return;
    }
    const current = startRequest('influence');
    influenceAnalyzing.value = true;
    influenceError.value = '';
    try {
      const character = read契约者();
      const playerData = character && JSON.stringify({
        头部: character.头部, 职业: character.职业?.名称, 称号: character.称号, 属性: character.属性,
      }).slice(0, 1200);
      const chat = recentForumStory(20).slice(-4000);
      const wb = await getWorldbookContent();
      if (!current()) return;
      const prompt = `你是无限回廊论坛的情报分析师。契约者最近在回廊中经历了一些事件，你需要判断哪些事件值得在论坛上被其他契约者讨论。

【玩家当前状态】
${playerData || '（未检测到）'}

【最近剧情记录】
${chat || '（未检测到）'}

【世界观参考】
${wb || CORE_WORLD}

【判断标准】
- 只提取"够格上论坛"的事件：重大战绩/惨败、影响势力格局、稀有掉落、隐藏任务突破、晋升阶位、获得稀有职业、出名或丢人的事迹等
- 排除日常琐事：买了个普通装备、吃了顿饭、普通对话、日常练级等鸡毛蒜皮的事
- 如果最近没有值得讨论的事件，返回空数组 events

【任务要求】
返回JSON，events数组，每个元素包含：
- event: 事件一句话描述（第三人称，站在其他契约者视角）
- impact: 影响力评估（大/中/小 + 一句话理由）
- section: 最适合讨论该事件的分区（complaints/intel/dungeon/build/trade 之一）
- nickname: 其他契约者可能因此给该玩家起的称呼或称号（可选）`;
      const raw = await aiGenerate(cfg, prompt, INFLUENCE_SCHEMA, current);
      if (!current()) return;
      const data = extractJSON(raw);
      const events = Array.isArray(data) ? data : data?.events;
      if (!Array.isArray(events)) throw new Error('缺少玩家影响事件列表');
      commit({ influenceEvents: validInfluenceEvents(events) });
    } catch (e: any) {
      if (current()) influenceError.value = e.message || '分析失败';
    } finally {
      if (current()) influenceAnalyzing.value = false;
    }
  }

  function removeInfluence(index: number) {
    if (influenceEvents.value[index]) updateInfluence(influenceEvents.value.filter((_, i) => i !== index));
  }

  function clearInfluence() {
    updateInfluence([]);
  }

  function updateInfluence(events: InfluenceEvent[]) {
    if (!commit({ influenceEvents: events })) return;
    ++requests.influence;
    ++requests.refresh;
    refreshing.value = influenceAnalyzing.value = false;
    influenceError.value = '';
  }

  function nextThreadId() {
    return threads.value.reduce((id, t) => Math.max(id, t.id + 1), Date.now());
  }

  // 所有候选都留在请求内部，补缺过程中不动旧分区。
  async function refreshSection(sectionKey: string) {
    if (!ready.value || currentChat() !== chatId) return;
    const cfg = getActiveCfg(settings);
    if (!cfg.url || !cfg.apiKey) {
      lastError.value = '请先在设置中配置API';
      return;
    }
    const current = startRequest('refresh');
    refreshing.value = true;
    lastError.value = '';
    try {
      const events = validInfluenceEvents(influenceEvents.value);
      const players = requirePlayerPosts.value
        ? buildPlayerSlots(events, read契约者(), events.length ? '' : recentForumStory(6))
        : [];
      const relevant = players.length ? [] : events.filter(e => !e.section || e.section === sectionKey);
      const influence = relevant.length
        ? '【最近圈内大事】请自然地讨论这些事件。\n' + relevant.map(e =>
            '- ' + e.event + (e.impact ? '（影响力：' + e.impact + '）' : '') +
            (e.nickname ? '——契约者被称作「' + e.nickname + '」' : ''),
          ).join('\n')
        : '';
      const wb = await getWorldbookContent();
      if (!current()) return;
      const slots = Array.from({ length: THREAD_TARGET }, (_, i) => i + 1);
      const accepted = new Map<number, ForumDraft>();
      let missing = slots;
      const style = settings.forumStylePrompt;
      for (let round = 0; round <= 2; round++) {
        const prompt = buildRefreshPrompt(sectionKey as ForumSectionKey, wb, influence, {
          style, players, missing: round ? missing : undefined,
          acceptedTitles: [...accepted.values()].map(t => t.title),
        });
        const raw = await aiGenerate(cfg, prompt, THREAD_LIST_SCHEMA, current);
        if (!current()) return;
        // 前两槽不可因为空项、重复或关联失败而左移。普通帖可以顺次填入普通空位。
        const reserved = missing.filter(i => i <= players.length);
        const rows = reserved.length ? parseForumSlots(raw) : parseForumThreads(raw);
        for (let i = 0; i < reserved.length; i++) {
          const slot = reserved[i];
          const draft = rows[i];
          if (draft && matchesPlayer(draft, players[slot - 1]) && !duplicateThread(draft, [...accepted.values()])) {
            accepted.set(slot, draft);
          }
        }
        const ordinary = missing.slice(reserved.length);
        for (const draft of rows.slice(reserved.length)) {
          if (!ordinary.length) break;
          if (!draft || duplicateThread(draft, [...accepted.values()])) continue;
          if (players.some(player => matchesPlayer(draft, player))) continue;
          accepted.set(ordinary.shift()!, draft);
        }
        const vacant = slots.filter(i => !accepted.has(i));
        const required = vacant.filter(i => i <= players.length);
        if (!required.length && accepted.size >= THREAD_MIN) break;
        missing = accepted.size + required.length >= THREAD_MIN ? required : vacant;
      }
      if (players.some((_, i) => !accepted.has(i + 1))) throw new Error('前两条玩家帖关联校验失败，已保留原列表');
      if (accepted.size < THREAD_MIN) throw new Error(`仅获得 ${accepted.size} 条有效帖，至少需要 6 条，已保留原列表`);

      const firstId = nextThreadId();
      const generated = slots.filter(slot => accepted.has(slot)).map((slot, index) => ({
        ...accepted.get(slot)!, id: firstId + index, section: sectionKey,
      }));
      const keep = threads.value.filter(t => t.section !== sectionKey || hasPlayerContent(t));
      // 含手发回复的旧 AI 帖也占缓存名额，优先保留前两槽。
      const protectedCount = keep.filter(t => t.section === sectionKey && t.author !== '我').length;
      const batch = generated.slice(0, THREAD_TARGET - protectedCount);
      commit({ threads: [...batch, ...keep] }, cache => {
        const ids = new Set(cache.threads.map(t => t.id));
        if (batch.length < players.length || batch.length + protectedCount < THREAD_MIN ||
            !batch.length || batch.some(t => !ids.has(t.id))) {
          throw new Error('缓存空间不足，已保留原列表');
        }
      });
    } catch (e: any) {
      if (current()) lastError.value = e.message || '刷新失败';
    } finally {
      if (current()) refreshing.value = false;
    }
  }

  function forumTime(now: number, offset = 0) {
    const d = new Date(now - offset * 60000);
    return `${d.getMonth() + 1}月${d.getDate()}日 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function updatePosts(thread: ForumThread, posts: ForumPost[]) {
    if (!threads.value.includes(thread)) return false;
    return commit({
      threads: threads.value.map(t => t.id === thread.id ? { ...t, posts, replies: posts.length - 1 } : t),
    }, cache => {
      if (!cache.threads.find(t => t.id === thread.id)?.posts?.length) throw new Error('帖子详情超过缓存容量');
    });
  }

  function appendComment(posts: ForumPost[], row: { author?: string; content?: string }, depth: number, now: number) {
    const content = forumText(row?.content);
    if (!content) return;
    const floor = posts.length + 1;
    const author = forumText(row.author);
    posts.push({ id: now + floor, floor, author: author && author !== '我' ? author : '匿名',
      time: forumTime(now, 2 * floor), content, depth });
  }

  async function generateThreadDetail(thread: ForumThread) {
    if (!ready.value || chatId !== currentChat() || !threads.value.includes(thread) || thread.posts?.length || thread.author === '我') return;
    const cfg = getActiveCfg(settings);
    if (!cfg.url || !cfg.apiKey) {
      lastError.value = '请先在设置中配置API';
      return;
    }
    const current = startRequest('detail');
    generating.value = true;
    lastError.value = '';
    try {
      const wb = await getWorldbookContent();
      if (!current() || !threads.value.includes(thread)) return;
      const raw = await aiGenerate(
        cfg,
        buildThreadDetailPrompt(thread.section as ForumSectionKey, thread, wb, settings.forumStylePrompt),
        THREAD_DETAIL_SCHEMA, current,
      );
      if (!current() || !threads.value.includes(thread)) return;
      const data = extractJSON(raw);
      const now = Date.now();
      const posts: ForumPost[] = [{
        id: now, floor: 1, author: thread.author, time: forumTime(now),
        content: forumText(data.fullContent) || thread.preview, depth: 0,
      }];
      for (const c of data.comments || []) {
        appendComment(posts, c, 1, now);
        for (const r of c.replies || []) appendComment(posts, r, 2, now);
      }
      updatePosts(thread, posts);
    } catch (e: any) {
      if (current() && threads.value.includes(thread)) lastError.value = e.message || '生成失败';
    } finally {
      if (current()) generating.value = false;
    }
  }

  function addReply(thread: ForumThread, text: string) {
    if (!text.trim() || !thread.posts?.length) return false;
    const now = Date.now();
    return updatePosts(thread, [
      ...thread.posts,
      { id: now, floor: thread.posts.length + 1, author: '我', time: forumTime(now), content: text.trim(), depth: 1 },
    ]);
  }

  async function generateReplies(thread: ForumThread) {
    if (!ready.value || chatId !== currentChat() || !threads.value.includes(thread)) return;
    const cfg = getActiveCfg(settings);
    if (!cfg.url || !cfg.apiKey || !thread.posts?.length) return;
    const current = startRequest('replies');
    replying.value = true;
    lastError.value = '';
    try {
      const context = thread.posts
        .map(p => `[#${p.floor} ${p.author}${p.depth ? '(回复)' : '(楼主)'}]: ${p.content.slice(0, 300)}`)
        .join('\n');
      const wb = await getWorldbookContent();
      if (!current() || !threads.value.includes(thread)) return;
      const raw = await aiGenerate(
        cfg,
        buildRepliesPrompt(thread.section as ForumSectionKey, thread, context, wb, settings.forumStylePrompt),
        REPLY_LIST_SCHEMA, current,
      );
      if (!current() || !threads.value.includes(thread) || !thread.posts?.length) return;
      const data = extractJSON(raw);
      const posts = [...thread.posts];
      const now = Date.now();
      for (const r of Array.isArray(data) ? data : data.replies || []) appendComment(posts, r, 1, now);
      if (posts.length > thread.posts.length) updatePosts(thread, posts);
    } catch (e: any) {
      if (current() && threads.value.includes(thread)) lastError.value = e.message || '加载回复失败';
    } finally {
      if (current()) replying.value = false;
    }
  }

  // ---- 排行榜刷新 ----
  function refreshRankings() {
    rankRefreshing.value = true;
    try {
      playerRank.value = personalStanding(read契约者());
    } finally {
      rankRefreshing.value = false;
    }
  }

  // ---- 玩家发帖 ----
  function createThread(sectionKey: string, title: string, content: string) {
    if (!title.trim() || !content.trim()) return;
    const now = nextThreadId();
    const time = forumTime(now);
    const thread: ForumThread = {
      id: now, section: sectionKey, title: title.trim(), preview: content.trim().slice(0, 80),
      author: '我', replies: 0, time, hotComment: '', hotAuthor: '', hotLikes: 0,
      posts: [{ id: now + 1, floor: 1, author: '我', time, content: content.trim(), depth: 0 }],
    };
    return commit({ threads: [thread, ...threads.value] }) ? threads.value[0] : undefined;
  }

  return {
    settings,
    activeSection,
    threads,
    rankIndex,
    playerRank,
    rankRefreshing,
    refreshing,
    generating,
    replying,
    lastError,
    testing,
    testResult,
    models,
    loadingModels,
    allWorldbookNames,
    worldbookLoaded,
    influenceEvents,
    influenceAnalyzing,
    influenceError,
    requirePlayerPosts: computed({ get: () => requirePlayerPosts.value, set: setRequirePlayerPosts }),
    setRequirePlayerPosts,
    setForumStyle,
    storageError,
    ready,
    disposeForum,
    removeInfluence,
    addReply,
    init,
    loadWorldbookList,
    fetchModels,
    testConnection,
    refreshSection,
    refreshRankings,
    generateThreadDetail,
    generateReplies,
    getWorldbookContent,
    getCardWorldbookEntries,
    extractInfluence,
    clearInfluence,
    createThread,
    readRecentChat,
  };
});

// ================================================================
// 职业规划 Store
// ================================================================

const CP_SK = 'wxhl003_career_plans';

function loadCareerPlans(): CareerPlan[] {
  try {
    const r = localStorage.getItem(CP_SK);
    if (r) return JSON.parse(r);
  } catch (_) {}
  return [];
}

function saveCareerPlans(plans: CareerPlan[]) {
  try {
    localStorage.setItem(CP_SK, JSON.stringify(plans));
  } catch (_) {}
}

const RD_SK = 'wxhl003_career_roadmaps';

function loadRoadmaps(): CareerRoadmap[] {
  try {
    const r = localStorage.getItem(RD_SK);
    if (r) return JSON.parse(r);
  } catch (_) {}
  return [];
}

function saveRoadmaps(roadmaps: CareerRoadmap[]) {
  try {
    localStorage.setItem(RD_SK, JSON.stringify(roadmaps));
  } catch (_) {}
}

// ============ JSON Schema: 第一轮 ============
const CAREER_V1_SCHEMA = {
  name: 'career_plan_v1',
  value: {
    type: 'object',
    properties: {
      name: { type: 'string' },
      rarity: { type: 'string' },
      coreConcept: { type: 'string' },
      mainJob: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          rarity: { type: 'string' },
          acquisition: { type: 'string' },
          classTree: { type: 'string' },
          attributeTendency: { type: 'string' },
        },
        required: ['name', 'rarity', 'acquisition', 'classTree', 'attributeTendency'],
      },
      subJob: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          rarity: { type: 'string' },
          world: { type: 'string' },
          acquisition: { type: 'string' },
          classTree: { type: 'string' },
          attributeTendency: { type: 'string' },
        },
        required: ['name', 'rarity', 'world', 'acquisition', 'classTree', 'attributeTendency'],
      },
      affinity: {
        type: 'object',
        properties: {
          result: { type: 'string' },
          reasons: { type: 'string' },
        },
        required: ['result', 'reasons'],
      },
      evolution: {
        type: 'object',
        properties: {
          firstClass: { type: 'string' },
          secondClass: { type: 'string' },
          thirdClass: { type: 'string' },
        },
        required: ['firstClass', 'secondClass', 'thirdClass'],
      },
    },
    required: ['name', 'rarity', 'coreConcept', 'mainJob', 'subJob', 'affinity', 'evolution'],
  },
};

// ============ JSON Schema: 第二轮 ============
const CAREER_V2_SCHEMA = {
  name: 'career_plan_v2',
  value: {
    type: 'object',
    properties: {
      mainSkillTree: { type: 'string' },
      subSkillTree: { type: 'string' },
      mainPassives: { type: 'string' },
      subPassives: { type: 'string' },
      combinedAttributes: { type: 'string' },
      equipmentFit: { type: 'string' },
      stepGuide: { type: 'array', items: { type: 'string' } },
      risks: { type: 'string' },
    },
    required: [
      'mainSkillTree',
      'subSkillTree',
      'mainPassives',
      'subPassives',
      'combinedAttributes',
      'equipmentFit',
      'stepGuide',
      'risks',
    ],
  },
};

// ============ 生成 Prompt 构建 ============
function buildCareerV1Prompt(keywords: string, worldbookText: string): string {
  const worldCtx = worldbookText ? '\n【世界观参考】\n' + worldbookText : '';
  return `你是无限回廊的职业规划AI。请根据以下规则，为契约者设计一个融合职业方案。

【职业系统规则】
${CAREER_SYSTEM_RULES}

${worldCtx}

【世界观模块摘要】
${CORE_WORLD}

【契约者的想法】
${keywords}

【任务要求】
请根据契约者输入的关键词或混乱想法，理解其意图并梳理出清晰的方向，然后设计一个融合职业方案。方案必须包含以下所有字段：

1. **name**: 融合职业名称（如"写轮眼刺客"、"恶魔猎手·炎拳"、"风遁剑圣"等），要体现主副职业融合的特色
2. **rarity**: 主职业稀有度（白色/蓝色/金色/紫色/银色），并提供稀有度判定理由
3. **coreConcept**: 一句话核心定位，概括这个融合职业的战斗风格和核心特色
4. **mainJob**: 回廊原生主职业
   - name: 职业名称
   - rarity: 稀有度
   - acquisition: 获取方式和大致花费UP
   - classTree: 完整转职路线（从基础到三转的每个分支名称和核心能力）
   - attributeTendency: 属性倾向（如"主STR副CON"）
5. **subJob**: 副本副职业
   - name: 职业名称
   - rarity: 稀有度，并给出稀有度判定依据
   - world: 来自哪个副本世界（具体作品名）
   - acquisition: 在该世界中如何获取（具体步骤和条件）
   - classTree: 转职路线（最高到二转）
   - attributeTendency: 属性倾向
6. **affinity**: 相性分析
   - result: 判定结果（必须是"高相性"）
   - reasons: 详细判定理由（属性重叠度、战斗方式契合度、主题逻辑）
7. **evolution**: 进化路线图
   - firstClass: 一转的名称、达成条件、核心变化
   - secondClass: 二转的名称、达成条件、核心变化
   - thirdClass: 三转的名称、达成条件、核心变化（副职业二转后停止进化）`;
}

function buildCareerV2Prompt(plan: CareerPlan, worldbookText: string): string {
  const worldCtx = worldbookText ? '\n【世界观参考】\n' + worldbookText : '';
  return `你是无限回廊的职业规划AI。你已经为契约者设计了一个融合职业方案的框架，现在需要补充方案的具体细节。

【职业系统规则】
${CAREER_SYSTEM_RULES}

${worldCtx}

【已确认的职业方案框架】
- 融合职业名称: ${plan.name}
- 稀有度: ${plan.rarity}
- 核心定位: ${plan.coreConcept}
- 主职业: ${plan.mainJob.name}（${plan.mainJob.rarity}）— 属性倾向: ${plan.mainJob.attributeTendency}
- 主职业转职: ${plan.mainJob.classTree}
- 副职业: ${plan.subJob.name}（${plan.subJob.rarity}）— 来自《${plan.subJob.world}》— 属性倾向: ${plan.subJob.attributeTendency}
- 副职业转职: ${plan.subJob.classTree}
- 相性: ${plan.affinity.result} — ${plan.affinity.reasons}
- 一转: ${plan.evolution.firstClass}
- 二转: ${plan.evolution.secondClass}
- 三转: ${plan.evolution.thirdClass}

【任务要求】
请在以上框架的基础上，生成以下具体细节（每个字段都要详细填充）：

1. **mainSkillTree**: 主职业技能树。从Lv.1到Lv.9，奇数级各解锁什么技能，技能名称+简要效果。稀有度越高技能越丰富。
2. **subSkillTree**: 副职业保留的3个核心技能。技能名称+效果，说明为何选中这3个作为核心。随副职业转职，这3个技能如何升级进化。
3. **mainPassives**: 主职业偶数级（Lv.2/4/6/8/10）获得的被动特性，每个特性的名称和效果。
4. **subPassives**: 副职业偶数级获得的被动特性。
5. **combinedAttributes**: 融合后属性加成合计值。主职业完整+副职业减半（向下取整）。按Lv.1~3/4~6/7~9/10四个阶段展示主副属性数值变化。
6. **equipmentFit**: 装备适性建议。适合哪些类型的装备，可能触发隐藏词条的装备类型。
7. **stepGuide**: 分步获取指南。从零开始的完整步骤，每一步具体要做什么：
   - Step 1: 在回廊做什么准备
   - Step 2: 获取主职业书
   - Step 3: 进入副本世界获取副本职业
   - Step 4: 进行融合
   - 后续步骤: 练级转职的方向建议
8. **risks**: 风险提示。必须包含：融合终身仅一次不可逆、PEXP升级阈值翻倍、转职考核难度翻倍，以及该具体方案的特殊风险。`;
}

// ================================================================
// 修改方案 Prompt
// ================================================================
function buildModifyPlanPrompt(plan: CareerPlan, feedback: string, worldbookText: string): string {
  const worldCtx = worldbookText ? '\n【世界观参考】\n' + worldbookText : '';
  return `你是无限回廊的职业规划AI。契约者对已生成的融合职业方案提出了修改意见，请根据意见重新生成方案框架。

【职业系统规则】
${CAREER_SYSTEM_RULES}

${worldCtx}

【当前方案框架】
- 融合职业名称: ${plan.name}
- 稀有度: ${plan.rarity}
- 核心定位: ${plan.coreConcept}
- 主职业: ${plan.mainJob.name}（${plan.mainJob.rarity}）— ${plan.mainJob.attributeTendency}
- 副职业: ${plan.subJob.name}（${plan.subJob.rarity}）— 来自《${plan.subJob.world}》
- 主职业转职: ${plan.mainJob.classTree}
- 副职业转职: ${plan.subJob.classTree}
- 相性: ${plan.affinity.result} — ${plan.affinity.reasons}
- 一转: ${plan.evolution.firstClass}
- 二转: ${plan.evolution.secondClass}
- 三转: ${plan.evolution.thirdClass}

【修改意见】
${feedback}

【任务要求】
根据修改意见，重新设计方案框架。保留修改意见认可的部分，只改动需要调整的地方。必须返回完整的方案框架JSON（所有字段）。`;
}

function buildModifyRoadmapPrompt(roadmap: CareerRoadmap, feedback: string, worldbookText: string): string {
  const worldCtx = worldbookText ? '\n【世界观参考】\n' + worldbookText : '';
  return `你是无限回廊的职业规划AI。契约者对已生成的生涯规划提出了修改意见，请根据意见重新生成规划框架。

【职业系统规则】
${CAREER_SYSTEM_RULES}

${worldCtx}

【当前规划框架】
- 路线标题: ${roadmap.title}
- 当前状况: ${roadmap.currentState}
- 推荐方向: ${roadmap.recommendedDirection}
- 目标世界: ${roadmap.targetWorlds.join('、')}
- 融合建议: ${roadmap.fusionAdvice}
- 转职路线: ${roadmap.evolutionPath}

【修改意见】
${feedback}

【任务要求】
根据修改意见，重新生成生涯规划框架。保留修改意见认可的部分，只改动需要调整的地方。必须返回完整的规划框架JSON（所有字段）。`;
}

// ================================================================
// 生涯规划 JSON Schemas & Prompts
// ================================================================
const ROADMAP_V1_SCHEMA = {
  name: 'career_roadmap_v1',
  value: {
    type: 'object',
    properties: {
      title: { type: 'string' },
      currentState: { type: 'string' },
      recommendedDirection: { type: 'string' },
      targetWorlds: { type: 'array', items: { type: 'string' } },
      fusionAdvice: { type: 'string' },
      evolutionPath: { type: 'string' },
    },
    required: ['title', 'currentState', 'recommendedDirection', 'targetWorlds', 'fusionAdvice', 'evolutionPath'],
  },
};

const ROADMAP_V2_SCHEMA = {
  name: 'career_roadmap_v2',
  value: {
    type: 'object',
    properties: {
      stepPlan: { type: 'array', items: { type: 'string' } },
      skillAdvice: { type: 'string' },
      equipmentAdvice: { type: 'string' },
      risks: { type: 'string' },
    },
    required: ['stepPlan', 'skillAdvice', 'equipmentAdvice', 'risks'],
  },
};

function buildRoadmapV1Prompt(keywords: string, playerCareer: string, worldbookText: string): string {
  const worldCtx = worldbookText ? '\n【世界观参考】\n' + worldbookText : '';
  return `你是无限回廊的职业规划AI。契约者希望基于自己当前的职业状况，制定一份职业生涯规划。

【职业系统规则】
${CAREER_SYSTEM_RULES}

${worldCtx}

【契约者当前职业状况】
${playerCareer || '（未检测到当前职业数据）'}

【契约者期望的发展方向】
${keywords}

【任务要求】
根据契约者当前职业状况和期望方向，生成职业生涯规划框架：

1. title: 路线标题，如"剑士→暗杀特化发展路线"
2. currentState: 分析当前职业的优势和不足
3. recommendedDirection: 推荐发展方向（具体说明理由）
4. targetWorlds: 建议进入的副本世界列表（至少2-3个），并简要说明每个世界的目标
5. fusionAdvice: 是否建议进行职业融合，如果建议则推荐具体的目标融合职业
6. evolutionPath: 推荐的转职路线（考虑主副职业的转职路径）`;
}

function buildRoadmapV2Prompt(roadmap: CareerRoadmap, worldbookText: string): string {
  const worldCtx = worldbookText ? '\n【世界观参考】\n' + worldbookText : '';
  return `你是无限回廊的职业规划AI。你已为契约者制定了职业生涯规划框架，现在需要补充具体执行细节。

【职业系统规则】
${CAREER_SYSTEM_RULES}

${worldCtx}

【已确认的规划框架】
- 路线标题: ${roadmap.title}
- 当前状况: ${roadmap.currentState}
- 推荐方向: ${roadmap.recommendedDirection}
- 目标世界: ${roadmap.targetWorlds.join('、')}
- 融合建议: ${roadmap.fusionAdvice}
- 转职路线: ${roadmap.evolutionPath}

【任务要求】
请在以上框架的基础上，生成以下具体细节：

1. stepPlan: 分步执行计划（每一步具体要做什么，从当前状态到达成目标）
2. skillAdvice: 技能构筑建议。生成3-5个具有联动效果的示例技能组合，每个技能说明其构筑定位和与其他技能的联动方式。格式示例：
\`\`\`
核心技能【暗影突刺】：瞬移至目标背后造成暴击 → 触发被动【暗杀者本能】：背刺后3秒内下次攻击必暴击 → 衔接【连环刺】：连续3次攻击每次递增20%伤害 → 收尾【消失】：击杀后进入潜行重置循环
\`\`\`
3. equipmentAdvice: 装备构筑建议。按部位给出关键词方向的装备建议，并说明组合成的构筑效果。格式示例：
\`\`\`
躯体 — 【潜行】【轻装】
头部 — 【夜视】【感知】
...
组合效果：潜行入场→背刺暴击→击杀刷新→消失→重复
\`\`\`
4. risks: 风险提示和执行注意事项`;
}

// ================================================================
// 读取玩家职业数据
// ================================================================
function readPlayerCareer(): string {
  try {
    let vars: any = {};
    try {
      const mid = typeof getCurrentMessageId === 'function' ? getCurrentMessageId() : -1;
      if (mid && mid !== -1) vars = getVariables?.({ type: 'message', message_id: mid }) ?? {};
    } catch (_) {}
    if (!vars?.stat_data?.契约者) {
      try {
        vars = getVariables?.({ type: 'message', message_id: -1 }) ?? {};
      } catch (_) {}
    }
    if (!vars?.stat_data?.契约者) {
      try {
        vars = getVariables?.({ type: 'chat' }) ?? {};
      } catch (_) {}
    }
    const character = vars?.stat_data?.契约者;
    if (!character) return '（未找到角色数据）';

    const career = character?.职业;
    if (!career) return '（角色当前未持有职业）';

    // 提取关键职业字段
    const parts: string[] = [];
    if (career.名称) parts.push('职业名称: ' + career.名称);
    if (career.稀有度) parts.push('稀有度: ' + career.稀有度);
    if (career.转职阶段) parts.push('转职阶段: ' + career.转职阶段);
    if (career.职业等级) parts.push('职业等级: Lv.' + career.职业等级);
    if (career.主属性加成) parts.push('主属性加成: ' + JSON.stringify(career.主属性加成));
    if (career.副属性加成) parts.push('副属性加成: ' + JSON.stringify(career.副属性加成));
    if (career.职业技能 && Object.keys(career.职业技能).length > 0)
      parts.push('职业技能: ' + JSON.stringify(career.职业技能));
    if (career.职业特性 && Object.keys(career.职业特性).length > 0)
      parts.push('职业特性: ' + JSON.stringify(career.职业特性));
    if (career.传承技能 && Object.keys(career.传承技能).length > 0)
      parts.push('传承技能: ' + JSON.stringify(career.传承技能));
    if (career.转职树) parts.push('转职树: ' + JSON.stringify(career.转职树));

    // 同时也读取角色基础信息
    if (character?.头部) {
      const h = character.头部;
      if (h.姓名) parts.push('契约者: ' + h.姓名);
      if (h.等级) parts.push('等级: Lv.' + h.等级);
      if (h.阶位) parts.push('阶位: ' + h.阶位);
      if (h.所属势力) parts.push('势力: ' + h.所属势力);
    }

    return parts.join('\n');
  } catch (_) {
    return '（读取职业数据时出错）';
  }
}

// ================================================================
// PINIA STORE: useCareerStore
// ================================================================
export const useCareerStore = defineStore('career', () => {
  const plans = ref<CareerPlan[]>(loadCareerPlans());
  const roadmaps = ref<CareerRoadmap[]>(loadRoadmaps());
  const activePlanType = ref<PlanType>('fusion');
  const generatingV1 = ref(false);
  const generatingV2 = ref(false);
  const lastError = ref('');

  // 自动同步 localStorage
  watchEffect(() => saveCareerPlans(plans.value));
  watchEffect(() => saveRoadmaps(roadmaps.value));

  function getForumStore() {
    return useForumStore();
  }

  // ============ 融合方案 ============

  async function createPlan(keywords: string) {
    const forumStore = getForumStore();
    const cfg = getActiveCfg(forumStore.settings);
    if (!cfg.url || !cfg.apiKey) {
      lastError.value = '请先在终端设置中配置 API';
      return;
    }

    generatingV1.value = true;
    lastError.value = '';
    try {
      const wb = await forumStore.getWorldbookContent();
      const prompt = buildCareerV1Prompt(keywords, wb);
      const raw = await aiGenerate(cfg, prompt, CAREER_V1_SCHEMA);
      const data = extractJSON(raw);

      const now = new Date();
      const ts =
        now.getFullYear() +
        '-' +
        String(now.getMonth() + 1).padStart(2, '0') +
        '-' +
        String(now.getDate()).padStart(2, '0') +
        ' ' +
        String(now.getHours()).padStart(2, '0') +
        ':' +
        String(now.getMinutes()).padStart(2, '0');

      const maxId = plans.value.reduce((m, p) => Math.max(m, p.id), 0);
      const plan: CareerPlan = {
        id: maxId + 1,
        createdAt: ts,
        keywords,
        phase: 'v1',
        name: data.name || '未命名',
        rarity: data.rarity || '白色',
        coreConcept: data.coreConcept || '',
        mainJob: data.mainJob || { name: '', rarity: '', acquisition: '', classTree: '', attributeTendency: '' },
        subJob: data.subJob || {
          name: '',
          rarity: '',
          world: '',
          acquisition: '',
          classTree: '',
          attributeTendency: '',
        },
        affinity: data.affinity || { result: '', reasons: '' },
        evolution: data.evolution || { firstClass: '', secondClass: '', thirdClass: '' },
      };
      plans.value.unshift(plan);
    } catch (e: any) {
      lastError.value = e.message || '生成失败';
    } finally {
      generatingV1.value = false;
    }
  }

  /** 修改 V1 方案（根据反馈重新生成框架） */
  async function modifyPlan(id: number, feedback: string) {
    if (generatingV1.value) return;
    const idx = plans.value.findIndex(p => p.id === id);
    if (idx < 0) return;

    const forumStore = getForumStore();
    const cfg = getActiveCfg(forumStore.settings);
    if (!cfg.url || !cfg.apiKey) {
      lastError.value = '请先在终端设置中配置 API';
      return;
    }

    generatingV1.value = true;
    lastError.value = '';
    try {
      const plan = plans.value[idx];
      const wb = await forumStore.getWorldbookContent();
      const prompt = buildModifyPlanPrompt(plan, feedback, wb);
      const raw = await aiGenerate(cfg, prompt, CAREER_V1_SCHEMA);
      const data = extractJSON(raw);

      // 原地替换 V1 字段
      const latestIdx = plans.value.findIndex(p => p.id === id);
      if (latestIdx < 0) return;
      plans.value[latestIdx] = {
        ...plans.value[latestIdx],
        name: data.name || plans.value[latestIdx].name,
        rarity: data.rarity || plans.value[latestIdx].rarity,
        coreConcept: data.coreConcept || plans.value[latestIdx].coreConcept,
        mainJob: data.mainJob || plans.value[latestIdx].mainJob,
        subJob: data.subJob || plans.value[latestIdx].subJob,
        affinity: data.affinity || plans.value[latestIdx].affinity,
        evolution: data.evolution || plans.value[latestIdx].evolution,
      };
    } catch (e: any) {
      lastError.value = e.message || '修改失败';
    } finally {
      generatingV1.value = false;
    }
  }

  async function confirmPlan(id: number) {
    if (generatingV2.value) return;
    const idx = plans.value.findIndex(p => p.id === id);
    if (idx < 0) return;

    const forumStore = getForumStore();
    const cfg = getActiveCfg(forumStore.settings);
    if (!cfg.url || !cfg.apiKey) {
      lastError.value = '请先在终端设置中配置 API';
      return;
    }

    generatingV2.value = true;
    lastError.value = '';
    try {
      const plan = plans.value[idx];
      const wb = await forumStore.getWorldbookContent();
      const prompt = buildCareerV2Prompt(plan, wb);
      const raw = await aiGenerate(cfg, prompt, CAREER_V2_SCHEMA);
      const data = extractJSON(raw);

      const latestIdx = plans.value.findIndex(p => p.id === id);
      if (latestIdx < 0) return;
      plans.value[latestIdx] = {
        ...plans.value[latestIdx],
        phase: 'complete',
        mainSkillTree: data.mainSkillTree || '',
        subSkillTree: data.subSkillTree || '',
        mainPassives: data.mainPassives || '',
        subPassives: data.subPassives || '',
        combinedAttributes: data.combinedAttributes || '',
        equipmentFit: data.equipmentFit || '',
        stepGuide: Array.isArray(data.stepGuide) ? data.stepGuide : [],
        risks: data.risks || '',
      };
    } catch (e: any) {
      lastError.value = e.message || '生成细节失败';
    } finally {
      generatingV2.value = false;
    }
  }

  function deletePlan(id: number) {
    plans.value = plans.value.filter(p => p.id !== id);
  }

  // ============ 生涯规划 ============

  async function createRoadmap(keywords: string) {
    const forumStore = getForumStore();
    const cfg = getActiveCfg(forumStore.settings);
    if (!cfg.url || !cfg.apiKey) {
      lastError.value = '请先在终端设置中配置 API';
      return;
    }

    const career = readPlayerCareer();
    generatingV1.value = true;
    lastError.value = '';
    try {
      const wb = await forumStore.getWorldbookContent();
      const prompt = buildRoadmapV1Prompt(keywords, career, wb);
      const raw = await aiGenerate(cfg, prompt, ROADMAP_V1_SCHEMA);
      const data = extractJSON(raw);

      const now = new Date();
      const ts =
        now.getFullYear() +
        '-' +
        String(now.getMonth() + 1).padStart(2, '0') +
        '-' +
        String(now.getDate()).padStart(2, '0') +
        ' ' +
        String(now.getHours()).padStart(2, '0') +
        ':' +
        String(now.getMinutes()).padStart(2, '0');

      const maxId = roadmaps.value.reduce((m, r) => Math.max(m, r.id), 0);
      const roadmap: CareerRoadmap = {
        id: maxId + 1,
        createdAt: ts,
        keywords,
        phase: 'v1',
        planType: 'roadmap',
        title: data.title || '未命名路线',
        currentState: data.currentState || '',
        recommendedDirection: data.recommendedDirection || '',
        targetWorlds: Array.isArray(data.targetWorlds) ? data.targetWorlds : [],
        fusionAdvice: data.fusionAdvice || '',
        evolutionPath: data.evolutionPath || '',
      };
      roadmaps.value.unshift(roadmap);
    } catch (e: any) {
      lastError.value = e.message || '生成失败';
    } finally {
      generatingV1.value = false;
    }
  }

  async function confirmRoadmap(id: number) {
    if (generatingV2.value) return;
    const idx = roadmaps.value.findIndex(r => r.id === id);
    if (idx < 0) return;

    const forumStore = getForumStore();
    const cfg = getActiveCfg(forumStore.settings);
    if (!cfg.url || !cfg.apiKey) {
      lastError.value = '请先在终端设置中配置 API';
      return;
    }

    generatingV2.value = true;
    lastError.value = '';
    try {
      const roadmap = roadmaps.value[idx];
      const wb = await forumStore.getWorldbookContent();
      const prompt = buildRoadmapV2Prompt(roadmap, wb);
      const raw = await aiGenerate(cfg, prompt, ROADMAP_V2_SCHEMA);
      const data = extractJSON(raw);

      const latestIdx = roadmaps.value.findIndex(r => r.id === id);
      if (latestIdx < 0) return;
      roadmaps.value[latestIdx] = {
        ...roadmaps.value[latestIdx],
        phase: 'complete',
        stepPlan: Array.isArray(data.stepPlan) ? data.stepPlan : [],
        skillAdvice: data.skillAdvice || '',
        equipmentAdvice: data.equipmentAdvice || '',
        risks: data.risks || '',
      };
    } catch (e: any) {
      lastError.value = e.message || '生成细节失败';
    } finally {
      generatingV2.value = false;
    }
  }

  async function modifyRoadmap(id: number, feedback: string) {
    if (generatingV1.value) return;
    const idx = roadmaps.value.findIndex(r => r.id === id);
    if (idx < 0) return;

    const forumStore = getForumStore();
    const cfg = getActiveCfg(forumStore.settings);
    if (!cfg.url || !cfg.apiKey) {
      lastError.value = '请先在终端设置中配置 API';
      return;
    }

    generatingV1.value = true;
    lastError.value = '';
    try {
      const roadmap = roadmaps.value[idx];
      const wb = await forumStore.getWorldbookContent();
      const prompt = buildModifyRoadmapPrompt(roadmap, feedback, wb);
      const raw = await aiGenerate(cfg, prompt, ROADMAP_V1_SCHEMA);
      const data = extractJSON(raw);

      const latestIdx = roadmaps.value.findIndex(r => r.id === id);
      if (latestIdx < 0) return;
      roadmaps.value[latestIdx] = {
        ...roadmaps.value[latestIdx],
        title: data.title || roadmaps.value[latestIdx].title,
        currentState: data.currentState || roadmaps.value[latestIdx].currentState,
        recommendedDirection: data.recommendedDirection || roadmaps.value[latestIdx].recommendedDirection,
        targetWorlds: Array.isArray(data.targetWorlds) ? data.targetWorlds : roadmaps.value[latestIdx].targetWorlds,
        fusionAdvice: data.fusionAdvice || roadmaps.value[latestIdx].fusionAdvice,
        evolutionPath: data.evolutionPath || roadmaps.value[latestIdx].evolutionPath,
      };
    } catch (e: any) {
      lastError.value = e.message || '修改失败';
    } finally {
      generatingV1.value = false;
    }
  }

  function deleteRoadmap(id: number) {
    roadmaps.value = roadmaps.value.filter(r => r.id !== id);
  }

  return {
    plans,
    roadmaps,
    activePlanType,
    generatingV1,
    generatingV2,
    lastError,
    createPlan,
    modifyPlan,
    confirmPlan,
    deletePlan,
    createRoadmap,
    modifyRoadmap,
    confirmRoadmap,
    deleteRoadmap,
  };
});

// ================================================================
// 副本攻略
// ================================================================
const DG_SK = 'wxhl003_dungeon_strategies';

function loadDungeons(): DungeonStrategy[] {
  try {
    const r = localStorage.getItem(DG_SK);
    if (r) return JSON.parse(r);
  } catch (_) {}
  return [];
}

function saveDungeons(dungeons: DungeonStrategy[]) {
  try {
    localStorage.setItem(DG_SK, JSON.stringify(dungeons));
  } catch (_) {}
}

const DUNGEON_V1_SCHEMA = {
  name: 'dungeon_strategy_v1',
  value: {
    type: 'object',
    properties: {
      dungeonName: { type: 'string' },
      routeOverview: { type: 'string' },
      questExecution: { type: 'string' },
      achievementPlan: { type: 'string' },
      hiddenQuestStrategy: { type: 'string' },
    },
    required: ['dungeonName', 'routeOverview', 'questExecution', 'achievementPlan', 'hiddenQuestStrategy'],
  },
};

const DUNGEON_V2_SCHEMA = {
  name: 'dungeon_strategy_v2',
  value: {
    type: 'object',
    properties: {
      stepPlan: { type: 'array', items: { type: 'string' } },
      combatAdvice: { type: 'string' },
      resourceAdvice: { type: 'string' },
      risks: { type: 'string' },
    },
    required: ['stepPlan', 'combatAdvice', 'resourceAdvice', 'risks'],
  },
};

function buildModeDesc(mode: DungeonMode): string {
  switch (mode) {
    case 'goal':
      return '以契约者输入的目标为首要目标，围绕它规划整趟副本';
    case 'speedrun':
      return '速通：最快通关主线和支线';
    case 'perfect':
      return '完美通关：完成主线、支线、隐藏任务和全部成就';
    case 'deep':
      return '深度挖掘：挖掘隐藏力量、道具，面对隐藏BOSS，主动介入世界事件';
    case 'fun':
      return '搞耍：乐子人玩法，怎么有趣怎么来';
  }
}

function buildDungeonV1Prompt(
  faction: Faction,
  mode: DungeonMode,
  playerGoal: string,
  statData: string,
  worldbookText: string,
): string {
  const worldCtx = worldbookText ? '\n【世界观参考】\n' + worldbookText : '';
  const goalCtx = mode === 'goal' ? `\n【契约者的目标】\n${playerGoal}\n` : '';
  return `你是无限回廊的副本攻略AI。请为契约者生成一份针对当前副本的完整攻略路线。

${worldCtx}

【副本与玩家数据】
${statData || '（未读取到数据）'}
${goalCtx}
【阵营偏向】
${faction}

【攻略模式】
${buildModeDesc(mode)}

【任务要求】
通读副本数据（含主线任务、支线任务、成就、隐藏任务线索）和玩家状态（职业、等级、技能、装备、属性），生成一份攻略框架：

1. dungeonName: 副本名称
2. routeOverview: 路线总览。一句话概括这条路线怎么走，能达成哪些目标
3. questExecution: 主线与支线任务执行计划。按照副本里的实际任务安排先后顺序，标注关键点
4. achievementPlan: 成就达成方案。副本里的成就逐个说明达成条件和方法
5. hiddenQuestStrategy: 隐藏任务攻略。副本开局会给一条隐藏任务的线索，结合这条线索推测隐藏任务的触发方式并给出执行方案`;
}

function buildDungeonV2Prompt(dungeon: DungeonStrategy, statData: string, worldbookText: string): string {
  const worldCtx = worldbookText ? '\n【世界观参考】\n' + worldbookText : '';
  return `你是无限回廊的副本攻略AI。你已为契约者生成了副本攻略框架，现在需要补充具体执行细节。

${worldCtx}

【副本与玩家数据】
${statData || '（未读取到数据）'}

【已确认的攻略框架】
- 副本名称: ${dungeon.dungeonName}
- 阵营偏向: ${dungeon.faction}
- 路线总览: ${dungeon.routeOverview}
- 主线支线执行: ${dungeon.questExecution}
- 成就方案: ${dungeon.achievementPlan}
- 隐藏任务: ${dungeon.hiddenQuestStrategy}

【任务要求】
在框架基础上生成具体执行细节：

1. stepPlan: 分步执行路线。从副本开局到结束，每一步具体做什么，覆盖主线、支线、成就、隐藏任务
2. combatAdvice: 针对玩家当前职业和技能的战斗建议。针对副本中的关键战斗，说明怎么利用现有技能、装备、特性应对
3. resourceAdvice: 资源与道具优先级建议。副本中可能获得或消耗的道具、消耗品，哪些值得保留/使用
4. risks: 风险提示与翻车预案。这条路线容易翻车的环节，以及对应的应对预案`;
}

function readPlayerData(): string {
  try {
    let vars: any = {};
    try {
      const mid = typeof getCurrentMessageId === 'function' ? getCurrentMessageId() : -1;
      if (mid && mid !== -1) vars = getVariables?.({ type: 'message', message_id: mid }) ?? {};
    } catch (_) {}
    if (!vars?.stat_data) {
      try {
        vars = getVariables?.({ type: 'message', message_id: -1 }) ?? {};
      } catch (_) {}
    }
    if (!vars?.stat_data) {
      try {
        vars = getVariables?.({ type: 'chat' }) ?? {};
      } catch (_) {}
    }
    const stat = vars?.stat_data;
    if (!stat) return '（未找到角色数据）';
    return JSON.stringify(stat);
  } catch (_) {
    return '（读取角色数据时出错）';
  }
}

export const useDungeonStore = defineStore('dungeon', () => {
  const dungeons = ref<DungeonStrategy[]>(loadDungeons());
  const generatingV1 = ref(false);
  const generatingV2 = ref(false);
  const lastError = ref('');

  watchEffect(() => saveDungeons(dungeons.value));

  function getForumStore() {
    return useForumStore();
  }

  /** 第一轮生成：攻略框架 */
  async function createDungeon(faction: Faction, mode: DungeonMode, playerGoal: string) {
    const forumStore = getForumStore();
    const cfg = getActiveCfg(forumStore.settings);
    if (!cfg.url || !cfg.apiKey) {
      lastError.value = '请先在终端设置中配置 API';
      return;
    }

    generatingV1.value = true;
    lastError.value = '';
    try {
      const wb = await forumStore.getWorldbookContent();
      const statData = readPlayerData();
      const prompt = buildDungeonV1Prompt(faction, mode, playerGoal, statData, wb);
      const raw = await aiGenerate(cfg, prompt, DUNGEON_V1_SCHEMA);
      const data = extractJSON(raw);

      const now = new Date();
      const ts =
        now.getFullYear() +
        '-' +
        String(now.getMonth() + 1).padStart(2, '0') +
        '-' +
        String(now.getDate()).padStart(2, '0') +
        ' ' +
        String(now.getHours()).padStart(2, '0') +
        ':' +
        String(now.getMinutes()).padStart(2, '0');

      const maxId = dungeons.value.reduce((m, d) => Math.max(m, d.id), 0);
      const dungeon: DungeonStrategy = {
        id: maxId + 1,
        createdAt: ts,
        phase: 'v1',
        faction,
        mode,
        playerGoal,
        dungeonName: data.dungeonName || '未命名副本',
        routeOverview: data.routeOverview || '',
        questExecution: data.questExecution || '',
        achievementPlan: data.achievementPlan || '',
        hiddenQuestStrategy: data.hiddenQuestStrategy || '',
      };
      dungeons.value.unshift(dungeon);
    } catch (e: any) {
      lastError.value = e.message || '生成失败';
    } finally {
      generatingV1.value = false;
    }
  }

  /** 修改 V1（按反馈重新生成） */
  async function modifyDungeon(id: number, feedback: string) {
    if (generatingV1.value) return;
    const idx = dungeons.value.findIndex(d => d.id === id);
    if (idx < 0) return;

    const forumStore = getForumStore();
    const cfg = getActiveCfg(forumStore.settings);
    if (!cfg.url || !cfg.apiKey) {
      lastError.value = '请先在终端设置中配置 API';
      return;
    }

    generatingV1.value = true;
    lastError.value = '';
    try {
      const dungeon = dungeons.value[idx];
      const wb = await forumStore.getWorldbookContent();
      const statData = readPlayerData();
      const prompt = `你是无限回廊的副本攻略AI。契约者对已生成的副本攻略提出了修改意见，请根据意见重新生成攻略框架。

【副本与玩家数据】
${statData}

${wb ? '\n【世界观参考】\n' + wb : ''}

【当前攻略框架】
- 副本名称: ${dungeon.dungeonName}
- 阵营偏向: ${dungeon.faction}
- 路线总览: ${dungeon.routeOverview}
- 主线支线执行: ${dungeon.questExecution}
- 成就方案: ${dungeon.achievementPlan}
- 隐藏任务: ${dungeon.hiddenQuestStrategy}

【修改意见】
${feedback}

【任务要求】
根据修改意见重新生成完整攻略框架（所有字段）。保留修改意见认可的部分，只改动需要调整的地方。`;
      const raw = await aiGenerate(cfg, prompt, DUNGEON_V1_SCHEMA);
      const data = extractJSON(raw);

      const latestIdx = dungeons.value.findIndex(d => d.id === id);
      if (latestIdx < 0) return;
      dungeons.value[latestIdx] = {
        ...dungeons.value[latestIdx],
        dungeonName: data.dungeonName || dungeons.value[latestIdx].dungeonName,
        routeOverview: data.routeOverview || dungeons.value[latestIdx].routeOverview,
        questExecution: data.questExecution || dungeons.value[latestIdx].questExecution,
        achievementPlan: data.achievementPlan || dungeons.value[latestIdx].achievementPlan,
        hiddenQuestStrategy: data.hiddenQuestStrategy || dungeons.value[latestIdx].hiddenQuestStrategy,
      };
    } catch (e: any) {
      lastError.value = e.message || '修改失败';
    } finally {
      generatingV1.value = false;
    }
  }

  /** 重roll：用原条件重新生成 V1 */
  async function rerollDungeon(id: number) {
    if (generatingV1.value) return;
    const idx = dungeons.value.findIndex(d => d.id === id);
    if (idx < 0) return;
    const dungeon = dungeons.value[idx];
    await createDungeon(dungeon.faction, dungeon.mode, dungeon.playerGoal);
  }

  /** 第二轮生成：细节 */
  async function confirmDungeon(id: number) {
    if (generatingV2.value) return;
    const idx = dungeons.value.findIndex(d => d.id === id);
    if (idx < 0) return;

    const forumStore = getForumStore();
    const cfg = getActiveCfg(forumStore.settings);
    if (!cfg.url || !cfg.apiKey) {
      lastError.value = '请先在终端设置中配置 API';
      return;
    }

    generatingV2.value = true;
    lastError.value = '';
    try {
      const dungeon = dungeons.value[idx];
      const wb = await forumStore.getWorldbookContent();
      const statData = readPlayerData();
      const prompt = buildDungeonV2Prompt(dungeon, statData, wb);
      const raw = await aiGenerate(cfg, prompt, DUNGEON_V2_SCHEMA);
      const data = extractJSON(raw);

      const latestIdx = dungeons.value.findIndex(d => d.id === id);
      if (latestIdx < 0) return;
      dungeons.value[latestIdx] = {
        ...dungeons.value[latestIdx],
        phase: 'complete',
        stepPlan: Array.isArray(data.stepPlan) ? data.stepPlan : [],
        combatAdvice: data.combatAdvice || '',
        resourceAdvice: data.resourceAdvice || '',
        risks: data.risks || '',
      };
    } catch (e: any) {
      lastError.value = e.message || '生成细节失败';
    } finally {
      generatingV2.value = false;
    }
  }

  function deleteDungeon(id: number) {
    dungeons.value = dungeons.value.filter(d => d.id !== id);
  }

  return {
    dungeons,
    generatingV1,
    generatingV2,
    lastError,
    createDungeon,
    modifyDungeon,
    rerollDungeon,
    confirmDungeon,
    deleteDungeon,
  };
});

// ================================================================
// PvP 竞技场 · 创意工坊
// ================================================================

export const useWorkshopStore = defineStore('workshop', () => {
  const contracts = ref<WorkshopCard[]>([]);
  const loadingContracts = ref(false);
  const worldbookError = ref('');
  const mySave = ref<PvPSave | null>(null);
  const extracting = ref(false);
  const aiIntroEnabled = ref(true);
  const introGenerating = ref(false);

  /** 读世界书「契约者角色库」→ 解析为卡片列表（按阶位分组、组内等级降序） */
  async function loadContracts() {
    loadingContracts.value = true;
    worldbookError.value = '';
    try {
      // 注意：条目 enabled 字段不影响读取——契约者库条目按设计均为 enabled:false（不进 AI 上下文），但 getWorldbook 会返回全部条目
      const entries = await getWorldbook(WORKSHOP_WORLDBOOK_NAME);
      const cards: WorkshopCard[] = [];
      let bad = 0;
      for (const e of entries) {
        try {
          const save = PvPSaveSchema.parse(JSON.parse(e.content));
          const h = save.契约者.头部;
          const 职 = save.契约者.职业;
          cards.push({
            name: h.姓名 || e.name || '未知契约者',
            阶位: h.阶位 || '一阶',
            等级: h.等级 || 1,
            军衔: h.军衔 || '列兵',
            职业: 职.名称 || '无',
            简介: save.简介 || '',
            上传者: save.上传者 || '',
            外貌: save.外貌 || '',
            save,
          });
        } catch (_) {
          bad++;
        }
      }
      if (bad > 0) toastr.warning(`契约者角色库有 ${bad} 条条目损坏，已跳过`);
      contracts.value = cards.sort((a, b) => {
        const t = tierOf(a.阶位) - tierOf(b.阶位);
        return t !== 0 ? t : b.等级 - a.等级;
      });
    } catch (e: any) {
      // 读取失败：保留空库并透出真实错误（世界书不存在 / API / 权限等），避免误判为「契约者角色库为空」
      contracts.value = [];
      worldbookError.value = e?.message || '读取世界书失败';
    } finally {
      loadingContracts.value = false;
    }
  }

  /** 读取当前玩家契约者 → 摘六字段为我的构筑 */
  async function extractMySave(): Promise<boolean> {
    extracting.value = true;
    try {
      let vars: any = {};
      try {
        const mid = typeof getCurrentMessageId === 'function' ? getCurrentMessageId() : -1;
        if (mid && mid !== -1) vars = getVariables?.({ type: 'message', message_id: mid }) ?? {};
      } catch (_) {}
      if (!vars?.stat_data?.契约者) {
        try {
          vars = getVariables?.({ type: 'message', message_id: -1 }) ?? {};
        } catch (_) {}
      }
      if (!vars?.stat_data?.契约者) {
        try {
          vars = getVariables?.({ type: 'chat' }) ?? {};
        } catch (_) {}
      }
      const character = vars?.stat_data?.契约者;
      if (!character) {
        toastr.warning('未检测到玩家契约者数据');
        return false;
      }
      // extractContractSave 返回顶层六字段 {头部,...}，需包进 {契约者:{...}} 才能被 PvPSaveSchema 解析
      const save = PvPSaveSchema.parse({ 契约者: extractContractSave(character) });
      mySave.value = save;
      return true;
    } catch (e: any) {
      toastr.error('提取构筑失败: ' + (e?.message || e));
      return false;
    } finally {
      extracting.value = false;
    }
  }

  /** AI 生成一句话简介写入 mySave.简介 */
  async function generateIntro() {
    const save = mySave.value;
    if (!save) return;
    const forumStore = useForumStore();
    const cfg = getActiveCfg(forumStore.settings);
    if (!cfg.url || !cfg.apiKey) {
      toastr.warning('请先在终端设置中配置 API');
      return;
    }
    introGenerating.value = true;
    try {
      const raw = await aiGenerate(cfg, buildIntroPrompt(save));
      save.简介 = (typeof raw === 'string' ? raw : (raw as any).content || '').trim().slice(0, 60);
    } catch (e: any) {
      toastr.error('生成简介失败: ' + (e?.message || e));
    } finally {
      introGenerating.value = false;
    }
  }

  /** 校验后下载存档为 .json 文件 */
  function downloadMySave() {
    if (!mySave.value) return;
    try {
      const validated = PvPSaveSchema.parse(mySave.value);
      const blob = new Blob([JSON.stringify(validated, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = (validated.契约者.头部.姓名 || '契约者') + '_构筑存档.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toastr.success('构筑存档已下载');
    } catch (e: any) {
      toastr.error('存档校验失败: ' + (e?.message || e));
    }
  }

  // ---- 作者收录 ----
  const authorDraft = ref('');
  const previewSave = ref<PvPSave | null>(null);
  const authorError = ref('');

  function previewPaste(text: string) {
    authorDraft.value = text;
    authorError.value = '';
    previewSave.value = null;
    try {
      previewSave.value = PvPSaveSchema.parse(JSON.parse(text));
    } catch (e: any) {
      authorError.value = '存档 JSON 解析失败: ' + (e?.message || e);
    }
  }

  async function writeToWorldbook(): Promise<boolean> {
    if (!previewSave.value) {
      authorError.value = '请先校验存档';
      return false;
    }
    try {
      const save = previewSave.value;
      const name = save.契约者.头部.姓名 || '未命名契约者';
      await createWorldbookEntries(WORKSHOP_WORLDBOOK_NAME, [
        {
          name,
          enabled: false,
          content: JSON.stringify(save),
        },
      ]);
      toastr.success('已收录契约者「' + name + '」');
      previewSave.value = null;
      authorDraft.value = '';
      await loadContracts();
      return true;
    } catch (e: any) {
      authorError.value = '写入世界书失败: ' + (e?.message || e);
      return false;
    }
  }

  async function removeContract(name: string) {
    try {
      await deleteWorldbookEntries(WORKSHOP_WORLDBOOK_NAME, entry => entry.name === name);
      toastr.success('已移除契约者「' + name + '」');
      await loadContracts();
    } catch (e: any) {
      toastr.error('移除失败: ' + (e?.message || e));
    }
  }

  // ---- 发起对战 ----
  async function startBattle(card: WorkshopCard): Promise<boolean> {
    try {
      await waitGlobalInitialized('Mvu');
      const enemy = {
        外貌: card.外貌 || generateDefaultAppearance(card.save.契约者.装备),
        头部: card.save.契约者.头部,
        属性: card.save.契约者.属性,
        衍生属性: card.save.契约者.衍生属性,
        职业: card.save.契约者.职业,
        通用技能: card.save.契约者.通用技能,
        装备: card.save.契约者.装备,
      };
      // 用当前楼层（与 extractMySave/readPlayerData 探测模式一致）。全局脚本 iframe 无楼层上下文，
      // getCurrentMessageId() 调用会抛错 → try/catch 吞掉后回退 -1（最新楼层）
      let message_id: number | 'latest' = -1;
      try {
        const mid = typeof getCurrentMessageId === 'function' ? getCurrentMessageId() : -1;
        if (mid && mid !== -1) message_id = mid;
      } catch (_) {}
      const mvu = Mvu.getMvuData({ type: 'message', message_id });
      // 数组路径：每个元素都是字面量 key，名字含「.」（如 J.K.罗琳）不会被 lodash 当作层级分隔，且只写这一条路径（不清空不覆盖）
      _.set(mvu, ['stat_data', '契约者', '当前敌人', card.name], enemy);
      await Mvu.replaceMvuData(mvu, { type: 'message', message_id });
      // 以玩家身份发送挑战消息（player 视角引导 AI 抽取副本作为模拟战场）
      await createChatMessages([{ role: 'user', message: buildBattleIntroMessage(card) }]);
      toastr.success('对战开始！对手已写入');
      return true;
    } catch (e: any) {
      toastr.error('发起对战失败: ' + (e?.message || e));
      return false;
    }
  }

  return {
    contracts,
    loadingContracts,
    worldbookError,
    mySave,
    extracting,
    aiIntroEnabled,
    introGenerating,
    loadContracts,
    extractMySave,
    generateIntro,
    downloadMySave,
    authorDraft,
    previewSave,
    authorError,
    previewPaste,
    writeToWorldbook,
    removeContract,
    startBattle,
  };
});

// ================================================================
// 副本生成
// ================================================================
const DGEN_SK = 'wxhl003_rolled_dungeons';

/** 单个副本角色的生成槽位 */
export interface EnemySlot {
  /** AI 原始产物。面板专用的「威胁」也在里面 —— 按用户规则, 威胁不进变量 */
  数据: GeneratedEnemy;
  /** 写入后回读前端代算值拼出的 <enemy> 面板; 尚未写入时为空串 */
  面板: string;
  /** 是否已写进存档 */
  已写入: boolean;
}

function 当前聊天id(): string {
  try {
    if (typeof SillyTavern !== 'undefined') return SillyTavern.getCurrentChatId() || '';
  } catch (_) {}
  return '';
}

/** 一次「掷骰 + 生成」的完整产物 */
export interface RolledDungeon {
  id: number;
  createdAt: string;
  /** 全部骰值与映射, 含奖励骰 */
  buildRecords: RollRecord[];
  rewardRecords: RollRecord[];
  build: BuildRoll;
  rewards: RewardSet;
  /** AI 产出, 通过 zod 校验后才写入 */
  result?: DungeonGenResult;
  panelText?: string;
  enterPrompt?: string;
  /** 已写入存档的痕迹 */
  written?: { at: string; messageId: number | 'latest' };
  /** 敌人生成的产物, 每个副本条目独立; 未生成时为 undefined */
  enemies?: EnemySlot[];
  /** 敌人生成的 AI 原文 —— 供「复制生成原文」排查用, 不写变量 */
  enemiesRaw?: string;
  /** 自选模式: 契约者指定的世界观名; 随机掷骰条目为 undefined */
  customWorld?: string;
  /** 自选模式: 队友来源世界观（IP 角色队友从该世界观取） */
  mateWorld?: string;
  /** 自选模式: 队友具体人物（指定后其他契约者必须恰好是他们） */
  mateNames?: string;
  /** 每轮单独选: 是否额外匹配 1 名同人契约者（11.1 起面板常显, 无 CR 门控） */
  同人开关?: boolean;
  /** 那名同人契约者的性别 */
  同人性别?: '男' | '女' | '不限';
  /** 每轮单独选: 是否读取并注入 EJS 动态事件。**默认开** */
  事件开关?: boolean;
  /** 掷骰那一刻的阵营偏向快照（生成改用面板当前值, 见 generate() 的注释） */
  阵营偏向?: Alignment;
  /** 战前已兑换的通用货币总数（填入输入框的文本要交代它们） */
  兑换数量?: number;
  /** 本次渲染出的生效事件名（由 generate 写入, 供界面展示） */
  触发的动态事件?: string[];
  /**
   * 掷骰那一刻的「是否晋升试炼」快照（等级已满当前位阶上限）, 供掷骰明细里显示提示。
   *
   * 判定**只有 `readPlayerBrief` 一份来源**, 这里只取它的结果、不另算一遍 —— 面板若自己再抄一份
   * 阶位上限表和一个谓词, 改了那边忘了这边, 提示就会对奖励说谎。
   *
   * 与 `generate()` 的关系: 这是**掷骰时**的值, 而 `generate()` 用的是**生成时**重新读到的值。
   * 两者不会打架 —— 升级只发生在结算流程里, 那之后玩家会重新掷骰, 掷骰与生成之间没有升级路径。
   */
  晋升试炼?: boolean;
  /** 14.0 调度途径元数据（随机/三选一/旧本/自由文本/自选） */
  途径信息?: RouteMetaInfo;
  /** 同场指定互动对象（名称 + 互动关系倾向，供途径三/四与自选使用） */
  同场目标?: SameSessionTarget;
  /** 自选模式：掷骰时的自选覆盖快照（供 reroll 保留条件） */
  customOverrides?: BuildOverrides;
  /** 途径三/四：掷骰时选择的契约者人数档位（供 reroll 保留） */
  contractorCountPick?: string;
  /** 生成阶段解析出的同场对象快照（供 writeToSave 写入前复核复用） */
  同场解析快照?: TargetLookupResult;
  /** 最近一次名单/结构校验的告警列表（不阻断） */
  rosterWarnings?: string[];
}

/** 途径二·三选一的一张候选卡片 */
export interface ThreeChoiceSlot {
  编号: number;
  build: BuildRoll;
  buildRecords: RollRecord[];
  世界观名: string;
  副本来源: string;
  背景梗概: string;
  切入时段: string;
}

/** 途径调度界面展示的实时档案摘要 */
export interface RouteArchiveMeta {
  副本周期: number;
  阶位: string;
  军衔: string;
  阶位系数: number;
  旧本费用: number;
  少校及以上: boolean;
  当前UP: number;
  副本经历: PastDungeonRecord[];
}

function loadRolledDungeons(): RolledDungeon[] {
  try {
    const r = localStorage.getItem(DGEN_SK);
    if (r) return JSON.parse(r);
  } catch (_) {}
  return [];
}

function saveRolledDungeons(list: RolledDungeon[]) {
  try {
    localStorage.setItem(DGEN_SK, JSON.stringify(list));
  } catch (_) {}
}

/** 各阶位的等级上限（下标 = `归一位阶` 的返回值 0..3）。五阶不在表内 —— 用户 2026-09-25 拍板 Lv.100 不触发晋升试炼 */
const 晋升阶位上限 = [20, 40, 60, 80] as const;

/** 按 CR 与位阶决定队友匹配池（11.1 副本生成3 §三：CR相同或极度相近 → 同一位阶 → 等级相近；
 *  **仅限同阶位匹配**，CR≥6/≥7 不再跨阶抬榜，CR10 炼狱同样只匹配同档——
 *  高危玩家互相养蛊，不干扰常规玩家。仅限常规副本；EJS 事件点名了成员时以事件为准） */
export function buildMatchPool(cr: number, 阶位: string): string {
  // 归一交给 `dice.ts` 的 `归一位阶`（一阶/1阶/一/1/第一阶/全角…都认）;
  // **失败策略刻意保持 `?? 0`**: 认不出就当一阶, 只影响队友匹配池的档位, 不写任何数值
  const idx = 归一位阶(阶位) ?? 0;
  if (cr <= 4) {
    return `玩家 CR=${cr}（≤4）：请自由生成同阶契约者作为队友，**不要**从排行榜抓人。等级与玩家同阶相近。人数不足时可编同阶路人 NPC 契约者补足。`;
  }
  const board = DUNGEON_MATCH_POOL[Math.min(4, idx)];
  const lines = board.items.map(i => `- [${i.name}]${i.realName} Lv.${i.lv}（${i.team} · ${i.className}）`);
  return `玩家 CR=${cr}，阶位=${阶位}：【仅限同阶位匹配】——从【${board.title}】中挑选队友。CR 再高也不跨阶抬榜（CR10 炼狱同样只匹配同档）。榜单候选（称号/真名/职业/势力均已公开）：
${lines.join('\n')}
要求：被选中的契约者必须使用其真名（真名公开，禁止代号），并给出阵营。人数不足时可编同阶路人 NPC 契约者补足。`;
}

export const useDungeonGenStore = defineStore('dungeonGen', () => {
  const rolledDungeons = ref<RolledDungeon[]>(loadRolledDungeons());

  // ================================================================
  // 副本生成规则偏好（legacy / tagged + 模块开关）
  // v9 口径: 偏好跟聊天走（localStorage, 键含聊天 id）, 不进全局 settings ——
  // 不同角色卡聊天可以有各自的世界观规则; 掷骰时快照进条目（build.规则版本/模块开关）。
  // ================================================================
  const dungeonRuleConfig = ref<DungeonRuleConfig>(normalizeDungeonRuleConfig(undefined));
  /** 当前已加载偏好的聊天 id; 换聊天后下次 refresh 才重读 */
  let 规则偏好已载入聊天: string | null = null;

  function 规则偏好键(聊天id: string): string {
    return 'wxhl003_dungeon_rules_v1:' + encodeURIComponent(聊天id);
  }

  /** 换聊天时从 localStorage 重读规则偏好; 同聊天重复调用无副作用 */
  function refreshDungeonRuleConfig(): void {
    const chat = 当前聊天id();
    if (chat === 规则偏好已载入聊天) return;
    规则偏好已载入聊天 = chat;
    let raw: unknown = null;
    try {
      if (chat) raw = JSON.parse(localStorage.getItem(规则偏好键(chat)) || 'null');
    } catch (_) {}
    dungeonRuleConfig.value = normalizeDungeonRuleConfig(raw);
    refreshAlignment();
  }

  function 保存DungeonRuleConfig(): void {
    const chat = 当前聊天id();
    if (!chat || chat !== 规则偏好已载入聊天) return;
    try {
      localStorage.setItem(规则偏好键(chat), JSON.stringify(dungeonRuleConfig.value));
    } catch (_) {}
  }

  /** 阵营偏向（九宫格）: 与规则偏好同聊天作用域, localStorage 独立键 */
  const 阵营偏向 = ref<Alignment>(默认阵营偏向);

  function 偏向键(聊天id: string): string {
    return 'wxhl003_alignment_v1:' + encodeURIComponent(聊天id);
  }

  function refreshAlignment(): void {
    const chat = 当前聊天id();
    try {
      const raw = chat ? localStorage.getItem(偏向键(chat)) : null;
      阵营偏向.value = (ALIGNMENTS as readonly string[]).includes(String(raw)) ? (raw as Alignment) : 默认阵营偏向;
    } catch (_) {
      阵营偏向.value = 默认阵营偏向;
    }
  }

  /** 玩家选阵营偏向: 白名单校验后按聊天落盘 */
  function setAlignment(value: Alignment): void {
    if (!(ALIGNMENTS as readonly string[]).includes(value)) return;
    阵营偏向.value = value;
    const chat = 当前聊天id();
    if (!chat) return;
    try {
      localStorage.setItem(偏向键(chat), value);
    } catch (_) {}
  }

  /** 切换 legacy ⇄ tagged（下一次掷骰生效; 已有条目保留其掷骰时的规则快照） */
  function toggleDungeonRuleMode(): void {
    refreshDungeonRuleConfig();
    dungeonRuleConfig.value = {
      ...dungeonRuleConfig.value,
      mode: dungeonRuleConfig.value.mode === 'tagged' ? 'legacy' : 'tagged',
    };
    保存DungeonRuleConfig();
  }

  /** 开一个生成模块（副标签依附核心特色标签, 关闭主标签时副标签一并失效） */
  function toggleDungeonRuleModule(key: DungeonRuleFieldKey): void {
    refreshDungeonRuleConfig();
    dungeonRuleConfig.value = {
      ...dungeonRuleConfig.value,
      enabled: { ...dungeonRuleConfig.value.enabled, [key]: dungeonRuleConfig.value.enabled[key] === false },
    };
    保存DungeonRuleConfig();
  }

  // store 创建即按当前聊天加载一次偏好: 否则首屏显示默认「旧版/全开」,
  // 此时点一下切换按钮会先 refresh 再取反, 结果与界面显示的方向相反, 还会覆盖持久化设置
  refreshDungeonRuleConfig();
  const rolling = ref(false);
  const drawingThree = ref(false);
  const generating = ref(false);
  const writing = ref(false);
  const generatingEnemies = ref(false);
  const writingEnemies = ref(false);
  const lastError = ref('');

  // ================================================================
  // 14.0 四途径调度状态（三选一计数、旧本/文本保留模块切换、档案元信息）
  // ================================================================
  let savedEnabledBeforePartial: Record<DungeonRuleFieldKey, boolean> | null = null;
  const routeMeta = ref<RouteArchiveMeta>({
    副本周期: 1,
    阶位: '一阶',
    军衔: '列兵',
    阶位系数: 1,
    旧本费用: 500,
    少校及以上: false,
    当前UP: 0,
    副本经历: [],
  });
  const t3DrawCount = ref(0);
  const t3CurrentDrawCostDesc = ref('');
  const threeChoiceSlots = ref<ThreeChoiceSlot[]>([]);

  function 三选一计数键(聊天id: string, 周期: number): string {
    return 'wxhl003_t3_draws_v1:' + encodeURIComponent(聊天id) + ':' + encodeURIComponent(String(周期));
  }

  function 读取三选一计数(周期: number): number {
    try {
      const raw = localStorage.getItem(三选一计数键(当前聊天id(), 周期));
      const n = Number(raw);
      return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
    } catch (_) {
      return 0;
    }
  }

  function 保存三选一计数(周期: number, count: number): void {
    try {
      localStorage.setItem(三选一计数键(当前聊天id(), 周期), String(Math.max(0, Math.floor(count))));
    } catch (_) {}
  }

  /** 下一次抽取三选一的费用（少校及以上本周期首次 0 UP，其余 100 UP） */
  const t3NextCost = computed(() => (routeMeta.value.少校及以上 && t3DrawCount.value === 0 ? 0 : 100));

  /** 切换模式时自动开关底色模块：途径三/四只保留 4 个模块，切回途径一/二/自选自动恢复 */
  function syncModeRuleState(mode: DungeonRouteKey): void {
    refreshDungeonRuleConfig();
    const isPartial = mode === 'oldDungeon' || mode === 'freeText';
    if (isPartial) {
      if (savedEnabledBeforePartial === null) {
        savedEnabledBeforePartial = { ...dungeonRuleConfig.value.enabled };
      }
      const nextEnabled = {} as Record<DungeonRuleFieldKey, boolean>;
      for (const key of DUNGEON_RULE_KEYS) {
        nextEnabled[key] = PARTIAL_KEEP_RULE_KEYS.includes(key);
      }
      dungeonRuleConfig.value = { ...dungeonRuleConfig.value, enabled: nextEnabled };
      return;
    }
    if (savedEnabledBeforePartial !== null) {
      dungeonRuleConfig.value = {
        ...dungeonRuleConfig.value,
        enabled: { ...savedEnabledBeforePartial },
      };
      savedEnabledBeforePartial = null;
      保存DungeonRuleConfig();
    }
  }

  /** 重置模块开关（全开并按当前模式同步）、清空三选一候选与本周期计数 */
  function resetDungeonConfig(mode: DungeonRouteKey = 'random'): void {
    refreshDungeonRuleConfig();
    savedEnabledBeforePartial = null;
    const allOn = {} as Record<DungeonRuleFieldKey, boolean>;
    for (const key of DUNGEON_RULE_KEYS) allOn[key] = true;
    dungeonRuleConfig.value = { ...dungeonRuleConfig.value, enabled: allOn };
    保存DungeonRuleConfig();
    if (mode === 'oldDungeon' || mode === 'freeText') {
      syncModeRuleState(mode);
    }
    threeChoiceSlots.value = [];
    t3CurrentDrawCostDesc.value = '';
    resetT3DrawCount();
    lastError.value = '';
  }

  /** 二次确认后清空全部历史记录（不影响已写入存档的数据） */
  function clearAllHistory(): boolean {
    if (rolledDungeons.value.length === 0) return false;
    if (
      typeof confirm === 'function' &&
      !confirm('确定清除全部副本生成历史记录？\n（仅清空本页本地记录，不影响已写入存档的数据）')
    ) {
      return false;
    }
    rolledDungeons.value = [];
    selectedId.value = null;
    lastError.value = '';
    return true;
  }

  /** 重置当前周期的三选一抽取计数 */
  function resetT3DrawCount(): void {
    const 周期 = routeMeta.value.副本周期 || 1;
    t3DrawCount.value = 0;
    保存三选一计数(周期, 0);
  }

  watchEffect(() => saveRolledDungeons(rolledDungeons.value));

  /** 用户在历史里选中的条目 id; 为 null 时展示最新一条 */
  const selectedId = ref<number | null>(null);
  /** 卡片当前展示的条目: 选中的那条, 否则最新一条 */
  const current = computed(
    () => rolledDungeons.value.find(d => d.id === selectedId.value) ?? rolledDungeons.value[0] ?? null,
  );
  function select(id: number) {
    selectedId.value = id;
  }

  function getForumStore() {
    return useForumStore();
  }

  function nowStamp(): string {
    const d = new Date();
    return (
      d.getFullYear() +
      '-' +
      String(d.getMonth() + 1).padStart(2, '0') +
      '-' +
      String(d.getDate()).padStart(2, '0') +
      ' ' +
      String(d.getHours()).padStart(2, '0') +
      ':' +
      String(d.getMinutes()).padStart(2, '0')
    );
  }

  function 玩家简报(h: any): PlayerBrief {
    const 阶位序 = 归一位阶(h.阶位);
    const 等级 = Number(h.等级) || 1;
    return {
      姓名: h.姓名 || '未知契约者',
      等级,
      阶位: h.阶位 || '一阶',
      CR: Number(h.CR) || 3,
      军衔: String(h.军衔 || '列兵'),
      晋升试炼: 阶位序 !== undefined && 阶位序 <= 3 && 等级 >= 晋升阶位上限[阶位序],
    };
  }

  /** 读 stat_data 里的副本周期、玩家简报与途径调度所需档案字段 */
  function readPlayerBrief(): {
    副本周期: number;
    player: PlayerBrief;
    text: string;
    副本经历: PastDungeonRecord[];
    阶位系数: number;
    旧本费用: number;
    少校及以上: boolean;
    当前UP: number;
    成长来源: any;
  } {
    const 兜底 = {
      副本周期: 1,
      player: { 姓名: '', 等级: 1, 阶位: '一阶', CR: 3, 军衔: '列兵', 晋升试炼: false },
      text: '',
      副本经历: [] as PastDungeonRecord[],
      阶位系数: 1,
      旧本费用: 500,
      少校及以上: false,
      当前UP: 0,
      成长来源: null,
    };
    try {
      let vars: any = {};
      try {
        const mid = typeof getCurrentMessageId === 'function' ? getCurrentMessageId() : -1;
        if (mid && mid !== -1) vars = getVariables?.({ type: 'message', message_id: mid }) ?? {};
      } catch (_) {}
      if (!vars?.stat_data?.契约者) {
        try {
          vars = getVariables?.({ type: 'message', message_id: -1 }) ?? {};
        } catch (_) {}
      }
      if (!vars?.stat_data?.契约者) {
        try {
          vars = getVariables?.({ type: 'chat' }) ?? {};
        } catch (_) {}
      }
      const c = vars?.stat_data?.契约者;
      if (!c) return 兜底;
      const h = c.头部 ?? {};
      const player = 玩家简报(h);
      const 阶位序 = 归一位阶(player.阶位);
      const 副本周期 = Number(c.赛季信息?.当前副本周期) || 1;
      const 阶位系数 = Math.min(5, Math.max(1, (阶位序 ?? 0) + 1));
      const 旧本费用 = 500 * 阶位系数;
      const 军衔索引 = (军衔档位(player.军衔) ?? 1) - 1;
      const 少校及以上 = 军衔索引 >= 3;
      const 当前UP = Number(c.经济?.UP) || 0;
      const 副本经历 = parsePastDungeons(c.副本经历);
      const lines = [
        '【头部】' + JSON.stringify(h),
        '【职业】' + JSON.stringify(c.职业 ?? {}),
        '【属性】' + JSON.stringify(c.属性 ?? {}),
        '【小队】' + JSON.stringify(c.小队 ?? {}),
        '【副本经历】' + JSON.stringify(c.副本经历 ?? {}),
      ];
      return {
        副本周期,
        player,
        text: lines.join('\n'),
        副本经历,
        阶位系数,
        旧本费用,
        少校及以上,
        当前UP,
        成长来源: c,
      };
    } catch (_) {
      return 兜底;
    }
  }

  /** 刷新档案中的周期、军衔、阶位系数、UP 与旧本经历，并同步本周期三选一计数 */
  function refreshRouteMeta(): RouteArchiveMeta {
    const brief = readPlayerBrief();
    routeMeta.value = {
      副本周期: brief.副本周期,
      阶位: brief.player.阶位,
      军衔: brief.player.军衔,
      阶位系数: brief.阶位系数,
      旧本费用: brief.旧本费用,
      少校及以上: brief.少校及以上,
      当前UP: brief.当前UP,
      副本经历: brief.副本经历,
    };
    t3DrawCount.value = 读取三选一计数(brief.副本周期);
    return routeMeta.value;
  }

  /** 给途径三/四的保留模块掷骰结果应用可选的契约者人数覆盖（默认 8人，空串表示随机 1d5+3） */
  function applyOptionalContractorCount(
    build: BuildRoll,
    records: RollRecord[],
    config: DungeonRuleConfig,
    pick: string,
  ): { build: BuildRoll; records: RollRecord[] } {
    if (!pick || !dungeonRuleEnabled(config, '契约者人数')) return { build, records };
    const idx = (CONTRACTOR_COUNTS as readonly string[]).indexOf(pick);
    if (idx < 0) return { build, records };
    const nextBuild: BuildRoll = {
      ...build,
      契约者人数: pick,
      契约者人数骰: idx + 1,
      契约者人数数: idx + 4,
    };
    const entry: RollRecord = { 标签: '契约者人数', 表达式: '自选', 骰值: idx + 1, 映射: pick };
    const rIdx = records.findIndex(r => r.标签 === '契约者人数');
    const nextRecords =
      rIdx < 0 ? [...records, entry] : records.map((r, i) => (i === rIdx ? entry : r));
    return { build: nextBuild, records: nextRecords };
  }

  /** 途径二·三选一：掷 3 组规则骰并调用 AI 生成 3 张候选世界简报卡 */
  async function drawThreeOptions(): Promise<boolean> {
    if (drawingThree.value) return false;
    const forumStore = getForumStore();
    const cfg = getActiveCfg(forumStore.settings);
    if (!cfg.url || !cfg.apiKey) {
      lastError.value = '请先在终端设置中配置 API';
      return false;
    }
    drawingThree.value = true;
    lastError.value = '';
    try {
      refreshDungeonRuleConfig();
      const brief = readPlayerBrief();
      refreshRouteMeta();
      const beforeCount = t3DrawCount.value;
      const costDesc =
        brief.少校及以上 && beforeCount === 0
          ? '0 UP（少校及以上本周期首次免费）'
          : '100 UP（留给正文扣除）';
      const rolledSlots = [1, 2, 3].map(编号 => {
        const r = rollBuildWithRules(brief.副本周期, brief.player.阶位, dungeonRuleConfig.value);
        return { 编号, build: r.build, buildRecords: r.records };
      });
      const prompt = buildThreeChoicePrompt(
        brief.副本周期,
        brief.player.阶位,
        rolledSlots.map(s => ({ 编号: s.编号, build: s.build })),
        brief.副本经历.map(x => x.名称),
      );
      const raw = await aiGenerate(cfg, prompt, {
        name: 'dungeon_three_choice',
        value: JSON.parse(JSON.stringify(z.toJSONSchema(ThreeChoiceResultSchema, { io: 'input' }))),
      });
      const parsed = ThreeChoiceResultSchema.parse(extractJSON(raw));
      threeChoiceSlots.value = rolledSlots.map((slot, i) => {
        const cand = parsed.候选.find((c: { 编号: number }) => c.编号 === slot.编号) ?? parsed.候选[i];
        return {
          编号: slot.编号,
          build: slot.build,
          buildRecords: slot.buildRecords,
          世界观名: cand.世界观名.trim(),
          副本来源: cand.副本来源.trim(),
          背景梗概: cand.背景梗概.trim(),
          切入时段: cand.切入时段.trim(),
        };
      });
      t3DrawCount.value = beforeCount + 1;
      保存三选一计数(brief.副本周期, t3DrawCount.value);
      t3CurrentDrawCostDesc.value = costDesc;
      return true;
    } catch (e: any) {
      lastError.value = e?.message || '三选一抽取失败';
      return false;
    } finally {
      drawingThree.value = false;
    }
  }

  let lastRolledId = 0;
  function allocRolledId(): number {
    const maxId = rolledDungeons.value.reduce((m, d) => Math.max(m, d.id), lastRolledId);
    lastRolledId = maxId + 1;
    return lastRolledId;
  }

  /** 途径二·三选一：锚定选中的候选世界并掷奖励骰 */
  function selectThreeOption(
    index: number,
    customWorldOverride?: string,
    同人: { 开关: boolean; 性别: '男' | '女' | '不限' } = { 开关: false, 性别: '不限' },
    事件 = true,
  ): boolean {
    const slot = threeChoiceSlots.value[index];
    if (!slot) {
      lastError.value = '候选世界不存在，请先抽取三选一';
      return false;
    }
    rolling.value = true;
    lastError.value = '';
    selectedId.value = null;
    try {
      const { player } = readPlayerBrief();
      const { rewards, records: rewardRecords } = rollRewards();
      const 世界观名 = (customWorldOverride ?? slot.世界观名).trim() || slot.世界观名;
      const 费用说明 =
        t3CurrentDrawCostDesc.value ||
        (routeMeta.value.少校及以上 && t3DrawCount.value <= 1
          ? '0 UP（少校及以上本周期首次免费）'
          : '100 UP（留给正文扣除）');
      const entry: RolledDungeon = {
        id: allocRolledId(),
        createdAt: nowStamp(),
        buildRecords: slot.buildRecords,
        rewardRecords,
        build: slot.build,
        rewards,
        customWorld: 世界观名,
        同人开关: 同人.开关,
        同人性别: 同人.性别,
        事件开关: 事件,
        晋升试炼: player.晋升试炼,
        阵营偏向: 阵营偏向.value,
        途径信息: {
          途径键: 'threeChoice',
          途径名: '途径二·三选一',
          费用说明,
          三选一简报: {
            切入时段: slot.切入时段,
            背景梗概: slot.背景梗概,
            副本来源: slot.副本来源,
          },
        },
      };
      rolledDungeons.value.unshift(entry);
      return true;
    } catch (e: any) {
      lastError.value = e?.message || '锚定候选世界失败';
      return false;
    } finally {
      rolling.value = false;
    }
  }

  /** 途径三·旧本：锁定旧本名、回归切入方向、保留模块骰值与可选同场对象 */
  function lockOldDungeon(
    oldName: string,
    direction = '',
    contractorCountPick = '8人',
    同人: { 开关: boolean; 性别: '男' | '女' | '不限' } = { 开关: false, 性别: '不限' },
    事件 = true,
    同场目标?: { 名称?: string; 关系?: string } | null,
  ): boolean {
    const name = oldName.trim();
    if (!name) {
      lastError.value = '请先选择或输入要回归的旧本名称';
      return false;
    }
    const target = normalizeSameSessionTarget(同场目标);
    rolling.value = true;
    lastError.value = '';
    selectedId.value = null;
    try {
      syncModeRuleState('oldDungeon');
      const brief = readPlayerBrief();
      refreshRouteMeta();
      const matched = brief.副本经历.find(x => x.名称 === name);
      const rolled = rollBuildWithRules(brief.副本周期, brief.player.阶位, dungeonRuleConfig.value);
      const { build, records: buildRecords } = applyOptionalContractorCount(
        rolled.build,
        rolled.records,
        dungeonRuleConfig.value,
        contractorCountPick,
      );
      const { rewards, records: rewardRecords } = rollRewards();
      const entry: RolledDungeon = {
        id: allocRolledId(),
        createdAt: nowStamp(),
        buildRecords,
        rewardRecords,
        build,
        rewards,
        customWorld: name,
        同人开关: 同人.开关,
        同人性别: 同人.性别,
        事件开关: 事件,
        晋升试炼: brief.player.晋升试炼,
        阵营偏向: 阵营偏向.value,
        同场目标: target,
        contractorCountPick,
        途径信息: {
          途径键: 'oldDungeon',
          途径名: '途径三·旧本',
          费用说明: `${brief.旧本费用} UP（500 × ${brief.阶位系数}阶系数，留给正文扣除）`,
          旧本信息: {
            原副本名: name,
            原评价: matched?.评价等级 || '',
            原简要说明: matched?.简要说明 || '',
            切入说明: direction.trim(),
          },
          ...(target ? { 同场目标: target } : {}),
        },
      };
      rolledDungeons.value.unshift(entry);
      return true;
    } catch (e: any) {
      lastError.value = e?.message || '锁定旧本失败';
      return false;
    } finally {
      rolling.value = false;
    }
  }

  /** 途径四·自由文本：锁定输入文本、保留模块骰值与可选同场对象，生成奖励骰并准备进入生成流程 */
  function doFreeTextRoll(
    freeText: string,
    contractorCountPick = '8人',
    同人: { 开关: boolean; 性别: '男' | '女' | '不限' } = { 开关: false, 性别: '不限' },
    事件 = true,
    同场目标?: { 名称?: string; 关系?: string } | null,
  ): boolean {
    const text = freeText.trim();
    if (!text) {
      lastError.value = '请先输入自定义副本设定文本';
      return false;
    }
    const target = normalizeSameSessionTarget(同场目标);
    rolling.value = true;
    lastError.value = '';
    selectedId.value = null;
    try {
      syncModeRuleState('freeText');
      const brief = readPlayerBrief();
      const rolled = rollBuildWithRules(brief.副本周期, brief.player.阶位, dungeonRuleConfig.value);
      const { build, records: buildRecords } = applyOptionalContractorCount(
        rolled.build,
        rolled.records,
        dungeonRuleConfig.value,
        contractorCountPick,
      );
      const { rewards, records: rewardRecords } = rollRewards();
      const entry: RolledDungeon = {
        id: allocRolledId(),
        createdAt: nowStamp(),
        buildRecords,
        rewardRecords,
        build,
        rewards,
        同人开关: 同人.开关,
        同人性别: 同人.性别,
        事件开关: 事件,
        晋升试炼: brief.player.晋升试炼,
        阵营偏向: 阵营偏向.value,
        同场目标: target,
        contractorCountPick,
        途径信息: {
          途径键: 'freeText',
          途径名: '途径四·自由文本',
          费用说明: '0 UP（自由文本模式）',
          纯文本模式: true,
          自由文本: text,
          ...(target ? { 同场目标: target } : {}),
        },
      };
      rolledDungeons.value.unshift(entry);
      return true;
    } catch (e: any) {
      lastError.value = e?.message || '锁定自由文本失败';
      return false;
    } finally {
      rolling.value = false;
    }
  }

  /**
   * 掷骰: 只掷, 不调 AI。
   *
   * 两个开关（同人 / 事件）由界面在**掷骰这一刻**传进来、记在条目上 —— 它们是「这一轮副本」的
   * 属性, 之后的 `generate()` 只读条目、不再看界面控件。否则玩家掷完再改勾选, 生成出来的
   * 会与他掷骰时看到的不一致。
   */
  function doRoll(
    同人: { 开关: boolean; 性别: '男' | '女' | '不限' } = { 开关: false, 性别: '不限' },
    事件 = true,
  ) {
    rolling.value = true;
    lastError.value = '';
    // 掷骰是「新一次副本」的入口: 清掉历史选中, 否则卡片仍停留在旧条目、看不到刚掷出的骰值
    selectedId.value = null;
    try {
      const { 副本周期, player } = readPlayerBrief();
      refreshDungeonRuleConfig();
      const { build, records: buildRecords } = rollBuildWithRules(副本周期, player.阶位, dungeonRuleConfig.value);
      const { rewards, records: rewardRecords } = rollRewards();
      const entry: RolledDungeon = {
        id: allocRolledId(),
        createdAt: nowStamp(),
        buildRecords,
        rewardRecords,
        build,
        rewards,
        同人开关: 同人.开关,
        同人性别: 同人.性别,
        事件开关: 事件, // 默认开（用户 2026-09-25 拍板）
        晋升试炼: player.晋升试炼, // 掷骰时的快照, 见 RolledDungeon.晋升试炼
        阵营偏向: 阵营偏向.value,
        途径信息: {
          途径键: 'random',
          途径名: '途径一·随机',
          费用说明: '0 UP（默认随机直入）',
        },
      };
      rolledDungeons.value.unshift(entry);
    } catch (e: any) {
      lastError.value = e.message || '掷骰失败';
    } finally {
      rolling.value = false;
    }
  }

  /**
   * 自选掷骰: 照掷全部骰子, 再用契约者自选覆盖指定项, 并锚定世界观与队友。
   *
   * 后两个参数带默认值, 与 `doRoll` **逐字同款**（同人默认关、事件默认开 —— 后者是用户
   * 2026-09-25 拍板的口径）。理由: `App.vue` 的调用点目前仍只传 4 个实参, 少了默认值时
   * `同人` 会是 `undefined`、一取 `同人.开关` 就抛 TypeError 并被 catch 吞成「自选掷骰失败」——
   * 分支上「自选掷骰」直接不可用, 而 `.vue` 不在 `tsc` 范围内、测试也不走那条路径,
   * **两道闸门都看不见**。Task 7 会给调用点补上显式实参来覆盖这两个默认值, 二者不冲突。
   */
  function doCustomRoll(
    overrides: BuildOverrides,
    worldview: string,
    mateWorld: string,
    mateNames: string,
    同人: { 开关: boolean; 性别: '男' | '女' | '不限' } = { 开关: false, 性别: '不限' },
    事件 = true,
    同场目标?: { 名称?: string; 关系?: string } | null,
  ) {
    const target = normalizeSameSessionTarget(同场目标);
    rolling.value = true;
    lastError.value = '';
    selectedId.value = null;
    try {
      const { 副本周期, player } = readPlayerBrief();
      refreshDungeonRuleConfig();
      const rolled = rollBuildWithRules(副本周期, player.阶位, dungeonRuleConfig.value);
      const { build, records: buildRecords } =
        dungeonRuleConfig.value.mode === 'tagged'
          ? applyTaggedOverrides(rolled.build, rolled.records, overrides as TaggedOverrides)
          : applyBuildOverrides(rolled.build, rolled.records, overrides);
      const overflow = checkDesignatedOverflow({
        build,
        规则配置: dungeonRuleConfig.value,
        队友人物: mateNames,
      });
      if (overflow) {
        lastError.value = overflow;
        return;
      }
      const { rewards, records: rewardRecords } = rollRewards();
      const entry: RolledDungeon = {
        id: allocRolledId(),
        createdAt: nowStamp(),
        buildRecords,
        rewardRecords,
        build,
        rewards,
        customWorld: worldview.trim() || undefined,
        mateWorld: mateWorld.trim() || undefined,
        mateNames: mateNames.trim() || undefined,
        同人开关: 同人.开关,
        同人性别: 同人.性别,
        事件开关: 事件,
        晋升试炼: player.晋升试炼, // 掷骰时的快照, 见 RolledDungeon.晋升试炼
        阵营偏向: 阵营偏向.value,
        同场目标: target,
        customOverrides: { ...overrides },
        途径信息: {
          途径键: 'custom',
          途径名: '自选生成',
          费用说明: '0 UP（自选生成）',
          ...(target ? { 同场目标: target } : {}),
        },
      };
      rolledDungeons.value.unshift(entry);
    } catch (e: any) {
      lastError.value = e.message || '自选掷骰失败';
    } finally {
      rolling.value = false;
    }
  }

  /** 生成: 用当前展示条目的掷骰结果调 AI 产出副本内容 */
  async function generate() {
    if (generating.value) return;
    const entry = current.value;
    if (!entry) {
      lastError.value = '请先掷骰';
      return;
    }

    const forumStore = getForumStore();
    const cfg = getActiveCfg(forumStore.settings);
    if (!cfg.url || !cfg.apiKey) {
      lastError.value = '请先在终端设置中配置 API';
      return;
    }

    generating.value = true;
    lastError.value = '';
    try {
      const { player, text: playerText, 成长来源 } = readPlayerBrief();
      const { 锁 } = 入场锁档(成长来源, player, '');
      const wb = await forumStore.getWorldbookContent();
      const 同场目标 = entry.同场目标 ?? entry.途径信息?.同场目标;
      const 规则配置快照 = dungeonRuleConfigFromRecord(entry);
      // 角色卡世界书条目缓存：动态事件与同场人物检索共用一次读取
      let 条目表缓存: Awaited<ReturnType<typeof forumStore.getCardWorldbookEntries>> | null = null;
      const 读取条目表 = async () => {
        if (条目表缓存 !== null) return 条目表缓存;
        try {
          条目表缓存 = await forumStore.getCardWorldbookEntries();
        } catch (_) {
          条目表缓存 = [];
        }
        return 条目表缓存;
      };
      // 同场指定互动对象：生成前精确检索榜单与世界书，缺人直接拦截不让 AI 捏造人设
      let 同场解析: TargetLookupResult | null = null;
      if (同场目标?.名称) {
        const 条目表 = await 读取条目表();
        同场解析 = resolveSameSessionTargets(同场目标, 条目表);
        if (同场解析.缺失.length > 0) {
          lastError.value =
            '未在榜单或世界书中找到指定同场人物：' +
            同场解析.缺失.join('、') +
            '（请核对准确姓名或称号，已拦截生成以避免 AI 捏造人设）';
          return;
        }
      }
      // 指定队友与同场契约者合集超额预检：去重后若超过非玩家名额上限直接拦截，不静默删人
      const 预检超额 = checkDesignatedOverflow({
        build: entry.build,
        规则配置: 规则配置快照,
        队友人物: entry.mateNames,
        同场契约者: 同场解析?.已解析.filter(p => p.身份 === 'contractor').map(p => p.规范名),
      });
      if (预检超额) {
        lastError.value = 预检超额;
        return;
      }
      // 动态事件: **先判开关** —— 关掉时连控制器都不渲染（spec §三 最后一条）。
      // 任何失败都只降级不阻断: `buildEventSection` 内部已吞掉所有异常并给出跳过原因。
      let 动态事件段 = '';
      let 触发的动态事件: string[] = [];
      const 提示列表: string[] = [];
      if (entry.事件开关 ?? true) {
        if (typeof EjsTemplate === 'undefined') {
          // 插件没装 —— 与「渲染失败」同一条降级路径: **只提示, 不阻断**（Review Focus 第 1 条）。
          // 不能指望 buildEventSection 兜住这个: 它在 store 侧才被解引用, 直接写会在闭包里抛 ReferenceError。
          提示列表.push('本次未注入动态事件：未安装「提示词模板语法」插件');
        } else {
          const 条目表 = await 读取条目表();
          const 事件 = await buildEventSection({
            条目表,
            // 插件示例用驼峰，当前接口声明为全小写。优先保留原调用。
            evalTemplate: (code, ctx) =>
              'evalTemplate' in EjsTemplate && typeof EjsTemplate.evalTemplate === 'function'
                ? EjsTemplate.evalTemplate(code, ctx)
                : EjsTemplate.evaltemplate(code, ctx),
            prepareContext: () => EjsTemplate.prepareContext(),
          });
          动态事件段 = 事件.段落;
          触发的动态事件 = 事件.触发;
          if (事件.跳过原因) 提示列表.push('本次未注入动态事件：' + 事件.跳过原因);
          else if (事件.缺失.length) 提示列表.push('控制器引用了找不到的条目：' + 事件.缺失.join('、'));
          else if (事件.非副本.length)
            提示列表.push('回廊事件（非正式副本）未注入副本生成：' + 事件.非副本.join('、'));
        }
      }
      const 匹配池 = buildMatchPool(锁.CR, player.阶位);
      // 生机评估: 按 CR 档取出的凶险判定, 只给 AI 定调（数值那一半在敌人生成时由基准等级偏移落地）
      const 通用附加 = {
        同人契约者: { 开关: entry.同人开关 ?? false, 性别: entry.同人性别 ?? '不限' },
        动态事件段,
        晋升试炼: player.晋升试炼,
        职业名: String(成长来源?.职业?.名称 ?? ''),
        // 偏向是「这一次生成」的指引（用户口径: 像标签一样一次性）, 读面板当前值而不是掷骰快照 ——
        // 玩家掷完骰再选偏向, 生成必须看到新值（此前的条目快照口径吃掉了这个动作）。
        阵营偏向: 阵营偏向.value,
        // 军衔是变量事实（非玩家选择）: 生成时现读, 不快照
        军衔: player.军衔,
        // 规则版本取**条目掷骰时**的快照（build.规则版本/模块开关）, 不看界面当前设置 ——
        // 与同人/事件开关同款: 条目一旦掷出, 生成必须按它自己的规则版本走。
        规则配置: 规则配置快照,
        同场对象段: 同场解析?.段落 || undefined,
      };
      const prompt =
        entry.途径信息?.纯文本模式 && entry.途径信息.自由文本
          ? buildFreeTextPrompt(
              entry.途径信息.自由文本,
              entry.build,
              [...entry.buildRecords, ...entry.rewardRecords],
              playerText,
              wb,
              匹配池,
              player.阶位,
              player.等级,
              生机评估(锁.CR),
              通用附加,
            )
          : buildDungeonPrompt(
              entry.build,
              [...entry.buildRecords, ...entry.rewardRecords],
              playerText,
              wb,
              匹配池,
              player.阶位,
              player.等级,
              生机评估(锁.CR),
              entry.customWorld,
              { 来源世界观: entry.mateWorld, 人物: entry.mateNames },
              {
                ...通用附加,
                途径信息: entry.途径信息,
              },
            );
      const raw = await aiGenerate(cfg, prompt, {
        name: 'dungeon_generation',
        value: JSON.parse(JSON.stringify(z.toJSONSchema(DungeonGenResultSchema, { io: 'input' }))),
      });
      const parsed = DungeonGenResultSchema.parse(extractJSON(raw));
      // 成就名/难度里 AI 常把「★ 探索级」再写一遍 —— 落库前统一剥离, 面板与存档同源
      parsed.副本成就 = parsed.副本成就.map(a => ({
        ...a,
        名称: 剥离成就前缀(a.名称),
        难度: 剥离成就前缀(a.难度),
      }));
      // 奖励名预检: 残缺/投影/带不出副本的物品在生成阶段就拒绝（v9 R2）
      validateDungeonRewards(parsed as any);
      // 统一名单与名额校验：拦截缺员/漏指定人物/重名/混入玩家/缺阵营等错误，严禁静默删人或放行残缺名单
      const rosterCheck = validateDungeonRoster(parsed, {
        build: entry.build,
        playerName: player.姓名,
        规则配置: 规则配置快照,
        队友人物: entry.mateNames,
        同场解析,
        自由文本: entry.途径信息?.自由文本,
        有动态事件: Boolean(动态事件段),
      });
      if (!rosterCheck.ok) {
        throw new Error('副本名单校验未通过：' + rosterCheck.errors.join('；'));
      }
      // 软校验: 事件点名的人必须在名单里。**只报警、不阻断**（照本项目「宁可难看也不圆上」的口径）。
      // **先排除契约者本人** —— 他既不在「其他契约者」也不在「固有角色」里, 而事件正文常用
      // 「{{user}}」指代他, AI 偶尔会把他列进「事件点名角色」。那是**误报**:
      // prompt 已明令不要列（Task 5 ⑥b）, 这里再兜一道 —— 误报比不报更糟, 它会让玩家学会无视警告。
      const 缺席 = 点名缺席者(parsed).filter(名 => 名 !== player.姓名);
      if (缺席.length) 提示列表.push('事件点名的人物未出现在名单里：' + 缺席.join('、'));
      if (rosterCheck.warnings.length) 提示列表.push(...rosterCheck.warnings);
      if (提示列表.length) lastError.value = 提示列表.join('；');
      const 途径含目标 = entry.途径信息
        ? { ...entry.途径信息, ...(同场目标 ? { 同场目标 } : {}) }
        : 同场目标
          ? ({ 途径键: 'random', 途径名: '途径一·随机', 费用说明: '0 UP（默认随机直入）', 同场目标 } as RouteMetaInfo)
          : undefined;
      const idx = rolledDungeons.value.findIndex(d => d.id === entry.id);
      if (idx < 0) return;
      rolledDungeons.value[idx] = {
        ...rolledDungeons.value[idx],
        result: parsed,
        panelText: assemblePanelText(parsed, entry.build, entry.rewards, player),
        enterPrompt: buildEnterPrompt(parsed, entry.build, entry.兑换数量 ?? 0, 途径含目标),
        触发的动态事件,
        同场解析快照: 同场解析 ?? undefined,
        rosterWarnings: rosterCheck.warnings.length ? rosterCheck.warnings : undefined,
      };
    } catch (e: any) {
      lastError.value = e.message || '生成失败';
    } finally {
      generating.value = false;
    }
  }

  /** 敌人生成: 按基准等级生成 1 杂兵 + 1 精英 + 1 BOSS, 先只落库不碰变量 */
  async function generateEnemies() {
    if (generatingEnemies.value) return;
    const entry = current.value;
    if (!entry) {
      lastError.value = '请先掷骰';
      return;
    }
    if (!entry.result) {
      lastError.value = '请先生成副本';
      return;
    }

    const forumStore = getForumStore();
    const cfg = getActiveCfg(forumStore.settings);
    if (!cfg.url || !cfg.apiKey) {
      lastError.value = '请先在终端设置中配置 API';
      return;
    }

    generatingEnemies.value = true;
    lastError.value = '';
    try {
      const { player, text: playerText, 副本经历, 成长来源 } = readPlayerBrief();
      const wb = await forumStore.getWorldbookContent();
      // 13.1-05 成长定级：优先读进本锁定场次，叠加末尾连续 S/A 连胜偏移并逐档封顶
      const 成长锚定 = 成长定级(成长来源, player, 副本经历);
      const prompt = buildEnemyPrompt(entry.build, playerText, wb, 成长锚定, entry.customWorld);
      const raw = await aiGenerate(cfg, prompt, {
        name: 'enemy_generation',
        // 请求侧用收紧的 schema: 自定义加成 literal 0、装备必须完整七槽, AI 在生成时就受约束
        value: JSON.parse(JSON.stringify(z.toJSONSchema(EnemyGenRequestSchema, { io: 'input' }))),
      });
      // 预检: 05 成长裸值锁定与校验 + 七槽装备归一。校验失败整批拒绝（原结果保留, 让玩家重新生成）
      const parsed = EnemyGenResultSchema.parse(prepareEnemyResponse(extractJSON(raw), 成长锚定));
      const idx = rolledDungeons.value.findIndex(d => d.id === entry.id);
      if (idx < 0) return;
      rolledDungeons.value[idx] = {
        ...rolledDungeons.value[idx],
        enemies: parsed.敌人.map(e => ({ 数据: e, 面板: '', 已写入: false })),
        enemiesRaw: raw,
      };
    } catch (e: any) {
      lastError.value = e.message || '敌人生成失败';
    } finally {
      generatingEnemies.value = false;
    }
  }

  /**
   * 重roll: 丢弃当前展示条目的 AI 产物, 重新掷骰。
   *
   * 两个开关的签名与 `doRoll` **逐字同款**并原样透传 —— 重 roll 是「同一轮再来一次」,
   * 界面在掷骰那一刻记下的开关必须跟着走; 若这里仍调无参的 `doRoll()`, 玩家勾了同人开关、
   * 掷完不满意、点重 roll, 开关就会被静默重置回默认值（同人 → 关）。
   */
  function reroll(
    同人: { 开关: boolean; 性别: '男' | '女' | '不限' } = { 开关: false, 性别: '不限' },
    事件 = true,
  ) {
    const entry = current.value;
    if (entry) rolledDungeons.value = rolledDungeons.value.filter(d => d.id !== entry.id);
    const routeKey = entry?.途径信息?.途径键;
    const target = entry?.同场目标 ?? entry?.途径信息?.同场目标;
    if (routeKey === 'oldDungeon' && entry?.途径信息?.旧本信息?.原副本名) {
      lockOldDungeon(
        entry.途径信息.旧本信息.原副本名,
        entry.途径信息.旧本信息.切入说明 ?? '',
        entry.contractorCountPick ?? (entry.build.契约者人数 || '8人'),
        同人,
        事件,
        target,
      );
      return;
    }
    if (routeKey === 'freeText' && entry?.途径信息?.自由文本) {
      doFreeTextRoll(
        entry.途径信息.自由文本,
        entry.contractorCountPick ?? (entry.build.契约者人数 || '8人'),
        同人,
        事件,
        target,
      );
      return;
    }
    if (routeKey === 'custom' && entry) {
      doCustomRoll(
        entry.customOverrides ?? {},
        entry.customWorld ?? '',
        entry.mateWorld ?? '',
        entry.mateNames ?? '',
        同人,
        事件,
        target,
      );
      return;
    }
    doRoll(同人, 事件);
  }

  /** 把生成结果写进 MVU 变量。逐条 _.set, 不清空不覆盖无关字段 */
  async function writeToSave(id: number): Promise<boolean> {
    const entry = rolledDungeons.value.find(d => d.id === id);
    if (!entry?.result) {
      lastError.value = '该条目还没有生成结果';
      return false;
    }
    writing.value = true;
    lastError.value = '';
    try {
      await waitGlobalInitialized('Mvu');
      // 与竞技场写「当前敌人」保持一致的楼层探测: 全局脚本 iframe 无楼层上下文时回退最新楼层
      let message_id: number | 'latest' = -1;
      try {
        const mid = typeof getCurrentMessageId === 'function' ? getCurrentMessageId() : -1;
        if (mid && mid !== -1) message_id = mid;
      } catch (_) {}
      const mvu = Mvu.getMvuData({ type: 'message', message_id });
      const c = mvu.stat_data?.契约者;
      if (!c?.头部) throw new Error('当前楼层缺少契约者，无法锁定进本属性');
      const player = 玩家简报(c.头部);
      // 写入前统一复核：拦截缓存篡改/名单缺员/指定人物缺失/超额冲突
      const preWrite = validateDungeonRoster(entry.result, {
        build: entry.build,
        playerName: player.姓名,
        规则配置: dungeonRuleConfigFromRecord(entry),
        队友人物: entry.mateNames,
        同场解析: entry.同场解析快照 ?? null,
        自由文本: entry.途径信息?.自由文本,
        有动态事件: Boolean(entry.触发的动态事件?.length),
      });
      const strictPreWrite = Array.isArray(entry.buildRecords) && entry.buildRecords.length > 0;
      const blockingErrors = strictPreWrite
        ? preWrite.errors
        : preWrite.errors.filter(msg => !msg.startsWith('契约者人数锁定为'));
      if (blockingErrors.length > 0) {
        throw new Error('写入前名单复核未通过：' + blockingErrors.join('；'));
      }
      const vars = mapToVariables(entry.result, entry.build, entry.rewards, player, c);
      for (const [key, value] of Object.entries(vars)) {
        // 数组路径: 每个元素都是字面量 key, 名字含「.」也不会被 lodash 当作层级分隔
        _.set(mvu, ['stat_data', '契约者', key], value);
      }
      // 系统日志（#5）：与本次副本写入同一事务落档，AI 由此知道玩家生成了哪个副本
      const 副本名 = String(c.当前副本元数据?.副本名称 ?? entry.result.副本名称);
      pushSyslog(mvu, `你更新了副本「${副本名}」的资料`);
      await Mvu.replaceMvuData(mvu, { type: 'message', message_id });
      // 回读校验: MVU 按注册的 zod schema 处理写入, 未声明的键会被静默剥掉 —— 这里主动暴露, 避免"看起来写成功"
      const after = Mvu.getMvuData({ type: 'message', message_id });
      for (const key of Object.keys(vars)) {
        // 数组路径: 键名可能含「.」, 不能走字符串路径
        if (_.get(after, ['stat_data', '契约者', key]) === undefined) {
          throw new Error('写入未生效: 字段名与存档 schema 不匹配 → ' + key);
        }
      }
      if (after.stat_data?.契约者?.当前副本任务?.主线任务?.说明 !== (vars.当前副本任务 as any).主线任务.说明) {
        throw new Error('场次锁档回读校验失败，请核对主线任务说明');
      }
      const idx = rolledDungeons.value.findIndex(d => d.id === id);
      if (idx >= 0) {
        rolledDungeons.value[idx] = {
          ...rolledDungeons.value[idx],
          written: { at: nowStamp(), messageId: message_id },
        };
      }
      toastr.success('副本已写入存档');
      return true;
    } catch (e: any) {
      lastError.value = e?.message || '写入存档失败';
      toastr.error('写入存档失败: ' + lastError.value);
      return false;
    } finally {
      writing.value = false;
    }
  }

  /**
   * 把勾选的副本角色写进 `契约者.副本角色`。
   *
   * 顺序严格按用户规则: 先 insert 变量 → 读回前端代算好的值 → 用那些值拼 <enemy> 面板。
   * 因此生成后、写入前**不提供面板** —— 宁可不给, 也不给一个注定偏低的数。
   */
  async function writeEnemies(选中: number[]): Promise<boolean> {
    const entry = current.value;
    if (!entry?.enemies?.length) {
      lastError.value = '请先生成副本角色';
      return false;
    }
    const 目标 = 选中.map(i => ({ i, slot: entry.enemies![i] })).filter(x => x.slot);
    if (目标.length === 0) {
      lastError.value = '请至少勾选一个副本角色';
      return false;
    }
    const 源数组 = entry.enemies;
    writingEnemies.value = true;
    lastError.value = '';
    try {
      await waitGlobalInitialized('Mvu');
      // 与竞技场写「当前敌人」/ writeToSave 一致的楼层探测: 全局脚本 iframe 无楼层上下文时回退最新楼层
      let message_id: number | 'latest' = -1;
      try {
        const mid = typeof getCurrentMessageId === 'function' ? getCurrentMessageId() : -1;
        if (mid && mid !== -1) message_id = mid;
      } catch (_) {}
      const mvu = Mvu.getMvuData({ type: 'message', message_id });
      // 同批重名: 写入路径是 副本角色.<名称>, 同名会互相覆盖, 而回读校验发现不了(同一路径有值)。
      const 名称表 = 目标.map(x => x.slot.数据.名称);
      const 重名 = [...new Set(名称表.filter((n, i) => 名称表.indexOf(n) !== i))];
      if (重名.length > 0) {
        lastError.value = '副本角色重名, 无法写入: ' + 重名.join('、');
        toastr.error(lastError.value + '（请重新点「敌人生成」）');
        return false;
      }
      // 已存在的同名角色: _.set 是整节点替换, 覆盖会把当前 HP/MP/耐力 重置为满值并清掉战斗中的临时状态。
      // 规则要求战斗中通过 delta 改 *_当前, 不能让这条路径静默抹掉它 —— 先问。
      const 已存在 = 目标.filter(
        ({ slot }) => _.get(mvu, ['stat_data', '契约者', '副本角色', slot.数据.名称]) !== undefined,
      );
      const 跳过 = new Set<number>();
      if (已存在.length > 0) {
        const 确认覆盖 = confirm(
          '以下副本角色已存在:\n' +
            '· ' +
            已存在.map(x => x.slot.数据.名称).join('\n· ') +
            '\n\n覆盖会把它们的当前 HP / MP / 耐力重置为满值, 并清掉战斗中的临时状态。\n\n' +
            '点「确定」= 覆盖这些角色\n点「取消」= 跳过它们, 只写其余',
        );
        if (!确认覆盖) for (const x of 已存在) 跳过.add(x.i);
      }
      const 实写 = 目标.filter(x => !跳过.has(x.i));
      if (实写.length === 0) {
        toastr.info('已取消, 未写入任何副本角色');
        return false;
      }
      const 世界敌意当前 = _.get(mvu, ['stat_data', '契约者', '特殊资源', '其他', '世界敌意', '当前']);
      for (const { slot } of 实写) {
        // 写入前复核: 条目可能来自旧版本本地缓存或被手工改过 —— 05 裸值公式与七槽装备
        // 必须在此再验一次, 不能只信生成时的那次预检
        assertRawAttributes(slot.数据);
        const 装备 = normalizeEnemyEquipment(slot.数据.装备, slot.数据.名称);
        const 实体变量 = 应用世界敌意到敌人变量(
          mapEnemyToVariables({ ...slot.数据, 装备 } as GeneratedEnemy),
          世界敌意当前,
        );
        // 数组路径: 角色名可能含「.」, 不能走字符串路径
        _.set(mvu, ['stat_data', '契约者', '副本角色', slot.数据.名称], 实体变量);
      }
      await Mvu.replaceMvuData(mvu, { type: 'message', message_id });
      // 回读校验: MVU 按注册的 zod schema 处理写入, 未声明的键会被静默剥掉 —— 这里主动暴露, 避免"看起来写成功"
      for (const { slot } of 实写) {
        if (
          _.get(Mvu.getMvuData({ type: 'message', message_id }), [
            'stat_data',
            '契约者',
            '副本角色',
            slot.数据.名称,
          ]) === undefined
        ) {
          throw new Error('写入未生效: 字段名与存档 schema 不匹配 → 副本角色.' + slot.数据.名称);
        }
      }
      // 用户卡的前端脚本异步跑代算, 写入刚返回时 属性.实际 / 衍生属性 很可能还没算好。
      // 每轮都必须重新取: 前端脚本是异步写回代算值的, 复用上一轮快照等于永远读到旧值
      // 最多约 2 秒, 超时不算失败 —— 走回退路径并如实告知用户。
      let 已代算 = false;
      let 快照: any;
      for (let n = 0; n < 10; n++) {
        快照 = Mvu.getMvuData({ type: 'message', message_id });
        已代算 = 实写.every(({ slot }) => 前端已代算(_.get(快照, ['stat_data', '契约者', '副本角色', slot.数据.名称])));
        if (已代算) break;
        await new Promise(r => setTimeout(r, 200));
      }
      // 回填前校验: 写入期间用户可能重掷(条目被删)或重新生成(enemies 换成新数组)。
      // 两种情况下变量都已经真写进存档, 但界面已经不代表它们了 —— 不能盖"已写入"骗人。
      const idx = rolledDungeons.value.findIndex(d => d.id === entry.id);
      const 可回填 = idx >= 0 && rolledDungeons.value[idx].enemies === 源数组;
      if (可回填) {
        const 槽 = [...rolledDungeons.value[idx].enemies!];
        for (const { i, slot } of 实写) {
          const 实体 = _.get(快照, ['stat_data', '契约者', '副本角色', slot.数据.名称]) ?? {};
          const 面板 = assembleEnemyPanelFromEntity(slot.数据.名称, 实体, slot.数据.威胁, 快照.stat_data?.契约者);
          槽[i] = { ...slot, 面板, 已写入: true };
        }
        rolledDungeons.value[idx] = { ...rolledDungeons.value[idx], enemies: 槽 };
      }
      // 两个分支都刻意保留: 未代算时面板会退化, 用户必须知道; 成功分支也要点明来源,
      // 因为「已代算」判据对 prefault 非 0 的 schema 可能在脚本跑之前就为真。
      if (!可回填) toastr.info('变量已写入存档, 但该条目已被重掷或重新生成, 面板未回填');
      else if (已代算) toastr.success('已写入 ' + 实写.length + ' 个副本角色（面板数值取自前端代算结果）');
      else toastr.info('已写入 ' + 实写.length + ' 个副本角色，超时面板按当前场次独立代算，资料不足时标为待刷新');
      if (跳过.size > 0) toastr.info('已跳过 ' + 跳过.size + ' 个已存在的副本角色');
      return true;
    } catch (e: any) {
      lastError.value = e?.message || '写入副本角色失败';
      toastr.error('写入副本角色失败: ' + lastError.value);
      return false;
    } finally {
      writingEnemies.value = false;
    }
  }

  /** 兑换副本通用货币: 100 UP = 1 货币（单向）, 写入背包同名物品并回读校验 */
  async function exchangeDungeonCurrency(数量: number): Promise<boolean> {
    const entry = current.value;
    if (!entry?.result) {
      lastError.value = '请先生成副本（货币名按副本名区分）';
      return false;
    }
    if (!Number.isInteger(数量) || 数量 <= 0) {
      lastError.value = '兑换数量必须是正整数';
      return false;
    }
    const 花费 = 数量 * CURRENCY_PER_UP;
    const 物品名 = currencyItemName(entry.result.副本名称);
    try {
      await waitGlobalInitialized('Mvu');
      let message_id: number | 'latest' = -1;
      try {
        const mid = typeof getCurrentMessageId === 'function' ? getCurrentMessageId() : -1;
        if (mid && mid !== -1) message_id = mid;
      } catch (_) {}
      const mvu = Mvu.getMvuData({ type: 'message', message_id });
      const 契约者 = _.get(mvu, ['stat_data', '契约者']);
      if (!契约者) throw new Error('读不到当前存档（契约者不存在）');
      const 现UP = Number(_.get(契约者, ['经济', 'UP']) ?? 0);
      if (现UP < 花费) {
        lastError.value = `UP 不足：需要 ${花费}，现有 ${现UP}`;
        toastr.error(lastError.value);
        return false;
      }
      _.set(mvu, ['stat_data', '契约者', '经济', 'UP'], 现UP - 花费);
      const 背包路径 = ['stat_data', '契约者', '背包', 物品名];
      const 现有 = _.get(mvu, 背包路径) as any;
      const 新数量 = (Number(现有?.数量) || 0) + 数量;
      _.set(mvu, 背包路径, {
        名称: 物品名,
        类型: '材料',
        品质: '白色',
        数量: 新数量,
        描述: `${entry.result.副本名称} 的通用基础货币（100 UP = 1，单向兑换）`,
        效果: {},
      });
      await Mvu.replaceMvuData(mvu, { type: 'message', message_id });
      // 回读校验: 与 writeToSave 同口径 —— 未生效不谎报成功
      const 回读 = Mvu.getMvuData({ type: 'message', message_id });
      if (Number(_.get(回读, [...背包路径, '数量'])) !== 新数量) {
        throw new Error('写入未生效: 背包里没有出现兑换的货币（字段名与存档 schema 不匹配）');
      }
      if (Number(_.get(回读, ['stat_data', '契约者', '经济', 'UP'])) !== 现UP - 花费) {
        throw new Error('写入未生效: UP 余额与扣款结果不符');
      }
      // 记账到条目: 「填入输入框」要交代战前兑换的货币（生成后兑换的也算）
      const 条目下标 = rolledDungeons.value.findIndex(d => d.id === entry.id);
      if (条目下标 >= 0) {
        rolledDungeons.value[条目下标] = {
          ...rolledDungeons.value[条目下标],
          兑换数量: (rolledDungeons.value[条目下标].兑换数量 ?? 0) + 数量,
        };
      }
      toastr.success(`已兑换 ${数量} 个「${物品名}」（-${花费} UP）`);
      return true;
    } catch (e: any) {
      lastError.value = e?.message || '兑换失败';
      toastr.error('兑换失败: ' + lastError.value);
      return false;
    }
  }

  /** 修复作用域: 当前聊天 + 目标楼层。备份键与写回都锁定它, 跨聊天不会串 */
  function 敌人修复作用域(): { chatId: string; message_id: number | 'latest' } {
    let chatId = '';
    try {
      if (typeof SillyTavern !== 'undefined' && typeof SillyTavern.getCurrentChatId === 'function') {
        chatId = SillyTavern.getCurrentChatId() || '';
      }
    } catch (_) {}
    let message_id: number | 'latest' = 'latest';
    try {
      const mid = typeof getCurrentMessageId === 'function' ? getCurrentMessageId() : -1;
      if (mid && mid !== -1) message_id = mid;
    } catch (_) {}
    return { chatId, message_id };
  }

  function 敌人修复备份键(作用域: { chatId: string; message_id: number | 'latest' }): string {
    return 'wxhl003_enemy_empty_slots_backup_v1:' + encodeURIComponent(JSON.stringify([作用域.chatId, 作用域.message_id]));
  }

  /** 修复备份是否有变化（修复成功/导出后自增, 让界面的「导出修复备份」按钮刷新可见性） */
  const enemyBackupRevision = ref(0);

  /** 当前聊天、目标楼层是否存有修复前备份 */
  function hasEnemyBackup(): boolean {
    enemyBackupRevision.value; // 读取以建立响应式依赖
    try {
      return !!localStorage.getItem(敌人修复备份键(敌人修复作用域()));
    } catch (_) {
      return false;
    }
  }

  /**
   * 修复旧存档里被写成文本 `'无'` 的敌人装备槽（v9 兼容工具）。
   *
   * 只处理明确的 `'无'`; 其他格式问题整批拒绝、交人工核对。写入前:
   * 预先备份到 localStorage → MVU 写回 → 回读确认。预览与写回之间存档若有变化, 拒绝执行。
   */
  async function repairEnemyEquipment(): Promise<boolean> {
    if (writingEnemies.value) return false;
    writingEnemies.value = true;
    lastError.value = '';
    try {
      await waitGlobalInitialized('Mvu');
      const 作用域 = 敌人修复作用域();
      const 快照 = _.cloneDeep(Mvu.getMvuData({ type: 'message', message_id: 作用域.message_id })) as any;
      const 修改 = planEmptySlotRepair(快照);
      if (!修改.length) {
        toastr.info('当前聊天的目标楼层没有需要修复的敌人空槽');
        return false;
      }
      const 预览 = 修改.map(变 => '· ' + 变.name + ' / ' + 变.slot + '：“无” → 标准空装备对象').join('\n');
      if (
        !confirm(
          '修复当前聊天的敌人空槽：\n\n' + 预览 +
            '\n\n只修改以上空槽，保留装备、HP 和其他数据。修复前将保存本地备份。\n确定执行？',
        )
      ) {
        return false;
      }
      // 预览后、写回前复核: 存档被别的操作改过就停手, 不覆盖未预期的变更
      const 当前 = _.cloneDeep(Mvu.getMvuData({ type: 'message', message_id: 作用域.message_id }));
      if (!_.isEqual(当前, 快照)) throw new Error('预览后存档已改变，未执行修复，请重新检查');
      const 下一份 = applyEmptySlotRepair(快照, 修改);
      const 名字表 = [...new Set(修改.map(变 => 变.name))];
      const 备份 = {
        version: 1,
        createdAt: nowStamp(),
        chatId: 作用域.chatId,
        message_id: 作用域.message_id,
        changes: 修改,
        entities: Object.fromEntries(名字表.map(名 => [名, _.cloneDeep(_.get(快照, ['stat_data', '契约者', '副本角色', 名]))])),
      };
      try {
        localStorage.setItem(敌人修复备份键(作用域), JSON.stringify(备份));
      } catch (_) {
        throw new Error('本地备份保存失败，未执行修复；请释放本地存储空间后重试');
      }
      enemyBackupRevision.value++;
      await Mvu.replaceMvuData(下一份 as any, { type: 'message', message_id: 作用域.message_id });
      // 回读确认: 每个空槽都变成了名称「无」的对象, 且修复前备份仍在
      const 回读 = Mvu.getMvuData({ type: 'message', message_id: 作用域.message_id });
      for (const 变 of 修改) {
        const 条目 = _.get(回读, ['stat_data', '契约者', '副本角色', 变.name, '装备', 变.slot]);
        if (!条目 || typeof 条目 !== 'object' || (条目 as any).名称 !== '无') {
          throw new Error('修复未通过回读确认，已保留备份：' + 变.name + ' / ' + 变.slot);
        }
      }
      toastr.success('已修复 ' + 修改.length + ' 个敌人空槽；修复前备份已保存');
      return true;
    } catch (e: any) {
      lastError.value = e?.message || '修复敌人空槽失败';
      toastr.error(lastError.value);
      return false;
    } finally {
      writingEnemies.value = false;
    }
  }

  /** 导出当前聊天、目标楼层的修复前备份（JSON 文件） */
  function exportEnemyBackup(): void {
    const 作用域 = 敌人修复作用域();
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(敌人修复备份键(作用域));
    } catch (_) {}
    if (!raw) {
      toastr.info('当前聊天、目标楼层还没有修复备份');
      return;
    }
    const blob = new Blob([raw], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = '敌人空槽修复前备份-第' + String(作用域.message_id) + '楼.json';
    document.body.appendChild(link);
    try {
      link.click();
    } finally {
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  }

  /** 复制当前条目的敌人生成原文（排查 AI 输出用） */
  async function copyEnemiesRaw(): Promise<boolean> {
    const 原文 = current.value?.enemiesRaw;
    if (!原文) {
      toastr.info('当前条目没有可复制的生成原文');
      return false;
    }
    try {
      await copyText(原文);
      toastr.success('生成原文已复制');
      return true;
    } catch (e: any) {
      lastError.value = '复制失败: ' + (e?.message || e);
      toastr.error(lastError.value);
      return false;
    }
  }

  /** 把「进入副本」提示词填入酒馆输入框, 只填入不发送 */
  async function fillInput(id: number): Promise<boolean> {
    const entry = rolledDungeons.value.find(d => d.id === id);
    if (!entry?.result) {
      lastError.value = '该条目还没有生成结果';
      return false;
    }
    if (!entry.written) {
      lastError.value = '请先写入存档，再填入输入框';
      toastr.info('请先点「写入存档」');
      return false;
    }
    lastError.value = '';
    // 现拼而不是用生成时存下的那份: 生成后发生的战前货币兑换要写进填入文本
    const text = buildEnterPrompt(entry.result, entry.build, entry.兑换数量 ?? 0, entry.途径信息);
    // 优先直接操作输入框并派发 input 事件（行为可预测）；失败再退回 STScript /setinput
    try {
      const $ta = $('#send_textarea');
      if ($ta.length === 0) throw new Error('未找到输入框 #send_textarea');
      $ta.val(text).trigger('input');
      toastr.success('已填入输入框');
      return true;
    } catch (e: any) {
      try {
        // /setinput 取整行剩余内容, 换行会截断命令, 故压成单行
        await triggerSlash('/setinput ' + text.replace(/\r?\n/g, ' '));
        toastr.success('已填入输入框');
        return true;
      } catch (_) {
        lastError.value = e?.message || '填入输入框失败';
        toastr.error('填入输入框失败: ' + lastError.value);
        return false;
      }
    }
  }

  function remove(id: number) {
    rolledDungeons.value = rolledDungeons.value.filter(d => d.id !== id);
    if (selectedId.value === id) selectedId.value = null;
  }

  return {
    rolledDungeons,
    rolling,
    drawingThree,
    generating,
    writing,
    lastError,
    current,
    select,
    generatingEnemies,
    writingEnemies,
    generateEnemies,
    writeEnemies,
    repairEnemyEquipment,
    exportEnemyBackup,
    hasEnemyBackup,
    copyEnemiesRaw,
    doRoll,
    doCustomRoll,
    generate,
    dungeonRuleConfig,
    refreshDungeonRuleConfig,
    toggleDungeonRuleMode,
    toggleDungeonRuleModule,
    syncModeRuleState,
    resetDungeonConfig,
    clearAllHistory,
    routeMeta,
    t3DrawCount,
    t3NextCost,
    threeChoiceSlots,
    refreshRouteMeta,
    drawThreeOptions,
    selectThreeOption,
    resetT3DrawCount,
    lockOldDungeon,
    doFreeTextRoll,
    阵营偏向,
    setAlignment,
    exchangeDungeonCurrency,
    reroll,
    writeToSave,
    fillInput,
    remove,
    /** 供测试与调试用 —— 面板不直接调它, 但它是判定的唯一入口, 必须能被单测钉住 */
    readPlayerBrief,
  };
});

// ================================================================
// 副本结算 Store
//
// 分工: 算术 / 面板 / 写入清单全在 settlementRules.ts（纯函数, 由单测覆盖）;
// 本文件只负责「读 MVU 变量 → 组装输入 → 调 AI → 把产物摆给视图」与「按清单写回 MVU」。
// ================================================================

/** 变量里的字段一律可能是 undefined / 非字符串 —— 取文本时统一成 `''`, 让下游的占位逻辑生效 */
function 取文本(v: unknown): string {
  return v === undefined || v === null ? '' : String(v);
}

/** 同上, 但转成有限数字; 非数字（含 undefined / 空串 / 'abc'）一律 0 */
function 取数字(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

/**
 * 楼层探测读取 `stat_data.契约者` 的**原文**（与 `readPlayerBrief` 同款回退链）。
 *
 * `readSettlementSnapshot` 要把它压成只读快照; 而组装 `SettlementInputs` 还要几个**不在快照里**的
 * 原文（`阶位` / `赛季信息.当前副本周期` / `当前时间.客观时间` / 主线任务名）——
 * 两处共用这一个读取口, 免得各写一条回退链。
 */
function read契约者(): any {
  try {
    let vars: any = {};
    try {
      const mid = typeof getCurrentMessageId === 'function' ? getCurrentMessageId() : -1;
      if (mid && mid !== -1) vars = getVariables?.({ type: 'message', message_id: mid }) ?? {};
    } catch (_) {}
    if (!vars?.stat_data?.契约者) {
      try {
        vars = getVariables?.({ type: 'message', message_id: -1 }) ?? {};
      } catch (_) {}
    }
    if (!vars?.stat_data?.契约者) {
      try {
        vars = getVariables?.({ type: 'chat' }) ?? {};
      } catch (_) {}
    }
    return vars?.stat_data?.契约者 ?? undefined;
  } catch (_) {
    return undefined;
  }
}

/**
 * 把一个任务容器（`支线任务` / `隐藏任务` / `副本成就`）摊平进 `任务奖励`：键名用容器里的原文, 值取条目的 `奖励`。
 *
 * **只收字符串 `奖励`**：`奖励` 缺失或不是字符串时**不放进表** —— 于是 `汇总基础奖励` 会把它记进
 * `未找到`, 由 UI 如实展示。若退而塞 `''`, 会被 `parseRewardText` 当成「这条任务没有奖励」静默算 0
 * （玩家少拿奖励而无人察觉）; 塞 `String(undefined)` 则会印出 'undefined'。
 */
function 摊平奖励(容器: unknown, 出: Record<string, string>) {
  if (!容器 || typeof 容器 !== 'object') return;
  for (const [名, 条目] of Object.entries(容器 as Record<string, any>)) {
    const 原文 = (条目 as any)?.奖励;
    if (typeof 原文 === 'string') 出[名] = 原文;
  }
}

/**
 * 从 `stat_data` 里摘出结算需要的**只读快照**（纯读取, 不改任何变量）。
 *
 * 字段名必须与 `settlementRules.ts` 的 `SettlementSnapshot` **逐字一致** —— 对不上不会报错,
 * 只会让下游读到 `undefined`。
 */
function readSettlementSnapshot(c: any): SettlementSnapshot | null {
  if (!c) return null;

  // ── 任务名 → 奖励原文 ─────────────────────────────────────────────
  // 主线**固定用 `'主线'` 作键**（主线没有名字可当键）; 支线/隐藏/成就用容器里的键名原文。
  // **世界事件不摊平** —— 它的 `奖励` 字段存的是「影响」文本, 不是数值, 计进来会把影响描述当奖励解析。
  const 任务奖励: Record<string, string> = {};
  const 主线任务 = c.当前副本任务?.主线任务;
  if (typeof 主线任务?.奖励 === 'string') 任务奖励['主线'] = 主线任务.奖励;
  const 分类奖励: Record<string, Record<string, string>> = { 主线: { ...任务奖励 } };
  for (const 容器名 of ['支线任务', '隐藏任务', '副本成就']) {
    分类奖励[容器名] = Object.create(null);
    摊平奖励(c.当前副本任务?.[容器名], 分类奖励[容器名]);
    Object.assign(任务奖励, 分类奖励[容器名], 分类奖励.主线);
  }

  // ── 背包：物品名 → **已有**数量 ───────────────────────────────────
  // 掉落写入要在它上面**累加**。缺席会被 buildSettlementWrites 抛错挡住（那是最后一道防线）,
  // 这里必须真的供上, 否则玩家原有的同名物品会被结算冲掉。
  const 已有背包: Record<string, number> = {};
  for (const [名, 条目] of Object.entries((c.背包 ?? {}) as Record<string, any>)) {
    if (条目 && typeof 条目 === 'object') 已有背包[名] = 取数字((条目 as any).数量);
  }
  // 完整背包快照: 同名装备覆盖检查要逐字段比对（v9 R2）, 只给数量不够
  const 已有背包物品 = JSON.parse(JSON.stringify(c.背包 ?? {})) as Record<string, any>;

  // ── 成就 / 隐藏任务 / 支线的**全量**清单（含未达成 / 未触发 / 未完成）──────────
  // 规则第九步要公示「本次错过的」, 所以不能只留已完成的那几条。
  // `状态` 一律照原文读出（缺失取 `''`）: 2026-09-25 改后**完成与否只看它**
  //（`已完成` 才算完成; 成就看 `已达成`）, 不再由 AI 报名单。
  const 成就清单 = Object.entries((c.当前副本任务?.副本成就 ?? {}) as Record<string, any>).map(
    ([名称, a]: [string, any]) => ({
      名称,
      说明: 取文本(a?.说明),
      难度: 取文本(a?.难度),
      奖励: 取文本(a?.奖励),
      状态: 取文本(a?.状态),
    }),
  );
  const 隐藏任务清单 = Object.entries((c.当前副本任务?.隐藏任务 ?? {}) as Record<string, any>).map(
    ([名称, t]: [string, any]) => ({
      名称,
      说明: 取文本(t?.说明),
      奖励: 取文本(t?.奖励),
      状态: 取文本(t?.状态),
    }),
  );
  // 与 `隐藏任务清单` 同款写法（只多不少地照抄: 少了 `状态` 这一格, 完成支线数就会恒为 0,
  // 评价等级随之永远落在 D —— 而画面上看不出哪里错了）。
  const 支线清单 = Object.entries((c.当前副本任务?.支线任务 ?? {}) as Record<string, any>).map(
    ([名称, t]: [string, any]) => ({
      名称,
      奖励: 取文本(t?.奖励),
      状态: 取文本(t?.状态),
    }),
  );

  // ── 小队成员：结算要给每个队友发与玩家相同的 EXP / UP ──────────────
  const 小队成员 = Object.entries((c.小队?.成员 ?? {}) as Record<string, any>).map(([名称, m]: [string, any]) => ({
    名称,
    当前EXP: 取数字((m as any)?.头部?.EXP_当前),
    // 实体 schema 没有 `经济` 字段, 队友的 UP 落在背包的「现金UP」条目上（与写入清单同一口径）
    当前UP: 取数字((m as any)?.背包?.['现金UP']?.数量),
  }));

  return {
    副本名称: 取文本(c.当前副本元数据?.副本名称),
    场次: 结算场次(c),
    当前EXP: 取数字(c.头部?.EXP_当前),
    当前UP: 取数字(c.经济?.UP),
    当前RP: 取数字(c.头部?.RP_当前),
    当前PEXP: 取数字(c.职业?.PEXP_当前),
    军衔: 取文本(c.头部?.军衔),
    职业等级: 取数字(c.职业?.职业等级),
    PEXP_升级所需: 取数字(c.职业?.PEXP_升级所需),
    当前CR: 取数字(c.头部?.CR),
    当前现实日期: 取文本(c.当前时间?.现实日期),
    当前现实时间: 取文本(c.当前时间?.现实时间),
    // 赛季资格分（写入的是「它 + 本次」）—— `buildSettlementWrites` 入口会挡住它的缺失
    旧资格分: 取数字(c.资格分),
    任务奖励,
    分类奖励,
    已有背包,
    已有背包物品,
    成就清单,
    隐藏任务清单,
    支线清单,
    // 评价的第一道闸门: 只有 `已完成` 才算主线完成（其余一律 F = 抹杀, 见 computeSettlementStage1）
    主线状态: 取文本(c.当前副本任务?.主线任务?.状态),
    小队成员,
  };
}

/** 「第 1~2 步」的公示条目: 本次完成的一条任务/成就 + 它的**奖励原文**（AI 生成物品的依据） */
export interface 完成条目 {
  /** `主线` / `支线` / `隐藏任务` / `成就` */
  类别: string;
  名称: string;
  /** 变量里的 `奖励` 原文 —— 空串表示这条没有奖励文本（不是「奖励为 0」） */
  奖励: string;
}

/**
 * 本次完成的清单 —— **纯读变量**（与 `readSettlementSnapshot` 同一条链, 不碰 MVU）。
 *
 * 完成口径（2026-09-25 用户定稿）: **一律看变量的 `状态` 字段** ——
 * 支线与隐藏任务看 `已完成`、成就看 `已达成`, 主线看 `已完成`。**不再由 AI 判**,
 * 于是「AI 漏报一条已完成的支线」这类问题从根上没有了。
 *
 * 未达标的日常收束不计主线奖励，
 * 判断放在这里而不是让每个调用方各判一次。
 */
function 组装完成清单(快照: SettlementSnapshot, 主线名称: string): 完成条目[] {
  const 出: 完成条目[] = [];
  if (快照.主线状态 === '已完成') {
    出.push({ 类别: '主线', 名称: 主线名称 || '主线任务', 奖励: 快照.任务奖励?.['主线'] ?? '' });
  }
  for (const t of 快照.支线清单 ?? []) {
    if (t.状态 === '已完成') 出.push({ 类别: '支线', 名称: t.名称, 奖励: t.奖励 });
  }
  for (const t of 快照.隐藏任务清单 ?? []) {
    if (t.状态 === '已完成') 出.push({ 类别: '隐藏任务', 名称: t.名称, 奖励: t.奖励 });
  }
  for (const a of 快照.成就清单 ?? []) {
    if (a.状态 === '已达成') 出.push({ 类别: '成就', 名称: a.名称, 奖励: a.奖励 });
  }
  return 出;
}

/**
 * 完成清单 → 给 `buildItemGenPrompt` 的文本。每条都带上**奖励原文** ——
 * 那是 AI 该发什么的唯一依据（生成物品时不许自己编数值）。
 */
function 完成清单文本(清单: 完成条目[]): string {
  if (清单.length === 0) return '（本次没有任何完成记录 —— 除非确有掉落, 否则掉落清单应为空数组）';
  return 清单.map(x => `- ${x.类别}「${x.名称}」｜奖励原文: ${x.奖励 === '' ? '（变量里没有填奖励）' : x.奖励}`).join('\n');
}

/**
 * `当前时间.客观时间` → 本次副本已度过的天数。
 *
 * 2026-09-25 改: 天数不再让 AI 读, 改由脚本从变量解析。**解析不出就填 0, 绝不编造** ——
 * 这个字段的实际写法本仓库看不到（卡不在仓库里）, 所以只认「开头一个可选的 `第` + 连续数字」
 *（`3` / `3天` / `第3天` 都取到 3）, 其余一律 0。填 0 的后果是「现实日期不变」——
 * 一个看得见的、可纠正的结果, 好过按猜的系数把日期推到一个像真的日子上。
 */
export function 解析副本天数(客观时间: unknown): number {
  const m = /^\s*(?:第\s*)?(\d+)/.exec(取文本(客观时间));
  if (!m) return 0;
  const n = Number(m[1]);
  return Number.isInteger(n) && n >= 0 ? n : 0;
}

/**
 * 把「阶段一走完的确定性结果 + 阶段二的物品」组装成 `SettlementGenResult` 形状的容器 ——
 * 面板 / 写入清单 / 结算空间提示词这三个纯函数读的就是它。
 *
 * **只有 `掉落物品` 是 AI 给的**; 其余全部来自变量与脚本: 评价与依据是 `评定通关` 的产物, 完成名单是 `组装完成清单` 从变量的 `状态` 摘的, 击杀 / 濒死 /
 * 天赋试炼 / 职业专属支线一律 0（用户定稿「全部无视」）, 称号与史诗记录不参与
 *（它们改由正文 AI 按 `结算空间提示词` 补写）。
 *
 * 阶段一也要用它（`汇总基础奖励` 要一份完成名单）—— 那时 `掉落物品` 传空数组。
 */
function 组装判定(
  评价等级: SettlementGenResult['评价等级'],
  评价依据: string,
  完成清单: 完成条目[],
  副本天数: number,
  掉落物品: SettlementGenResult['掉落物品'],
): SettlementGenResult {
  return {
    评价等级,
    评价依据,
    击杀: { 精英: 0, BOSS: 0, 隐藏BOSS: 0 },
    濒死次数: 0,
    副本天数,
    完成的支线: 完成清单.filter(x => x.类别 === '支线').map(x => x.名称),
    完成的隐藏任务: 完成清单.filter(x => x.类别 === '隐藏任务').map(x => x.名称),
    达成的成就: 完成清单.filter(x => x.类别 === '成就').map(x => x.名称),
    职业专属支线条数: 0,
    天赋试炼次数: 0,
    掉落物品,
    称号: null,
    史诗记录: '',
  };
}

/**
 * 由预览组装判定容器（写入与阶段二共用）。
 *
 * `掉落物品 === null` 时**抛错**: 空数组会拼出一份「掉落清单: 无」的面板与写入清单 ——
 * 那不是「本次没有掉落」, 而是「还没生成」。fail-closed, 免得出现一份少了掉落的半成品结算。
 */
function 由预览组装判定(预览: SettlementPreview): SettlementGenResult {
  if (预览.掉落物品 === null) {
    throw new Error('阶段二的物品还没生成, 不能拼面板 / 写入清单（请先点「生成物品」）');
  }
  return 组装判定(预览.计算结果.评价等级, 预览.评价依据, 预览.完成清单, 预览.副本天数, 预览.掉落物品);
}

/** 补齐结算快照未含的来源信息和主线原文，提交前对目标楼层复核。 */
function 结算来源(c: any) {
  return _.cloneDeep({
    聊天: 当前聊天id(),
    楼层: typeof getLastMessageId === 'function' ? getLastMessageId() : undefined,
    世界: c.当前世界, 姓名: c.头部?.姓名, 等级: c.头部?.等级, 阶位: c.头部?.阶位,
    赛季: c.赛季信息?.当前赛季, 周期: c.赛季信息?.当前副本周期, 客观时间: c.当前时间?.客观时间,
    元数据: c.当前副本元数据, 任务: c.当前副本任务,
  });
}

/**
 * 一次结算的完整产物（只在内存里, 不落盘）。
 *
 * **分两个显式阶段**, 中间态就是本接口要表达的东西:
 * - 阶段一（纯脚本, 一次 AI 请求都不发）: 快照 / 完成清单 / 评价依据 / 计算结果 / 副本天数;
 * - 阶段二（AI, 只生成物品）: `掉落物品`（`null` = 尚未生成）+ 据此拼出的面板与提示词。
 *
 * 于是「阶段一已算完、阶段二待生成」是**类型里就写着的状态**, 而不是靠视图的某个 if 记着。
 */
export interface SettlementPreview {
  来源: ReturnType<typeof 结算来源>;
  快照: SettlementSnapshot;
  计算结果: SettlementComputed;
  /** 阶段一的公示: 本次完成的主线/支线/隐藏/成就清单（含奖励原文）—— 视图照它展示, 供玩家核对评价 */
  完成清单: 完成条目[];
  /** 评价依据（`评定通关` 的产物）—— 与 `计算结果.评价等级` 同一口径, 说明这个等级是怎么来的 */
  评价依据: string;
  /**
   * 阶段一解析出的副本内天数（`当前时间.客观时间`）。
   * 存下来是因为阶段二组装判定时要它, 而再解析一次就多了一处会各自漂开的口径。
   */
  副本天数: number;
  /**
   * 阶段二的产物: 本次掉落的物品。**`null` = 阶段二尚未生成** ——
   * 写入入口据此拦住（写完就清空副本资料, 之后再补物品已经写不进去了）。
   */
  掉落物品: SettlementGenResult['掉落物品'] | null;
  /**
   * `assembleSettlementPanel` 的产物, 逐行照规则模板。**阶段二生成后才拼** ——
   * 面板里有「## 掉落清单」一行, 阶段一就拼等于替 AI 编一个「本次没有掉落」。
   */
  面板: string | null;
  /**
   * 「进入回廊结算空间」的提示词, 由 `buildSettlementEnterPrompt` 产出 ——
   * 供 `fillInput` 填进酒馆输入框（只填入不发送）。
   * 同样在阶段二生成后一次算好存下（它只读 computed / 判定 / 快照, 与面板同源）；
   * **每次重掷物品都会重拼**（掉落清单变了, 提示词里的那一行也必须跟着变）。
   */
  结算空间提示词: string | null;
  /**
   * `replaceMvuData` 已返回、但回读校验没过 —— 变量**已经写进存档**了, 只是没能核对上。
   *
   * 本模块是**累加**语义（旧值 + 增量）, 与 `writeToSave`/`writeEnemies` 的覆盖语义不同:
   * 覆盖语义下失败重试基本幂等, 这里重试会让 EXP/UP/RP/PEXP/资格分**翻倍**。视图据此禁用写入入口。
   */
  已写入: boolean;
  /**
   * 写入**成功且回读校验通过**。与 `已写入` 互斥: 后者专指「写了, 但没核对上」这一失败态。
   * 互斥由代码强制（不是约定）: `writeSettlement` 成功路径上 `toastr.success` 抛错即会改走
   * catch 打上 `已写入`, 所以本标记必须在 `toastr.success` **之后**才置位; 且 `writeSettlement`
   * 与 `fillInput` 都先判 `已写入` 早退, 于是两个标记不会同时为真、任一为真都一律不放行。
   *
   * 写入成功后**预览不销毁**（与 `已写入` 一样保留), 理由有二:
   * 1. 保留 `结算空间提示词` 才能让玩家在写入后还点得到「填入输入框」（它正是写在预览里的）;
   * 2. 面板文本仍可复制。
   * 代价是必须把写入入口彻底锁死（视图的 `:disabled` + `writeSettlement` 开头的守卫）——
   * 累加语义下, 同一份预览再写一次会把刚清空的副本资料重新填回去、并让数值翻倍。
   */
  写入完成: boolean;
}

/**
 * 「0 数量的背包条目」是 **no-op**, 该跳过: 卡的 `背包` schema 带
 * `transform: _.pickBy(data, ({数量}) => 数量 > 0)`, MVU 在 parse 时会把数量 ≤ 0 的条目整个丢掉 ——
 * 写了等于没写, 却会让回读校验读到 `undefined` 而误报「写入未生效」, 把一次成功的写入推进
 * 「已提交但未核对」的分支（进而锁死重试, 见 `SettlementPreview.已写入`）。
 *
 * **只对末段是 `数量` 的路径放行, 不用 `值 === 0` 一刀切** —— 后者会顺带掩盖「某个本该非 0 的字段
 * 被算成 0」这种真 bug; 也**不给 `数量` 兜 `|| 1`**, 那会凭空给队友发一个「现金UP」。
 */
function 是零数量(路径: string[], 值: unknown): boolean {
  return 值 === 0 && 路径[路径.length - 1] === '数量';
}

export const useSettlementStore = defineStore('settlement', () => {
  /** 阶段二（AI 生成物品）进行中 —— 阶段一是纯脚本, 没有对应的 loading（它一瞬间就完了） */
  const generatingItems = ref(false);
  const writing = ref(false);
  const lastError = ref('');
  /**
   * 当前预览; 为 null = 尚未结算。
   *
   * 写入成功后**不清空** —— 只标记 `写入完成` 并把写入入口锁死。保留它有两个用处:
   * 「填入输入框」用的 `结算空间提示词` 与可复制的面板文本都在这份预览里。
   * 唯一的清空点是 `reset()`（= 视图的「放弃本次结算」）。
   */
  const settlement = ref<SettlementPreview | null>(null);

  function reset() {
    settlement.value = null;
    lastError.value = '';
  }

  function getForumStore() {
    return useForumStore();
  }

  /**
   * **阶段一: 第 1~3 步 —— 纯脚本读变量, 一次 AI 请求都不发。**
   *
   * 读变量 → 罗列本次完成的主线/支线/隐藏/成就（含奖励原文）→ 判定评价 → 算资源清单
   *（EXP / UP / RP / PEXP / 资格分 / CR 变动 / 新周期 / 新现实日期）。
   *
   * 三条纪律:
   * 1. **不碰 API** —— 所以这里既不读 `cfg` 也不做 API 配置检查（配置好没好是阶段二的事）。
   *    这也是「阶段一按下去不会花钱」的唯一保证: 想在阶段一偷偷加一次 AI 调用, 得先绕过本函数
   *    里根本没有的 `aiGenerate` 引用。
   * 2. **不写任何变量**（只读快照 + 原文）。
   * 3. 产出仍是「未生成物品」的中间态 (`掉落物品: null`) —— 面板与提示词要等阶段二才能拼。
   *
   * ⚠️ 重跑会**重新掷骰**（`computeSettlement` 的 RP/PEXP 用 `rollDie`）, 于是得到另一组数 ——
   * 所以视图只在「还没有预览」时给它入口; 已经算好之后的「再来一次」只重跑阶段二（掷的是物品, 不是数值）。
   * 返回是否成功（失败时看 `lastError`）。
   */
  function computeSettlementStage1(): boolean {
    if (writing.value || generatingItems.value) return false;
    lastError.value = '';
    try {
      const c = read契约者();
      if (!c) {
        lastError.value = '读取不到契约者数据';
        return false;
      }
      if (!c.当前副本元数据?.副本名称 || c.当前副本元数据.副本名称 === '未生成') {
        lastError.value = '当前没有进行中的副本';
        return false;
      }

      const 快照 = readSettlementSnapshot(c);
      if (!快照?.场次) throw new Error('无法读取结算场次');
      const { 锁, 跨季 } = 快照.场次;

      // ── 第 1~2 步: 完成清单 → 评价等级（**纯脚本读变量**）─────────────────────
      const 主线 = c.当前副本任务?.主线任务;
      const 完成清单 = 组装完成清单(快照, 取文本(主线?.名称));
      const { 评价等级, 评价依据, 完成支线数, 星数 } = 评定通关(快照, 取文本(主线?.说明));
      if (评价等级 === 'F') {
        lastError.value = '主线失败 = 抹杀，不进入结算流程';
        return false;
      }
      // 天数从变量解析（解析不出填 0, 不编造）, 不再让 AI 从聊天记录里猜
      const 副本天数 = 解析副本天数(c.当前时间?.客观时间);

      // 基础奖励汇总（纯函数）。变量里**存在**的奖励文本解析失败会在这里抛错 → 由 catch 接住并报出任务名,
      // 绝不静默当 0。`未找到` 是「清单里有这条、变量的 `奖励` 却不是字符串」: 不阻断结算, 但必须让玩家看见。
      // 这里传的 `掉落物品` 是空数组 —— 汇总只看完成名单, 物品要到阶段二才有。
      const 基础 = 汇总基础奖励(快照, 组装判定(评价等级, 评价依据, 完成清单, 副本天数, []));
      if (基础.未找到.length > 0) {
        lastError.value = '变量中未找到这些任务：' + 基础.未找到.join('、') + '（这些任务的奖励按 0 计, 请核对键名）';
      }

      // ── 第 3 步: 资源清单（算术全是纯函数, 掷骰只在本阶段发生一次）────────────
      const 计算结果 = computeSettlement(
        {
          评价等级,
          击杀: parseBattleRecord(c.当前副本任务?.主线任务?.说明),
          副本天数,
          基础EXP汇总: 基础.EXP,
          基础UP汇总: 基础.UP,
          锁定RP汇总: 基础.RP,
          使用锁定RP: 基础.有锁定RP,
          完成的支线数: 完成支线数,
          隐藏任务数: 存在条目数(
            快照.隐藏任务清单,
            完成清单.filter(x => x.类别 === '隐藏任务').map(x => x.名称),
          ),
          成就星数: 星数,
          天赋试炼次数: 0,
          职业专属支线条数: 0,
          CR: 快照.当前CR,
          进本CR: 锁.CR,
          主线完成: 快照.主线状态 === '已完成',
          跨季,
          阶位: '一二三四五'[锁.阶数 - 1] + '阶',
          旧周期: 取数字(c.赛季信息?.当前副本周期),
          旧资格分: 快照.旧资格分,
          现实日期: 快照.当前现实日期,
          现实时间: 快照.当前现实时间,
        },
        rollDie,
      );

      // 阶段一产物: 面板与提示词留 null —— 它们含「掉落清单」一行, 此刻拼出来等于替 AI 编「本次没有掉落」
      settlement.value = {
        来源: 结算来源(c),
        快照,
        计算结果,
        完成清单,
        评价依据,
        副本天数,
        掉落物品: null,
        面板: null,
        结算空间提示词: null,
        已写入: false,
        写入完成: false,
      };
      return true;
    } catch (e: any) {
      lastError.value = e.message || '结算失败';
      toastr.error('结算失败: ' + lastError.value);
      return false;
    }
  }

  /**
   * **阶段二: 只为「生成物品」调 AI**, 在阶段一的确定性结果之上补出 `掉落物品`。
   *
   * - **可单独重跑**（视图的「重新结算（重掷物品）」就是它）: 整块替换 `掉落物品`,
   *   并据此**重拼面板与结算空间提示词**（两者的「掉落清单」一行必须跟着变）;
   * - **绝不重算阶段一的任何数值**: 本函数不碰 `快照` / `计算结果` / `完成清单` / `评价依据` /
   *   `副本天数` —— 玩家在画面上看到的评价与资源清单原样不动; 掷的骰只有「物品」这一次;
   * - 写入之后拒绝重掷: 那时存档里已有本次掉落, 再换一份物品就是「画面与存档两份不同源的数」。
   *
   * 喂给 AI 的东西**只有生成物品所需的那些**（见 `buildItemGenPrompt` 的签名）:
   * 完成清单+各自奖励原文 / 评价等级与 CR 态度（掉落加成的档位参考）/ 聊天记录 / 世界书。
   * **不塞任何数值结果**（最终 EXP/UP/RP/PEXP/资格分/倍率都不给）—— 它们对「发什么物品」没有用,
   * 给了只会让 AI 顺手复述甚至据以编物品。
   */
  async function generateItems(): Promise<boolean> {
    const 预览 = settlement.value;
    if (!预览) {
      lastError.value = '请先完成阶段一（第 1~3 步结算）';
      return false;
    }
    if (generatingItems.value || writing.value) return false;
    // 与 writeSettlement 同款: 「已写入」意味着变量已经落进存档（只是回读没核对上）, 同样不许再动
    if (预览.已写入) {
      lastError.value = '本次结算已提交（回读校验失败），不能再重掷物品，请先读存档确认';
      return false;
    }
    if (预览.写入完成) {
      lastError.value = '本次结算已经写入存档，不能再重掷物品';
      return false;
    }

    const forumStore = getForumStore();
    const cfg = getActiveCfg(forumStore.settings);
    if (!cfg.url || !cfg.apiKey) {
      lastError.value = '请先在终端设置中配置 API';
      return false;
    }

    generatingItems.value = true;
    lastError.value = '';
    try {
      const wb = await forumStore.getWorldbookContent();
      const prompt = buildItemGenPrompt(
        完成清单文本(预览.完成清单),
        预览.计算结果.评价等级,
        预览.计算结果.CR态度,
        forumStore.readRecentChat(30),
        wb,
      );
      const raw = await aiGenerate(cfg, prompt, {
        name: 'dungeon_settlement',
        value: JSON.parse(JSON.stringify(z.toJSONSchema(SettlementItemsSchema, { io: 'input' }))),
      });
      // AI 没给掉落物品（或整块缺省）→ 空数组, **不因此整次失败**: 物品是锦上添花,
      // 为它把已经算好的评价与数值一起废掉、让玩家白付一次 AI 费用并重掷一遍, 代价与收益不成比例。
      // 反过来, `extractJSON` 失败仍照旧抛错 —— 那是「AI 根本没回 JSON」, 与「回了但没有物品」不是一回事。
      // 抛错时**不动**旧物品（下面这行赋值在 parse 之后）—— 一次坏回复不该把上一次的掉落抹掉。
      // 先**宽松**取出原始数组, 再交给 `validateDrops` 做归一 + 硬校验 ——
      // 顺序不能反: 严格 schema 会先拒绝 "×2"/"力量"/"2" 这类可归一写法, 归一化就形同虚设。
      const 原始 = extractJSON(raw) as any;
      const 原始掉落 =
        原始 && typeof 原始 === 'object' && Object.prototype.hasOwnProperty.call(原始, '掉落物品')
          ? 原始.掉落物品
          : [];
      // AI 没给掉落物品 → 空数组, **不因此整次失败**（物品是锦上添花）;
      // 给了但不是数组 → validateDrops 立刻响亮拒绝
      const 掉落 = validateDrops(原始掉落);

      预览.掉落物品 = 掉落 as any;   // 重跑即整块替换 = 重掷物品
      const dropWarn = (() => {
        const missing: string[] = [];
        const norm = (s: unknown) => String(s ?? '').replace(/[《》「」【】\s]/g, '');
        const dropNames = (掉落 as any[]).map(d => norm(d?.名称));
        for (const item of 预览.完成清单 ?? []) {
          const m = /【[^】]*】[^：:+]+[：:]\s*([^\n+]+)/.exec(String(item?.奖励 ?? ''));
          if (!m) continue;
          const expected = m[1].trim();
          const expectedNorm = norm(expected);
          if (expectedNorm && !dropNames.some(n => n === expectedNorm || n.includes(expectedNorm) || expectedNorm.includes(n))) {
            missing.push(expected);
          }
        }
        const emptyEquip = (掉落 as any[])
          .filter(
            d =>
              typeof d?.类型 === 'string' &&
              ['武器', '防具', '饰品'].includes(d.类型) &&
              Object.keys(d?.效果 ?? {}).length === 0,
          )
          .map(d => d.名称);
        const parts: string[] = [];
        if (missing.length) parts.push('疑似漏发物品：' + missing.join('、'));
        if (emptyEquip.length) parts.push('装备效果为空：' + emptyEquip.join('、'));
        return parts.join('；');
      })();
      if (dropWarn) {
        lastError.value = '⚠️ 阶段二核对提醒：' + dropWarn + '（建议点「重新结算」重掷后再写入存档）';
        toastr?.warning?.(lastError.value);
      }
      const 判定 = 由预览组装判定(预览);
      预览.面板 = assembleSettlementPanel(预览.计算结果, 判定, 预览.快照);
      预览.结算空间提示词 = buildSettlementEnterPrompt(预览.计算结果, 判定, 预览.快照);
      return true;
    } catch (e: any) {
      lastError.value = e.message || '生成掉落物品失败';
      toastr.error('生成掉落物品失败: ' + lastError.value);
      return false;
    } finally {
      generatingItems.value = false;
    }
  }

  /** 把预览的写入清单落进 MVU。照 writeToSave / writeEnemies 的模式: 逐条 _.set → replaceMvuData → 回读校验 */
  async function writeSettlement(): Promise<boolean> {
    if (writing.value || generatingItems.value) return false;
    const 预览 = settlement.value;
    if (!预览) {
      lastError.value = '请先结算';
      return false;
    }
    // 累加语义下, 同一份预览写第二次 = 整份结算应用两次（数值翻倍且不可撤销）。
    // 视图的 `:disabled` 是第一道; 这里是**不看视图也拦得住**的那一道（光改文案挡不住手快的人）。
    // **先判 `已写入`**: 那个标记同样意味着「变量已经落进存档」, 所以它也必须挡住重复写入 ——
    // 否则「已写入 与 写入完成 互斥」就只是注释里的约定, 而不是代码事实。
    if (预览.已写入) {
      lastError.value = '本次结算已提交（回读校验失败），不能重复写入，请先读存档确认';
      return false;
    }
    if (预览.写入完成) {
      lastError.value = '本次结算已经写入存档，不能重复写入';
      return false;
    }
    // 阶段二没走完就不许写入: 写入会把 `掉落物品` 累加进背包**并清空副本资料**, 而物品清单
    // 此刻还不存在 —— 等写完了再想起来生成, 那些物品已经落不进这次结算了（写入是一次性的）。
    // 这一道是视图 `:disabled` 之外的兜底, fail-closed。
    if (预览.掉落物品 === null) {
      lastError.value = '阶段二的物品还没生成（请先点「生成物品」），现在写入会把本次掉落丢掉';
      return false;
    }

    writing.value = true;
    lastError.value = '';
    // `已提交` = `replaceMvuData` 是否已经返回（= 变量已经落进存档）。**必须带到 catch**,
    // 因为本模块是累加语义: 失败后再点一次会让 EXP/UP/RP/PEXP/资格分整个翻倍, 且不可撤销。
    let 已提交 = false;
    try {
      await waitGlobalInitialized('Mvu');
      // 与竞技场写「当前敌人」/ writeToSave 一致的楼层探测: 全局脚本 iframe 无楼层上下文时回退最新楼层
      let message_id: number | 'latest' = -1;
      try {
        const mid = typeof getCurrentMessageId === 'function' ? getCurrentMessageId() : -1;
        if (mid && mid !== -1) message_id = mid;
      } catch (_) {}

      if (settlement.value !== 预览 || !预览.来源?.聊天 || 预览.来源.聊天 !== 当前聊天id()) {
        throw new Error('聊天或预览已切换，请重新结算');
      }
      // 先检查实际提交目标，避免在共享引用上留下未提交的奖励或标记。
      const mvu = _.cloneDeep(Mvu.getMvuData({ type: 'message', message_id }));
      const live = mvu.stat_data?.契约者;
      if (!live) throw new Error('当前楼层没有契约者数据');
      const 当前快照 = readSettlementSnapshot(live);
      if (!当前快照?.场次 || !_.isEqual(当前快照.场次.锁, 预览.快照.场次?.锁)) {
        throw new Error('结算场次已改变，请重新预览');
      }
      if (!_.isEqual(预览.来源, 结算来源(live)) || !_.isEqual(预览.快照, 当前快照)) {
        throw new Error('结算快照已变化，请重新预览');
      }
      const 当前背包 = _.get(mvu, ['stat_data', '契约者', '背包']) as Record<string, any> | undefined;
      const writes = buildSettlementWrites(预览.计算结果, 由预览组装判定(预览), 预览.快照, 当前背包);
      for (const w of writes) {
        if (是零数量(w.路径, w.值)) continue;
        // 数组路径: 物品名 / 角色名可能含「.」(如 J.K.罗琳), 不能走字符串路径
        _.set(mvu, ['stat_data', '契约者', ...w.路径], w.值);
      }

      // 这一对赋值之间是唯一的窗口: 之后变量就一定在存档里了（无论回读校验过不过）。
      // 把 已提交 夹在 replaceMvuData 两侧, 是为了让「没写」与「写了但没核对上」在 catch 里可分辨。
      已提交 = false;
      // 系统日志（#5）：与本次结算同一事务落档，AI 由此知道这轮副本的收获（数值与写入同源）
      const c0 = 预览.计算结果;
      pushSyslog(
        mvu,
        `你完成了副本「${预览.快照.副本名称}」的结算：EXP +${c0.最终EXP}、UP +${c0.最终UP}、RP +${c0.RP}、PEXP +${c0.PEXP}`,
      );
      await Mvu.replaceMvuData(mvu, { type: 'message', message_id });
      已提交 = true;

      // 回读校验: MVU 按注册的 zod schema 处理写入, 未声明的键会被静默剥掉 —— 这里主动暴露, 避免"看起来写成功"
      const after = Mvu.getMvuData({ type: 'message', message_id });
      const 回读说明 = after.stat_data?.契约者?.当前副本任务?.主线任务?.说明;
      if (解析本场(回读说明)?.状态 !== '已结' || 回读说明 !== 当前快照.场次.说明) {
        throw new Error('已结标记回读失败');
      }
      for (const w of writes) {
        // 0 数量是 no-op（卡 schema 自己就会把该条目丢掉）, 不写也不校验 —— 否则这里会误报「写入未生效」
        if (是零数量(w.路径, w.值)) continue;
        if (_.get(after, ['stat_data', '契约者', ...w.路径]) === undefined) {
          throw new Error('写入未生效: 字段名与存档 schema 不匹配 → ' + w.路径.join('.'));
        }
      }

      // 保留已结预览，供复制与后续离本叙事使用。
      toastr.success('副本结算已写入');
      // ⚠️ 顺序要紧: `写入完成` 必须落在 `toastr.success` **之后**。
      // 两者在同一个 try 里 —— 若 toastr 抛错（全局缺失/异常）, 控制权会走 catch, 而那时
      // `已提交` 已是 true, catch 会给预览打上 `已写入`（回读失败）标记。若这里先打了 `写入完成`,
      // 一次回读**通过**的写入就会同时带上两个标记: 提示谎报「回读校验失败」、放弃被禁（预览清不掉）、
      // 而填入口却仍可点（`!写入完成` 为 false）—— 「已写入态关闭填入口」的设计随之失效。
      // 放在 toastr 之后, 该场景只会退化成一次保守的回读失败态（两个标记互斥, 一律不放行）。
      预览.写入完成 = true;
      return true;
    } catch (e: any) {
      const 原因 = e?.message || String(e);
      if (已提交) {
        // 变量**已经写进去了**, 只是回读没核对上。既不能谎报成功, 也绝不能让玩家直接重试 ——
        // 累加语义下重试 = 整份结算应用第二次。标记预览并锁住写入入口（光改文案挡不住手快的人）。
        预览.已写入 = true;
        lastError.value = '变量已写入存档，但回读校验失败（' + 原因 + '）。请先读存档确认，不要直接重试';
        toastr.error('变量已写入存档，但回读校验失败，请先读存档确认: ' + 原因);
      } else {
        // 写入根本没发生（含 buildSettlementWrites 的校验抛错、Mvu 初始化失败）—— 可以安全重试
        lastError.value = 原因 || '写入结算失败';
        toastr.error('写入结算失败: ' + lastError.value);
      }
      return false;
    } finally {
      writing.value = false;
    }
  }

  /**
   * 把「进入回廊结算空间」的提示词填入酒馆输入框, **只填入、不发送**。
   *
   * 照 `useDungeonGenStore.fillInput` 同款: 先直接操作输入框并派发 input 事件（行为可预测）,
   * 失败再退回 STScript `/setinput`（换行会截断命令, 故压成单行）。
   *
   * 守卫与副本生成的那一支同款, 但更严一档: 只有**写入成功且回读校验通过**（`写入完成`）才放行。
   * 理由: 本模块是累加语义, 回读失败（`已写入`）意味着画面上的数与存档里的数**可能不同源** ——
   * 那种状态下把「结算已完成、数字是这些」讲给 AI 听, 正是本模块最忌讳的「两份不同源的数」。
   */
  async function fillInput(): Promise<boolean> {
    const 预览 = settlement.value;
    if (!预览) {
      lastError.value = '请先结算';
      return false;
    }
    // 先判 `已写入`（回读失败）: 它同样意味着变量已经落进存档, 但画面上的数与存档里的数
    // **可能不同源** —— 把「结算已完成、数字是这些」讲给 AI 听正是本模块最忌讳的事, 不放行。
    if (预览.已写入) {
      lastError.value = '本次结算已提交但回读校验失败，请先读存档确认，再填入输入框';
      toastr.info('请先读存档确认（明细见上方红框），不要直接重试结算');
      return false;
    }
    if (!预览.写入完成) {
      lastError.value = '请先写入存档，再填入输入框';
      toastr.info('请先点「确认结算」');
      return false;
    }
    if (预览.来源.聊天 !== 当前聊天id()) {
      lastError.value = '聊天已切换，不能填入其他聊天的结算结果';
      return false;
    }
    const text = 预览.结算空间提示词;
    if (!text) {
      // 走不到: 上面已要求 `写入完成`, 而写入前必过「阶段二已生成」那道守卫。
      // 留着是为了 `null` 不漏进 `$ta.val(null)`（那会把提示词填成 "null" 发出去）。
      lastError.value = '该预览没有结算空间提示词（阶段二尚未生成）';
      return false;
    }
    lastError.value = '';
    try {
      const $ta = $('#send_textarea');
      if ($ta.length === 0) throw new Error('未找到输入框 #send_textarea');
      $ta.val(text).trigger('input');
      toastr.success('已填入输入框');
      return true;
    } catch (e: any) {
      try {
        await triggerSlash('/setinput ' + text.replace(/\r?\n/g, ' '));
        toastr.success('已填入输入框');
        return true;
      } catch (_) {
        lastError.value = e?.message || '填入输入框失败';
        toastr.error('填入输入框失败: ' + lastError.value);
        return false;
      }
    }
  }

  return {
    settlement,
    generatingItems,
    writing,
    lastError,
    computeSettlementStage1,
    generateItems,
    writeSettlement,
    fillInput,
    reset,
  };
});
