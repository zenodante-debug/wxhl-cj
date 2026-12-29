/** 捏人界面共享状态（plain reactive 单例，与 wxhl-zyk 同风格，不用 pinia） */

import type { ResourceEntry } from '../wxhl-zyk/resource';
import { detectBackground, summaryFor, type ArrivalMode, type Background, type BackgroundSource } from './background';
import type { InitialRelation, SafePatchOp } from './backgroundVars';
import type { GuidePacing, OpeningStyle } from './contract';
import { DEFAULT_DIFFICULTY, isDifficultyId, type DifficultyId } from './difficulty';
import { DEFAULT_EJS_CONTROLLER, isEjsControllerId, type EjsControllerId } from './ejsController';
import { DEFAULT_IDENTITY, isIdentityId, type IdentityId } from './identity';
import { emptySlot, type SlotSelection } from './picker';
import { emptyTraits, sanitizeTraits, type TraitsIds } from './traitsRules';

export interface FormState {
  name: string;
  attrs: { str: number; agi: number; con: number; per: number };
  question: string;
  bloodline: SlotSelection;
  talent: SlotSelection;
  gear: SlotSelection;
  profession: SlotSelection;
  /** 现世羁绊（swipe/自定义/元旦后宫背景的快照）；null = 无背景 */
  background: Background | null;
  /** 特质/专长购点选择 */
  traits: TraitsIds;
  /** 身份序列：守约者（常规契约者）/ 入侵者（红灵） */
  identity: IdentityId;
  /** 开场白文风偏好 */
  openingStyle: OpeningStyle;
  /** 新手引导篇幅偏好 */
  guidePacing: GuidePacing;
  /** 红灵冲突时跳过预设小队变量同步 */
  skipSquadSync: boolean;
}

export function defaultForm(): FormState {
  return {
    name: '',
    attrs: { str: 5, agi: 5, con: 5, per: 5 },
    question: '',
    bloodline: emptySlot(),
    talent: emptySlot(),
    gear: emptySlot(),
    profession: emptySlot(),
    background: null,
    traits: emptyTraits(),
    identity: DEFAULT_IDENTITY,
    openingStyle: 'humor',
    guidePacing: 'standard',
    skipSquadSync: false,
  };
}

function isOpeningStyle(v: unknown): v is OpeningStyle {
  return v === 'humor' || v === 'serious' || v === 'slice';
}

function isGuidePacing(v: unknown): v is GuidePacing {
  return v === 'standard' || v === 'concise';
}

function isArrivalMode(v: unknown): v is ArrivalMode {
  return v === 'death' || v === 'usurp' || v === 'custom';
}

function isBackgroundSource(v: unknown): v is BackgroundSource {
  return v === 'preset' || v === 'custom' || v === 'harem';
}

/** 旧档背景（只有 title/text）迁移到新结构：静态摘要优先，缺失则按 swipeId 回退节选 */
function migrateBackground(value: unknown): Background | null {
  if (!value || typeof value !== 'object') return null;
  const bg = value as Partial<Background>;
  if (typeof bg.title !== 'string') return null;
  const swipeId = Number(bg.swipeId) || 0;
  const text = typeof bg.text === 'string' ? bg.text : '';
  const source: BackgroundSource | undefined = isBackgroundSource(bg.source) ? bg.source : undefined;
  const detected = source === 'custom' || source === 'harem' ? null : detectBackground(text);
  const derived = source === 'custom' || source === 'harem' ? null : summaryFor(swipeId, text);
  const arrival: ArrivalMode = isArrivalMode(bg.arrival)
    ? bg.arrival
    : derived?.arrival ?? 'death';
  const initialRelations: InitialRelation[] | undefined = Array.isArray(bg.initialRelations)
    ? bg.initialRelations.filter(r => r && typeof r.name === 'string')
    : detected?.relations;
  const initialPatches: SafePatchOp[] | undefined = Array.isArray(bg.initialPatches)
    ? bg.initialPatches.filter(p => p && typeof p.path === 'string')
    : undefined;
  return {
    swipeId,
    title: detected?.title ?? bg.title,
    text,
    summary: typeof bg.summary === 'string' && bg.summary.trim() ? bg.summary : derived?.summary ?? '',
    arrival,
    ...(typeof bg.arrivalText === 'string' && bg.arrivalText.trim() ? { arrivalText: bg.arrivalText.trim() } : {}),
    ...(typeof bg.dungeon === 'string' && bg.dungeon ? { dungeon: bg.dungeon } : {}),
    ...(source ? { source } : {}),
    ...(initialPatches?.length ? { initialPatches } : {}),
    ...(initialRelations?.length ? { initialRelations } : {}),
    ...(bg.haremConfig && Array.isArray(bg.haremConfig.characters) ? { haremConfig: bg.haremConfig } : {}),
  };
}

