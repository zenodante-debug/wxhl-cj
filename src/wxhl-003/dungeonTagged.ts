// ================================================================
// 带标签版副本生成规则（移植自 v9 parts/dungeon-rules.js）
//
// 双模式:
//   - legacy: 旧版 50 标签骰池（dice.ts 的 rollBuild）, 行为与移植前完全一致;
//   - tagged: 新版 100 标签 + 题材/媒介/地域骰（TAGGED_* 常量）, 时代背景改由锁定的 IP 决定。
// 两种模式共用同一份「模块开关」: 关闭的项不掷骰、不进 prompt 限制, 但不会从世界设定里
// 删除该元素（prompt 里写明）。默认 legacy 且全开 —— 未切换模式时行为与旧版逐字相同。
// ================================================================
import { DUNGEON_GENERATION_RULES } from './data';
import {
  CONTRACTOR_COUNTS,
  FEATURE_TAGS,
  GENRES,
  MEDIA_SOURCES,
  REGIONS,
  SUB_MODULES,
  ipHeatOf,
  isNewbieDungeon,
  rollBuild,
  rollDie,
  type BuildRoll,
  type RollRecord,
} from './dice';
import {
  TAGGED_DUNGEON_RULES,
  TAGGED_MEDIA,
  TAGGED_REGIONS,
  TAGGED_TAGS,
  TAGGED_THEMES,
  type TaggedTag,
} from './dungeonTaggedData';

export type DungeonRuleMode = 'tagged' | 'legacy';

/** 12 个可开关的生成模块（顺序即旧版/新版的公共字段集合；14.0 新增「契约者人数」） */
export const DUNGEON_RULE_KEYS = [
  '副本类型',
  '媒介来源',
  '题材大类',
  '时代背景',
  '来源地域',
  '核心特色标签',
  '副标签',
  '队友标签',
  '副模块',
  'IP热度',
  '时间限制',
  '契约者人数',
] as const;

export type DungeonRuleFieldKey = (typeof DUNGEON_RULE_KEYS)[number];

/** 途径三（旧本）/ 途径四（自由文本）保留的 4 个模块 */
export const PARTIAL_KEEP_RULE_KEYS: readonly DungeonRuleFieldKey[] = [
  '副本类型',
  '时间限制',
  '队友标签',
  '契约者人数',
] as const;

/** 新规则自选「原著」模式选项值 */
export const ORIGINAL_MODE_OPTION = '原著';

/** 新规则支持自选「原著」的四个维度 */
export const ORIGINAL_MODE_FIELDS: readonly DungeonRuleFieldKey[] = [
  '核心特色标签',
  '副标签',
  '队友标签',
  '副模块',
] as const;

export function isOriginalModeValue(v?: string | null): boolean {
  return v === ORIGINAL_MODE_OPTION;
}

/** 列出本次 build 中被设为「原著」的维度展示名 */
export function getOriginalModeDimensions(build: Partial<BuildRoll> | undefined | null): string[] {
  if (!build) return [];
  const dims: string[] = [];
  if (build.核心特色标签 === ORIGINAL_MODE_OPTION) dims.push('核心特色标签');
  if (build.副标签 === ORIGINAL_MODE_OPTION) dims.push('特色副标签');
  if (build.队友标签 === ORIGINAL_MODE_OPTION) dims.push('队友标签');
  if (build.副模块 === ORIGINAL_MODE_OPTION) dims.push('副模块');
  return dims;
}

/** 契约者人数解析与锁定骰值行格式化 */
export function resolveContractorCount(build: Partial<BuildRoll> | undefined | null): number {
  if (!build) return 0;
  if (typeof build.契约者人数数 === 'number' && Number.isFinite(build.契约者人数数) && build.契约者人数数 > 0) {
    return build.契约者人数数;
  }
  const m = String(build.契约者人数 ?? '').match(/(\d+)/);
  return m ? Number(m[1]) : 0;
}

export function formatContractorCountLine(build: Partial<BuildRoll> | undefined | null): string {
  const n = resolveContractorCount(build);
  const label = build?.契约者人数 || (n > 0 ? `${n}人` : '');
  if (!label || n <= 0) return '- 契约者人数: 未指定';
  return `- 契约者人数: ${label}（含玩家本人共 ${n} 人，「其他契约者」数组须恰好包含 ${n - 1} 名其他契约者；若上方「队友指定」或「同场指定互动对象」指定了具体契约者，先全部包含这些指定人物，剩余名额仍须按常规匹配参考补足至共 ${n - 1} 名，不得因只指定了 1~2 人就缩减总人数；仅新手副本/主标签7-6/动态事件明确接管名单时按对应强制规则执行）`;
}

