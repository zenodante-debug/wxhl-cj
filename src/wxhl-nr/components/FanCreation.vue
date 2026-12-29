<script setup lang="ts">
import IdentitySelect from './IdentitySelect.vue';
import {
  axes,
  baseBudget,
  draftError,
  fanOpening,
  fanReferences,
  fanRequest,
  parseFanDraft,
  tier,
  type FanDraft,
  type FanRole,
} from '../fanCreation';
import { checkIdle, sendFanOpening } from '../fanSend';
import { store } from '../store';
import { identityState } from '../identityApply';

const emit = defineEmits<{ back: []; complete: [] }>();
const step = ref<'role' | 'edit' | 'identity' | 'confirm'>('role');
const role = reactive<FanRole>({ work: '', name: '', period: '', note: '', mode: 'restart' });
const drafts = ref<FanDraft[]>([]);
const index = ref(0);
const current = computed(() => drafts.value[index.value]);
const total = computed(() => current.value.base.reduce((n, x) => n + Number(x), 0));
const budget = computed(() => baseBudget(current.value.level));
const preference = ref('');
const error = ref('');
const pending = ref('');
const sending = ref(false);
const ready = computed(() => !!role.work.trim() && !!role.name.trim());
const problem = computed(() => (current.value ? draftError(current.value) : ''));
const opening = ref('');
const originalChat = typeof SillyTavern !== 'undefined' ? SillyTavern.getCurrentChatId?.() : undefined;

function go(target: typeof step.value) {
  error.value = '';
  step.value = target;
}
function back() {
  if (pending.value || sending.value || identityState.applying) return;
  if (step.value === 'role') emit('back');
  else if (step.value === 'edit') {
    Object.assign(role, current.value.role);
    preference.value = '';
    go('role');
  } else go(step.value === 'identity' ? 'edit' : 'identity');
}
function showDraft(i: number) {
  index.value = i;
  go('edit');
}
function addDraft(d: FanDraft) {
  drafts.value.push(d);
  showDraft(drafts.value.length - 1);
}
function manual() {
  addDraft({
    role: { ...role },
    level: 1,
    base: [8, 9, 9, 9],
    sources: '手写档案',
    body: '【原作定位】\n\n【天赋】\n\n【血统】\n\n【职业】\n\n【技能】\n\n【装备】\n\n【战斗结算】\n',
  });
}
function cancel() {
  const id = pending.value;
  pending.value = '';
  if (id && typeof stopGenerationById === 'function') stopGenerationById(id);
}
onBeforeUnmount(cancel);
async function roll() {
  if (pending.value) return;
  const redo = step.value === 'edit';
  const snapshot = { ...(redo ? current.value.role : role) };
  const id = 'wxhl-fan-' + Date.now() + '-' + Math.random().toString(36).slice(2);
  pending.value = id;
  error.value = '';
  try {
    if (typeof generateRaw !== 'function') throw new Error('请在酒馆助手内打开并启用生成接口，或选择手写。');
    const refs = await fanReferences();
    if (pending.value !== id) return;
    checkIdle(originalChat);
    const answer = await generateRaw(fanRequest(snapshot, refs.text, id, redo ? preference.value : ''));
    if (pending.value !== id) return;
    const text = typeof answer === 'string' ? answer : answer.content;
    addDraft(parseFanDraft(snapshot, text, refs.sources));
    preference.value = '';
    if (!text.includes('【档案完】')) error.value = '未检测到档案结束标记，请检查是否截断，可补写或重掷。';
  } catch (e) {
    if (pending.value === id) error.value = e instanceof Error ? e.message : String(e);
  } finally {
    if (pending.value === id) pending.value = '';
  }
}
function preview() {
  try {
    opening.value = fanOpening(current.value, store.form.identity);
    go('confirm');
  } catch (e) {
    go('edit');
    error.value = String(e);
  }
}
async function send() {
  if (sending.value || step.value !== 'confirm') return;
  sending.value = true;
  error.value = '';
  try {
    await sendFanOpening(opening.value, originalChat);
    emit('complete');
  } catch (e) {
    error.value = String(e);
    sending.value = false;
  }
}
</script>

