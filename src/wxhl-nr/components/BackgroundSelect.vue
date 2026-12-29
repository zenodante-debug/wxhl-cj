<script setup lang="ts">
import {
  createCustomBackground,
  createHaremBackground,
  loadBackgrounds,
  type ArrivalMode,
  type Background,
} from '../background';
import { collectBackgroundPatches, summarizeInitialPatches, type InitialRelation } from '../backgroundVars';
import {
  HAREM_AFFECTION,
  HAREM_DEFAULT_DATE,
  HAREM_DEFAULT_LOCATION,
  HAREM_DEFAULT_TIME,
  HAREM_GROUPS,
  HAREM_LOCATIONS,
  HAREM_PRESETS,
  HAREM_ROSTER,
  HAREM_ROSTER_BY_NAME,
} from '../haremRoster';

const emit = defineEmits<{ select: [bg: Background | null] }>();

const backgrounds = ref<Background[]>([]);
const loading = ref(true);
const error = ref('');
const expandedId = ref<number | null>(null);

/** 顶部展开模式：默认折叠，支持自定义背景 / 元旦后宫开场白 */
const panelMode = ref<'none' | 'custom' | 'harem'>('none');

// —— 自定义背景表单 ——
const customTitle = ref('');
const customSummary = ref('');
const customArrival = ref<ArrivalMode>('death');
const customArrivalText = ref('');
const customDungeon = ref('');
const customRelOpen = ref(false);
const customRelations = ref<InitialRelation[]>([]);
const customError = ref('');

function addCustomRelation() {
  if (customRelations.value.length >= 3) return;
  customRelations.value.push({ name: '', relation: '', affection: 30 });
}
function removeCustomRelation(idx: number) {
  customRelations.value.splice(idx, 1);
}
function confirmCustom() {
  if (!customSummary.value.trim()) {
    customError.value = '请至少填写一段身世与执念描述。';
    return;
  }
  customError.value = '';
  emit(
    'select',
    createCustomBackground({
      title: customTitle.value,
      summary: customSummary.value,
      arrival: customArrival.value,
      arrivalText: customArrivalText.value,
      dungeon: customDungeon.value,
      relations: customRelations.value,
    }),
  );
}

// —— 元旦后宫开场白（1月1日元旦早晨 · 79好感通讯录） ——
const haremSelected = ref<string[]>(['凌绯', '林千尺', '灰雨', '薇拉']);
const haremCustomChars = ref<Array<{ name: string; title: string }>>([]);
const haremNewName = ref('');
const haremNewTitle = ref('');
const haremLocation = ref<string>(HAREM_DEFAULT_LOCATION);
const haremHalfYear = ref('');
const haremError = ref('');

const haremTotalCount = computed(() => haremSelected.value.length + haremCustomChars.value.length);

function toggleHaremChar(name: string) {
  const idx = haremSelected.value.indexOf(name);
  if (idx >= 0) haremSelected.value.splice(idx, 1);
  else haremSelected.value.push(name);
}
function applyHaremPreset(names: string[]) {
  haremSelected.value = [...names];
}
function addHaremCustomChar() {
  const name = haremNewName.value.trim();
  if (!name) return;
  if (!haremSelected.value.includes(name) && !haremCustomChars.value.some(c => c.name === name)) {
    haremCustomChars.value.push({ name, title: haremNewTitle.value.trim() || '自定义羁绊角色' });
  }
  haremNewName.value = '';
  haremNewTitle.value = '';
}
function removeHaremCustomChar(idx: number) {
  haremCustomChars.value.splice(idx, 1);
}
function confirmHarem() {
  if (haremTotalCount.value === 0) {
    haremError.value = '请至少选择或添加 1 位角色作为元旦通讯录的 79 好感羁绊对象。';
    return;
  }
  haremError.value = '';
  const characters = [
    ...haremSelected.value.map(name => ({
      name,
      title: HAREM_ROSTER_BY_NAME[name]?.title ?? '回廊羁绊角色',
      affection: HAREM_AFFECTION,
    })),
    ...haremCustomChars.value.map(c => ({ name: c.name, title: c.title, affection: HAREM_AFFECTION })),
  ];
  emit(
    'select',
    createHaremBackground({
      characters,
      date: HAREM_DEFAULT_DATE,
      time: HAREM_DEFAULT_TIME,
      location: haremLocation.value.trim() || HAREM_DEFAULT_LOCATION,
      halfYearNote: haremHalfYear.value,
    }),
  );
}

