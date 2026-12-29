/** 多槽位构筑存档（最多 8 槽）与便携构筑码导出/导入 */

import { migrateForm, type FormState } from './store';

export const MAX_BUILD_SLOTS = 8;
const SLOTS_KEY = 'cc_build_slots_v1';
const CODE_PREFIX = 'WXHL1:';

export interface BuildSlot {
  slot: number;
  label: string;
  savedAt: string;
  form: FormState;
}

/** 精简掉 background.text 全文，缩小存档与构筑码体积 */
function compactFormForShare(form: FormState): FormState {
  const cloned = JSON.parse(JSON.stringify(form)) as FormState;
  if (cloned.background) {
    cloned.background.text = '';
  }
  return cloned;
}

export function listBuildSlots(): BuildSlot[] {
  try {
    const raw = localStorage.getItem(SLOTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is BuildSlot => Boolean(item) && typeof item === 'object' && typeof item.slot === 'number')
      .map(item => ({
        slot: item.slot,
        label: typeof item.label === 'string' && item.label.trim() ? item.label.trim() : `方案 ${item.slot + 1}`,
        savedAt: typeof item.savedAt === 'string' ? item.savedAt : '',
        form: migrateForm(item.form),
      }))
      .filter(item => item.slot >= 0 && item.slot < MAX_BUILD_SLOTS)
      .sort((a, b) => a.slot - b.slot);
  } catch {
    return [];
  }
}

function writeBuildSlots(slots: BuildSlot[]) {
  try {
    localStorage.setItem(SLOTS_KEY, JSON.stringify(slots));
  } catch {
    /* 忽略隐私模式持久化失败 */
  }
}

export function saveBuildSlot(slot: number, label: string, form: FormState): BuildSlot[] {
  if (slot < 0 || slot >= MAX_BUILD_SLOTS) return listBuildSlots();
  const existing = listBuildSlots().filter(s => s.slot !== slot);
  const cleanLabel = label.trim() || form.name.trim() || `方案 ${slot + 1}`;
  const next: BuildSlot = {
    slot,
    label: cleanLabel,
    savedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    form: compactFormForShare(form),
  };
  const merged = [...existing, next].sort((a, b) => a.slot - b.slot);
  writeBuildSlots(merged);
  return merged;
}

export function deleteBuildSlot(slot: number): BuildSlot[] {
  const next = listBuildSlots().filter(s => s.slot !== slot);
  writeBuildSlots(next);
  return next;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(input: string): Uint8Array {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

/** 导出便携构筑码（WXHL1:<base64url>） */
export function encodeBuildCode(form: FormState): string {
  const json = JSON.stringify(compactFormForShare(form));
  const bytes = new TextEncoder().encode(json);
  return CODE_PREFIX + bytesToBase64Url(bytes);
}

/** 解析并校验构筑码，非法或损坏时抛出明确错误 */
export function decodeBuildCode(raw: string): FormState {
  const trimmed = raw.trim();
  if (!trimmed.startsWith(CODE_PREFIX)) {
    throw new Error('构筑码格式无效：必须以 WXHL1: 开头');
  }
  try {
    const bytes = base64UrlToBytes(trimmed.slice(CODE_PREFIX.length));
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('内容不是有效的构筑对象');
    }
    return migrateForm(parsed);
  } catch (error) {
    throw new Error(`构筑码解析失败：${error instanceof Error ? error.message : String(error)}`);
  }
}
