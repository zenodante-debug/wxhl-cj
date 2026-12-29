<template>
  <section class="exchange" @keydown.stop @keyup.stop>
    <header>
      <button :disabled="saving" @click="emit('back')">‹ 返回</button><b>高级市场</b
      ><button :disabled="busy || saving" @click="sync">同步</button>
    </header>
    <div class="wallet" :style="{ backgroundImage: 'linear-gradient(110deg,#1f1719eb,#19131599),url(' + shops + ')' }">
      <span
        >{{ actor?.头部.军衔 || '离线' }} / {{ actor?.头部.阶位 || '—'
        }}{{ hasDiscount(actor?.头部.军衔) ? ' · 九折' : '' }}</span
      ><strong>{{ money(actor?.经济.UP) }} UP</strong>
    </div>
    <nav>
      <button
        v-for="p in pages"
        :key="p"
        :class="{ on: p === page }"
        @click="
          page = p;
          compare = '';
          note = '';
          scroll?.scrollTo(0, 0);
        "
      >
        {{ p }}
      </button>
    </nav>
    <div class="market-scroll" ref="scroll">
      <template v-if="page === '采购'">
        <div class="form">
          <div class="line">
            <button v-for="k in kinds" :key="k" :class="{ on: kind === k }" :disabled="busy" @click="setKind(k)">{{ k }}</button>
          </div>
          <div class="line">
            <button :class="{ on: !custom }" :disabled="busy" @click="custom = false">普通检索</button>
            <button :class="{ on: custom }" :disabled="busy" @click="custom = true">定制检索</button>
          </div>
          <textarea
            v-model="need"
            maxlength="800"
            :disabled="busy"
            :rows="custom ? 4 : 2"
            :placeholder="custom ? '写下必须保留的效果、触发范围和判定方式…' : '描述想找的物品，例如近战破甲霰弹枪…'"
          ></textarea>
          <template v-if="designable">
            <details class="design-copy">
              <summary>名称与描述{{ copyActive ? ' · 已指定' : ' · 选填' }}</summary>
              <label>固定{{ kind === '装备' ? '装备' : '技能' }}名
                <input v-model="fixedName" maxlength="42" :disabled="busy" placeholder="留空由 AI 起名" />
              </label>
              <label>固定简介
                <input v-model="fixedDesc" maxlength="240" :disabled="busy" placeholder="原文照用，可只写一句。数值放在效果里" />
              </label>
              <label>命名和文风要求
                <textarea v-model="style" maxlength="300" :disabled="busy" rows="2"
                  placeholder="例如名称以「霜庭·」开头，简介写成两句冷淡的家训，不要笑话" />
              </label>
              <small>固定名每种规格只出一件。只想限定风格或前缀时，留空上面两栏。</small>
            </details>
            <div class="ref-block">
              <div class="line">
                <button type="button" role="switch" :aria-checked="useReferences" :disabled="busy"
                  :class="{ on: useReferences }" @click="useReferences = !useReferences">
                  参考 MVU 构筑 · {{ useReferences ? '开' : '关' }}
                </button>
                <small>{{ useReferences ? (picked.length ? '手选 ' + picked.length + ' / 6' : '自动匹配') : '沿用技能与装备风格' }}</small>
              </div>
              <template v-if="useReferences">
                <small v-if="!pool.length">未找到参考项，请同步或关闭参考。</small>
                <template v-else>
                  <small>检索时将以下样本发给配置的模型。可留空需求，由模型推断联动。</small>
                  <details>
                    <summary>预览本次参考 · {{ preview.length }} 项</summary>
                    <p v-for="r in preview" :key="r.id"><b>{{ r.id }}</b><br />{{ [r.details, r.flavor].filter(Boolean).join(' ｜ ') }}</p>
                  </details>
                  <details>
                    <summary>选择参考样本</summary>
                    <div class="chips">
                      <button :class="{ on: !picked.length }" :disabled="busy" @click="picked = []">自动匹配</button>
                      <button v-for="r in pool" :key="r.id" :class="{ on: picked.includes(r.id) }"
                        :aria-pressed="picked.includes(r.id)" :disabled="busy || (picked.length >= 6 && !picked.includes(r.id))"
                        @click="pick(r.id)">{{ r.id }}</button>
                    </div>
                  </details>
                </template>
              </template>
            </div>
          </template>
          <div v-if="!custom" class="ideas">
            <div class="line">
              <button class="idea-toggle" :aria-expanded="ideasOpen" @click="ideasOpen = !ideasOpen">
                {{ ideasOpen ? '▾' : '▸' }} 灵感标签{{ selectedTags.length ? ' · ' + selectedTags.length : '' }}
              </button>
              <button v-if="selectedTags.length" class="reset-tags" :disabled="busy" @click="tags = {}">
                清空标签
              </button>
              <button v-else-if="!ideasOpen" class="reset-tags" @click="rotateIdeas">换一组</button>
              <small v-else>每组可选一项</small>
            </div>
            <template v-if="ideasOpen">
              <div class="idea-group" v-for="(values, group) in groups" :key="group">
                <small>{{ group }}</small>
                <div class="chips">
                  <button
                    v-for="tag in values"
                    :key="tag"
                    :aria-pressed="tags[group] === tag"
                    :class="{ on: tags[group] === tag }"
                    :disabled="busy"
                    @click="tags = toggleTag(tags, group, tag)"
                  >
                    {{ tag }}
                  </button>
                </div>
              </div>
              <small>同组点选替换，再点取消。不同组同时生效。</small>
            </template>
            <div v-else-if="selectedTags.length" class="chips">
              <button
                v-for="[group, tag] in selectedTags"
                :key="group"
                class="on"
                :disabled="busy"
                :aria-label="'移除' + tag"
                @click="tags = toggleTag(tags, group, tag)"
              >
                {{ tag }} ×
              </button>
            </div>
            <div v-else class="chips">
              <button v-for="tag in ideas" :key="tag" :disabled="busy" @click="tags = { 玩法: tag }">{{ tag }}</button>
            </div>
            <small class="idea-hint" v-if="tags.玩法">{{ playIdeas[tags.玩法] }}</small>
          </div>
          <div class="line filters">
            <select v-model="quality" aria-label="品质">
              <option v-for="q in options" :key="q">{{ q }}</option></select
            ><select v-model="tier" aria-label="阶位">
              <option v-for="t in tiers" :key="t">{{ t }}</option></select
            ><input type="number" v-model="budget" min="0" placeholder="预算 UP" aria-label="单件预算" />
          </div>
          <small v-if="kind === '职业书'">基础书限蓝、金，二转书固定 8,000 UP。</small>
          <small v-if="tier === '超脱' && kind === '装备'">超脱普通装备按五阶面板参考，价格系数 ×500。</small>
          <template v-if="custom">
            <div class="line">
              <button v-for="m in customModes" :key="m" :disabled="busy" :class="{ on: mode === m }" @click="mode = m">
                {{ m }}
              </button>
            </div>
            <small>{{ policyHelp[mode] }}</small>
            <button class="primary" :disabled="!allowed || saving || busy || (!need.trim() && !copyActive && !withReferences) || missingRef" @click="load(false)">
              {{ busy ? '评估中…' : '评估并检索' }}
            </button>
          </template>
          <template v-else>
            <div class="line">
              <button class="primary" :disabled="!allowed || saving || busy || missingRef" @click="load(false)">
                {{ busy ? '检索中…' : shelf.length ? '刷新货架' : '检索商品' }}</button
              ><button :disabled="!allowed || saving || busy || missingRef" @click="load(true)">智能配装</button>
            </div>
            <small
              >{{ withReferences || copyActive ? '按指定资料检索' : selectedTags.length ? '按标签检索' : '留空且不选标签时随机供货' }} · 智能配装会向 API
              提交{{ withReferences ? '四维与所选样本' : '构筑资料' }}</small
            >
          </template>
          <details class="rules">
            <summary>规则来源 · {{ sources || selection || '自动匹配' }}</summary>
            <select v-model="selection" aria-label="高级市场规则书" :disabled="busy" @change="saveBook">
              <option value="">自动匹配角色卡与完整规则书</option>
              <option v-for="n in bindings" :key="n" :value="n">{{ n }}</option>
            </select>
            <small>只影响本聊天下次检索。不改酒馆绑定或其他模块。</small>
          </details>
        </div>
        <div ref="results" aria-live="polite">
          <div v-if="report" class="assessment">
            <small>{{ report.requested }}</small>
            <b>AI 评估 · {{ report.possible ? '原规格可行' : '原规格无法完整满足' }}</b>
            <p v-if="report.constraint"><b>受限要求</b>　{{ report.constraint }}</p>
            <p><b>理由</b>　{{ report.reason }}</p>
            <p v-if="report.suggestion"><b>建议</b>　{{ report.suggestion }}</p>
            <details>
              <summary>需求核对 · {{ report.points.length }} 项</summary>
              <p>{{ report.need }}</p>
              <p v-for="(point, i) in report.points" :key="i">{{ i + 1 }}. {{ point }}</p>
            </details>
          </div>
          <small v-if="retained" class="previous">本次未上架{{ shelf.length ? '，下方保留上次货架' : '' }}</small>
          <div class="label" v-if="!retained || shelf.length">
            {{ last || '本期货架' }} <span>{{ shelf.length }} 件</span>
          </div>
        </div>
      </template>
      <template v-if="page === '回收'">
        <div class="line">
          <input class="lookup" type="search" placeholder="搜索背包名称、类型、品质" v-model="filter" /><span
            >{{ recovery.length }} 种</span
          >
        </div>
        <small>全背包可回收，含绑定物品。按单价的 50% 折算，缺价时估算。已知购价封顶 75%，最低 1 UP。</small>
      </template>
      <small v-if="page === '收藏'">跨周期保留档案，仅当前货架上的原件可以购买。</small>
      <div class="notice" v-if="note || !allowed">{{ note || '少尉及以上军衔开放交易' }}</div>
      <div v-if="busy" class="scan"></div>
      <template v-if="page === '记录'">
        <p v-for="[id, row] in history" :key="id">
          {{ row.交易 }} · {{ row.名称 }} × {{ row.数量 ?? 1 }}<br /><strong>{{ money(row.金额) }} UP</strong>　余
          {{ money(row.余额) }}
        </p>
        <small v-if="!history.length">暂无交易记录</small>
      </template>
      <template v-else>
        <article v-for="x in visible" :key="x.id" :style="{ '--quality': colors[qualities.indexOf(x.item.品质)] }">
          <div class="label">
            <span>{{
              [x.item.阶位, x.item.品质, x.slot || x.item.类型].filter(Boolean).join(' · ') || '背包物品'
            }}</span
            ><button v-if="page !== '回收'" @click="star(x)" :aria-label="saved(x) ? '取消收藏' : '收藏'">
              {{ saved(x) ? '★' : '☆' }}
            </button>
          </div>
          <h3>{{ x.item.名称 }}</h3>
          <small v-if="page !== '回收' && x.raw?.技能 && !x.query?.custom" class="skill-tags">{{
            [
              x.raw.技能.类型,
              x.raw.技能.行动类型 === '无' ? '' : x.raw.技能.行动类型 + '行动',
              x.raw.技能.关联属性,
              x.query?.tags?.玩法,
            ]
              .filter(Boolean)
              .join(' · ')
          }}</small>
          <div v-if="page !== '回收'" class="powers" aria-label="效果与词条">
            <p v-for="(value, title) in x.item.效果" :key="title">
              <b>{{ title }}</b> {{ value }}
            </p>
          </div>
          <p v-if="page !== '回收'" class="flavor" aria-label="简介">{{ x.raw?.描述 || x.item.描述 }}</p>
          <small v-if="x.reason">{{ x.reason }}</small>
          <small v-if="actor && page !== '回收'">{{ fit(actor, x) }}</small>
          <details>
            <summary>商品档案</summary>
            <p v-if="page === '回收'">{{ x.item.描述 }}</p>
            <p v-if="x.lot">{{ x.lot.体系 }} · {{ x.lot.方向 }} · {{ x.lot.属性 }}<br />{{ x.lot.骰点 }}</p>
            <p v-if="page !== '回收' && x.slot">{{ equipmentNote(x) }}</p>
            <p v-if="x.slot">{{ stats(x.item) }}</p>
            <p v-if="page === '回收' && x.item.效果">{{ effects(x.item) }}</p>
          </details>
          <div class="line">
            <small v-if="page !== '回收' && x.original && x.original > x.price"
              ><s>{{ money(x.original) }}</s> 九折</small
            >
            <strong>{{ money(x.price) }} UP{{ page === '回收' ? ' / 件' : '' }}</strong
            ><button v-if="x.slot && page !== '回收'" @click="compare = compare === x.id ? '' : x.id">比较</button>
            <button :disabled="!allowed || busy || saving || !!denied(x)" @click="review(x)">
              {{ denied(x) || (page === '回收' ? '回收' : '购买') }}
            </button>
          </div>
          <div v-if="compare === x.id" class="compare">
            <select v-if="x.item.类型 === '武器'" v-model="weapon">
              <option>主武器</option>
              <option>副武器</option>
            </select>
            <small>当前 · {{ worn(x)?.名称 || '空槽' }} → {{ x.item.名称 }}</small>
            <div v-for="line in diff(x)" :key="line[0]" class="diff">
              <span>{{ line[0] }}</span
              ><span>{{ line[1] }}</span
              ><span>{{ line[2] }}</span
              ><b>{{ line[3] }}</b>
            </div>
            <p>换下 · {{ effects(worn(x)) }}</p>
            <p>获得 · {{ effects(x.item) }}</p>
          </div>
        </article>
        <div v-if="!visible.length && !busy && !(page === '采购' && retained)" class="empty">
          {{
            page === '采购'
              ? '输入需求，或直接检索所选规格'
              : page === '回收'
                ? filter
                  ? '没有匹配的物品'
                  : '背包为空'
                : '尚未收藏商品'
          }}
        </div>
      </template>
    </div>
    <div v-if="pending" class="veil">
      <div class="bill" role="dialog" aria-label="交易确认">
        <small>交易确认 / {{ pending.sell ? '回收' : '购入' }} × {{ quantity || 0 }}</small>
        <h3>{{ pending.x.item.名称 }}</h3>
        <div v-if="pending.sell" class="line qty">
          <label
            >数量<input
              type="number"
              aria-label="回收数量"
              min="1"
              step="1"
              :disabled="saving"
              :max="pending.x.item.数量"
              v-model.number="quantity"
          /></label>
          <button :disabled="saving" @click="quantity = pending.x.item.数量">全部 {{ pending.x.item.数量 }}</button>
        </div>
        <small v-if="pending.sell">确认后从背包移除所选数量，含绑定及剧情物品。</small>
        <p v-if="!valid">请输入 1 到 {{ pending.x.item.数量 }} 的整数。</p>
        <template v-else
          ><p>
            {{ money(actor.经济.UP) }} {{ pending.sell ? '+' : '−' }} {{ money(pending.x.price * Number(quantity)) }} UP
          </p>
          <strong
            >交易后 {{ money(actor.经济.UP + (pending.sell ? 1 : -1) * pending.x.price * Number(quantity)) }} UP</strong
          >
        </template>
        <p>确认后写入当前楼层的背包与余额。</p>
        <div class="line">
          <button :disabled="saving" @click="pending = null">取消</button
          ><button class="primary" :disabled="saving || !valid" @click="confirm">
            {{ saving ? '核验中…' : '确认交易' }}
          </button>
        </div>
      </div>
    </div>
  </section>
