// cloudflare/wxhl-cygf/page-lib.js
// 工坊页面的逻辑层：纯 JS ES module，浏览器直接 import，vitest 直接测。
// 桥协议与常量与宿主 src/wxhl-cygf/ 一一对应——改协议两边同步。

export const BRIDGE_CHANNEL = 'wxhl-workshop:worldbook';
export const WORKSHOP_WORLDBOOK = '无限回廊mod';
export const AGREEMENT_KEY = 'wxhl_cygf_agreement';

// ==================== 桥客户端 ====================
export function createBridgeClient({ parentWindow, selfWindow, timeoutMs = 30000 } = {}) {
  let seq = 0;
  const pending = new Map();
  const onMessage = event => {
    // 这里**故意不校验 event.source / event.origin**：
    // 宿主脚本跑在酒馆页面的**兄弟 iframe** 里，它回包时 event.source 是那个脚本 iframe，
    // 永远不会等于本页面的 window.parent（酒馆主窗口）—— 加这个守卫会把所有合法回包拦死
    // （2026-10-11 踩过：页面永远显示「未检测到宿主脚本」）。
    // 配对只靠 channel + kind + 每次请求唯一的 id；两份参考实现也都是这么做的。
    const d = event?.data;
    if (!d || d.channel !== BRIDGE_CHANNEL || d.kind !== 'response') return;
    const entry = pending.get(d.id);
    if (!entry) return;
    pending.delete(d.id);
    clearTimeout(entry.timer);
    if (d.ok) entry.resolve(d.payload);
    else entry.reject(new Error(d.error || '桥接调用失败'));
  };
  selfWindow.addEventListener('message', onMessage);
  return {
    // options.timeoutMs 可给单次调用放宽（AI 生成动辄几十秒，默认 30s 会被误杀）
    request(action, payload = {}, options = {}) {
      const id = `r${++seq}-${Math.random().toString(36).slice(2, 8)}`;
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          pending.delete(id);
          reject(new Error(`桥接请求超时（${action}）：宿主脚本未响应——请确认是从酒馆内的「创意工坊」按钮打开本页面`));
        }, options.timeoutMs ?? timeoutMs);
        pending.set(id, { resolve, reject, timer });
        parentWindow.postMessage({ channel: BRIDGE_CHANNEL, kind: 'request', id, action, payload }, '*');
      });
    },
    destroy() {
      selfWindow.removeEventListener('message', onMessage);
      for (const entry of pending.values()) {
        clearTimeout(entry.timer);
        entry.reject(new Error('桥接已销毁'));
      }
      pending.clear();
    },
  };
}

// ==================== 条目映射（扩展包条目 → 酒馆世界书条目） ====================
const POSITION_MAP = {
  before_char: 'before_character_definition',
  after_char: 'after_character_definition',
  at_depth: 'at_depth',
};

export function mapExtensionEntry(entry) {
  return {
    name: entry.name,
    enabled: entry.enabled !== false,
    strategy: {
      type: entry.constant ? 'constant' : 'selective',
      keys: entry.keys ?? [],
      keys_secondary: { logic: 'and_any', keys: entry.keysSecondary ?? [] },
      scan_depth: 'same_as_global',
    },
    position: {
      type: POSITION_MAP[entry.position ?? 'after_char'],
      role: 'system',
      depth: entry.depth ?? 0,
      order: entry.order ?? 100,
    },
    content: entry.content,
    probability: entry.probability ?? 100,
    recursion: {
      prevent_incoming: !!entry.preventRecursion,
      prevent_outgoing: !!entry.excludeRecursion,
      delay_until: null,
    },
    effect: { sticky: entry.sticky ?? null, cooldown: entry.cooldown ?? null, delay: entry.delay ?? null },
    // sourceId 等由宿主按 sourceMeta 盖章；这里留空骨架保持形状
    extra: { wxhlWorkshop: { sourceId: '', sourceType: 'extension', version: '', title: '' } },
  };
}

/** 酒馆世界书条目的空骨架（sourceId/sourceType 等由宿主按 sourceMeta 盖章） */
function blankEntry() {
  return {
    name: '',
    enabled: true,
    strategy: { type: 'selective', keys: [], keys_secondary: { logic: 'and_any', keys: [] }, scan_depth: 'same_as_global' },
    position: { type: 'after_character_definition', role: 'system', depth: 0, order: 100 },
    content: '',
    probability: 100,
    recursion: { prevent_incoming: false, prevent_outgoing: false, delay_until: null },
    effect: { sticky: null, cooldown: null, delay: null },
    extra: { wxhlWorkshop: { sourceId: '', sourceType: '', version: '', title: '' } },
  };
}

