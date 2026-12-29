<script setup lang="ts">
import { SLOTS } from '../picker';
import {
  decodeBuildCode,
  deleteBuildSlot,
  encodeBuildCode,
  listBuildSlots,
  MAX_BUILD_SLOTS,
  saveBuildSlot,
  type BuildSlot,
} from '../presetsStore';
import { randomAttrs, type StatArchetype } from '../randomizer';
import { clearPersisted, defaultForm, persistForm, store } from '../store';
import ResourcePicker from './ResourcePicker.vue';

const emit = defineEmits<{ seal: [] }>();

const ATTR_DEFS = [
  { key: 'str', label: '力量 (STR)', desc: '肌肉爆发、负重极限与近战毁伤' },
  { key: 'agi', label: '敏捷 (AGI)', desc: '神经反射、躯体协调与远程校准' },
  { key: 'con', label: '体力 (CON)', desc: '生命力、抗打击耐受与异常抗性' },
  { key: 'per', label: '感知 (PER)', desc: '五感穿透、危机直觉、科技解析与超自然亲和' },
] as const;

const ARCHETYPES: Array<{ id: StatArchetype; label: string }> = [
  { id: 'melee', label: '近战爆发' },
  { id: 'agility', label: '敏系枪刺' },
  { id: 'tank', label: '重装坦克' },
  { id: 'perception', label: '法术感知' },
  { id: 'balanced', label: '均衡分布' },
  { id: 'random', label: '随机倾向' },
];

const remaining = computed(() => {
  const { str, agi, con, per } = store.form.attrs;
  return 15 - (str - 5 + (agi - 5) + (con - 5) + (per - 5));
});

function adjustAttr(key: 'str' | 'agi' | 'con' | 'per', delta: number) {
  if (delta > 0) {
    if (remaining.value > 0) store.form.attrs[key]++;
  } else if (store.form.attrs[key] > 5) {
    store.form.attrs[key]--;
  }
}

function rollAttrs(archetype: StatArchetype) {
  store.form.attrs = randomAttrs(archetype);
  persistForm();
}

// —— 多槽位存档 & 构筑码导入导出 ——
const vaultOpen = ref(false);
const slots = ref<BuildSlot[]>(listBuildSlots());
const activeSlot = ref(0);
const slotLabel = ref('');
const codeText = ref('');
const vaultMsg = ref('');
const vaultErr = ref('');

function refreshSlots() {
  slots.value = listBuildSlots();
}
function handleSaveSlot() {
  vaultErr.value = '';
  slots.value = saveBuildSlot(activeSlot.value, slotLabel.value, store.form);
  vaultMsg.value = `已保存至槽位 ${activeSlot.value + 1}`;
  slotLabel.value = '';
}
function handleLoadSlot(slot: BuildSlot) {
  store.form = JSON.parse(JSON.stringify(slot.form));
  persistForm();
  vaultErr.value = '';
  vaultMsg.value = `已载入槽位 ${slot.slot + 1}「${slot.label}」`;
}
function handleDeleteSlot(idx: number) {
  slots.value = deleteBuildSlot(idx);
  vaultMsg.value = `已清空槽位 ${idx + 1}`;
}
async function handleExportCode() {
  vaultErr.value = '';
  codeText.value = encodeBuildCode(store.form);
  try {
    await navigator.clipboard.writeText(codeText.value);
    vaultMsg.value = '构筑码已生成并复制到剪贴板';
  } catch {
    vaultMsg.value = '构筑码已生成在下方输入框，可手动复制';
  }
}
function handleImportCode() {
  vaultErr.value = '';
  try {
    store.form = decodeBuildCode(codeText.value);
    persistForm();
    vaultMsg.value = '构筑码导入成功！';
  } catch (e) {
    vaultErr.value = e instanceof Error ? e.message : String(e);
  }
}

watch(
  () => store.form,
  () => persistForm(),
  { deep: true },
);

/** 火星粒子（DOM 实现，原版同款） */
const emberRef = ref<HTMLElement | null>(null);
let sparkTimer: ReturnType<typeof setInterval> | null = null;

function spawnSpark() {
  const layer = emberRef.value;
  if (!layer) return;
  const spark = document.createElement('div');
  spark.className = 'spark';
  spark.style.left = `${100 * Math.random()}%`;
  spark.style.animationDuration = `${2 + 4 * Math.random()}s`;
  spark.style.animationDelay = `${3 * Math.random()}s`;
  spark.style.setProperty('--drift', `${40 * (Math.random() - 0.5)}px`);
  layer.appendChild(spark);
  setTimeout(() => spark.remove(), 7000);
}