</template>
<script setup lang="ts">
import { computed, ref, shallowRef, onMounted, onUnmounted, nextTick } from 'vue';
import { aiGenerate, extractJSON, getActiveCfg, useForumStore } from '../store';
import { effectText, rewardAttributesText } from '../settlementValidation';
import {
  customModes,
  type CustomMode,
  fit,
  hasDiscount,
  offer,
  inventory,
  tiers,
  qualities,
  kinds,
  ranks,
  level,
  type Offer,
  type Query,
} from './market';
import { marketBooks, readMarketRules } from './marketRules';
import { playIdeas, tagGroups, toggleTag, type SearchTags } from './marketInspiration';
import type { Assessment } from './marketCustom';
import { referencePool, selectReferences } from './marketWriting';
import { fillShelf } from './marketShelf';
import shops from './assets/shops.webp?url';
import { current, pay } from './exchange';
const props = defineProps<{ initial: string; startCustom?: boolean }>(),
  emit = defineEmits<{ back: [] }>();
const forum = useForumStore();
type Card = Offer & { id: string; raw?: any; query?: Query };
const bindings = ref<string[]>([]);
const selection = ref('');
const sources = ref('');
const pages = ['采购', '收藏', '回收', '记录'],
  colors = ['#93c7a1', '#90bfe8', '#f0be68', '#cea3ff'];