export interface DungeonRuleConfig {
  version: 1;
  mode: DungeonRuleMode;
  enabled: Record<DungeonRuleFieldKey, boolean>;
}

/** 规范化配置: mode 只认 'tagged', 其余一律 legacy; 开关只认显式 false（缺省 = 开） */
export function normalizeDungeonRuleConfig(raw: unknown): DungeonRuleConfig {
  const source = (raw ?? {}) as { mode?: unknown; enabled?: Record<string, unknown> };
  const enabled = {} as Record<DungeonRuleFieldKey, boolean>;
  for (const key of DUNGEON_RULE_KEYS) enabled[key] = source.enabled?.[key] !== false;
  return { version: 1, mode: source.mode === 'tagged' ? 'tagged' : 'legacy', enabled };
}

/** 模块是否启用; 「副标签」依附「核心特色标签」—— 主标签关闭时副标签一并关闭 */
export function dungeonRuleEnabled(config: DungeonRuleConfig, key: DungeonRuleFieldKey): boolean {
  if (config.enabled[key] === false) return false;
  return key !== '副标签' || config.enabled.核心特色标签 !== false;
}

/** 从历史副本记录还原当时的规则配置（旧记录没有这两个键 → legacy 全开 = 旧行为） */
export function dungeonRuleConfigFromRecord(record: { build?: BuildRoll } | undefined | null): DungeonRuleConfig {
  return normalizeDungeonRuleConfig({ mode: record?.build?.规则版本, enabled: record?.build?.模块开关 });
}

/** 掷骰字段定义; `values` 非空表示自选字段, `tag` 表示取 100 标签骰表 */
export interface DungeonRuleField {
  key: DungeonRuleFieldKey;
  label: string;
  sides?: number;
  values?: readonly string[];
  tag?: boolean;
}

/** 各模式的字段表（顺序即 records 顺序） */
export function dungeonRuleFields(mode: DungeonRuleMode): DungeonRuleField[] {
  if (mode === 'legacy') {
    return [
      { key: '副本类型', label: '副本类型', sides: 4 },
      { key: '题材大类', label: '题材大类', values: GENRES, sides: GENRES.length },
      { key: '媒介来源', label: '媒介来源', values: MEDIA_SOURCES, sides: MEDIA_SOURCES.length },
      { key: '来源地域', label: '来源地域', values: REGIONS, sides: REGIONS.length },
      { key: '核心特色标签', label: '核心特色标签', values: FEATURE_TAGS, sides: 50 },
      { key: '队友标签', label: '队友标签', values: FEATURE_TAGS, sides: 50 },
      { key: '副模块', label: '副模块', values: SUB_MODULES, sides: 50 },
      { key: 'IP热度', label: 'IP热度', sides: 40 },
      { key: '时间限制', label: '时间限制', sides: 12 },
      { key: '契约者人数', label: '契约者人数', values: CONTRACTOR_COUNTS, sides: 5 },
    ];
  }
  // 世界书 10.3: 7-6 已解禁（强制和平 + 玩家主角 + 不匹配其他队友）
  const 标签选项 = TAGGED_TAGS.map(tag => tag.id + ' ' + tag.label);
  return [
    { key: '副本类型', label: '副本类型', sides: 4 },
    { key: '题材大类', label: '题材大类', values: TAGGED_THEMES, sides: 13 },
    { key: '媒介来源', label: '媒介来源', values: TAGGED_MEDIA, sides: 21 },
    { key: '来源地域', label: '来源地域', values: TAGGED_REGIONS, sides: 12 },
    { key: 'IP热度', label: 'IP热度', sides: 40 },
    { key: '核心特色标签', label: '核心特色标签', values: 标签选项, tag: true },
    { key: '副标签', label: '特色副标签', values: 标签选项, tag: true },
    { key: '队友标签', label: '队友标签', values: 标签选项, tag: true },
    { key: '副模块', label: '副模块', values: SUB_MODULES, sides: 50 },
    { key: '时间限制', label: '时间限制', sides: 12 },
    { key: '契约者人数', label: '契约者人数', values: CONTRACTOR_COUNTS, sides: 5 },
  ];
}