<template>
  <section class="fan">
    <header>
      <button :disabled="!!pending || sending || identityState.applying" @click="back">
        ←
        {{
          step === 'role' ? '返回选择' : step === 'edit' ? '修改设定' : step === 'identity' ? '返回档案' : '重选身份'
        }}
      </button>
      <span
        >同人契约者 / {{ { role: '01 原作', edit: '02 构筑', identity: '03 身份', confirm: '04 开局' }[step] }}</span
      >
    </header>
    <IdentitySelect v-if="step === 'identity'" @confirm="preview" />
    <template v-else>
      <main v-if="step === 'role'" key="role">
        <h1>异世来客</h1>
        <p class="intro">带着原作的记忆与能力，踏入无限回廊。</p>
        <fieldset :disabled="!!pending">
          <div class="modes">
            <button
              v-for="m in ['restart', 'mapped'] as const"
              :key="m"
              :aria-pressed="role.mode === m"
              @click="role.mode = m"
            >
              <strong>{{ m === 'restart' ? 'LV.1 重来' : '原作实力映射' }}</strong>
              {{ m === 'restart' ? '只压裸四维，保留能力与品质' : '按原作战绩评定等级与阶位' }}
            </button>
          </div>
          <div class="pair">
            <label>来源作品<input v-model="role.work" placeholder="作品名称" /></label>
            <label>扮演角色<input v-model="role.name" placeholder="角色姓名" /></label>
          </div>
          <label>角色时期 · 选填<input v-model="role.period" placeholder="篇章、时间点或特定形态" /></label>
          <label
            >补充设定 · 选填<textarea
              v-model="role.note"
              rows="3"
              placeholder="想保留的招式、专属装备、二创改动或开场背景…"
            />
          </label>
          <p>◆ 初始创角特权 · 两种模式均可携带银色天赋、血统、职业和专属装备，仅首次建档生效。</p>
          <button v-if="drafts.length" @click="showDraft(index)">返回已有档案（{{ drafts.length }} 版）</button>
        </fieldset>
      </main>
      <main v-else-if="step === 'edit'" key="edit" class="editor">
        <div class="line">
          <strong>{{ current.role.name }} · {{ current.role.mode === 'restart' ? '重来' : '映射' }}</strong>
          <select
            :value="index"
            :disabled="!!pending"
            aria-label="切换构筑版本"
            @change="showDraft(Number(($event.target as HTMLSelectElement).value))"
          >
            <option v-for="(d, i) in drafts" :key="i" :value="i">
              第 {{ i + 1 }} 版 · {{ d.role.name }} Lv.{{ d.level }}
            </option>
          </select>
        </div>
        <p>{{ current.role.work }} {{ current.role.period }} · {{ current.sources }}</p>
        <div class="numbers">
          <label
            >{{ tier(current.level)
            }}<input
              v-model.number="current.level"
              type="number"
              min="1"
              aria-label="契约者等级"
              :disabled="current.role.mode === 'restart' || !!pending"
          /></label>
          <label v-for="(axis, i) in axes" :key="axis"
            >{{ axis }}<input v-model.number="current.base[i]" type="number" min="5" :disabled="!!pending"
          /></label>
        </div>
        <p>
          裸四维合计 {{ total }}<span v-if="budget" :class="{ mismatch: total !== budget }"> / {{ budget }} 点</span> ·
          加成另计，档案可直接编辑
        </p>
        <textarea :key="index" v-model="current.body" class="sheet" aria-label="编辑构筑" :disabled="!!pending" />
        <input
          v-model="preference"
          aria-label="重掷偏好"
          :disabled="!!pending"
          placeholder="重掷偏好（可选），例如更重视反击流"
        />
      </main>
      <main v-else key="final" class="editor">
        <h1>开局确认</h1>
        <p>仅以下内容将作为一条玩家消息发送，正文 AI 随后开场并登记变量。</p>
        <pre class="sheet">{{ opening }}</pre>
      </main>
      <footer>
        <p v-if="error || (step === 'edit' && problem)" role="alert">{{ error || problem }}</p>
        <div v-if="pending" class="line" role="status">
          <span>正在生成构筑，未写入聊天…</span><button @click="cancel">停止</button>
        </div>
        <template v-else>
          <p v-if="step !== 'confirm'">每次生成或重掷调用一次主 API，不发消息。版本保留至本界面关闭。</p>
          <div v-if="step === 'role'" class="line">
            <button :disabled="!ready" @click="manual">手写</button>
            <button class="gold" :disabled="!ready" @click="roll">生成构筑</button>
          </div>
          <div v-else-if="step === 'edit'" class="line">
            <button @click="roll">重掷 · 保留此版</button>
            <button class="gold" :disabled="!!problem" @click="go('identity')">选定此版</button>
          </div>
          <div v-else class="line">
            <button :disabled="sending" @click="go('edit')">返回修改</button>
            <button class="gold" :disabled="sending" @click="send">
              {{ sending ? '等待楼层写入…' : '确认发送并开局' }}
            </button>
          </div>
        </template>
      </footer>
    </template>
  </section>