/** 五个并列分类的显示名——与包契约 pack/manifest.ts 的 PACK_TYPE_LABEL 一一对应 */
export const PACK_TYPE_LABEL = { dungeon: '副本', event: '事件', mechanism: '机制拓展', build: '构筑', persona: '人设' };

// ==================== 渲染模板（构筑/人设/副本 → 条目正文） ====================
function renderSkills(技能表) {
  const lines = Object.entries(技能表 ?? {}).map(([名, s]) => {
    const 效果 = Object.entries(s.效果 ?? {})
      .map(([k, v]) => `${k}：${typeof v === 'string' ? v : JSON.stringify(v)}`)
      .join('；');
    return `· ${名}（${s.类型 ?? '主动'}${s.消耗 ? `，消耗 ${s.消耗}` : ''}${s.冷却 ? `，冷却 ${s.冷却}` : ''}）${效果 ? `：${效果}` : ''}`;
  });
  return lines.length ? lines.join('\n') : '无';
}

function renderEffects(效果) {
  const parts = Object.entries(效果 ?? {}).map(([k, v]) => `${k}：${v}`);
  return parts.length ? `—— ${parts.join('；')}` : '';
}

function renderEquipment(装备) {
  return (
    Object.entries(装备 ?? {})
      .map(([槽, e]) => (e && e.名称 && e.名称 !== '无' ? `· ${槽}：${e.名称}（${e.品质 ?? '无'}·${e.阶位 ?? '无'}${e.伤害骰 && e.伤害骰 !== '无' ? `，伤害骰 ${e.伤害骰}` : ''}${e.倍率 ? `，倍率 ${e.倍率}` : ''}${e.主属性加成 ? `，主属性+${e.主属性加成}` : ''}）` : null))
      .filter(Boolean)
      .join('\n') || '无'
  );
}

/** 构筑：只印属性分配方向（不给具体数值），技能/装备沿用一期排版 */
export function renderBuildEntry(build) {
  const 方向 = build.属性分配方向 ?? {};
  return [
    `【构筑】${build.构筑名}`,
    `定位：${build.定位}`,
    `属性分配方向：主 ${方向.主属性 ?? '无'} / 副 ${方向.副属性 ?? '无'}`,
    build.天赋?.名称 && build.天赋.名称 !== '无' ? `天赋：${build.天赋.名称}（${build.天赋.品质 ?? ''}）${renderEffects(build.天赋.效果)}` : null,
    build.血统?.名称 && build.血统.名称 !== '无' ? `血统：${build.血统.名称}（${build.血统.品质 ?? ''}）${renderEffects(build.血统.效果)}` : null,
    build.称号?.名称 && build.称号.名称 !== '无' ? `称号：${build.称号.名称}${renderEffects(build.称号.效果)}` : null,
    build.职业?.名称 && build.职业.名称 !== '无' ? `职业：${build.职业.名称}（${build.职业.稀有度 ?? ''}）` : null,
    `通用技能：\n${renderSkills(build.通用技能)}`,
    `主要装备：\n${renderEquipment(build.主要装备)}`,
    Object.keys(build.背包建议 ?? {}).length
      ? `背包建议：\n${Object.entries(build.背包建议).map(([名, it]) => `· ${名} ×${it.数量 ?? 1}${it.描述 ? `：${it.描述}` : ''}`).join('\n')}`
      : null,
  ]
    .filter(Boolean)
    .join('\n');
}

/** 人设：五要素 + 外观三件套 +（可选）构筑方向或嵌构筑 */
export function renderPersonaEntry(persona) {
  const 外观 = persona.外观 ?? {};
  const 外观行 = [
    外观.外貌 ? `外貌：${外观.外貌}` : null,
    外观.衣着 ? `衣着：${外观.衣着}` : null,
    外观.装备幻化 ? `装备幻化：${外观.装备幻化}` : null,
  ].filter(Boolean);
  return [
    `【人设】${persona.角色名}`,
    persona.性格 ? `性格：${persona.性格}` : null,
    persona.爱好?.length ? `爱好：${persona.爱好.join('、')}` : null,
    persona.厌恶?.length ? `厌恶：${persona.厌恶.join('、')}` : null,
    `背景故事：\n${persona.背景故事}`,
    外观行.length ? `外观：\n${外观行.join('\n')}` : null,
    persona.构筑方向 ? `构筑方向：${persona.构筑方向}` : null,
    persona.构筑 ? `构筑详情：\n${renderBuildEntry(persona.构筑)}` : null,
  ]
    .filter(Boolean)
    .join('\n');
}

function renderDungeonTask(任务) {
  return `· ${任务?.名称 ?? ''}${任务?.说明 ? `：${任务.说明}` : ''}${任务?.奖励 ? `（奖励：${任务.奖励}）` : ''}`;
}

