<script setup lang="ts">
import { loadBackgrounds } from '../background';
import { backgroundPresets, SYS_PRESETS, type PresetCard } from '../preset';

const presets = ref<PresetCard[]>([]);
const loading = ref(true);
const error = ref('');

onMounted(async () => {
  try {
    presets.value = backgroundPresets(await loadBackgrounds());
    if (presets.value.length === 0) {
      error.value = '当前消息楼层没有可读取的预设身世（swipe 为空）。';
    }
  } catch (e) {
    error.value = `读取预设身世失败：${e}`;
    console.error('[捏人] 读取预设身世失败', e);
  } finally {
    loading.value = false;
  }
});

async function jump(swipeId: number) {
  try {
    await setChatMessages([{ message_id: 0, swipe_id: swipeId }]);
    if (typeof triggerSlash === 'function') {
      triggerSlash('/echo severity=success ✅ 载入成功：意识覆写完成，欢迎来到无限回廊。');
    }
    document.body.style.background = 'transparent';
    const appEl = document.getElementById('app');
    if (appEl) {
      appEl.style.transition = 'opacity 0.5s';
      appEl.style.opacity = '0';
      setTimeout(() => (appEl.style.display = 'none'), 500);
    }
  } catch (error) {
    console.error('跃迁失败:', error);
    alert(
      '跃迁失败：数据链断裂。\n请检查角色卡的 Alternate Greetings 是否包含了第 ' +
        swipeId +
        ' 个开场白。\n\n系统报错：' +
        ((error as Error)?.message || error),
    );
  }
}
</script>