/** 存档迁移：旧版平面字段（gear/notes 为字符串）落入对应槽位 freeText，新版槽位原样保留，缺损补默认 */
export function migrateForm(raw: unknown): FormState {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const asString = (value: unknown): string => (typeof value === 'string' ? value : '');
  const asAttr = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) ? value : 5);
  const asSlot = (value: unknown): SlotSelection => {
    if (!value || typeof value !== 'object') return emptySlot();
    const slot = value as Partial<SlotSelection>;
    return {
      mode: slot.mode === 'pick' ? 'pick' : 'free',
      freeText: asString(slot.freeText),
      pickedId: typeof slot.pickedId === 'string' ? slot.pickedId : null,
      pickedName: asString(slot.pickedName),
    };
  };
  /** 旧版平面字符串 → freeText；新版对象 → 校验保留 */
  const fromLegacy = (legacy: unknown, current: unknown): SlotSelection =>
    typeof legacy === 'string' ? { ...emptySlot(), freeText: legacy } : asSlot(current);

  const attrs = (obj.attrs && typeof obj.attrs === 'object' ? obj.attrs : {}) as Record<string, unknown>;
  return {
    name: asString(obj.name),
    attrs: { str: asAttr(attrs.str), agi: asAttr(attrs.agi), con: asAttr(attrs.con), per: asAttr(attrs.per) },
    question: asString(obj.question),
    bloodline: asSlot(obj.bloodline),
    talent: asSlot(obj.talent),
    gear: fromLegacy(obj.gear, obj.gear),
    profession: fromLegacy(obj.notes, obj.profession),
    background: migrateBackground(obj.background),
    traits: sanitizeTraits(obj.traits),
    identity: isIdentityId(obj.identity) ? obj.identity : DEFAULT_IDENTITY,
    openingStyle: isOpeningStyle(obj.openingStyle) ? obj.openingStyle : 'humor',
    guidePacing: isGuidePacing(obj.guidePacing) ? obj.guidePacing : 'standard',
    skipSquadSync: Boolean(obj.skipSquadSync),
  };
}

const FORM_KEY = 'cc_form_v1';
const OUTPUT_KEY = 'cc_output_v1';
const DIFFICULTY_KEY = 'cc_difficulty_v1';
const EJS_CONTROLLER_KEY = 'cc_ejs_controller_v1';

export function loadDifficulty(): DifficultyId {
  try {
    const value = localStorage.getItem(DIFFICULTY_KEY);
    return isDifficultyId(value) ? value : DEFAULT_DIFFICULTY;
  } catch {
    return DEFAULT_DIFFICULTY;
  }
}

export function persistDifficulty(id: DifficultyId) {
  try {
    localStorage.setItem(DIFFICULTY_KEY, id);
  } catch {
    /* 忽略持久化失败 */
  }
}

export function loadEjsController(): EjsControllerId {
  try {
    const value = localStorage.getItem(EJS_CONTROLLER_KEY);
    return isEjsControllerId(value) ? value : DEFAULT_EJS_CONTROLLER;
  } catch {
    return DEFAULT_EJS_CONTROLLER;
  }
}

export function persistEjsController(id: EjsControllerId) {
  try {
    localStorage.setItem(EJS_CONTROLLER_KEY, id);
  } catch {
    /* 忽略持久化失败 */
  }
}

function loadForm(): FormState {
  try {
    const text = localStorage.getItem(FORM_KEY);
    if (text) return migrateForm(JSON.parse(text));
  } catch {
    /* 隐私模式/旧档损坏等场景下落回默认 */
  }
  return defaultForm();
}

function loadOutput(): string {
  try {
    return localStorage.getItem(OUTPUT_KEY) ?? '';
  } catch {
    return '';
  }
}

export const store = reactive({
  /** 资源库条目（开局时经 loadResources 载入） */
  entries: [] as ResourceEntry[],
  loading: true,
  /** 空态/错误文案；'' 表示正常 */
  error: '',
  /** 缔结契约生成的契约文本 */
  output: loadOutput(),
  form: loadForm(),
  /** 回廊难度：独立于表单与存档，重置捏人不会改动 */
  difficulty: loadDifficulty() as DifficultyId,
  /** EJS 主线事件控制器：独立于表单与存档，重置捏人不会改动 */
  ejsController: loadEjsController() as EjsControllerId,
  /** 回廊景深（替代原 pinia game store：800 门外 / 500 门内） */
  depth: 800,
  pushDeeper() {
    store.depth = 500;
  },
  pullBack() {
    store.depth = 800;
  },
});

export function persistForm() {
  try {
    localStorage.setItem(FORM_KEY, JSON.stringify(store.form));
  } catch {
    /* 忽略持久化失败 */
  }
}

export function persistOutput() {
  try {
    localStorage.setItem(OUTPUT_KEY, store.output);
  } catch {
    /* 忽略持久化失败 */
  }
}

export function clearPersisted() {
  try {
    localStorage.removeItem(FORM_KEY);
    localStorage.removeItem(OUTPUT_KEY);
  } catch {
    /* 忽略 */
  }
}