</template>

<style scoped>
.fan {
  display: flex;
  flex: 1;
  min-height: 0;
  flex-direction: column;
  color: var(--chalk);
  background: radial-gradient(ellipse at 50% 0%, #43191055, transparent 65%);
  font: 14px/1.6 var(--font-body);
}
header,
.line,
.pair,
.modes,
.numbers {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
header,
footer {
  background: #0c0705ed;
  border-block: 1px solid #58332288;
  padding: 10px 14px;
  color: var(--amber-dim);
  font-size: 12px;
}
header button {
  padding: 4px;
  border: 0;
}
main,
footer {
  width: min(100%, 720px);
  margin-inline: auto;
  padding: 14px clamp(12px, 4%, 28px);
}
main {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}
h1,
strong {
  font-family: var(--font-display);
  color: var(--amber);
  letter-spacing: 0.08em;
}
h1 {
  text-align: center;
  font-size: 24px;
}
.intro {
  text-align: center;
  margin: 5px 0 16px;
}
p {
  color: #bfae98;
  font-size: 12px;
  overflow-wrap: anywhere;
}
fieldset,
.editor,
footer {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
fieldset {
  border: 0;
  min-width: 0;
}
label,
.modes button {
  flex: 1;
  min-width: 0;
  color: var(--amber-dim);
  font-size: 13px;
}
button,
input,
select,
textarea,
pre {
  border: 1px solid #573823;
  background: #0e0a08;
  color: var(--chalk);
  padding: 9px 11px;
  border-radius: 4px;
  font: inherit;
}
input,
textarea {
  display: block;
  width: 100%;
  margin-top: 4px;
  resize: vertical;
  font-size: 14px;
}
button {
  cursor: pointer;
  color: var(--amber);
  font-weight: 600;
}
button:disabled {
  cursor: default;
  opacity: 0.5;
}
button:enabled:hover,
button[aria-pressed='true'] {
  border-color: var(--amber);
  background: #382113;
}
button.gold {
  flex: 1;
  background: linear-gradient(110deg, #bb874a, #edce91);
  color: #211206;
  font-size: 14px;
}
.modes {
  align-items: stretch;
}
.modes button {
  font-weight: 400;
  font-size: 12px;
}
.modes strong {
  display: block;
  font-size: 15px;
  margin-bottom: 4px;
}
.line strong {
  overflow-wrap: anywhere;
}
select {
  max-width: 52%;
  font-size: 12px;
}
.numbers label {
  text-align: center;
  font-family: var(--font-mono);
}
.numbers input {
  padding: 6px 1px;
  text-align: center;
}
.sheet {
  flex: 1;
  min-height: 155px;
  resize: none;
  overflow: auto;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  line-height: 1.85;
  color: #e1d6c3;
}
.mismatch,
[role='alert'] {
  color: #ff997e;
  max-height: 68px;
  overflow: auto;
}
:focus-visible {
  outline: 1px solid var(--amber);
}
</style>