const page = ref('采购'),
  kind = ref(props.initial),
  tier = ref('一阶'),
  quality = ref('蓝色'),
  budget = ref<number | string>(''),
  need = ref('');
const custom = ref(!!props.startCustom),
  mode = ref<CustomMode>('向上推荐'),
  report = ref<Assessment>(),
  retained = ref(false);
const policyHelp: Record<CustomMode, string> = {
  固定规格: '只找所选阶位和品质。无法完整实现时仅显示理由和建议。',
  自动评定: '按完整效果重新评定阶位和品质，可能高于或低于所选规格。',
  向上推荐: '优先保留原规格，同时寻找更高阶位或品质的完整版本。',
};
const options = computed(() => (kind.value === '职业书' ? qualities.slice(1, 3) : qualities));
const tags = ref<SearchTags>({}),
  ideasOpen = ref(false),
  ideaIndex = ref(0);
const groups = computed(() => tagGroups(kind.value, tags.value));
const selectedTags = computed(() => Object.entries(tags.value) as [keyof SearchTags, string][]);
const ideas = computed(() => {
  const pool = groups.value.玩法 ?? [];
  return pool.length
    ? Array.from({ length: Math.min(4, pool.length) }, (_, i) => pool[(ideaIndex.value + i) % pool.length])
    : [];
});
function rotateIdeas() {
  ideaIndex.value = (ideaIndex.value + 4) % (groups.value.玩法?.length || 1);
}
function setKind(k: string) {
  if (k !== kind.value) {
    tags.value = {};
    fixedName.value = fixedDesc.value = style.value = '';
    ideaIndex.value = 0;
  }
  kind.value = k;
  if (!options.value.includes(quality.value)) quality.value = '蓝色';
}
const actor = shallowRef<any>(),
  shelf = ref<Card[]>([]),
  stars = ref<Card[]>([]),
  busy = ref(false),
  saving = ref(false),
  note = ref(''),
  last = ref(''),
  compare = ref(''),
  weapon = ref('主武器');