/** 缔结契约：校验后进入特质与专长 */
function seal() {
  if (remaining.value > 0 && !confirm(`残存 ${remaining.value} 点潜能未激发，此举形同自戮。执意如此？`)) return;
  persistForm();
  emit('seal');
}

/** 抹除重写 */
function resetAll() {
  if (!confirm('擦除刻印，等同于灵魂溃散。确认？')) return;
  store.form = defaultForm();
  store.output = '';
  clearPersisted();
}

onMounted(() => {
  refreshSlots();
  for (let i = 0; i < 30; i++) spawnSpark();
  sparkTimer = setInterval(spawnSpark, 300);
});

onUnmounted(() => {
  if (sparkTimer) clearInterval(sparkTimer);
});
</script>

<template>
  <div class="cc-root">
    <!-- Ember particles -->
    <div ref="emberRef" class="ember-layer"></div>
    <div class="cc-scroll">
      <header class="cc-header">
        <h1>灵 魂 契 约</h1>
        <div class="cc-divider">◆ 无限回廊 ◆</div>
      </header>

      <!-- 多槽位存档 & 构筑码工具栏 -->
      <div class="cc-vault-bar">
        <button type="button" class="cc-vault-toggle" @click="vaultOpen = !vaultOpen">
          {{ vaultOpen ? '▾ 收起构筑存档与构筑码' : '▸ 构筑存档槽（8槽） / 构筑码导入导出' }}
          <span v-if="slots.length" class="cc-vault-count">已存 {{ slots.length }}/{{ MAX_BUILD_SLOTS }}</span>
        </button>
        <div v-if="vaultOpen" class="cc-vault-drawer">
          <div class="cc-vault-save-row">
            <select v-model.number="activeSlot" class="cc-vault-select" aria-label="选择存档槽位">
              <option v-for="i in MAX_BUILD_SLOTS" :key="i - 1" :value="i - 1">槽位 {{ i }}</option>
            </select>
            <input v-model="slotLabel" class="cc-vault-input" placeholder="方案备注名（可选）" />
            <button type="button" class="cc-mini-btn" @click="handleSaveSlot">保存当前</button>
          </div>
          <div v-if="slots.length" class="cc-slot-list">
            <div v-for="s in slots" :key="s.slot" class="cc-slot-item">
              <span class="cc-slot-meta">[{{ s.slot + 1 }}] {{ s.label }} <small>{{ s.savedAt }}</small></span>
              <span class="cc-slot-acts">
                <button type="button" class="cc-mini-btn" @click="handleLoadSlot(s)">读取</button>
                <button type="button" class="cc-mini-btn" @click="handleDeleteSlot(s.slot)">删</button>
              </span>
            </div>
          </div>
          <div class="cc-code-box">
            <div class="cc-code-acts">
              <button type="button" class="cc-mini-btn" @click="handleExportCode">导出构筑码</button>
              <button type="button" class="cc-mini-btn" @click="handleImportCode">导入构筑码</button>
            </div>
            <textarea
              v-model="codeText"
              class="cc-code-area"
              rows="2"
              placeholder="粘贴 WXHL1:... 构筑码后点击导入，或点击导出生成分享码"
            ></textarea>
          </div>
          <p v-if="vaultMsg" class="cc-vault-msg">{{ vaultMsg }}</p>
          <p v-if="vaultErr" class="cc-vault-err">{{ vaultErr }}</p>
        </div>
      </div>

      <p class="cc-whisper">"将你的特质与渴望刻印于此。未落笔者，将于须臾后归于虚无。"</p>

      <!-- 1. Name -->
      <div class="cc-section">
        <h2 class="cc-section-title">壹 · 落款真名</h2>
        <input v-model="store.form.name" type="text" class="cc-input" placeholder="写下你在现实世界中的名字..." />
      </div>

      <!-- 2. Talent -->
      <div class="cc-section">
        <h2 class="cc-section-title">贰 · 初始天赋</h2>
        <p class="cc-whisper">
          写下你生前最深刻的特质，回廊将据此为你凝结一项白色天赋；也可以直接从资源库中选取一项专长或天生瞳术。留空，即以「无用之人」的困难模式开局。
        </p>
        <ResourcePicker
          v-model="store.form.talent"
          :def="SLOTS.talent"
          :attrs="store.form.attrs"
          free-placeholder="留空即无用之人；写下你的特质，由回廊凝结天赋..."
          free-multiline
        />
      </div>

      <!-- 3. Bloodline -->
      <div class="cc-section">
        <h2 class="cc-section-title">叁 · 血统溯源</h2>
        <p class="cc-whisper">你可以带着一份血脉遗产苏醒。留空，即普通人类。</p>
        <ResourcePicker
          v-model="store.form.bloodline"
          :def="SLOTS.bloodline"
          :attrs="store.form.attrs"
          free-placeholder="留空即普通人类；也可写下自定义血统..."
        />
      </div>

      <!-- 4. Class Preference -->
      <div class="cc-section">
        <h2 class="cc-section-title">肆 · 职业取向</h2>
        <p class="cc-whisper">
          填入你渴望掌握的超凡体系或战斗专精；也可以直接从回廊资源库中选取一门职业道途，自 0 转起步。留空即无职业。
        </p>
        <ResourcePicker
          v-model="store.form.profession"
          :def="SLOTS.profession"
          :attrs="store.form.attrs"
          free-placeholder="留空即无职业；例如：古武传人、暗影刺客、现代枪械专精、神秘学徒..."
          free-multiline
        />
      </div>

      <!-- 5. Initial Gear -->
      <div class="cc-section">
        <h2 class="cc-section-title">伍 · 物质投影</h2>
        <p class="cc-whisper">
          你可凭空带走一件现实中的凡俗防身之物；也可以直接从回廊资源库中选取一件装备，以初始形态具现。
        </p>
        <ResourcePicker
          v-model="store.form.gear"
          :def="SLOTS.gear"
          :attrs="store.form.attrs"
          free-placeholder="例如：一把沙漠之鹰手枪 或 一把锰钢战术砍刀..."
        />
      </div>

      <!-- 6. Guide Question -->
      <div class="cc-section">
        <h2 class="cc-section-title">陆 · 虚空刺探</h2>
        <p class="cc-whisper">趁现在，向接引你的资深者提出最后一个疑问。</p>
        <textarea
          v-model="store.form.question"
          class="cc-textarea"
          placeholder="写下你的疑问（留空则无需多言）..."
        ></textarea>
      </div>

      <!-- 7. Attribute Allocation -->
      <div class="cc-section">
        <h2 class="cc-section-title">柒 · 基因重组</h2>
        <p class="cc-whisper">凡人皆有定数，超越即为代价。将15点潜能分配至你的躯壳之中。</p>
        <div class="cc-roll-row">
          <span class="cc-roll-label">一键配点：</span>
          <button v-for="a in ARCHETYPES" :key="a.id" type="button" class="cc-mini-btn" @click="rollAttrs(a.id)">
            {{ a.label }}
          </button>
        </div>
        <div class="cc-points">
          残存潜能：<span class="cc-points-val">{{ remaining }}</span>
        </div>
        <div v-for="attr in ATTR_DEFS" :key="attr.key" class="cc-attr-row">
          <div class="cc-attr-info">
            <span class="cc-attr-name">{{ attr.label }}</span>
            <span class="cc-attr-desc">{{ attr.desc }}</span>
          </div>
          <div class="cc-attr-ctrls">
            <button class="cc-attr-btn" @click="adjustAttr(attr.key, -1)">−</button>
            <span class="cc-attr-val">{{ store.form.attrs[attr.key] }}</span>
            <button class="cc-attr-btn" @click="adjustAttr(attr.key, 1)">+</button>
          </div>
        </div>
      </div>

      <!-- Buttons -->
      <div class="cc-buttons">
        <button class="cc-btn cc-btn-primary" @click="seal">特质 · 专长</button>
        <button class="cc-btn cc-btn-clear" @click="resetAll">抹除重写</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.cc-root {
  flex: 1;
  overflow: hidden;
  position: relative;
  background:
    radial-gradient(ellipse at 50% 0%, rgba(180, 60, 20, 0.06) 0%, transparent 50%),
    radial-gradient(ellipse at 50% 100%, rgba(10, 5, 2, 0.9) 0%, transparent 40%),
    linear-gradient(180deg, #0e0906 0%, #080503 50%, #0c0705 100%);
  display: flex;
  flex-direction: column;
}
.ember-layer {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  overflow: hidden;
}
:deep(.spark) {
  position: absolute;
  bottom: -20px;
  width: 3px;
  height: 3px;
  background-color: #ffcc77;
  border-radius: 50%;
  box-shadow:
    0 0 4px 1px #ff4500,
    0 0 10px 3px #8b0000;
  opacity: 0;
  animation: flyUp linear forwards;
}
@keyframes flyUp {
  0% {
    transform: translateY(0) translateX(0) scale(1.2);
    opacity: 0;
  }
  5% {
    opacity: 1;
  }
  70% {
    opacity: 0.8;
  }
  100% {
    transform: translateY(calc(-100% - 120px)) translateX(var(--drift, 0px)) scale(0.3);
    opacity: 0;
  }
}
.cc-scroll {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 16px 16px 32px;
  position: relative;
  z-index: 2;
}
.cc-scroll::-webkit-scrollbar {
  width: 3px;
}
.cc-scroll::-webkit-scrollbar-track {
  background: transparent;
}
.cc-scroll::-webkit-scrollbar-thumb {
  background: rgba(120, 50, 20, 0.3);
  border-radius: 2px;
}
.cc-header {
  text-align: center;
  margin-bottom: 14px;
}
.cc-header h1 {
  font-family: var(--font-display);
  font-size: 1.9rem;
  letter-spacing: 6px;
  color: var(--blood-bright);
  margin: 0 0 8px;
  text-shadow: 0 0 16px rgba(160, 30, 20, 0.5);
}
.cc-divider {
  font-family: var(--font-display);
  font-size: 0.9rem;
  color: var(--amber-dim);
  letter-spacing: 4px;
  opacity: 0.7;
}
.cc-vault-bar {
  margin-bottom: 14px;
  border: 1px solid rgba(180, 120, 60, 0.28);
  background: rgba(12, 7, 5, 0.8);
}
.cc-vault-toggle {
  width: 100%;
  padding: 8px 10px;
  background: transparent;
  border: none;
  color: var(--amber-dim);
  font-size: 0.78rem;
  text-align: left;
  cursor: pointer;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.cc-vault-count {
  font-family: var(--font-mono);
  font-size: 0.72rem;
  color: var(--amber);
}
.cc-vault-drawer {
  padding: 8px 10px 10px;
  border-top: 1px dashed rgba(180, 120, 60, 0.2);
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.cc-vault-save-row {
  display: flex;
  gap: 6px;
  align-items: center;
}
.cc-vault-select,
.cc-vault-input,
.cc-code-area {
  background: rgba(6, 4, 3, 0.9);
  border: 1px solid rgba(180, 120, 60, 0.3);
  color: var(--emerge);
  font-size: 0.78rem;
  padding: 5px 7px;
  outline: none;
}
.cc-vault-input {
  flex: 1;
  min-width: 0;
}
.cc-code-area {
  width: 100%;
  font-family: var(--font-mono);
  font-size: 0.72rem;
  resize: none;
}
.cc-slot-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.cc-slot-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 4px 6px;
  background: rgba(20, 12, 8, 0.6);
  font-size: 0.76rem;
  color: var(--chalk);
}
.cc-slot-meta small {
  color: var(--chalk-dim);
  margin-left: 6px;
  font-size: 0.68rem;
}
.cc-slot-acts,
.cc-code-acts,
.cc-roll-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
}
.cc-roll-row {
  margin-bottom: 10px;
}
.cc-roll-label {
  font-size: 0.75rem;
  color: var(--chalk-dim);
}
.cc-mini-btn {
  padding: 4px 9px;
  font-size: 0.73rem;
  background: rgba(18, 10, 6, 0.85);
  border: 1px solid var(--iron);
  color: var(--amber-dim);
  cursor: pointer;
}
.cc-mini-btn:hover {
  border-color: var(--amber);
  color: var(--emerge);
}
.cc-vault-msg {
  margin: 0;
  font-size: 0.74rem;
  color: #9de0b5;
}
.cc-vault-err {
  margin: 0;
  font-size: 0.74rem;
  color: var(--blood-wet);
}
.cc-whisper {
  font-family: var(--font-body);
  font-size: 0.9rem;
  color: var(--chalk-dim);
  font-style: italic;
  line-height: 1.7;
  margin: 0 0 14px;
  padding-left: 12px;
  border-left: 2px solid rgba(120, 50, 20, 0.3);
}
.cc-section {
  margin-bottom: 18px;
}
.cc-section-title {
  font-family: var(--font-display);
  font-size: 1.1rem;
  letter-spacing: 3px;
  color: var(--amber);
  margin: 0 0 8px;
  padding-bottom: 4px;
  border-bottom: 1px solid rgba(180, 120, 60, 0.2);
}
.cc-input {
  width: 100%;
  background: rgba(10, 6, 4, 0.6);
  border: none;
  border-bottom: 1px solid rgba(180, 120, 60, 0.3);
  color: var(--emerge);
  font-family: var(--font-body);
  font-size: 1rem;
  padding: 9px 5px;
  outline: none;
  transition: border-color 0.3s;
}
.cc-input::placeholder {
  color: rgba(160, 140, 120, 0.35);
  font-style: italic;
  font-size: 0.85rem;
}
.cc-input:focus {
  border-bottom-color: var(--blood-bright);
}
.cc-textarea {
  width: 100%;
  background: rgba(10, 6, 4, 0.6);
  border: none;
  border-bottom: 1px solid rgba(180, 120, 60, 0.3);
  color: var(--emerge);
  font-family: var(--font-body);
  font-size: 1rem;
  padding: 9px 5px;
  outline: none;
  resize: none;
  height: 44px;
  min-height: 44px;
  transition: border-color 0.3s;
  line-height: 1.6;
}
.cc-textarea::placeholder {
  color: rgba(160, 140, 120, 0.35);
  font-style: italic;
  font-size: 0.85rem;
}
.cc-textarea:focus {
  border-bottom-color: var(--blood-bright);
}
.cc-points {
  text-align: center;
  font-family: var(--font-display);
  font-size: 1rem;
  color: var(--amber);
  letter-spacing: 2px;
  margin-bottom: 14px;
}
.cc-points-val {
  color: var(--blood-bright);
  font-size: 1.2rem;
}
.cc-attr-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 9px 0;
  border-bottom: 1px solid rgba(120, 50, 20, 0.15);
  gap: 10px;
}
.cc-attr-info {
  flex: 1;
  min-width: 0;
}
.cc-attr-name {
  font-family: var(--font-display);
  font-size: 0.9rem;
  font-weight: bold;
  color: var(--chalk);
  letter-spacing: 1px;
  display: block;
}
.cc-attr-desc {
  font-family: var(--font-body);
  font-size: 0.75rem;
  color: var(--chalk-dim);
  display: block;
  margin-top: 2px;
}
.cc-attr-ctrls {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}
.cc-attr-btn {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: 1px solid rgba(180, 120, 60, 0.4);
  background: transparent;
  color: var(--amber-dim);
  font-size: 1.1rem;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.15s;
  line-height: 1;
}
.cc-attr-btn:active {
  background: rgba(180, 120, 60, 0.15);
  transform: scale(0.9);
}
.cc-attr-val {
  font-family: var(--font-mono);
  font-size: 1.2rem;
  font-weight: bold;
  color: var(--emerge);
  width: 26px;
  text-align: center;
}
.cc-buttons {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 20px;
  padding-top: 14px;
  border-top: 1px solid rgba(120, 50, 20, 0.2);
}
.cc-btn {
  width: 100%;
  padding: 14px 0;
  font-family: var(--font-display);
  font-size: 1rem;
  font-weight: bold;
  letter-spacing: 4px;
  cursor: pointer;
  background: transparent;
  border: 1px solid var(--iron);
  color: var(--amber-dim);
  transition: all 0.25s;
}
.cc-btn:active {
  transform: scale(0.98);
}
.cc-btn-primary {
  border-color: var(--blood-bright);
  color: var(--blood-bright);
  text-shadow: 0 0 10px rgba(160, 30, 20, 0.3);
}
.cc-btn-primary:hover {
  box-shadow: 0 0 20px rgba(160, 30, 20, 0.3);
}
.cc-btn-clear {
  border-color: rgba(120, 50, 20, 0.3);
  color: rgba(160, 140, 120, 0.5);
  font-size: 0.85rem;
  letter-spacing: 2px;
}
@media (max-width: 620px) {
  .cc-scroll {
    padding: 12px 12px 24px;
    -webkit-overflow-scrolling: touch;
  }
  .cc-header h1 {
    font-size: 1.45rem;
    letter-spacing: 4px;
  }
  .cc-input,
  .cc-textarea {
    font-size: 16px;
  }
  .cc-attr-btn {
    width: 38px;
    height: 38px;
    font-size: 1.25rem;
  }
  .cc-buttons {
    flex-direction: row;
    gap: 8px;
    margin-top: 16px;
  }
  .cc-btn-primary {
    flex: 1;
  }
  .cc-btn-clear {
    flex: 0 0 34%;
    width: auto;
  }
}
</style>