/** 有可选值的自选字段（去重后的值表）, 供 UI 下拉与自选校验复用 */
export function dungeonRuleCustomFields(config: DungeonRuleConfig): DungeonRuleField[] {
  return dungeonRuleFields(config.mode)
    .filter(field => field.values)
    .map(field => {
      const unique = [...new Set(field.values!)];
      const values =
        config.mode === 'tagged' && ORIGINAL_MODE_FIELDS.includes(field.key)
          ? [ORIGINAL_MODE_OPTION, ...unique]
          : unique;
      return { ...field, values };
    });
}

/** 时间限制的展示文本（关闭模块时 build.时间限制天 为 null） */
export function dungeonRuleTimeText(build: Pick<BuildRoll, '时间限制天'> | undefined | null): string {
  const 天 = build?.时间限制天;
  return typeof 天 === 'number' && Number.isFinite(天) && 天 > 0 ? 天 + '天' : '无时间限制';
}

/**
 * 抽一个特色标签: D10 × D10。
 * 排除 7-6（默认禁用）、与主标签相同、以及 2-5 虚拟网游 ↔ 2-6 无法登出 的互斥对;
 * 被跳过的 id 如实返回, 由调用方写进掷骰记录（审计用）。
 */
export function drawTaggedTag(primary?: string): { tag: TaggedTag; skipped: string[] } {
  const skipped: string[] = [];
  for (let attempt = 0; attempt < 100; attempt++) {
    const id = rollDie(10) + '-' + rollDie(10);
    const exclusive = primary && ((primary === '2-5' && id === '2-6') || (primary === '2-6' && id === '2-5'));
    if (id === primary || exclusive) {
      skipped.push(id);
      continue;
    }
    const tag = TAGGED_TAGS.find(t => t.id === id);
    if (!tag) throw new Error('特色标签表缺少 ' + id);
    return { tag, skipped };
  }
  throw new Error('特色标签连续命中禁用或互斥项，请重新掷骰');
}

/** 把一条掷骰记录插入/覆盖到 records（同名标签 upsert） */
function setRecord(records: RollRecord[], 标签: string, 表达式: string, 骰值: number | string, 映射: string): void {
  const row: RollRecord = { 标签, 表达式, 骰值, 映射 };
  const index = records.findIndex(record => record.标签 === 标签);
  if (index < 0) records.push(row);
  else records[index] = row;
}

/**
 * 收尾: 日常副本调和、副本类型覆盖、规则版本/模块开关落账。
 * 与 dice.ts 的约定一致 —— 日常副本只在 legacy 模式下存在（新版标签表没有 41~50 日常语义）。
 */
function finalize(
  build: BuildRoll,
  inputRecords: RollRecord[],
  config: DungeonRuleConfig,
): { build: BuildRoll; records: RollRecord[] } {
  const records = inputRecords.filter(
    record => record.标签 !== '副本类型（日常规则覆盖）' && record.标签 !== '副本类型（标签7-6覆盖）',
  );
  const 标签骰 = Number(build.核心特色标签骰 ?? 0);
  const 是日常副本 = config.mode === 'legacy' && dungeonRuleEnabled(config, '核心特色标签') && 标签骰 >= 41;
  // 世界书 10.3: 主标签 7-6 解禁后的语义 = 强制和平 + 玩家主角 + 不匹配其他契约者
  const 标签76 = config.mode === 'tagged' && build.主标签编号 === '7-6';
  const 类型骰 = build.副本类型骰 ?? 0;
  const initial: BuildRoll['副本类型'] =
    build.是新手副本 || !dungeonRuleEnabled(config, '副本类型')
      ? '和平'
      : 类型骰 === 2
        ? '阵营'
        : 类型骰 >= 3
          ? '血腥'
          : '和平';
  const 被覆盖 = 是日常副本 && initial !== '和平';
  if (被覆盖) {
    records.push({ 标签: '副本类型（日常规则覆盖）', 表达式: '规则 §6', 骰值: 标签骰, 映射: '日常副本强制视为和平' });
  }
  if (标签76 && initial !== '和平') {
    records.push({ 标签: '副本类型（标签7-6覆盖）', 表达式: '规则 7-6', 骰值: '7-6', 映射: '强制和平，不匹配其他契约者' });
  }
  build.是日常副本 = 是日常副本;
  build.副本类型被日常规则覆盖 = 被覆盖 || undefined;
  build.副本类型 = 是日常副本 || 标签76 ? '和平' : initial;
  build.规则版本 = config.mode;
  build.模块开关 = { ...config.enabled };
  return { build, records };
}