function renderDungeonAchievement(成就) {
  return `· ${成就?.名称 ?? ''}${成就?.难度 ? `（${成就.难度}）` : ''}${成就?.说明 ? `：${成就.说明}` : ''}${成就?.奖励 ? `（奖励：${成就.奖励}）` : ''}`;
}

/** 副本：按 spec 4.1 字段排版，末节「GM 指导」 */
export function renderDungeonEntry(dungeon) {
  return [
    `【副本】${dungeon.副本名称}`,
    `类型：${dungeon.副本类型}\u3000基准等级：${dungeon.基准等级}\u3000时间限制：${dungeon.时间限制}`,
    `背景设定：\n${dungeon.背景设定}`,
    `地图与区域：\n${dungeon.地图与区域}`,
    `敌人配置：\n${dungeon.敌人配置}`,
    `主线任务：\n${renderDungeonTask(dungeon.主线任务)}`,
    dungeon.支线任务?.length ? `支线任务：\n${dungeon.支线任务.map(renderDungeonTask).join('\n')}` : null,
    dungeon.世界事件?.length ? `世界事件：\n${dungeon.世界事件.map(renderDungeonTask).join('\n')}` : null,
    dungeon.隐藏任务?.length ? `隐藏任务：\n${dungeon.隐藏任务.map(renderDungeonTask).join('\n')}` : null,
    dungeon.成就?.length ? `成就：\n${dungeon.成就.map(renderDungeonAchievement).join('\n')}` : null,
    `GM 指导：\n${dungeon.GM指导}`,
  ]
    .filter(Boolean)
    .join('\n');
}

// ==================== 封面回退 ====================
// 深色底 + 🧩 的内联 SVG 占位图（URL 编码进 data: URI，绝不出破图）
export const COVER_PLACEHOLDER =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="240" viewBox="0 0 400 240">' +
      '<rect width="400" height="240" fill="#1f2430"/>' +
      '<text x="200" y="128" font-size="72" text-anchor="middle" dominant-baseline="central">🧩</text>' +
      '</svg>',
  );

/** 干净的 http(s) 封面链接原样返回；空串/非法（含 javascript:）回退内置占位图 */
export function coverOrPlaceholder(cover) {
  return typeof cover === 'string' && /^https?:\/\/[^\s"'<>\\]+$/.test(cover) ? cover : COVER_PLACEHOLDER;
}

// ==================== 包 → 条目 ====================
export function sourceMetaOf(pack) {
  return { sourceId: pack.id, sourceType: pack.type, version: pack.version, title: pack.name };
}

export function packToWorldbookEntries(pack) {
  const label = PACK_TYPE_LABEL[pack.type] ?? '内容';
  const prefix = entry => `[回廊mod][${label}]${pack.name}·${entry.name}`;
  if (pack.type === 'mechanism') {
    return (pack.条目 ?? []).map(e => ({ ...mapExtensionEntry(e), name: prefix(e) }));
  }
  if (pack.type === 'event') {
    const list = (pack.事件条目 ?? []).map(e => {
      const entry = { ...mapExtensionEntry(e), name: e.name }; // 事件名保持原样（控制器按名取）
      if (e.name.startsWith('EJS/')) entry.strategy.type = 'constant'; // 控制器必须常驻才跑得到
      return entry;
    });
    if (pack.控制器条目) {
      list.push({ ...blankEntry(), name: pack.控制器条目.名称, content: pack.控制器条目.正文, strategy: { type: 'constant', keys: [], keys_secondary: { logic: 'and_any', keys: [] }, scan_depth: 'same_as_global' } });
    }
    return list;
  }
  if (pack.type === 'dungeon') {
    const list = [
      {
        ...blankEntry(),
        name: `[回廊mod][副本]${pack.name}`,
        strategy: { type: 'selective', keys: [pack.副本名称], keys_secondary: { logic: 'and_any', keys: [] }, scan_depth: 'same_as_global' },
        content: renderDungeonEntry(pack),
      },
    ];
    for (const e of pack.额外条目 ?? []) list.push({ ...mapExtensionEntry(e), name: prefix(e) });
    return list;
  }
  const payload = pack.type === 'build' ? pack.build : pack.persona;
  const keys = pack.type === 'build' ? [payload.构筑名] : [payload.角色名];
  return [
    {
      ...blankEntry(),
      name: `[回廊mod][${label}]${pack.name}`,
      strategy: { type: 'selective', keys, keys_secondary: { logic: 'and_any', keys: [] }, scan_depth: 'same_as_global' },
      content: pack.type === 'build' ? renderBuildEntry(payload) : renderPersonaEntry(payload),
    },
  ];
}

// ==================== 已装状态 ====================
export function computeInstalled(entries) {
  const map = new Map();
  for (const entry of entries ?? []) {
    const meta = entry?.extra?.wxhlWorkshop;
    if (!meta?.sourceId) continue;
    const prev = map.get(meta.sourceId) ?? { version: meta.version ?? '', count: 0 };
    map.set(meta.sourceId, { version: meta.version ?? prev.version, count: prev.count + 1 });
  }
  return map;
}

// ==================== API 封装 ====================
async function callApi(path, options) {
  const res = await fetch(path, options);
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* 非 JSON 响应 */
  }
  if (!res.ok) {
    const error = new Error(data?.error || `请求失败（HTTP ${res.status}）`);
    // 带上状态码：页面靠它区分「密钥不对（403）」与网络故障——403 才清掉记住的密钥
    error.status = res.status;
    throw error;
  }
  return data;
}