/** 卡片摘要：取静态摘要的首行（身份），过长截断 */
function summaryOf(bg: Background): string {
  const first = bg.summary.split('\n').find(line => line.trim()) ?? '';
  const plain = first.replace(/^[^：:]*[：:]\s*/, '').trim() || first;
  return plain.length > 76 ? `${plain.slice(0, 76)}…` : plain;
}

/** 卡片同步羁绊徽标（仅当存在白名单初始关系/小队时返回） */
function syncBadgeOf(bg: Background): string {
  const patches = collectBackgroundPatches(bg);
  if (patches.length === 0) return '';
  const s = summarizeInitialPatches(patches);
  const parts: string[] = [];
  if (s.squadName || s.squadMembers.length) {
    parts.push(`小队:${s.squadMembers.join('、') || s.squadName}`);
  }
  if (s.relations.length > 0) {
    const preview = s.relations
      .slice(0, 3)
      .map(r => `${r.name}(${r.affection})`)
      .join('、');
    parts.push(s.relations.length > 3 ? `好感:${preview}等${s.relations.length}人` : `好感:${preview}`);
  }
  return parts.join(' ｜ ');
}

function detailSyncLines(bg: Background): string[] {
  const s = summarizeInitialPatches(collectBackgroundPatches(bg));
  const lines: string[] = [];
  if (s.squadName || s.squadMembers.length) {
    lines.push(`同步小队：${s.squadName || '预设小队'}（${s.squadMembers.join('、')}）`);
  }
  for (const r of s.relations) {
    lines.push(`同步关系：${r.name} — ${r.relation}（好感度 ${r.affection}）`);
  }
  return lines;
}

function toggleExpand(swipeId: number) {
  expandedId.value = expandedId.value === swipeId ? null : swipeId;
}