/**
 * 按规则配置掷出构建骰（替代直接调用 `rollBuild` 的入口）。
 *
 * - legacy 且全开 → **直接委托 `rollBuild`**, 行为与移植前逐字一致（回归保护）;
 * - legacy 有开关关闭 / tagged → 按字段表逐项掷骰, 关闭项不掷骰并明确落账。
 */
export function rollBuildWithRules(
  副本周期: number,
  阶位: string,
  rawConfig: DungeonRuleConfig | unknown,
): { build: BuildRoll; records: RollRecord[] } {
  const config = normalizeDungeonRuleConfig(rawConfig);
  if (config.mode === 'legacy' && dungeonRuleFields('legacy').every(field => dungeonRuleEnabled(config, field.key))) {
    const { build, records } = rollBuild(副本周期, 阶位);
    build.规则版本 = 'legacy';
    build.模块开关 = { ...config.enabled };
    return { build, records };
  }

  const records: RollRecord[] = [];
  const 是新手副本 = isNewbieDungeon(副本周期, 阶位);
  const build: BuildRoll = {
    副本类型: '和平',
    媒介来源: '',
    题材大类: '',
    来源地域: '',
    核心特色标签: '',
    核心特色标签骰: 0,
    副标签: '',
    队友标签: '',
    队友标签骰: 0,
    副模块: '',
    副模块骰: 0,
    IP热度: '',
    IP热度骰: 0,
    时间限制天: null,
    契约者人数: '',
    契约者人数骰: 0,
    契约者人数数: undefined,
    是新手副本,
    是日常副本: false,
  };

  for (const field of dungeonRuleFields(config.mode)) {
    const on = dungeonRuleEnabled(config, field.key);
    // 新手副本: 强制和平且不投类型骰（旧规则原文）
    if (field.key === '副本类型' && 是新手副本) {
      setRecord(records, field.label, '新手规则', '—', '强制和平');
      continue;
    }
    if (!on) {
      setRecord(records, field.label, '关闭', '—', field.key === '副本类型' ? '不掷骰，默认和平' : '不参与生成限制');
      continue;
    }
    if (field.tag) {
      let chance: number | undefined;
      if (field.key === '副标签') {
        chance = rollDie(100);
        if (chance > 30) {
          setRecord(records, field.label, '1d100', chance, '未触发（30%）');
          continue;
        }
      }
      const draw = drawTaggedTag(field.key === '副标签' ? build.主标签编号 : undefined);
      const tag = draw.tag;
      (build as any)[field.key] = tag.label;
      (build as any)[field.key + '骰'] = (tag.category - 1) * 10 + tag.detail;
      if (field.key === '核心特色标签') build.主标签编号 = tag.id;
      if (field.key === '副标签') build.副标签编号 = tag.id;
      const excluded = draw.skipped.length ? '（排除禁用/互斥项 ' + draw.skipped.join('、') + '）' : '';
      setRecord(
        records,
        field.label,
        chance === undefined ? '1d10 × 1d10' : '1d100 → 1d10 × 1d10',
        tag.id,
        tag.label + excluded,
      );
      continue;
    }
    const value = rollDie(field.sides!);
    let mapping: string;
    if (field.key === '副本类型') {
      build.副本类型骰 = value;
      mapping = value === 1 ? '和平' : value === 2 ? '阵营' : '血腥';
    } else if (field.key === 'IP热度') {
      mapping = ipHeatOf(value);
      build.IP热度骰 = value;
    } else if (field.key === '时间限制') {
      build.时间限制天 = value + 2;
      mapping = dungeonRuleTimeText(build);
    } else if (field.key === '契约者人数') {
      const n = value + 3;
      mapping = n + '人';
      build.契约者人数 = mapping;
      build.契约者人数骰 = value;
      build.契约者人数数 = n;
    } else {
      mapping = field.values![value - 1];
      (build as any)[field.key + '骰'] = value;
    }
    // 一律把映射写回 build（含 IP热度）—— 之前漏写 IP热度 会让锁定值段显示「未指定」,
    // 与下方明细表自相矛盾; 时间限制/契约者人数已在上面写好, 这里跳过
    if (field.key !== '时间限制' && field.key !== '契约者人数') {
      build[field.key as '副本类型' | '媒介来源' | '题材大类' | '来源地域' | 'IP热度'] = mapping as any;
    }
    const expr =
      field.key === '时间限制' ? '1d12+2' : field.key === '契约者人数' ? '1d5+3' : '1d' + field.sides;
    setRecord(records, field.label, expr, value, mapping);
  }

  return finalize(build, records, config);
}