<template>
  <div class="ps-root">
    <div class="ps-scroll">
      <!-- Header -->
      <header class="ps-header">
        <div class="ps-icon">◆</div>
        <h1 class="ps-title">命 运 跃 迁</h1>
        <p class="ps-subtitle">选择接入回廊的方式，时间线不可逆转</p>
      </header>

      <!-- Warning -->
      <div class="ps-warn">
        <span class="ps-warn-icon">⚠</span>
        <span class="ps-warn-text">失败即抹杀。这里没有宽恕，只有绝对冰冷的数据与规则。</span>
      </div>

      <!-- Category 1: 系统进程分支 -->
      <div class="ps-section">
        <div class="ps-section-head">
          <span class="ps-section-ico">🔮</span>
          <span class="ps-section-title">系统进程分支</span>
          <span class="ps-section-badge">PROCESS</span>
        </div>
        <div class="ps-grid">
          <button
            v-for="preset in SYS_PRESETS"
            :key="preset.id"
            class="ps-card"
            :class="'ps-card-' + preset.color"
            @click="jump(preset.swipeId)"
          >
            <span class="ps-card-num">{{ preset.num }}</span>
            <span class="ps-card-body">
              <span class="ps-card-name">{{ preset.name }}</span>
              <span class="ps-card-desc">{{ preset.desc }}</span>
            </span>
            <span v-if="preset.tag" class="ps-card-utag" :class="'ps-utag-' + preset.tagColor">{{ preset.tag }}</span>
          </button>
        </div>
      </div>

      <!-- Category 2: 预设身世 -->
      <div class="ps-section">
        <div class="ps-section-head">
          <span class="ps-section-ico">🧬</span>
          <span class="ps-section-title">预设身世载入</span>
          <span class="ps-section-badge">PRESET</span>
        </div>
        <p class="ps-section-hint">选择此区域将自动分配初始属性与专长基础。</p>
        <p v-if="loading" class="ps-note">读取预设身世中…</p>
        <div v-else-if="error" class="ps-error">{{ error }}</div>
        <div v-else class="ps-grid">
          <button
            v-for="preset in presets"
            :key="preset.id"
            class="ps-card"
            :class="'ps-card-' + preset.color"
            @click="jump(preset.swipeId)"
          >
            <span class="ps-card-num">{{ preset.num }}</span>
            <span class="ps-card-body">
              <span class="ps-card-name">{{ preset.name }}</span>
              <span class="ps-card-desc">{{ preset.desc }}</span>
            </span>
          </button>
        </div>
      </div>

      <!-- Footer -->
      <div class="ps-footer">
        <p class="ps-foot-warn">点击上方数据块将立即执行时空跳跃。</p>
        <p class="ps-foot-note">※ 请确保角色卡 Alternate Greetings 已配置对应 Swipe ID。</p>
        <p class="ps-foot-ver">GM NODE : ONLINE</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.ps-root {
  flex: 1;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  width: 100%;
}
.ps-scroll {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 16px 14px 28px;
  width: 100%;
}
.ps-scroll::-webkit-scrollbar {
  width: 3px;
}
.ps-scroll::-webkit-scrollbar-track {
  background: transparent;
}
.ps-scroll::-webkit-scrollbar-thumb {
  background: rgba(120, 50, 20, 0.3);
  border-radius: 2px;
}
.ps-header {
  text-align: center;
  margin-bottom: 16px;
}
.ps-icon {
  font-size: 1.5rem;
  color: var(--blood-bright);
  margin-bottom: 6px;
  text-shadow: 0 0 10px rgba(160, 30, 20, 0.4);
}
.ps-title {
  font-family: var(--font-display);
  font-size: 1.6rem;
  letter-spacing: 6px;
  color: var(--emerge);
  margin: 0 0 6px;
}
.ps-subtitle {
  font-family: var(--font-body);
  font-size: 0.8rem;
  color: var(--chalk-dim);
  letter-spacing: 2px;
  margin: 0;
}
.ps-warn {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 10px 12px;
  border-left: 3px solid var(--blood-bright);
  background: rgba(160, 30, 20, 0.08);
  margin-bottom: 18px;
}
.ps-warn-icon {
  color: var(--blood-bright);
  font-size: 0.9rem;
  flex-shrink: 0;
}
.ps-warn-text {
  font-family: var(--font-body);
  font-size: 0.8rem;
  color: var(--chalk-dim);
  line-height: 1.5;
}
.ps-section {
  margin-bottom: 20px;
}
.ps-section-head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border-bottom: 1px solid rgba(120, 50, 20, 0.25);
  margin-bottom: 12px;
  background: rgba(5, 2, 1, 0.4);
}
.ps-section-ico {
  font-size: 1.1rem;
}
.ps-section-title {
  font-family: var(--font-display);
  font-size: 1rem;
  font-weight: bold;
  color: var(--emerge);
  letter-spacing: 2px;
}
.ps-section-badge {
  margin-left: auto;
  font-family: var(--font-mono);
  font-size: 0.7rem;
  color: var(--chalk-dim);
  letter-spacing: 1px;
}
.ps-section-hint {
  font-family: var(--font-body);
  font-size: 0.75rem;
  color: var(--amber-dim);
  margin: 0 0 10px;
  padding: 0 4px;
}
.ps-note {
  font-family: var(--font-body);
  font-size: 0.8rem;
  color: var(--chalk-dim);
  margin: 0 0 10px;
  padding: 0 4px;
}
.ps-error {
  font-size: 0.8rem;
  color: var(--blood-wet);
  border: 1px solid var(--blood-bright);
  padding: 10px 12px;
  margin-bottom: 12px;
  line-height: 1.6;
}
.ps-grid {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.ps-card {
  width: 100%;
  padding: 14px 14px;
  background: rgba(10, 6, 4, 0.8);
  border: 1px solid var(--iron);
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 12px;
  transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
}
.ps-card:hover {
  border-color: var(--blood-bright);
  box-shadow: 0 0 12px rgba(160, 30, 20, 0.2);
  transform: translateX(3px);
}
.ps-card:active {
  transform: scale(0.98);
  transition: all 0.1s;
}
.ps-card-purple {
  border-left: 2px solid rgba(160, 110, 240, 0.5);
}
.ps-card-purple:hover {
  border-left-color: #a371f7;
}
.ps-card-green {
  border-left: 2px solid rgba(80, 200, 100, 0.4);
}
.ps-card-green:hover {
  border-left-color: #56d364;
}
.ps-card-yellow {
  border-left: 2px solid rgba(220, 180, 60, 0.4);
}
.ps-card-yellow:hover {
  border-left-color: #e3b341;
}
.ps-card-blue {
  border-left: 2px solid rgba(74, 158, 255, 0.4);
}
.ps-card-blue:hover {
  border-left-color: #4a9eff;
}
.ps-card-num {
  font-family: var(--font-mono);
  font-size: 0.9rem;
  font-weight: bold;
  color: var(--amber);
  flex-shrink: 0;
  min-width: 26px;
}
.ps-card-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  text-align: left;
}
.ps-card-name {
  font-family: var(--font-display);
  font-size: 0.95rem;
  letter-spacing: 2px;
  color: var(--emerge);
  margin-bottom: 3px;
}
.ps-card-desc {
  font-family: var(--font-body);
  font-size: 0.75rem;
  color: var(--chalk-dim);
  line-height: 1.4;
}
.ps-card-utag {
  font-family: var(--font-mono);
  font-size: 0.65rem;
  padding: 2px 6px;
  border: 1px solid rgba(100, 50, 20, 0.3);
  background: rgba(20, 10, 5, 0.5);
  color: var(--chalk-dim);
  flex-shrink: 0;
}
.ps-utag-green {
  color: #56d364;
  border-color: rgba(80, 200, 100, 0.3);
}
.ps-footer {
  text-align: center;
  margin-top: 20px;
  padding-top: 14px;
  border-top: 1px solid rgba(100, 50, 20, 0.2);
}
.ps-foot-warn {
  font-family: var(--font-body);
  font-size: 0.75rem;
  color: var(--blood-bright);
  margin: 0 0 5px;
  line-height: 1.5;
}
.ps-foot-note {
  font-family: var(--font-body);
  font-size: 0.65rem;
  color: var(--chalk-dim);
  margin: 0 0 8px;
}
.ps-foot-ver {
  font-family: var(--font-mono);
  font-size: 0.6rem;
  color: rgba(100, 50, 20, 0.4);
  letter-spacing: 2px;
}
@media (max-width: 620px) {
  .ps-scroll {
    padding: 12px 10px 22px;
    -webkit-overflow-scrolling: touch;
  }
  .ps-title {
    font-size: 1.35rem;
    letter-spacing: 4px;
  }
  .ps-card {
    padding: 12px;
    gap: 10px;
  }
  .ps-card:hover {
    transform: none;
  }
  .ps-card-name {
    font-size: 0.94rem;
  }
  .ps-card-desc {
    font-size: 0.8rem;
  }
}
</style>