const fixedName=ref(''), fixedDesc=ref(''), style=ref('');
const designable=computed(()=>['装备','卷轴'].includes(kind.value));
const copyActive=computed(()=>designable.value && !!(fixedName.value.trim() || fixedDesc.value.trim() || style.value.trim()));
const useReferences=ref(false), picked=ref<string[]>([]);
const withReferences=computed(()=>designable.value && useReferences.value);
const pool=computed(()=>withReferences.value ? referencePool(actor.value) : []);
const missingRef=computed(()=>withReferences.value && !pool.value.length);
const preview=computed(()=>pool.value.length ? selectReferences(pool.value,makeQuery(),picked.value) : []);
function pick(id:string) {
  picked.value=picked.value.includes(id) ? picked.value.filter(k=>k!==id) : [...picked.value,id].slice(0,6);
}
function makeQuery():Query {
  return {
    custom:custom.value ? mode.value : undefined,
    tags:custom.value || !selectedTags.value.length ? undefined : {...tags.value},
    kind:kind.value,tier:tier.value,quality:quality.value,budget:Number(budget.value),need:need.value.trim(),
    inspired:withReferences.value || undefined,
    writing:copyActive.value ? {name:fixedName.value.trim(),description:fixedDesc.value.trim(),style:style.value.trim()} : undefined,
  };
}
const pending = ref<{ x: Card; sell: boolean; id: string } | null>(null);
const scroll = ref<HTMLElement>(),
  results = ref<HTMLElement>();