/** 自选覆盖项（tagged）; 值为字段骰表里的原始字符串 */
export interface TaggedOverrides {
  媒介来源?: string;
  题材大类?: string;
  来源地域?: string;
  核心特色标签?: string;
  副标签?: string;
  队友标签?: string;
  副模块?: string;
  契约者人数?: string;
}

/**
 * 把自选覆盖应用到 tagged 掷骰结果上（纯函数）。
 * 标签字段的值形如 `3-4 灵气复苏/现代修仙` 或 `'原著'`; 与主标签相同的标签、2-5/2-6 互斥对一律拒绝。
 */
export function applyTaggedOverrides(
  input: BuildRoll,
  inputRecords: RollRecord[],
  choices: TaggedOverrides,
): { build: BuildRoll; records: RollRecord[] } {
  const config = dungeonRuleConfigFromRecord({ build: input });
  const build: BuildRoll = { ...input };
  let records = inputRecords.map(record => ({ ...record }));

  for (const field of dungeonRuleFields('tagged')) {
    const choice = (choices as Record<string, string | undefined>)[field.key];
    if (!choice) continue;
    // 已关闭的模块不参与自选（否则关闭项仍可被手工写入 build）
    if (!dungeonRuleEnabled(config, field.key)) continue;
    // 14.0 原著自选模式：骰值置 0，清除主/副标签编号及 7-6 覆盖记录
    if (choice === ORIGINAL_MODE_OPTION && ORIGINAL_MODE_FIELDS.includes(field.key)) {
      (build as any)[field.key] = ORIGINAL_MODE_OPTION;
      (build as any)[field.key + '骰'] = 0;
      if (field.key === '核心特色标签') build.主标签编号 = undefined;
      if (field.key === '副标签') build.副标签编号 = undefined;
      setRecord(records, field.label, '自选', 0, '原著（依原著发展，不生成特殊变量）');
      continue;
    }
    const values = field.values ?? [];
    const index = values.indexOf(choice);
    if (index < 0) throw new Error('自选' + field.label + '不在当前规则的骰表中，请重新选择');
    let 骰值: number | string = index + 1;
    let mapping = choice;
    if (field.tag) {
      const tag = TAGGED_TAGS.find(t => t.id === choice.split(' ')[0]);
      if (!tag) throw new Error('该标签不在当前规则的骰表中');
      mapping = tag.label;
      骰值 = (tag.category - 1) * 10 + tag.detail;
      if (field.key === '核心特色标签') build.主标签编号 = tag.id;
      if (field.key === '副标签') build.副标签编号 = tag.id;
    } else if (field.key === '契约者人数') {
      build.契约者人数数 = index + 4;
    }
    (build as any)[field.key] = mapping;
    (build as any)[field.key + '骰'] = 骰值;
    setRecord(records, field.label, '自选', field.tag ? choice.split(' ')[0] : (骰值 as number), mapping);
  }

  if (build.副标签编号) {
    const 主 = build.主标签编号;
    const 副 = build.副标签编号;
    if (主 && 副 && 主 === 副) throw new Error('主标签与副标签不能相同，请调整副标签');
    if ((主 === '2-5' && 副 === '2-6') || (主 === '2-6' && 副 === '2-5')) {
      throw new Error('虚拟网游与无法登出标签互斥，请调整副标签');
    }
  }
  return finalize(build, records, config);
}

/**
 * 按规则配置改写副本生成 prompt（v9 的 composePrompt）。
 *
 * - legacy 且全开: 原样返回（与移植前完全一致）;
 * - tagged: 旧规则正文整段替换为带标签版（保留旧版「副模块判定」段）, 并重写【本次锁定骰值】;
 * - 关闭的模块: 锁定骰值里写明「已关闭」, 并在优先级说明里明确「不补投、不套用限制」。
 */