const jsonPost = body => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

export const api = {
  list: params => callApi(`/api/packs?${new URLSearchParams(Object.entries(params ?? {}).filter(([, v]) => v))}`),
  get: id => callApi(`/api/packs/${id}`),
  upload: pack => callApi('/api/packs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(pack) }),
  update: (id, manageKey, pack) =>
    callApi(`/api/packs/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ manageKey, pack }) }),
  uploadForm: form => callApi('/api/packs', { method: 'POST', body: form }), // FormData：浏览器自己带 multipart boundary，不能手设 Content-Type
  updateForm: (id, form) => callApi('/api/packs/' + id, { method: 'PUT', body: form }),
  remove: (id, manageKey) =>
    callApi(`/api/packs/${id}`, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ manageKey }) }),
  // 管理端点：纯 HTTP，键在请求体里；密钥不对时服务端回 403
  adminList: key => callApi('/api/admin/list', jsonPost({ key })),
  adminDelete: (key, ids) => callApi('/api/admin/delete', jsonPost({ key, ids })),
  adminResetKey: (key, id) => callApi('/api/admin/reset-key', jsonPost({ key, id })),
};

// ==================== 免责声明 ====================
export function isAgreementAccepted(storage) {
  try {
    return storage.getItem(AGREEMENT_KEY) === '1';
  } catch {
    return false;
  }
}

export function acceptAgreement(storage) {
  try {
    storage.setItem(AGREEMENT_KEY, '1');
  } catch {
    /* 隐私模式下写不进就算了——下次再弹一次 */
  }
}

// ==================== 世界书 JSON 导入（移植自用户提供补丁 worldbook-json-import.mjs） ====================
// 纯转换：绝不执行世界书内容，也绝不碰 DOM。整次拒绝——任一条目有工坊不支持的设置，
// 整次导入抛错并点名，绝不静默跳过单条或偷偷改设置。
export const MAX_IMPORT_BYTES = 10 * 1024 * 1024;
export const MAX_IMPORT_ENTRIES = 2000;

const IMPORT_POSITIONS = new Map([[0, 'before_char'], [1, 'after_char'], [4, 'at_depth']]);
const KNOWN_WORLDBOOK_FIELDS = new Set([
  'uid', 'displayIndex', 'comment', 'name', 'content', 'key', 'keysecondary',
  'constant', 'disable', 'selective', 'selectiveLogic', 'position', 'role',
  'depth', 'order', 'probability', 'useProbability', 'sticky', 'cooldown', 'delay',
  'preventRecursion', 'excludeRecursion', 'vectorized', 'ignoreBudget',
  'matchPersonaDescription', 'matchCharacterDescription', 'matchCharacterPersonality',
  'matchCharacterDepthPrompt', 'matchScenario', 'matchCreatorNotes',
  'delayUntilRecursion', 'outletName', 'group', 'groupOverride', 'groupWeight',
  'scanDepth', 'caseSensitive', 'matchWholeWords', 'useGroupScoring', 'automationId',
  'characterFilterNames', 'characterFilterTags', 'characterFilterExclude',
  'triggers', 'addMemo', 'extensions', 'characterFilter',
]);
const UNSUPPORTED_NONEMPTY_FIELDS = [
  'vectorized', 'ignoreBudget', 'matchPersonaDescription', 'matchCharacterDescription',
  'matchCharacterPersonality', 'matchCharacterDepthPrompt', 'matchScenario', 'matchCreatorNotes',
  'delayUntilRecursion', 'outletName', 'group', 'automationId', 'characterFilterNames',
  'characterFilterTags', 'characterFilterExclude', 'triggers', 'extensions', 'characterFilter',
];
const UNSUPPORTED_IF_PRESENT = ['scanDepth', 'caseSensitive', 'matchWholeWords'];
const GLOBAL_UNSUPPORTED = ['scan_depth', 'token_budget', 'recursive_scanning', 'extensions'];

const isPlainObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const hasOwn = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

function hasData(value) {
  if (value === undefined || value === null || value === false || value === 0 || value === '') return false;
  if (Array.isArray(value)) return value.length > 0;
  if (isPlainObject(value)) return Object.keys(value).length > 0;
  return true;
}

function importBool(entry, field, fallback) {
  if (!hasOwn(entry, field)) return fallback;
  if (typeof entry[field] !== 'boolean') throw new Error(`${field} 必须是布尔值`);
  return entry[field];
}

function importNumber(entry, field, fallback, { integer = true, min = -Infinity, max = Infinity } = {}) {
  if (!hasOwn(entry, field)) return fallback;
  const value = entry[field];
  if (typeof value !== 'number' || !Number.isFinite(value) || (integer && !Number.isInteger(value)) || value < min || value > max) {
    throw new Error(`${field} 的数值不合法`);
  }
  return value;
}

function importNullableNumber(entry, field) {
  if (entry[field] === undefined || entry[field] === null) return null;
  return importNumber(entry, field, null, { min: 0 });
}

function importKeywords(entry, field) {
  if (!hasOwn(entry, field)) return [];
  if (!Array.isArray(entry[field]) || entry[field].some(word => typeof word !== 'string' || word.length === 0)) {
    throw new Error(`${field} 必须是非空字符串组成的数组`);
  }
  return [...entry[field]];
}

function checkUnsupportedSettings(entry, constant, secondaryKeys, position) {
  const unsupported = [];
  for (const field of UNSUPPORTED_NONEMPTY_FIELDS) {
    if (hasData(entry[field])) unsupported.push(field);
  }
  // 显式给出的逐条覆盖值不同于继承宿主全局设置（包括 false 与 0）：当前包无对应字段。
  for (const field of UNSUPPORTED_IF_PRESENT) {
    if (entry[field] !== undefined && entry[field] !== null) unsupported.push(field);
  }
  if (!constant && secondaryKeys.length > 0 && importBool(entry, 'selective', true) && (entry.selectiveLogic ?? 0) !== 0) {
    unsupported.push('selectiveLogic（工坊仅支持 AND ANY）');
  }
  if (position === 4 && (entry.role ?? 0) !== 0) unsupported.push('role（工坊仅支持 system）');
  for (const key of Object.keys(entry)) if (!KNOWN_WORLDBOOK_FIELDS.has(key)) unsupported.push(key);
  if (unsupported.length) throw new Error('当前工坊不能保留这些设置：' + unsupported.join('、'));
}

function convertWorldbookEntry(entry, index) {
  if (!isPlainObject(entry)) throw new Error('条目必须是对象');
  if (typeof entry.content !== 'string' || entry.content.length === 0) throw new Error('正文为空或不是字符串');
  if (!['key', 'comment', 'uid', 'disable'].some(key => hasOwn(entry, key))) {
    throw new Error('不是酒馆原生世界书条目；请在酒馆的世界书管理中导出 JSON');
  }
  const keys = importKeywords(entry, 'key');
  const secondary = importKeywords(entry, 'keysecondary');
  const constant = importBool(entry, 'constant', false);
  const position = importNumber(entry, 'position', 0);
  if (!IMPORT_POSITIONS.has(position)) throw new Error(`插入位置 ${position} 暂不受工坊支持（仅支持角色定义前、后和指定深度）`);
  checkUnsupportedSettings(entry, constant, secondary, position);
  if (!constant && keys.length === 0) throw new Error('绿灯条目没有主关键词，当前工坊服务器不接受此格式（禁用条目也一样）');
  if (entry.comment !== undefined && typeof entry.comment !== 'string') throw new Error('comment 必须是字符串');
  if (entry.name !== undefined && typeof entry.name !== 'string') throw new Error('name 必须是字符串');
  const sourceName = (entry.comment || entry.name || '').trim();
  const name = sourceName || `条目 ${index + 1}`;
  return {
    generatedName: !sourceName,
    entry: {
      name,
      // 正文（含 EJS/HTML 与换行）逐字以字符串保留。
      content: entry.content,
      enabled: !importBool(entry, 'disable', false),
      constant,
      keys,
      // selective 为 false 时，未使用的次要关键词不影响原作。
      keysSecondary: importBool(entry, 'selective', true) ? secondary : [],
      position: IMPORT_POSITIONS.get(position),
      depth: importNumber(entry, 'depth', 4, { min: 0 }),
      order: importNumber(entry, 'order', 100),
      probability: importBool(entry, 'useProbability', true) ? importNumber(entry, 'probability', 100, { integer: false, min: 0, max: 100 }) : 100,
      preventRecursion: importBool(entry, 'preventRecursion', false),
      excludeRecursion: importBool(entry, 'excludeRecursion', false),
      sticky: importNullableNumber(entry, 'sticky'),
      cooldown: importNullableNumber(entry, 'cooldown'),
      delay: importNullableNumber(entry, 'delay'),
    },
  };
}

export function parseWorldbookJson(text, filename = '世界书.json') {
  if (typeof text !== 'string') throw new Error('无法读取文件文本');
  if (new TextEncoder().encode(text).byteLength > MAX_IMPORT_BYTES) throw new Error('文件过大，请使用 10 MB 以内的世界书 JSON');
  let book;
  try { book = JSON.parse(text.replace(/^\uFEFF/, '')); }
  catch { throw new Error('JSON 格式不正确，请选择从酒馆导出的世界书文件'); }
  if (!isPlainObject(book) || (!isPlainObject(book.entries) && !Array.isArray(book.entries))) {
    throw new Error('未找到 entries；请选择世界书 JSON，角色卡或酒馆脚本 JSON 不适用');
  }
  for (const field of GLOBAL_UNSUPPORTED) {
    if (hasData(book[field])) throw new Error(`世界书全局设置 ${field} 暂不能由当前工坊保留`);
  }
  const rawEntries = Object.values(book.entries);
  if (!rawEntries.length) throw new Error('世界书没有条目');
  if (rawEntries.length > MAX_IMPORT_ENTRIES) throw new Error(`条目过多，单次最多导入 ${MAX_IMPORT_ENTRIES} 条`);
  const entries = [], errors = [];
  let generatedNames = 0;
  for (const [index, raw] of rawEntries.entries()) {
    try {
      const converted = convertWorldbookEntry(raw, index);
      entries.push(converted.entry);
      generatedNames += Number(converted.generatedName);
    } catch (error) {
      const title = typeof raw?.comment === 'string' && raw.comment.trim() ? raw.comment.trim() : `条目 ${index + 1}`;
      errors.push(`${title}：${error.message}`);
    }
  }
  if (errors.length) {
    throw new Error(`尚未导入，原草稿已保留。有 ${errors.length} 条条目需要处理：\n` + errors.slice(0, 10).join('\n') + (errors.length > 10 ? '\n（仅显示前 10 条）' : ''));
  }
  return {
    name: (typeof book.name === 'string' && book.name.trim()) || filename.replace(/\.json$/i, ''),
    entries,
    summary: { total: entries.length, disabled: entries.filter(entry => !entry.enabled).length, generatedNames },
  };
}

// ==================== 构筑：粘贴变量捕捉 + 属性方向推导（spec §10.5） ====================
const ATTR_ORDER = ['STR', 'AGI', 'CON', 'PER'];

/** 由四维数值推导主/副属性（最大为主、次大为副；并列按 STR>AGI>CON>PER；缺值回 STR/无） */
export function deriveAttributeDirection(属性基础) {
  if (!属性基础) return { 主属性: 'STR', 副属性: '无' };
  const 排序 = [...ATTR_ORDER].sort((a, b) => {
    const diff = (Number(属性基础[b]) || 0) - (Number(属性基础[a]) || 0);
    return diff !== 0 ? diff : ATTR_ORDER.indexOf(a) - ATTR_ORDER.indexOf(b);
  });
  return { 主属性: 排序[0], 副属性: 排序[1] ?? '无' };
}

/** 契约者/实体身上已知的字段名——用来「认字」而不是枚举形状 */
const CONTRACTOR_KEYS = ['头部', '属性', '衍生属性', '职业', '通用技能', '装备', '特殊资源', '状态', '背包', '外貌', '构筑', '好感度'];

const ATTR_KEYS = ['STR', 'AGI', 'CON', 'PER'];

/** 四维：从数组/对象里捡出 STR/AGI/CON/PER（缺的补 5） */
function pickAttributes(node) {
  const 候选 = [node?.属性?.基础, node?.属性, node?.属性基础, node];
  for (const c of 候选) {
    if (isRecord(c) && ATTR_KEYS.some(k => k in c)) {
      return Object.fromEntries(ATTR_KEYS.map(k => [k, Number(c[k]) || 5]));
    }
  }
  return null;
}

const isRecord = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const looksLikeBuild = v => isRecord(v) && ('构筑名' in v || '定位' in v);

/** 按字段名到各处捡出构筑载荷（不假设层级：等级/阶位在顶上或 头部 下都行，四维同理） */
function buildFromAnywhere(source, nameHint = '') {
  const 头部 = isRecord(source.头部) ? source.头部 : source;
  const 职业 = isRecord(source.职业) ? source.职业 : {};
  const 称号 = (头部.称号 && (头部.称号.当前称号 ?? 头部.称号)) || source.称号 || {};
  const 属性基础 = pickAttributes(source) ?? { STR: 5, AGI: 5, CON: 5, PER: 5 };
  const 名字 =
    nameHint ||
    (头部.姓名 && String(头部.姓名).trim()) ||
    (职业.名称 && 职业.名称 !== '无' ? 职业.名称 : '') ||
    '未命名构筑';
  const 通用技能 = source.通用技能 ?? source.技能 ?? {};
  const 装备 = source.装备 ?? source.主要装备 ?? {};
  return {
    构筑名: 名字,
    定位:
      source.构筑 && source.构筑 !== '无'
        ? source.构筑
        : 职业.职业简介 && 职业.职业简介 !== '无'
          ? 职业.职业简介
          : '未填写',
    等级: Number(头部.等级 ?? source.等级) || 1,
    阶位: 头部.阶位 ?? source.阶位 ?? '一阶',
    属性基础,
    属性分配方向: deriveAttributeDirection(属性基础),
    天赋: 头部.天赋 ?? source.天赋 ?? {},
    血统: 头部.血统 ?? source.血统 ?? {},
    称号,
    职业,
    通用技能,
    主要装备: 装备,
    背包建议: source.背包建议 ?? source.背包 ?? {},
  };
}

/** 「认字」打分：这棵子树里有几个已知契约者字段 */
function contractorScore(node) {
  if (!isRecord(node)) return 0;
  // 已知键名 + 四维（平铺形态常常只有四维与职业，光数键名会误判成「信息太少」）
  return CONTRACTOR_KEYS.filter(k => k in node).length + (pickAttributes(node) ? 2 : 0);
}

/** 深度优先找最像契约者/实体的子树（字段最多者胜） */
function pickRichest(root) {
  let best = null;
  const walk = (node, depth, keyHint) => {
    if (depth > 6) return;
    if (Array.isArray(node)) {
      node.forEach(v => walk(v, depth + 1, keyHint));
      return;
    }
    if (!isRecord(node)) return;
    const score = contractorScore(node);
    // 注意：外层键名（如 契约者 / stat_data）是容器名，不能当实体名用
    if (score > 0 && (!best || score > best.score)) best = { node, score };
    for (const [k, v] of Object.entries(node)) {
      if (isRecord(v) || Array.isArray(v)) walk(v, depth + 1, k);
    }
  };
  walk(root, 0, '');
  return best;
}

/**
 * 按 path 回放 MVU 指令，拼出一个对象（用于逐字段 replace 那种复制形态）。
 * path 形如 '/契约者/头部/姓名'；支持 replace/insert/set/assign/add 与 delete/remove。
 */
export function applyMvuCommands(raw) {
  const root = {};
  const keysOf = p => String(p ?? '').split('/').slice(1).filter(k => k !== '');
  const parentOf = keys => {
    let node = root;
    for (const k of keys) {
      if (!isRecord(node[k])) node[k] = {};
      node = node[k];
    }
    return node;
  };
  for (const item of Array.isArray(raw) ? raw : []) {
    if (!isRecord(item)) continue;
    const keys = keysOf(item.path);
    if (keys.length === 0) continue;
    const op = String(item.op ?? 'replace').toLowerCase();
    if (op === 'delete' || op === 'remove' || op === 'unset') {
      const parent = keys.length === 1 ? root : parentOf(keys.slice(0, -1));
      delete parent[keys[keys.length - 1]];
      continue;
    }
    const parent = keys.length === 1 ? root : parentOf(keys.slice(0, -1));
    parent[keys[keys.length - 1]] = item.value;
  }
  return root;
}

/**
 * 粘贴 JSON 捕捉构筑。**按字段名识别，不枚举形状**：
 *   指令数组（逐字段 replace / 一条 insert 整个实体）→ 先回放成对象；
 *   然后整棵走一遍，谁凑出的已知字段（头部/属性/职业/通用技能/装备…）最多就用谁，
 *   再按字段名到各处捡值（等级/阶位在顶上或 头部 下都行，四维在 属性.基础 或平铺都行）。
 * 一点都认不出来就抛人话错误（不静默产出空构筑）。
 */
export function parseBuildJson(text) {
  let raw;
  try {
    raw = JSON.parse(String(text ?? '').replace(/^\uFEFF/, ''));
  } catch {
    throw new Error('JSON 格式不正确：请粘贴从酒馆复制的变量或一份构筑载荷');
  }

  const 是指令数组 = Array.isArray(raw);
  const 源 = 是指令数组 ? applyMvuCommands(raw) : raw;

  // 直接是一份构筑载荷 → 原样采用
  if (looksLikeBuild(源)) return 源;

  const 指令 = 是指令数组 ? raw.filter(item => isRecord(item) && isRecord(item.value)) : [];
  const 最后一条 = 指令[指令.length - 1];
  const 路径名 = 最后一条 ? (String(最后一条.path ?? '').split('/').filter(Boolean).pop() ?? '') : '';

  // 认字：整棵找最像契约者/实体的子树（stat_data.契约者 / {契约者} / 裸子树 / 更深包装都能命中）
  const 命中 = pickRichest(源);
  if (命中 && 命中.score >= 2) {
    // 命中的正是「某条指令塞进来的整个实体」时，用 path 末段当名字（对副本角色/队友，这比职业名贴切）
    const 提示 = 最后一条 && 最后一条.value === 命中.node ? 路径名 : '';
    return buildFromAnywhere(命中.node, 提示);
  }

  if (指令.length === 0 && Object.keys(源).length === 0) {
    throw new Error('无法识别的 JSON：指令数组里没有可用的 value（需要 op/path/value 形式）');
  }
  if (最后一条 && contractorScore(最后一条.value) >= 2) {
    return buildFromAnywhere(最后一条.value, 路径名);
  }
  if (命中 && 命中.score === 1) {
    throw new Error('这段 JSON 里只认出 1 个构筑字段，信息太少，无法确定是契约者（请从酒馆复制完整的变量结构）');
  }
  throw new Error('无法识别的 JSON：没找到 头部/属性/职业/通用技能/装备 等构筑字段（指令数组或契约者变量都行）');
}

// ==================== AI 辅助（草稿生成，走宿主的 aiGenerate 桥动作） ====================
/** 从 AI 回复里抠出 JSON（兼容 ```json 围栏与前后说明文字）。抠不出就抛。 */
export function extractJsonFromText(text) {
  const s = String(text ?? '');
  const fenced = s.match(/```(?:json)?\s*([\s\S]*?)```/);
  const candidate = fenced ? fenced[1] : s;
  const start = candidate.indexOf('{');
  if (start === -1) throw new Error('AI 回复里没有 JSON 对象');
  // 从第一个 { 起按括号配对找完整对象
  let depth = 0;
  let inString = false;
  let escape = false;
  for (let i = start; i < candidate.length; i++) {
    const ch = candidate[i];
    if (inString) {
      if (escape) escape = false;
      else if (ch === '\\') escape = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) return JSON.parse(candidate.slice(start, i + 1));
    }
  }
  throw new Error('AI 回复里的 JSON 不完整（没有配对的结束括号）');
}

/** 按类型造 AI 提示词（要它只输出 JSON，字段名逐字对齐包契约） */
export function buildAiPrompt(type, description) {
  const 头 = '你在为「无限回廊」角色卡的创意工坊起草一个内容包。根据下面的描述，**只输出一个 JSON 对象**（不要任何解释、不要用 ``` 围栏）。\n\n描述：' + String(description ?? '').trim() + '\n\n';
  const 尾 = '\n\n再次强调：只输出 JSON 对象本身。';
  switch (type) {
    case 'dungeon':
      return 头 + 'JSON 字段（全部中文键名）：副本名称、副本类型（和平/阵营/血腥 三选一）、基准等级（整数）、时间限制、背景设定、地图与区域、敌人配置、主线任务{名称,说明,奖励}、支线任务[{名称,说明,奖励}]、世界事件[]、隐藏任务[]、成就[{名称,说明,难度,奖励}]、GM指导。' + 尾;
    case 'event':
      return 头 + 'JSON 字段：事件条目（数组，每条 {name(以 事件_ 开头), content(正文), keys(绿灯关键词数组), constant(蓝灯布尔, 通常 false)}），可选 控制器条目{名称(以 EJS/ 开头), 正文(EJS 模板，用 getwi(\'事件_…\') 挑事件)}。' + 尾;
    case 'mechanism':
      return 头 + 'JSON 字段：条目（数组，每条 {name, content, keys(关键词数组), constant(布尔)}）。' + 尾;
    case 'build':
      return 头 + 'JSON 字段（构筑名、定位、职业 **必填**）：构筑名、定位、等级(整数)、阶位(如 一阶)、属性基础{STR,AGI,CON,PER}、天赋{名称,品质,效果}、血统{名称,品质,效果}、称号{名称,效果}、职业{名称,稀有度,职业简介,职业技能,职业特性,传承技能,转职树}、通用技能、主要装备、背包建议（背包建议要写：{物品名: {描述, 数量}}，不要嵌套一层背包字段）。' + 尾;
    case 'persona':
      return 头 + 'JSON 字段：角色名、性格、爱好(数组)、厌恶(数组)、背景故事、外观{外貌,衣着,装备幻化}，可选 构筑方向(自由文本)。' + 尾;
    default:
      return 头 + 尾;
  }
}