onMounted(async () => {
  loading.value = true;
  error.value = '';
  try {
    backgrounds.value = await loadBackgrounds();
    if (backgrounds.value.length === 0) {
      error.value = '当前消息楼层没有可读取的预设背景（swipe 为空），可选择自定义、元旦后宫或跳过。';
    }
  } catch (e) {
    error.value = `读取预设背景失败：${e}（仍可使用自定义背景或元旦后宫开场白）`;
    console.error('[捏人] 读取背景失败', e);
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <div class="bg-root">
    <div class="bg-scroll">
      <header class="bg-header">
        <h1>现 世 羁 绊</h1>
        <div class="bg-divider">◆ 你生前是谁？◆</div>
      </header>
      <p class="bg-whisper">
        选择预设经历、自撰身世或开启元旦后宫开场白。预设中的初始人际关系与小队将自动同步，构筑仍以你的契约为准。
      </p>

      <!-- 特殊模式入口条：自定义背景 + 元旦后宫开场白 -->
      <div class="bg-special-row">
        <button
          type="button"
          class="bg-special-btn"
          :class="{ 'is-active': panelMode === 'custom' }"
          @click="panelMode = panelMode === 'custom' ? 'none' : 'custom'"
        >
          <span class="bg-special-title">✦ 自撰身世 · 自定义背景</span>
          <span class="bg-special-sub">手写身份、羁绊、进入方式与初始 NPC 好感</span>
        </button>
        <button
          type="button"
          class="bg-special-btn is-harem"
          :class="{ 'is-active': panelMode === 'harem' }"
          @click="panelMode = panelMode === 'harem' ? 'none' : 'harem'"
        >
          <span class="bg-special-title">❀ 元旦后宫 · 79好感通讯录</span>
          <span class="bg-special-sub">1月1日元旦清晨，任选角色达79好感，终端满屏问候</span>
        </button>
      </div>

      <!-- 面板 A：自撰身世 -->
      <section v-if="panelMode === 'custom'" class="bg-panel">
        <div class="bg-panel-head">
          <span>自撰身世 · 自定义背景</span>
          <button type="button" class="bg-mini-btn" @click="panelMode = 'none'">收起</button>
        </div>
        <div class="bg-field">
          <label>背景标题</label>
          <input v-model="customTitle" class="bg-input" placeholder="例如：落魄符师 / 退伍法医 / 逃亡黑客" />
        </div>
        <div class="bg-field">
          <label>身份、羁绊与未竟执念（必填）</label>
          <textarea
            v-model="customSummary"
            class="bg-textarea"
            rows="4"
            placeholder="写下你的生前身份、重要的人、卷入回廊的经过以及放不下的执念……"
          ></textarea>
        </div>
        <div class="bg-field">
          <label>进入回廊方式</label>
          <div class="bg-radio-row">
            <button
              type="button"
              class="bg-chip"
              :class="{ 'is-on': customArrival === 'death' }"
              @click="customArrival = 'death'"
            >
              死亡接引
            </button>
            <button
              type="button"
              class="bg-chip"
              :class="{ 'is-on': customArrival === 'usurp' }"
              @click="customArrival = 'usurp'"
            >
              反杀夺取血腥钥匙
            </button>
            <button
              type="button"
              class="bg-chip"
              :class="{ 'is-on': customArrival === 'custom' }"
              @click="customArrival = 'custom'"
            >
              自定义方式
            </button>
          </div>
          <input
            v-if="customArrival === 'custom'"
            v-model="customArrivalText"
            class="bg-input bg-mt"
            placeholder="例如：误触古代遗迹裂隙、签下神秘契约直接被拉入回廊……"
          />
        </div>
        <div class="bg-field">
          <label>期望初始副本（可选）</label>
          <input v-model="customDungeon" class="bg-input" placeholder="留空则由接引者依背景适配" />
        </div>
        <div class="bg-field">
          <button type="button" class="bg-link-btn" @click="customRelOpen = !customRelOpen">
            {{ customRelOpen ? '▾' : '▸' }} 初始人际关系（可选，最多 3 位，将同步写入变量）
          </button>
          <div v-if="customRelOpen" class="bg-rel-box">
            <div v-for="(rel, idx) in customRelations" :key="idx" class="bg-rel-row">
              <input v-model="rel.name" class="bg-input bg-rel-name" placeholder="角色名" />
              <input v-model="rel.relation" class="bg-input bg-rel-desc" placeholder="关系描述" />
              <input
                v-model.number="rel.affection"
                type="number"
                min="-100"
                max="100"
                class="bg-input bg-rel-num"
                title="好感度(-100~100)"
              />
              <button type="button" class="bg-mini-btn" @click="removeCustomRelation(idx)">✕</button>
            </div>
            <button
              v-if="customRelations.length < 3"
              type="button"
              class="bg-mini-btn"
              @click="addCustomRelation"
            >
              + 添加一位初始关系角色
            </button>
          </div>
        </div>
        <p v-if="customError" class="bg-inline-err">{{ customError }}</p>
        <button type="button" class="bg-confirm-btn" @click="confirmCustom">确认并以此身世入局</button>
      </section>

      <!-- 面板 B：元旦后宫开场白 -->
      <section v-if="panelMode === 'harem'" class="bg-panel is-harem-panel">
        <div class="bg-panel-head">
          <span>❀ 元旦后宫开场白 · 2026年1月1日 清晨（全员 79 好感）</span>
          <button type="button" class="bg-mini-btn" @click="panelMode = 'none'">收起</button>
        </div>
        <p class="bg-panel-tip">
          勾选任意数量的角色（也可手动添加），开局即同步 <strong>好感度 79</strong> 与 <strong>1月1日元旦早晨</strong>。
          AI 将自然带过你们这半年来共历回廊的经历，并呈现通讯终端刷屏的新年问候，由你选择先回复谁。
        </p>
        <div class="bg-preset-bar">
          <span class="bg-preset-label">快捷套组：</span>
          <button
            v-for="p in HAREM_PRESETS"
            :key="p.id"
            type="button"
            class="bg-mini-btn"
            @click="applyHaremPreset(p.names)"
          >
            {{ p.label }}
          </button>
          <button type="button" class="bg-mini-btn" @click="haremSelected = []">清空勾选</button>
        </div>

        <div v-for="grp in HAREM_GROUPS" :key="grp" class="bg-roster-group">
          <div class="bg-roster-title">{{ grp }}</div>
          <div class="bg-roster-grid">
            <button
              v-for="ch in HAREM_ROSTER.filter(r => r.group === grp)"
              :key="ch.name"
              type="button"
              class="bg-char-chip"
              :class="{ 'is-on': haremSelected.includes(ch.name) }"
              @click="toggleHaremChar(ch.name)"
            >
              <span class="bg-char-name">{{ ch.name }}</span>
              <span class="bg-char-meta">{{ ch.tier }} · {{ ch.title }}</span>
            </button>
          </div>
        </div>

        <div class="bg-field bg-mt">
          <label>追加自定义角色（同样锁定 79 好感）</label>
          <div class="bg-rel-row">
            <input v-model="haremNewName" class="bg-input bg-rel-name" placeholder="角色名" />
            <input v-model="haremNewTitle" class="bg-input bg-rel-desc" placeholder="称号或身份（可选）" />
            <button type="button" class="bg-mini-btn" @click="addHaremCustomChar">+ 添加</button>
          </div>
          <div v-if="haremCustomChars.length" class="bg-custom-tags">
            <span v-for="(c, idx) in haremCustomChars" :key="c.name" class="bg-tag">
              {{ c.name }}（{{ c.title }} · 79）
              <button type="button" class="bg-tag-x" @click="removeHaremCustomChar(idx)">✕</button>
            </span>
          </div>
        </div>

        <div class="bg-field">
          <label>元旦早晨所在地点</label>
          <div class="bg-radio-row">
            <button
              v-for="loc in HAREM_LOCATIONS"
              :key="loc"
              type="button"
              class="bg-chip"
              :class="{ 'is-on': haremLocation === loc }"
              @click="haremLocation = loc"
            >
              {{ loc }}
            </button>
          </div>
          <input v-model="haremLocation" class="bg-input bg-mt" placeholder="也可自定义元旦清晨地点" />
        </div>

        <div class="bg-field">
          <label>这半年来的经历提示（可选）</label>
          <textarea
            v-model="haremHalfYear"
            class="bg-textarea"
            rows="2"
            placeholder="留空则由 AI 按你们的身份自然回顾这半年并肩攻略副本、日常互撩升温的往事；也可指定某段共同记忆……"
          ></textarea>
        </div>

        <p v-if="haremError" class="bg-inline-err">{{ haremError }}</p>
        <button type="button" class="bg-confirm-btn is-harem-btn" @click="confirmHarem">
          确认元旦后宫开场白（已选 {{ haremTotalCount }} 人 · 全员 79 好感）
        </button>
      </section>

      <p v-if="loading" class="bg-note">读取开场背景中…</p>
      <div v-else-if="error" class="bg-error">{{ error }}</div>

      <div class="bg-grid">
        <!-- 跳过：无背景 -->
        <button class="bg-card bg-card-skip" @click="emit('select', null)">
          <span class="bg-card-num">◇</span>
          <span class="bg-card-body">
            <span class="bg-card-name">无羁之身 · 孤身入局</span>
            <span class="bg-card-desc">没有放不下的过去，回廊即是全部。</span>
          </span>
        </button>
        <div v-for="bg in backgrounds" :key="bg.swipeId" class="bg-card-wrap">
          <button class="bg-card" @click="emit('select', bg)">
            <span class="bg-card-num">{{ String(bg.swipeId - 2).padStart(2, '0') }}</span>
            <span class="bg-card-body">
              <span class="bg-card-name">
                {{ bg.title }}
                <span v-if="bg.dungeon" class="bg-dungeon">⟢ {{ bg.dungeon }}</span>
              </span>
              <span class="bg-card-desc">{{ summaryOf(bg) }}</span>
              <span v-if="syncBadgeOf(bg)" class="bg-sync-badge">☍ {{ syncBadgeOf(bg) }}</span>
            </span>
            <span
              class="bg-detail-toggle"
              role="button"
              tabindex="0"
              @click.stop="toggleExpand(bg.swipeId)"
              @keydown.enter.stop="toggleExpand(bg.swipeId)"
            >
              {{ expandedId === bg.swipeId ? '收起' : '详情' }}
            </span>
          </button>
          <div v-if="expandedId === bg.swipeId" class="bg-detail-drawer">
            <pre class="bg-detail-summary">{{ bg.summary }}</pre>
            <div v-if="detailSyncLines(bg).length" class="bg-detail-sync">
              <div v-for="line in detailSyncLines(bg)" :key="line">{{ line }}</div>
            </div>
            <div class="bg-detail-meta">
              <span>进入方式：{{ bg.arrival === 'usurp' ? '夺取契约者资格（非死亡）' : bg.arrival === 'custom' ? '特殊开局' : '死亡接引' }}</span>
              <button type="button" class="bg-mini-btn is-pick" @click="emit('select', bg)">选择此背景 →</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.bg-root {
  flex: 1;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  width: 100%;
}
.bg-scroll {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 16px 14px 28px;
}
.bg-scroll::-webkit-scrollbar {
  width: 3px;
}
.bg-scroll::-webkit-scrollbar-thumb {
  background: rgba(120, 50, 20, 0.3);
  border-radius: 2px;
}
.bg-header {
  text-align: center;
  margin-bottom: 14px;
}
.bg-header h1 {
  font-family: var(--font-display);
  font-size: 1.6rem;
  letter-spacing: 6px;
  color: var(--blood-bright);
  margin: 0 0 6px;
  text-shadow: 0 0 16px rgba(160, 30, 20, 0.5);
}
.bg-divider {
  font-family: var(--font-display);
  font-size: 0.85rem;
  color: var(--amber-dim);
  letter-spacing: 4px;
  opacity: 0.7;
}
.bg-whisper {
  font-family: var(--font-body);
  font-size: 0.84rem;
  color: var(--chalk-dim);
  font-style: italic;
  line-height: 1.65;
  margin: 0 0 14px;
  padding-left: 12px;
  border-left: 2px solid rgba(120, 50, 20, 0.3);
}
.bg-special-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-bottom: 12px;
}
.bg-special-btn {
  padding: 10px 12px;
  background: rgba(18, 10, 6, 0.88);
  border: 1px solid rgba(200, 150, 60, 0.45);
  text-align: left;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 4px;
  transition: all 0.2s;
}
.bg-special-btn.is-harem {
  border-color: rgba(220, 90, 120, 0.55);
  background: rgba(28, 10, 16, 0.88);
}
.bg-special-btn.is-active,
.bg-special-btn:hover {
  border-color: var(--amber);
  box-shadow: 0 0 12px rgba(200, 140, 50, 0.2);
}
.bg-special-btn.is-harem.is-active,
.bg-special-btn.is-harem:hover {
  border-color: #f38ba8;
  box-shadow: 0 0 14px rgba(243, 139, 168, 0.22);
}
.bg-special-title {
  font-family: var(--font-display);
  font-size: 0.92rem;
  color: var(--amber);
  letter-spacing: 1px;
}
.bg-special-btn.is-harem .bg-special-title {
  color: #f9b4c4;
}
.bg-special-sub {
  font-size: 0.72rem;
  color: var(--chalk-dim);
  line-height: 1.4;
}
.bg-panel {
  margin-bottom: 14px;
  padding: 12px;
  background: rgba(12, 7, 5, 0.95);
  border: 1px solid rgba(200, 150, 60, 0.45);
}
.bg-panel.is-harem-panel {
  border-color: rgba(243, 139, 168, 0.5);
}
.bg-panel-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-family: var(--font-display);
  font-size: 0.92rem;
  color: var(--amber);
  margin-bottom: 10px;
  padding-bottom: 6px;
  border-bottom: 1px solid rgba(180, 120, 60, 0.2);
}
.is-harem-panel .bg-panel-head {
  color: #f9b4c4;
}
.bg-panel-tip {
  margin: 0 0 10px;
  font-size: 0.78rem;
  color: var(--chalk-dim);
  line-height: 1.55;
}
.bg-field {
  margin-bottom: 10px;
}
.bg-field label {
  display: block;
  font-size: 0.76rem;
  color: var(--amber-dim);
  margin-bottom: 4px;
}
.bg-input,
.bg-textarea {
  width: 100%;
  background: rgba(6, 4, 3, 0.85);
  border: 1px solid rgba(180, 120, 60, 0.3);
  color: var(--emerge);
  font-family: var(--font-body);
  font-size: 0.84rem;
  padding: 7px 9px;
  outline: none;
}
.bg-input:focus,
.bg-textarea:focus {
  border-color: var(--blood-bright);
}
.bg-mt {
  margin-top: 6px;
}
.bg-radio-row,
.bg-preset-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
}
.bg-preset-bar {
  margin-bottom: 10px;
}
.bg-preset-label {
  font-size: 0.74rem;
  color: var(--chalk-dim);
}
.bg-chip,
.bg-mini-btn {
  padding: 4px 10px;
  font-size: 0.74rem;
  background: rgba(18, 10, 6, 0.85);
  border: 1px solid var(--iron);
  color: var(--chalk-dim);
  cursor: pointer;
}
.bg-chip.is-on {
  border-color: var(--amber);
  color: var(--amber);
  background: rgba(80, 45, 15, 0.3);
}
.bg-mini-btn:hover {
  border-color: var(--amber-dim);
  color: var(--emerge);
}
.bg-mini-btn.is-pick {
  border-color: var(--blood-bright);
  color: var(--blood-bright);
}
.bg-link-btn {
  background: transparent;
  border: none;
  color: var(--amber-dim);
  font-size: 0.78rem;
  cursor: pointer;
  padding: 2px 0;
}
.bg-rel-box {
  margin-top: 6px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.bg-rel-row {
  display: flex;
  gap: 6px;
  align-items: center;
}
.bg-rel-name {
  flex: 0 0 96px;
}
.bg-rel-desc {
  flex: 1;
}
.bg-rel-num {
  flex: 0 0 64px;
}
.bg-roster-group {
  margin-bottom: 8px;
}
.bg-roster-title {
  font-size: 0.74rem;
  color: var(--amber-dim);
  margin-bottom: 5px;
  letter-spacing: 1px;
}
.bg-roster-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(146px, 1fr));
  gap: 6px;
}
.bg-char-chip {
  padding: 6px 8px;
  background: rgba(12, 8, 6, 0.85);
  border: 1px solid rgba(140, 90, 70, 0.3);
  text-align: left;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.bg-char-chip.is-on {
  border-color: #f38ba8;
  background: rgba(140, 35, 65, 0.28);
}
.bg-char-name {
  font-size: 0.82rem;
  color: var(--emerge);
  font-weight: bold;
}
.bg-char-meta {
  font-size: 0.67rem;
  color: var(--chalk-dim);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bg-custom-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 6px;
}
.bg-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  font-size: 0.74rem;
  background: rgba(140, 35, 65, 0.25);
  border: 1px solid rgba(243, 139, 168, 0.5);
  color: #f9b4c4;
}
.bg-tag-x {
  background: transparent;
  border: none;
  color: inherit;
  cursor: pointer;
}
.bg-inline-err {
  margin: 6px 0;
  font-size: 0.76rem;
  color: var(--blood-wet);
}
.bg-confirm-btn {
  width: 100%;
  padding: 10px;
  margin-top: 6px;
  background: rgba(120, 30, 20, 0.25);
  border: 1px solid var(--blood-bright);
  color: var(--emerge);
  font-family: var(--font-display);
  font-size: 0.9rem;
  letter-spacing: 2px;
  cursor: pointer;
}
.bg-confirm-btn.is-harem-btn {
  background: rgba(140, 35, 65, 0.35);
  border-color: #f38ba8;
  color: #ffe2ea;
}
.bg-grid {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.bg-card-wrap {
  display: flex;
  flex-direction: column;
}
.bg-card {
  width: 100%;
  padding: 12px 14px;
  background: rgba(10, 6, 4, 0.8);
  border: 1px solid var(--iron);
  border-left: 2px solid rgba(220, 180, 60, 0.4);
  cursor: pointer;
  display: flex;
  align-items: flex-start;
  gap: 12px;
  transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
}
.bg-card:hover {
  border-color: var(--blood-bright);
  border-left-color: var(--blood-bright);
  box-shadow: 0 0 12px rgba(160, 30, 20, 0.2);
  transform: translateX(2px);
}
.bg-card-skip {
  border-left-color: rgba(160, 140, 120, 0.4);
  opacity: 0.85;
}
.bg-card-num {
  font-family: var(--font-mono);
  font-size: 0.9rem;
  font-weight: bold;
  color: var(--amber);
  flex-shrink: 0;
  min-width: 26px;
  padding-top: 2px;
}
.bg-card-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  text-align: left;
}
.bg-card-name {
  font-family: var(--font-display);
  font-size: 0.95rem;
  letter-spacing: 2px;
  color: var(--emerge);
  margin-bottom: 4px;
}
.bg-dungeon {
  font-family: var(--font-mono);
  font-size: 0.68rem;
  color: #9ec5ff;
  border: 1px solid rgba(74, 158, 255, 0.4);
  padding: 1px 6px;
  margin-left: 8px;
  letter-spacing: 1px;
}
.bg-card-desc {
  font-family: var(--font-body);
  font-size: 0.75rem;
  color: var(--chalk-dim);
  line-height: 1.5;
}
.bg-sync-badge {
  margin-top: 5px;
  font-family: var(--font-mono);
  font-size: 0.69rem;
  color: #f3c57a;
}
.bg-detail-toggle {
  flex-shrink: 0;
  font-size: 0.72rem;
  padding: 3px 8px;
  border: 1px solid rgba(180, 120, 60, 0.35);
  color: var(--amber-dim);
  background: rgba(15, 9, 6, 0.7);
}
.bg-detail-toggle:hover {
  color: var(--amber);
  border-color: var(--amber);
}
.bg-detail-drawer {
  padding: 10px 12px;
  background: rgba(8, 5, 3, 0.94);
  border: 1px solid var(--iron);
  border-top: none;
}
.bg-detail-summary {
  margin: 0;
  white-space: pre-wrap;
  font-family: var(--font-body);
  font-size: 0.78rem;
  color: var(--chalk);
  line-height: 1.6;
}
.bg-detail-sync {
  margin-top: 8px;
  padding-top: 6px;
  border-top: 1px dashed rgba(200, 150, 60, 0.25);
  font-size: 0.74rem;
  color: #f3c57a;
  line-height: 1.55;
}
.bg-detail-meta {
  margin-top: 8px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.73rem;
  color: var(--chalk-dim);
}
.bg-note {
  font-size: 0.8rem;
  color: var(--chalk-dim);
}
.bg-error {
  font-size: 0.8rem;
  color: var(--blood-wet);
  border: 1px solid var(--blood-bright);
  padding: 10px 12px;
  margin-bottom: 12px;
  line-height: 1.6;
}
@media (max-width: 620px) {
  .bg-scroll {
    padding: 12px 10px 22px;
    -webkit-overflow-scrolling: touch;
  }
  .bg-special-row {
    grid-template-columns: 1fr;
  }
  .bg-header h1 {
    font-size: 1.35rem;
    letter-spacing: 4px;
  }
  .bg-card {
    padding: 11px 12px;
    gap: 10px;
  }
  .bg-card:hover {
    transform: none;
  }
  .bg-dungeon {
    display: inline-block;
    margin-left: 0;
    margin-top: 4px;
  }
  .bg-rel-row {
    flex-wrap: wrap;
  }
  .bg-rel-name,
  .bg-rel-desc {
    flex: 1 1 100%;
  }
}
</style>