export function composeDungeonRulePrompt(
  prompt: string,
  build: BuildRoll,
  _records: RollRecord[],
  rawConfig: DungeonRuleConfig | unknown,
): string {
  const config = normalizeDungeonRuleConfig(rawConfig);
  const fields = dungeonRuleFields(config.mode);
  const disabled = fields.filter(field => !dungeonRuleEnabled(config, field.key));
  if (config.mode === 'legacy' && disabled.length === 0) return prompt;

  if (config.mode === 'tagged') {
    const rules = TAGGED_DUNGEON_RULES.replace(/\{\{roll:[^}]+\}\}/g, '[以本次已锁定奖励骰为准]');
    const submodule = DUNGEON_GENERATION_RULES.match(/### 3\. 副模块判定[\s\S]*?(?=### 4\. IP热度判定)/)?.[0] ?? '';
    prompt = prompt.replace(DUNGEON_GENERATION_RULES, rules + '\n【副模块沿用骰表与机制】\n' + submodule);
  }

  const lines = fields.map(field => {
    if (!dungeonRuleEnabled(config, field.key)) {
      return (
        '- ' +
        field.label +
        ': 已关闭，不补投、不套用该项限制' +
        (field.key === '副本类型' ? '；运行类型默认和平' : '')
      );
    }
    if (field.key === '时间限制') return '- 时间限制: ' + dungeonRuleTimeText(build);
    if (field.key === '契约者人数') return formatContractorCountLine(build);
    if (field.key === '核心特色标签' && build.核心特色标签 === ORIGINAL_MODE_OPTION) {
      return '- 核心特色标签: 原著（严格依原著设定，不附加特殊标签与特殊变量）';
    }
    if (field.key === '副标签') {
      if (build.副标签 === ORIGINAL_MODE_OPTION) {
        return '- 特色副标签: 原著（严格依原著设定，不附加特殊标签与特殊变量）';
      }
      return '- 特色副标签: ' + (build.副标签 || '本次未触发，不得自行追加');
    }
    if (field.key === '队友标签' && build.队友标签 === ORIGINAL_MODE_OPTION) {
      return '- 队友标签: 原著（严格依原著发展，不附加特殊队友标签与特殊变量）';
    }
    if (field.key === '副模块' && build.副模块 === ORIGINAL_MODE_OPTION) {
      return '- 副模块: 原著（严格依原著发展，不附加副模块机制与特殊变量）';
    }
    return '- ' + field.label + ': ' + ((build as any)[field.key] || '未指定');
  });
  prompt = prompt.replace(
    /【本次锁定骰值】[\s\S]*?(?=【全部掷骰明细)/,
    '【本次锁定骰值】\n' +
      lines.join('\n') +
      '\n- ' +
      (build.是新手副本 ? '新手副本：强制和平，仅匹配一名 Lv.1 IP 队友。' : '常规副本。') +
      '\n\n',
  );

  const priority =
    '【当前生成规则】' +
    (config.mode === 'tagged' ? '新规则·带标签版' : '旧规则') +
    '。本记录按该版本生成，不得混入另一版本的骰表。\n' +
    '【模块开关】未启用项只是不参与本次抽取与限制，不代表必须从世界设定中消灭该元素。不得替关闭项补骰、恢复旧选择或按默认标签制造限制。\n' +
    (disabled.some(field => field.key === '时间限制')
      ? '本次没有时间限制，禁止另设强制通关倒计时；局部剧情事件可有自身时间进程。\n'
      : '') +
    (config.mode === 'tagged'
      ? '新版取消独立时代骰，时代与力量层级按锁定 IP 原作；副本类型优先于主副标签，标签优先于副模块。标签冲突时副标签降为局部或支线元素。\n本次由 GM 从符合已启用条件的真实 IP 中指定并锁定一个；无真实匹配时明确报错，不得捏造 IP 或擅改锁定骰。标签所列作品是示例，并非唯一候选。\n' +
        (build.主标签编号 === '7-6' ? '特色主标签为 7-6：本次强制和平，不匹配其他契约者（契约者名单只含玩家本人）。\n' : '')
      : '时代背景、力量层级与世界细节以锁定 IP 原作为准（独立时代骰已取消）；本次由 GM 从符合骰值条件的真实 IP 中指定并锁定一个，不得捏造 IP 或擅改锁定骰。\n') +
    '动态事件仅在其明确给出副本通关条件、副本任务或原著世界事件时才接管对应字段；玩家手填世界观与队友指定的既有优先级继续适用。契约者动态遭遇不得写入任务与成就字段。数值与奖励读取锁定记录。只返回小手机要求的完整 JSON，面板标签由小手机统一生成。\n\n';
  return priority + prompt;
}