let signature = '',
  key = '',
  cycle = '',
  alive = true;
onUnmounted(() => {
  alive = false;
});
const allowed = computed(() => ranks.includes(actor.value?.头部.军衔));
const ledger = computed<Record<string, any>>(() => actor.value?.特殊资源?.其他?.高级市场 ?? {});
const history = computed(() => Object.entries(ledger.value).reverse());
const quantity = ref<number | string>(1),
  filter = ref('');
const valid = computed(
  () =>
    pending.value &&
    Number.isSafeInteger(quantity.value) &&
    Number(quantity.value) > 0 &&
    Number(quantity.value) <= pending.value.x.item.数量 &&
    Number.isSafeInteger(pending.value.x.price * Number(quantity.value)),
);
const recovery = computed(() =>
  inventory(actor.value?.背包 ?? {})
    .filter(({ item }) =>
      [item.名称, item.类型, item.品质, item.阶位].join(' ').toLowerCase().includes(filter.value.trim().toLowerCase()),
    )
    .map(x => ({ ...x, id: x.item.名称 })),
);
const visible = computed(() =>
  page.value === '收藏' ? stars.value : page.value === '回收' ? recovery.value : shelf.value,
);
const money = (n: number) => n?.toLocaleString() ?? '—';
const effects = (i: any) => (i?.效果 ? effectText(i.效果) : '无');
const stats = (i: any) => rewardAttributesText(i);
function equipmentNote(x: Card) {
  const desc = String(x.item.描述 || '');
  if (x.query?.version === 2) return desc.split('【规格】')[1] ?? '';
  return desc.replace(x.raw?.描述 || '', '').split('【市场购入')[0];
}
function saveBook() {
  sources.value = '';
  try {
    localStorage.setItem(key + '.book', selection.value);
  } catch {
    note.value = '规则来源仅本次生效';
  }
}
function worn(x: Card) {
  return actor.value?.装备?.[x.item.类型 === '武器' ? weapon.value : x.slot];
}
function diff(x: Card) {
  const a = worn(x) ?? {},
    b = x.item;
  const read = (i: any, k: string) =>
    k === '火力D' || k === '命中H'
      ? Number(new RegExp(k + '\\s*[:：]?\\s*([0-9]+)').exec(i.描述)?.[1] ?? 0)
      : ['STR', 'CON', 'PER', 'AGI'].includes(k)
        ? (i.主属性 === k ? i.主属性加成 : 0) + (i.副属性 === k ? i.副属性加成 : 0)
        : (i[k] ?? (k === '伤害骰' ? '无' : 0));
  return ['STR', 'AGI', 'CON', 'PER', '装备防御', '装备闪避', '火力D', '命中H', '伤害骰', '倍率', '负重'].flatMap(k => {
    const l = read(a, k),
      r = read(b, k),
      d = Number((r - l).toFixed(2));
    return (!l && !r) || (l === '无' && r === '无')
      ? []
      : [[k, String(l), String(r), d ? (d > 0 ? '+' : '') + d : '—']];
  });
}
function persist() {
  try {
    localStorage.setItem(
      key,
      JSON.stringify({
        cycle,
        report: report.value,
        retained: retained.value,
        last: last.value,
        shelf: shelf.value,
        stars: stars.value,
      }),
    );
  } catch {
    note.value += ' 本地存储已满，货架与收藏未保存。';
  }
}
function saved(x: Card) {
  return stars.value.some(o => o.id === x.id);
}
function star(x: Card) {
  stars.value = saved(x) ? stars.value.filter(o => o.id !== x.id) : [x, ...stars.value];
  persist();
}
function sync() {
  try {
    const s = current();
    if (!key || s.key !== key) tier.value = tiers[level(s.actor)];
    if (s.key!==key) {
      useReferences.value=false;
      picked.value=[];
    }
    const ids=new Set(picked.value.length ? referencePool(s.actor).map(r=>r.id) : []);
    if (picked.value.some(id=>!ids.has(id))) {
      picked.value=[];
      useReferences.value=false;
    }
    actor.value = s.actor;
    signature = s.signature;
    key = s.key;
    cycle = s.cycle;
    bindings.value = marketBooks();
    sources.value = '';
    note.value = '';
    compare.value = '';
    pending.value = null;
    let data: any = {};
    try {
      selection.value = localStorage.getItem(key + '.book') || '';
      if (!bindings.value.includes(selection.value)) selection.value = '';
      data = JSON.parse(localStorage.getItem(key) || '{}') ?? {};
    } catch {
      note.value = '未能读取本地货架。';
    }

    const restore = (rows: any[] = []) =>
      rows.flatMap(({ raw, query, id, lot }) => {
        try {
          if (!/^m[a-z0-9-]+$/.test(id)) return [];
          // 收藏跨周期保留，按当前军衔重报价，不再用检索时的预算裁掉旧收藏。
          return [{ ...offer(raw, { ...query, budget: 0 }, s.actor.头部.军衔), raw, query, id, lot }];
        } catch {
          return [];
        }
      });
    stars.value = restore(data.stars);
    shelf.value = data.cycle === cycle ? restore(data.shelf) : [];
    report.value = data.cycle === cycle ? data.report : undefined;
    retained.value = data.cycle === cycle && !!data.retained;
    last.value = data.cycle === cycle ? data.last : '';
  } catch (e: any) {
    actor.value = null;
    picked.value=[];
    useReferences.value=false;
    shelf.value = [];
    stars.value = [];
    report.value = undefined;
    retained.value = false;
    note.value = e.message;
  }
}
let generating = false;
const cleanups: (() => void)[] = [];
onMounted(() => {
  sync();
  const ctx = (window.parent as any).SillyTavern?.getContext?.();
  const bus = ctx?.eventSource;
  if (!bus?.on || !bus?.off) return;
  for (const key of ['GENERATION_STARTED', 'GENERATION_ENDED', 'GENERATION_STOPPED', 'CHAT_CHANGED']) {
    const event = ctx.eventTypes?.[key];
    if (!event) continue;
    const handler = () => {
      generating = key === 'GENERATION_STARTED';
      if (key === 'CHAT_CHANGED') emit('back');
    };
    bus.on(event, handler);
    cleanups.push(() => bus.off(event, handler));
  }
});
onUnmounted(() => cleanups.forEach(fn => fn()));
const uid = () => 'm' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
function denied(x: Card) {
  if (page.value === '回收') return '';
  if (ledger.value[x.id]) return '已售罄';
  if (!shelf.value.some(o => o.id === x.id)) return '已下架';
  if (actor.value && x.item.名称 in actor.value.背包) return '已持有';
  return actor.value?.经济.UP < x.price ? '余额不足' : '';
}
function review(x: Card) {
  if (denied(x) || !allowed.value) return;
  quantity.value = 1;
  const sell = page.value === '回收';
  pending.value = { x, sell, id: sell ? uid() : x.id };
}
async function confirm() {
  if (!pending.value || saving.value || !valid.value) return;
  saving.value = true;
  try {
    const { x, sell, id } = pending.value;
    if (generating) throw Error('请等待回复结束后同步');
    const s = await pay(signature, x, sell, id, Number(quantity.value));
    actor.value = s.actor;
    signature = s.signature;
    note.value = (sell ? '已回收 ' : '已购入 ') + x.item.名称;
  } catch (e: any) {
    note.value = e.message + ' 请点击同步。';
    actor.value = null;
  } finally {
    pending.value = null;
    saving.value = false;
    scroll.value?.scrollTo(0, 0);
  }
}
async function load(smart: boolean) {
  if (busy.value || saving.value || !allowed.value) return;
  busy.value = true;
  note.value = '';
  try {
    if(generating) throw Error('请等待本轮回复结束后同步');
    const s = current();
    if (s.signature !== signature) throw Error('楼层或档案已改变，请先同步');
    const query=makeQuery();
    const references=withReferences.value ? [...picked.value] : undefined;
    if (!Number.isSafeInteger(query.budget) || query.budget < 0) throw Error('预算请填非负整数');
    const cfg = getActiveCfg(forum.settings);
    const book = await readMarketRules(query, selection.value);
    sources.value = book.source + (book.missing.length ? ' · 缺 ' + book.missing.join('、') : '');
    const isCurrent = () => alive && current().signature === s.signature;
    const result = await fillShelf({
      query,
      actor: s.actor,
      smart,
      references,
      rules: book.text,
      previous: shelf.value.map(x => x.item.名称),
      request: async prompt => {
        if (!isCurrent()) throw Error('档案已改变，请同步后再试');
        return await aiGenerate(cfg, prompt, undefined, isCurrent);
      },
      parse: reply => extractJSON(String(reply)),
    });
    if (!isCurrent()) throw Error('档案已改变，请同步后再试');
    report.value = result.report;
    retained.value = !result.valid.length;
    if (result.valid.length) {
      shelf.value = result.valid.map(x => ({ ...x, id: uid() }));
      last.value = query.custom
        ? query.custom + ' · ' + query.kind
        : [query.tier, query.quality, query.kind, smart ? '配装' : ''].join(' ');
    }
    if(result.valid.length && references) last.value += ' · MVU参考';
    note.value = result.note;
    page.value = '采购';
    compare.value = '';
    persist();
  } catch (e: any) {
    report.value = undefined;
    retained.value = true;
    note.value = String(e.message || e).slice(0, 180);
  } finally {
    busy.value = false;
    await nextTick();
    if (scroll.value && results.value) scroll.value.scrollTop = results.value.offsetTop - 8;
  }
}
</script>
<style scoped>
.exchange {
  --c: #ebb780;
  display: flex;
  flex-direction: column;
  position: relative;
  flex: 1;
  min-height: 0;
  color: #ede5dc;
  font: 13px/1.6 system-ui;
  background: radial-gradient(ellipse at 100% 0, #512b2b55, transparent 55%), linear-gradient(125deg, #191718, #0e0f14);
  overflow: hidden;
  isolation: isolate;
}
.exchange * {
  box-sizing: border-box;
}
header,
.wallet,
.line,
nav,
.label,
.diff {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 5px;
}
header {
  padding: 8px 10px;
  letter-spacing: 3px;
  font-size: 16px;
}
.wallet {
  margin: 0 12px 10px;
  padding: 12px 10px;
  background-position: 98% 5%;
  background-size: 200% auto;
  border: 1px solid #b57c5744;
  letter-spacing: 1px;
}
button,
input,
textarea,
select {
  appearance: auto;
  margin: 0;
  border: 1px solid #ffffff20;
  background: #151419cc;
  color: inherit;
  font: inherit;
  min-width: 0;
  border-radius: 5px;
  padding: 7px;
  line-height: 1.45;
}
button {
  cursor: pointer;
  white-space: nowrap;
  letter-spacing: 0;
}
button:hover,
.on,
summary,
strong {
  color: var(--c);
}
.on {
  border-color: #b97951;
  background: #a5523126;
}
button:disabled {
  cursor: default;
  opacity: 0.5;
}
nav {
  padding: 0 12px;
  border-bottom: 1px solid #ffffff20;
  gap: 0;
}
nav button {
  flex: 1;
  border: 0;
  border-bottom: 2px solid transparent;
  background: none;
  border-radius: 0;
}
nav .on {
  border-bottom-color: var(--c);
}
.market-scroll {
  position: relative;
  overflow: auto;
  overscroll-behavior: contain;
  padding: 12px;
  flex: 1;
  min-height: 0;
  scrollbar-width: thin;
}
.form {
  display: grid;
  gap: 9px;
  margin-bottom: 14px;
}
textarea {
  width: 100%;
  resize: vertical;
  background: #0b0b0e;
  min-height: 62px;
}
.design-copy, .ref-block {
  min-width: 0;
  padding: 8px 10px;
  border: 1px solid #b57c573d;
  border-radius: 6px;
  background: #15131777;
}
.design-copy label {
  display: grid;
  gap: 3px;
  font-size: 12px;
  margin: 7px 0;
}
.design-copy input { width: 100%; }
.ref-block button { font-size: 12px; padding: 4px 8px; }
.ref-block details, .ref-block small { margin-top: 5px; }
.ref-block .chips { margin-top: 7px; max-height: 176px; overflow: auto; }
.ref-block p, .ref-block .chips button { overflow-wrap: anywhere; white-space: normal; text-align:left; max-width:100%; }
.ref-block p { font-size: 12px; margin: 5px 0; }
.ref-block b { color:var(--c); }
.ideas {
  border-block: 1px solid #ffffff12;
  padding: 3px 0 8px;
}
.ideas .line {
  margin-bottom: 4px;
}
.ideas button {
  flex: 0 0 auto;
  font-size: 12px;
  padding: 4px 9px;
}
.ideas .idea-toggle,
.ideas .reset-tags {
  background: transparent;
  border: 0;
  padding: 4px 0;
}
.idea-toggle,
.skill-tags {
  color: var(--c);
}
.reset-tags {
  color: #c6b8ab;
}
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}
.chips button {
  border-radius: 15px;
}
.idea-group {
  display: grid;
  grid-template-columns: 31px minmax(0, 1fr);
  margin: 8px 0;
  align-items: start;
}
.idea-hint {
  margin-top: 6px;
  color: #dbc3ab;
}
.idea-group small {
  padding-top: 4px;
}
.form > .line button,
.filters > * {
  flex: 1;
}
.filters input {
  width: 28%;
}
.primary {
  background: linear-gradient(115deg, #83302a, #562422);
  border-color: #bf7758;
  color: #fff0dd;
}
small,
.label {
  font-size: 12px;
  color: #b9aca4;
  display: block;
}
.label {
  display: flex;
  letter-spacing: 1px;
}
.notice,
.empty {
  padding: 16px 0;
  color: #efa68b;
  text-align: center;
}
article,
.bill {
  margin: 10px 0;
  padding: 12px;
  border: 1px solid #ffffff1f;
  border-left: 2px solid var(--quality, #bc8355);
  background: #222126;
  overflow-wrap: anywhere;
  border-radius: 5px;
}
article .label,
article h3 {
  color: var(--quality);
}
.label button {
  border: 0;
  padding: 1px 6px;
  color: var(--quality);
  font-size: 19px;
  background: transparent;
}
strong {
  font: 600 14px/1.4 monospace;
  letter-spacing: 0.4px;
  margin-right: auto;
}
.wallet strong {
  margin-right: 0;
}
h3,
p {
  margin: 5px 0 9px;
}
h3 {
  font-size: 17px;
  letter-spacing: 1px;
}
p {
  color: #d9d0c9;
  white-space: pre-wrap;
}
details,
.compare {
  margin: 10px 0;
  padding: 9px 0;
  border-block: 1px solid #ffffff1a;
}
summary {
  cursor: pointer;
}
.diff {
  font: 12px/2 monospace;
}
.diff > * {
  flex: 1;
  text-align: right;
}
.diff span:first-child {
  text-align: left;
}
.diff b {
  color: var(--c);
}
.veil {
  position: absolute;
  inset: 0;
  background: #06060bd9;
  display: grid;
  align-content: center;
  padding: 16px;
  overflow: auto;
}
.bill {
  padding: 18px;
}
.bill .line button {
  flex: 1;
}
.flavor {
  border-left: 2px solid var(--quality);
  padding-left: 9px;
  color: #dfc6a6;
  font: 14px/1.7 serif;
}
.powers p {
  font-size: 13px;
  line-height: 1.65;
}
.powers b {
  color: var(--quality);
  margin-right: 4px;
}
.assessment {
  margin: 0 0 12px;
  padding: 10px;
  border: 1px solid #b9795166;
  border-radius: 5px;
  background: #39282666;
  overflow-wrap: anywhere;
}
.assessment b,
.previous {
  color: var(--c);
}
.assessment details {
  margin: 6px 0 0;
  padding: 6px 0 0;
  border-bottom: 0;
}
.previous {
  margin-bottom: 8px;
}
.rules {
  margin: 0;
  font-size: 12px;
}
.rules select {
  width: 100%;
  margin-block: 8px;
}
.scan {
  height: 2px;
  background: linear-gradient(90deg, transparent, #ffbd85, transparent) 0 0/50% 100% no-repeat;
  animation: sweep 1s infinite alternate;
}
@keyframes sweep {
  to {
    background-position: 100% 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .scan {
    animation: none;
  }
}
.lookup {
  flex: 1;
  margin: 0 0 8px;
}
.qty input {
  width: 70px;
  margin-left: 6px;
}
.qty {
  margin: 12px 0;
}
</style>
