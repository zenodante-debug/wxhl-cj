<template>
  <div class="crf-page">
    <div class="crf-header">
      <button class="hdr-btn" @click="emit('close')">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6" /></svg>
      </button>
      <span class="hdr-title">工坊</span>
      <span class="hdr-up">{{ store.playerUP }} UP</span>
      <button class="hdr-btn" @click="store.syncFromMvu()">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 4 23 10 17 10" /><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" /></svg>
      </button>
    </div>

    <div class="cycle-bar">
      <span>本周期工匠 PEXP：{{ store.cyclePexp }} / {{ PEXP_CAP }}</span>
      <button class="crf-mini" :disabled="store.crafting || store.remodeling" @click="新周期">开启新周期</button>
      <small v-if="store.pexpWarning">{{ store.pexpWarning }}</small>
    </div>
    <div class="crf-tabs">
      <button v-for="t in TABS" :key="t.key" class="crf-tab" :class="{ active: tab === t.key }" @click="tab = t.key">{{ t.label }}</button>
    </div>

    <div v-if="store.lastError" class="crf-error">{{ store.lastError }}</div>

    <!-- ============ 配方 ============ -->
    <div v-if="tab === 'recipes'" class="crf-body">
      <!-- AI 定制图纸：生成一张图纸物品入包（付费；「上传学习」后才进配方库） -->
      <div class="crf-card crf-design">
        <div class="cc-head">
          <span class="cc-name">AI 定制图纸</span>
          <span class="cc-tag">定价随成品/品质/阶位</span>
        </div>
        <div class="crf-form">
          <label>成品类型
            <select v-model="定制.成品类型">
              <option value="装备">装备</option>
              <option value="道具">道具</option>
            </select>
          </label>
          <label class="crf-col">设计要求
            <textarea
              v-model="定制.设计要求"
              rows="3"
              maxlength="500"
              placeholder="想让 AI 做成什么？如「一把会飞的连射炮，打起来像下雨」。这是 AI 的主要依据，越具体越好"
            ></textarea>
          </label>
          <label>成品名称<input v-model="定制.名称" type="text" placeholder="可留空——由 AI 按设计要求起名" /></label>
          <template v-if="定制.成品类型 === '装备'">
            <label>子类
              <select v-model="定制.子类">
                <option value="武器">武器</option>
                <option value="防具">防具</option>
                <option value="饰品">饰品</option>
              </select>
            </label>
            <label>种类<input v-model="定制.种类" type="text" placeholder="自由文本，如 浮游炮 / 指环 / 玄铁长枪" /></label>
            <label v-if="定制.子类 !== '饰品'">数值参照
              <select v-model="定制.数值参照">
                <option value="">留空——由 AI 选</option>
                <option v-for="o in 模板选项(定制.子类, true)" :key="o" :value="o">{{ o }}</option>
              </select>
            </label>
            <div v-else class="crf-tip">饰品不走数值参照：只加主/副属性加成，数值由阶位与品质决定</div>
          </template>
          <div v-else class="crf-tip">道具没有额外字段：类型与固定值由 AI 按设计要求产出，生成后在确认框里展示</div>
          <label>品质
            <select v-model="定制.品质">
              <option value="蓝色">蓝色</option>
              <option value="金色">金色</option>
              <option value="紫色">紫色</option>
            </select>
          </label>
          <label>{{ 定制阶位标签 }}
            <select v-model.number="定制.阶位">
              <option v-for="t in 定制阶位上限" :key="t" :value="t">{{ t }}阶</option>
            </select>
          </label>
          <div class="crf-multi">
            <div class="cm-title">核心材料（可多选——AI 依它定材料类别与成品名）</div>
            <div v-if="!设计核心候选.length" class="crf-empty">背包里没有可当核心材料的物品</div>
            <label v-for="n in 设计核心候选" :key="n" class="crf-check">
              <input type="checkbox" :checked="定制.核心材料.includes(n)" @change="toggle定制核心(n)" />
              {{ n }}（×{{ store.bag[n]?.数量 }}）
            </label>
          </div>
          <label>行业
            <select v-model="定制.行业">
              <option v-for="h in 行业列表" :key="h" :value="h">{{ h }}</option>
            </select>
          </label>
        </div>
        <button class="crf-go" :disabled="store.designing || !定制可提交" @click="提交定制">
          {{ store.designing ? 'AI 设计中…' : 'AI 定制图纸' }}
        </button>
      </div>

      <!-- 基础配方：内置模板 + 标准货，只读（点卡片进制作页） -->
      <div class="crf-fold" @click="切换折叠('基础配方')">
        <span class="cf-arrow">{{ 展开.基础配方 ? '▾' : '▸' }}</span>
        <span class="cf-title">基础配方（{{ 基础配方.length }}）</span>
      </div>
      <div v-show="展开.基础配方" class="crf-list">
        <div v-for="r in 基础配方" :key="r.名称" class="crf-card" @click="pickRecipe(r)">
          <div class="cc-head">
            <span class="cc-name" :class="品质类[r.品质]">{{ r.名称 }}</span>
            <span class="cc-tag">{{ r.品质 }} · {{ r.行业 }}</span>
          </div>
          <div class="cc-line">材料：{{ 材料文本(r) }}</div>
          <div v-if="数值摘要(r)" class="cc-line">数值：{{ 数值摘要(r) }}</div>
          <div class="cc-line">要求：{{ r.技能要求.分类 }}技能 Lv.{{ r.技能要求.等级 }}<template v-if="r.批量上限 > 1"> · 可批量×{{ r.批量上限 }}</template></div>
        </div>
      </div>

      <!-- 我的配方：已「上传学习」的图纸配方（点卡片进制作页，删除只移除配方） -->
      <div class="crf-fold" @click="切换折叠('我的配方')">
        <span class="cf-arrow">{{ 展开.我的配方 ? '▾' : '▸' }}</span>
        <span class="cf-title">我的配方（{{ 我的配方.length }}）</span>
      </div>
      <div v-show="展开.我的配方" class="crf-list">
        <div v-if="!我的配方.length" class="crf-empty">还没有上传学习的配方——去下面「背包图纸」上传一张</div>
        <div v-for="r in 我的配方" :key="r.名称" class="crf-card" @click="pickRecipe(r)">
          <div class="cc-head">
            <span class="cc-name" :class="品质类[r.品质]">{{ r.名称 }}</span>
            <span class="cc-tag">{{ r.品质 }} · {{ r.阶位 }}阶 · {{ r.行业 }}</span>
          </div>
          <div class="cc-line">材料：{{ 材料文本(r) }}</div>
          <div v-if="数值摘要(r)" class="cc-line">数值：{{ 数值摘要(r) }}</div>
          <div v-for="(e, i) in r.效果" :key="i" class="cc-line">效果：{{ 效果文本(e) }}</div>
          <div v-if="r.描述" class="cc-line crf-desc">{{ r.描述 }}</div>
          <button class="crf-del" @click.stop="store.deleteRecipe(r.名称)">删除</button>
        </div>
      </div>

      <!-- 背包图纸：已在背包、尚未上传学习的图纸（补全 = AI 填缺料/效果） -->
      <div class="crf-fold" @click="切换折叠('背包图纸')">
        <span class="cf-arrow">{{ 展开.背包图纸 ? '▾' : '▸' }}</span>
        <span class="cf-title">背包图纸（{{ store.背包图纸.length }}）</span>
      </div>
      <div v-show="展开.背包图纸" class="crf-list">
        <div v-if="!store.背包图纸.length" class="crf-empty">背包里还没有图纸——用上方「AI 定制图纸」</div>
        <div v-for="bp in store.背包图纸" :key="bp.物品名" class="crf-card crf-bp">
          <div class="cc-head">
            <span class="cc-name" :class="品质类[bp.数据.配方.品质]">{{ bp.物品名 }}</span>
            <span class="cc-tag">{{ bp.数据.配方.品质 }} · {{ bp.数据.配方.阶位 }}阶 · {{ bp.数据.配方.行业 }}</span>
          </div>
          <div class="cc-line">配方：{{ 成品摘要(bp.数据.配方) }}</div>
          <div v-if="bp.数据.配方.描述" class="cc-line crf-desc">{{ bp.数据.配方.描述 }}</div>
          <label v-if="可改参照模板(bp.数据.配方)" class="crf-bp-base">数值参照
            <select
              :value="写回暂存[bp.物品名] ?? bp.数据.配方.参照模板"
              :disabled="写回中 !== '' || 丢弃中 !== '' || store.completing"
              @change="改参照模板(bp.物品名, $event.target as HTMLSelectElement)"
            >
              <option value="" disabled>未指定（请选择）</option>
              <option v-for="o in 模板选项(bp.数据.配方.装备子类)" :key="o" :value="o">{{ o }}</option>
            </select>
          </label>
          <div v-if="参照模板提示(bp.数据.配方)" class="crf-warn">{{ 参照模板提示(bp.数据.配方) }}</div>
          <div class="crf-bp-btns">
            <button class="crf-mini" :disabled="store.completing || store.uploading || 写回中 !== '' || 丢弃中 !== ''" @click="补全(bp.物品名)">
              {{ 补全目标 === bp.物品名 ? '补全中…' : '补全词条' }}
            </button>
            <button v-if="已掌握(bp.数据.配方.名称)" class="crf-mini" disabled>已掌握</button>
            <button v-else class="crf-mini" :disabled="store.uploading || store.completing || 丢弃中 !== ''" @click="store.uploadBp(bp.物品名)">上传学习</button>
            <button class="crf-mini crf-mini-dang" :disabled="store.uploading || store.completing || 写回中 !== '' || 丢弃中 !== ''" @click="丢弃(bp.物品名)">
              {{ 丢弃中 === bp.物品名 ? '丢弃中…' : '丢弃' }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- ============ 制作 ============ -->
    <div v-if="tab === 'craft' || tab === 'ammo'" class="crf-body">
      <div v-if="tab === 'ammo'" class="crf-form">
        <div class="cc-head"><b>特种弹药自由铭刻</b><span class="cc-tag">工程 · {{ 设施标签 }}</span></div>
        <label>弹药名称<input v-model="ammo.名称" placeholder="自拟名称" /></label>
        <label>阶位<select v-model.number="ammo.阶位">
          <option v-for="t in 5" :key="t" :value="t">{{ t }}阶</option>
        </select></label>
        <label>品质<select v-model="ammo.品质">
          <option v-for="q in QUALS" :key="q" :value="q">{{ q }}</option>
        </select></label>
        <div class="crf-tip">{{ 门槛(ammo.品质) }}。蓝色及以上须先学习同名、同阶、同品质的工程弹药图纸。</div>
        <label>口径 / 弹型<input v-model="ammo.口径弹型" placeholder="如 9 mm 标记弹" /></label>
        <label>适配枪械<input v-model="ammo.适配枪械" placeholder="填写适配型号" /></label>
        <label class="crf-col">效果描述
          <textarea v-model="ammo.效果描述" rows="3" placeholder="如 命中+5%，目标显形 1 回合"></textarea>
        </label>
        <label>触发条件<input v-model="ammo.触发条件" placeholder="如 命中隐形目标时" /></label>
        <label>消耗<input v-model="ammo.消耗" placeholder="如 每次发射消耗 1 发" /></label>
        <label>限制条款<input v-model="ammo.限制" placeholder="如 每回合限 1 次" /></label>
        <label>核心材料 ×1<select v-model="ammo.核心材料">
          <option value="">请选择材料</option>
          <option v-for="n in 可铭刻材料" :key="n" :value="n">{{ n }} ×{{ store.bag[n]?.数量 }}</option>
        </select></label>
        <div class="crf-tip">科技枪械 100% 继承暴击与穿甲，发射即扣，落空照扣。数值按触发类上限钳制。</div>
        <div v-if="铭刻检查" class="crf-tip warn">{{ 铭刻检查 }}</div>
      </div>
      <div v-else-if="!form.配方" class="crf-empty">先去「配方」页选一个配方</div>
      <template v-else>
        <div class="crf-card">
          <div class="cc-head"><span class="cc-name">{{ form.配方.名称 }}</span><span class="cc-tag">{{ 设施标签 }}</span></div>
          <div class="cc-line">成品类型：{{ form.配方.成品类型 }}{{ form.配方.装备子类 ? ' · ' + form.配方.装备子类 : '' }}</div>
          <div v-if="form.配方.成品类型 === '装备' && form.配方.装备基础" class="cc-line">种类：{{ form.配方.装备基础 }}（自由文本名，数值见下）</div>
          <div v-if="数值来源文本" class="cc-line crf-owned">{{ 数值来源文本 }}</div>
          <div class="cc-line">{{ form.配方.品质 }} · {{ 门槛(form.配方.品质) }}</div>
          <div v-if="需要图纸(form.配方.品质)" class="cc-line crf-owned">{{ 缺图纸 ? '缺图纸，基础修正 -5，成品强制降一档' : '图纸已掌握' }}</div>
        </div>

        <div class="crf-form">
          <label v-if="!需要图纸(form.配方.品质) && form.配方.来源 !== '图纸'">阶位
            <select v-model.number="form.阶位">
              <option v-for="t in 5" :key="t" :value="t">{{ t }}阶</option>
            </select>
          </label>
          <label v-if="form.配方.装备子类 === '武器' && !form.配方.参照模板">武器类型
            <select v-model="form.子类型">
              <option v-for="w in weaponTemplates" :key="w" :value="w">{{ w }}</option>
            </select>
          </label>
          <label v-if="form.配方.装备子类 === '防具' && !form.配方.参照模板">防具类型
            <select v-model="form.子类型">
              <option v-for="s in armorTemplates" :key="s" :value="s">{{ s }}</option>
            </select>
          </label>
          <label v-if="form.配方.成品类型 === '装备'">副属性
            <select v-model="form.副属性">
              <option v-for="a in ATTRS" :key="a" :value="a">{{ a }}</option>
            </select>
          </label>
          <label v-if="form.配方.批量上限 > 1">数量
            <input v-model.number="form.数量" type="number" min="1" :max="form.配方.批量上限" />
          </label>
          <div class="crf-multi">
            <div class="cm-title">核心材料（需 {{ 核心需求文本 }}，可多选）</div>
            <div v-if="!coreCandidates.length" class="crf-empty">
              背包里没有归到「{{ 核心需求文本 }}」类的材料。<br />
              若其实有、只是自动归类不对，到上方「材料」页签把它的类别改对即可。
            </div>
            <label v-for="n in coreCandidates" :key="n" class="crf-check">
              <input type="checkbox" :checked="form.核心材料.includes(n)" @change="toggle核心材料(n)" />
              {{ n }}（×{{ store.bag[n]?.数量 }} · {{ store.codex[n]?.类别 ?? '未分类' }}）
            </label>
            <div
              v-if="核心需求.length && form.核心材料.length"
              class="crf-tip"
              :class="核心自检.未覆盖.length || 核心自检.多余.length ? 'bad' : 'ok'"
            >
              <template v-if="核心自检.未覆盖.length">还差：{{ 核心自检.未覆盖.join('、') }}</template>
              <template v-else-if="核心自检.多余.length"
                >这几件对不上核心需求：{{ 核心自检.多余.join('、') }}（类别不对可到「材料」页签改）</template
              >
              <template v-else>核心需求已齐（按档案类别认领，归类不对可在下面改）</template>
            </div>
          </div>
          <div v-for="n in form.核心材料" :key="n" class="cc-line crf-codex">
            {{ n }} 归类不对？直接改：
            <select :value="store.codex[n]?.类别 ?? '未分类'" @change="store.setCodex(n, { 类别: ($event.target as HTMLSelectElement).value as any })">
              <option v-for="c in CATS" :key="c" :value="c">{{ c }}</option>
            </select>
            <select :value="store.codex[n]?.品质 ?? '白色'" @change="store.setCodex(n, { 品质: ($event.target as HTMLSelectElement).value as any })">
              <option v-for="q in QUALS" :key="q" :value="q">{{ q }}</option>
            </select>
            <select :value="store.codex[n]?.阶位 ?? 1" @change="store.setCodex(n, { 阶位: Number(($event.target as HTMLSelectElement).value) })">
              <option v-for="t in 5" :key="t" :value="t">{{ t }}阶</option>
            </select>
          </div>
          <label class="crf-check"><input v-model="form.越阶材料" type="checkbox" /> 越阶高材（基础修正 +2）</label>
          <label class="crf-check"><input v-model="form.劣质材料" type="checkbox" /> 劣质材料（基础修正 -3）</label>
        </div>

      </template>
      <template v-if="tab === 'ammo' || form.配方">
        <div v-if="检定" class="crf-dc">
          DC {{ 检定.DC.最终 }} · 表格 {{ 检定.DC.基础 }} − 基础修正 × {{ 检定.系数 }}
          <div v-for="m in 检定.DC.修正" :key="m.项">{{ m.项 }} {{ m.值 > 0 ? '+' : '' }}{{ m.值 }}</div>
          <div>成绩 = m × (10 + 裸属性 {{ 检定.属性 }} + 技能 {{ 检定.技能 }}) × {{ 检定.系数 }}</div>
          <div>m = (d20 − 1) / 19 + 0.5 · 自然 1 炸炉，20 杰作</div>
          <b :class="检定.需骰 === 20 ? 'bad' : 'ok'">检定成功率 {{ 检定.成功率 }}%（{{ 检定.需骰 === 20 ? '仅自然 20' : 'd20 ≥ ' + 检定.需骰 }}）</b>
        </div>
        <button v-if="tab === 'ammo'" class="crf-go" :disabled="store.crafting" @click="store.craftAmmo(ammo)">铭刻特种弹药</button>
        <button v-else class="crf-go" :disabled="store.crafting || (核心需求.length > 0 && !form.核心材料.length)" @click="go">开工</button>

        <div v-if="store.lastOutcome" class="crf-result" :class="'r-' + store.lastOutcome.结果">
          <div class="cr-title">制作{{ store.lastOutcome.结果 }}</div>
          <div v-for="(s, i) in store.lastOutcome.摘要" :key="i" class="cc-line">{{ s }}</div>
          <div v-for="p in store.lastOutcome.新增" :key="p.名称" class="crf-card">
            <div class="cc-head"><span class="cc-name">{{ p.名称 }}</span><span class="cc-tag">×{{ p.数量 }}</span></div>
            <div class="cc-line">{{ p.描述 }}</div>
            <button v-if="['成功', '精制', '杰作'].includes(store.lastOutcome.结果)" class="crf-sell" @click="emit('goto-market', p.名称)">上架市场</button>
          </div>
          <div v-if="store.lastOutcome.HP伤害 > 0" class="crf-error">炸炉伤害：-{{ store.lastOutcome.HP伤害 }} HP</div>
        </div>
      </template>
    </div>

    <!-- ============ 材料 ============ -->
    <div v-if="tab === 'materials'" class="crf-body">
      <div class="cc-line crf-hint">自动归类有误？在这里修正，会记住到本聊天。</div>
      <div v-for="(item, name) in store.bag" :key="name" class="crf-card">
        <div class="cc-head"><span class="cc-name">{{ name }}</span><span class="cc-tag">×{{ item.数量 }}</span></div>
        <div class="cc-line">
          类别：
          <select :value="store.codex[name]?.类别 ?? '未分类'" @change="store.setCodex(String(name), { 类别: ($event.target as HTMLSelectElement).value as any })">
            <option v-for="c in CATS" :key="c" :value="c">{{ c }}</option>
          </select>
          品质：
          <select :value="store.codex[name]?.品质 ?? '白色'" @change="store.setCodex(String(name), { 品质: ($event.target as HTMLSelectElement).value as any })">
            <option v-for="q in QUALS" :key="q" :value="q">{{ q }}</option>
          </select>
          阶位：
          <select :value="store.codex[name]?.阶位 ?? 1" @change="store.setCodex(String(name), { 阶位: Number(($event.target as HTMLSelectElement).value) })">
            <option v-for="t in 5" :key="t" :value="t">{{ t }}阶</option>
          </select>
        </div>
      </div>
    </div>

    <!-- ============ 改造 ============ -->
    <div v-if="tab === 'remodel'" class="crf-body crf-form">
      <div class="cc-line crf-hint">预览只读；确认提交后才扣材料/属性点。文字改写每件物品限一次。</div>
      <div class="crf-card">
        <div class="cc-line">
          制作能力：{{ store.abilitiesSavedAt || '未扫描' }}
          <button class="crf-mini" :disabled="store.scanningAbilities" @click="onScanAbilities">
            {{ store.scanningAbilities ? '扫描中...' : '扫描制作能力' }}
          </button>
        </div>
        <div v-if="store.abilitiesError" class="crf-error">{{ store.abilitiesError }}</div>
      </div>

      <div class="crf-card">
        <div class="cc-line">
          目标物品
          <select v-model="remodelForm.目标">
            <option value="">请选择</option>
            <option v-for="t in remodelTargetsList" :key="t.key" :value="t.key">{{ t.label }}</option>
          </select>
        </div>
        <div class="cc-line">
          操作
          <button
            v-for="op in REMODEL_OPS"
            :key="op"
            class="crf-mini"
            :class="{ active: remodelForm.操作 === op }"
            @click="remodelForm.操作 = op"
          >
            {{ op }}
          </button>
        </div>

        <div v-if="!升品 && remodelForm.操作 !== '追加效果'" class="cc-line">
          效果
          <select v-model="remodelForm.效果">
            <option value="">请选择</option>
            <option v-for="e in currentEffects" :key="e.name" :value="e.name">{{ e.name }}</option>
          </select>
        </div>

        <template v-if="remodelForm.操作 === '强化'">
          <div v-for="n in currentNumbers" :key="n.id" class="cc-line">
            <label>
              <input v-model="remodelForm.数值" type="checkbox" :value="n.id" />
              {{ n.label }}（{{ n.recommended ? '收益数值' : '非收益数值' }}）
            </label>
          </div>
          <div v-if="currentNumbers.length === 0" class="cc-line crf-hint">该效果里没有可强化的数值</div>
        </template>

        <template v-if="remodelForm.操作 === '文字改写'">
          <div class="cc-line">
            改写字段
            <select v-model="remodelForm.文字字段">
              <option v-for="f in currentTextFields" :key="f.id" :value="f.id">{{ f.label }}</option>
            </select>
          </div>
          <textarea v-model="remodelForm.文字" placeholder="改写后的文本（按编辑距离扣除 PER 字数额度与自由属性点）"></textarea>
          <div class="cc-line crf-hint">
            预算：PER 额度 {{ remodelBudgetInfo.characters }} 字 / 自由属性点 {{ remodelBudgetInfo.points }} 点
          </div>
        </template>

        <template v-if="升品">
          <div v-if="!目标品质 || !底胚类别" class="crf-tip bad">请选择白、绿、蓝、金普通武器、防具、饰品或科技整机。</div>
          <template v-else>
            <div class="cc-line">{{ currentTarget?.item.品质 }} → {{ 目标品质 }} · {{ 升品行业 }} · {{ 门槛(目标品质) }}</div>
            <label v-if="底胚类别 === '武器' || 底胚类别 === '防具'">原装备模板
              <select v-model="remodelForm.参照模板" :disabled="!!自动模板">
                <option value="">请选择原模板</option>
                <option v-for="t in 模板选项(底胚类别)" :key="t" :value="t">{{ t }}</option>
              </select>
            </label>
            <div v-if="需要图纸(目标品质)" class="cc-line" :class="{ bad: !升品图纸 }">
              目标图纸 · {{ 升品图纸?.名称 ?? '请先学习同阶、目标品质和对应模板或型号的图纸' }}
            </div>
            <div class="crf-tip">成功保留强化与效果。失败保留底胚，核心减半并向上取整。自然 1 全损投入并受阶位 × 10 真伤。</div>
          </template>
        </template>
        <label v-else-if="remodelForm.操作 !== '文字改写'">行业
          <select v-model="remodelForm.行业">
            <option v-for="i in 行业列表" :key="i" :value="i">{{ i }}</option>
          </select>
        </label>
        <template v-if="remodelForm.操作 === '追加效果'">
          <div class="cc-line">
            模式
            <select v-model="remodelForm.模式">
              <option value="参考">参考创作</option>
              <option value="固定">逐字固定</option>
            </select>
          </div>
          <textarea v-model="remodelForm.文字" placeholder="希望追加的效果（描述机制、数值、触发条件与代价）"></textarea>
        </template>

        <template v-if="remodelForm.操作 !== '文字改写'">
          <div v-if="升品 && 目标品质" class="cc-line crf-hint">
            请选择至少 1 件同阶或更高阶的{{ 目标品质 }}核心材料。{{ currentMaterials.length ? '' : '暂无可用材料，请检查材料档案。' }}
          </div>
          <div v-else-if="!升品" class="cc-line crf-hint">
            本次消耗 {{ 消耗数 }} 个同品质素材；留空自动凑齐，或按下方填写指定数量。
          </div>
          <div v-for="m in currentMaterials" :key="m.物品名" class="cc-line">
            {{ m.物品名 }}（可用 {{ m.数量 }}）
            <input v-model.number="remodelForm.材料[m.物品名]" type="number" min="0" :max="m.数量" />
          </div>
        </template>

        <button class="crf-go" :disabled="store.remodeling || !remodelForm.目标" @click="onRemodelPreview">
          {{ store.remodeling ? '处理中...' : '预览改造' }}
        </button>
        <div v-if="store.remodelError" class="crf-error">{{ store.remodelError }}</div>
      </div>

      <div v-if="store.remodelPreview" class="crf-card">
        <div class="cc-head">
          <span class="cc-name">{{ store.remodelPreview.target }}</span>
          <span class="cc-tag">{{ store.remodelPreview.type }}</span>
        </div>
        <div v-if="store.remodelPreview.effect" class="cc-line">效果：{{ store.remodelPreview.effect }}</div>
        <div class="cc-line">
          变化：{{ previewText(store.remodelPreview.before) }} → {{ previewText(store.remodelPreview.after) }}
        </div>
        <div v-if="store.remodelPreview.failure !== undefined" class="cc-line">
          失败结果（×0.8）：{{ previewText(store.remodelPreview.failure) }}
        </div>
        <div class="cc-line">
          材料：{{ 预览材料文本 }} ｜ 属性点：{{ store.remodelPreview.points }} ｜ DC：{{ store.remodelPreview.dc ?? '—' }}
          <div v-if="store.remodelPreview.dc">
            成绩 = m × (10 + {{ store.remodelPreview.base }} + {{ store.remodelPreview.skill }}) × {{ store.remodelPreview.coefficient }}
            · 检定成功率 {{ store.remodelPreview.chance }}%
          </div>
        </div>
        <div v-if="store.remodelPreview.split" class="cc-line crf-hint">
          改变面板时仅分离一件，剩余物品仍按原样堆叠。
        </div>
        <button class="crf-go" :disabled="store.remodeling" @click="onRemodelCommit">确认提交</button>
        <button class="crf-mini" @click="store.remodelClear">取消</button>
      </div>

      <div v-if="store.remodelOutcome" class="crf-card">
        <div class="cc-line">
          {{ store.remodelOutcome.type }} · {{ store.remodelOutcome.result ?? '完成' }}（d20 =
          {{ store.remodelOutcome.roll ?? '—' }}，检定 {{ store.remodelOutcome.score?.toFixed(2) ?? '—' }} / DC
          {{ store.remodelOutcome.dc ?? '—' }}）
          <div v-if="store.remodelOutcome.damage">炸炉真伤 −{{ store.remodelOutcome.damage }} HP</div>
          <div v-if="store.remodelOutcome.pexp">工匠 PEXP +{{ store.remodelOutcome.pexp }}</div>
          <div v-if="store.remodelOutcome.type === '同阶升品'">{{ store.remodelOutcome.success ? previewText(store.remodelOutcome.after) : '底胚已保留' }}</div>
        </div>
      </div>
    </div>

    <!-- ============ 订单 ============ -->
    <div v-if="tab === 'order'" class="crf-body">
      <OrderView />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch, watchEffect } from 'vue';
import { 归一位阶 } from '../dice';
import type { DesignTarget } from './blueprintAI';
import { 预览检定 } from './craft';
import { PEXP_CAP } from './pexp';
import { AmmoSchema, prepareAmmo, type AmmoDesign } from './ammo';
import { inferTemplate, matchesUpgradeRecipe, upgradeKind, upgradeQuality, upgradeIndustry } from './upgrade';
import { armorStats, attrBonus, weaponStats, WEAPON_TABLE, actualWeight, weaponTemplates, armorTemplates, Q_ORDER, type ArmorSpectrum, type Attr, type Quality } from './equipTables';
import OrderView from './order/OrderView.vue';
import { useOrderStore } from './order/store';
import {
  技能要求表, 需要图纸, 材料类别, 行业列表, isBlueprintName,
  type MaterialCategory, type 配方, type 行业,
} from './recipes';
import { makerFor, useCraftingStore } from './store';
import {
  REMODEL_COST, REMODEL_OPERATIONS, remodelBudget, remodelEffects, remodelMaterials, remodelNumbers,
  remodelTextFields, remodelTargets,
  type RemodelOperation,
} from './remodel';

const emit = defineEmits<{ close: []; 'goto-market': [name: string] }>();
const store = useCraftingStore();

const TABS = [
  { key: 'recipes', label: '配方' },
  { key: 'craft', label: '制作' },
  { key: 'ammo', label: '弹药铭刻' },
  { key: 'materials', label: '材料' },
  { key: 'remodel', label: '改造' },
  { key: 'order', label: '订单' },
] as const;
const tab = ref<(typeof TABS)[number]['key']>('recipes');

// 订单页签：每次切入都从服务器刷新一遍（大厅/我的/待领取都是服务器账本，本地不缓存）
const orderStore = useOrderStore();
watch(tab, t => {
  store.lastOutcome = null;
  store.syncFromMvu();
  if (t === 'order') orderStore.refresh();
  if (t === 'remodel') {
    store.refreshAbilities();
    store.remodelClear();
  }
});

// ================================================================
// 改造页签
// ================================================================
const REMODEL_OPS = REMODEL_OPERATIONS;
const remodelForm = reactive({
  目标: '',
  操作: '强化' as RemodelOperation,
  参照模板: '',
  效果: '',
  文字字段: '',
  文字: '',
  数值: [] as string[],
  材料: {} as Record<string, number>,
  行业: '锻造' as 行业,
  模式: '参考' as '固定' | '参考',
});

/** 目标物品清单（背包/已装备里可改造的装备与道具） */
const remodelTargetsList = computed(() => remodelTargets(store.playerSnapshot));
const currentTarget = computed(() => remodelTargetsList.value.find(t => t.key === remodelForm.目标));
const 升品 = computed(() => remodelForm.操作 === '同阶升品');
const 底胚类别 = computed(() => currentTarget.value && upgradeKind(currentTarget.value.item));
const 自动模板 = computed(() => currentTarget.value ? inferTemplate(currentTarget.value.item) : '');
const 目标品质 = computed(() => upgradeQuality(currentTarget.value?.item.品质));
const 升品行业 = computed(() => 底胚类别.value ? upgradeIndustry(底胚类别.value, remodelForm.参照模板) : '');
const 升品图纸 = computed(() => {
  const target = currentTarget.value;
  return target && Object.values(store.配方库).find(r => matchesUpgradeRecipe(target.item, remodelForm.参照模板, r));
});
watch(remodelForm, () => store.remodelClear(), { deep: true, flush: 'sync' });
const currentEffects = computed(() => (currentTarget.value ? remodelEffects(currentTarget.value.item) : []));
const currentEffectValue = computed(() => currentEffects.value.find(e => e.name === remodelForm.效果)?.value);
const currentNumbers = computed(() =>
  remodelForm.操作 === '强化' && currentEffectValue.value !== undefined ? remodelNumbers(currentEffectValue.value) : [],
);
const currentTextFields = computed(() =>
  remodelForm.操作 === '文字改写' && currentEffectValue.value !== undefined
    ? remodelTextFields(currentEffectValue.value)
    : [],
);
const currentMaterials = computed(() => {
  const target = currentTarget.value;
  if (!target || remodelForm.操作 === '文字改写') return [];
  const q = 升品.value ? 目标品质.value : target.item.品质;
  if (!q) return [];
  const tier = (归一位阶(target.item.阶位) ?? 0) + 1;
  return remodelMaterials(store.playerSnapshot, store.codex, q, target.path)
    .filter(m => store.coreDetails(m, store.bag).阶位 >= tier);
});
const 消耗数 = computed(() => (remodelForm.操作 === '强化' ? REMODEL_COST.强化 : REMODEL_COST.追加效果));
const remodelBudgetInfo = computed(() => remodelBudget(store.playerSnapshot));
const 预览材料文本 = computed(
  () => store.remodelPreview?.costs.map(c => `${c.物品名}×${c.数量}`).join('、') || '无',
);

// 切换目标/操作时清空从属选择, 避免旧选项作用到新物品上
watch(
  () => [remodelForm.目标, remodelForm.操作] as const,
  () => {
    remodelForm.参照模板 = 自动模板.value;
    remodelForm.效果 = '';
    remodelForm.文字字段 = '';
    remodelForm.数值 = [];
    remodelForm.材料 = {};
  },
);

function previewText(value: unknown): string {
  if (升品.value && value && typeof value === 'object') {
    const v = value as Record<string, any>;
    return [v.品质, v.穿戴门槛, '强化 +' + (v.强化等级 ?? 0), '主/副 +' + v.主属性加成 + '/+' + v.副属性加成,
      v.类型 === '防具' || v.装备防御 ? '防/闪 ' + v.装备防御 + '/' + v.装备闪避 : '',
      v.伤害骰 && v.伤害骰 !== '无' ? v.伤害骰 + ' × ' + v.倍率 : '',
      upgradeKind(v) === '科技单元' ? v.描述 : ''].filter(Boolean).join(' · ');
  }
  return typeof value === 'string' ? value : JSON.stringify(value, null, 2);
}

async function onScanAbilities() {
  await store.scanAbilities();
}

async function onRemodelPreview() {
  const 材料 = Object.entries(remodelForm.材料)
    .filter(([, qty]) => Number(qty) > 0)
    .map(([物品名, 数量]) => ({ 物品名, 数量: Number(数量) }));
  await store.remodelPrepare({
    目标: remodelForm.目标,
    操作: remodelForm.操作,
    参照模板: remodelForm.参照模板,
    效果: remodelForm.效果 || undefined,
    文字字段: remodelForm.文字字段 || undefined,
    文字: remodelForm.文字,
    数值: remodelForm.数值,
    材料: 材料.length ? 材料 : undefined,
    行业: remodelForm.行业,
    模式: remodelForm.模式,
  });
}

async function onRemodelCommit() {
  await store.remodelCommit();
}

const ATTRS: Attr[] = ['STR', 'AGI', 'CON', 'PER'];
const CATS = [...材料类别.filter(c => c !== '任意'), '未分类'];
const QUALS = Q_ORDER;
const weaponTypes = Object.keys(WEAPON_TABLE);
const armorTypes: ArmorSpectrum[] = [...armorTemplates, '极轻', '轻装', '中装', '重装', '极重'];

const form = reactive({
  配方: null as 配方 | null,
  阶位: 1,
  子类型: '',
  副属性: 'AGI' as Attr,
  数量: 1,
  /** 玩家选定的核心材料物品名（v2.1 多选：store 按档案类别把每件认领到配方的核心需求，扣该需求的数量） */
  核心材料: [] as string[],
  越阶材料: false,
  劣质材料: false,
});

const 设施标签 = computed(() => {
  if (!store.playerSnapshot.头部) return '';
  const f = store.facilityInfo();
  return f.标签 + (f.仅白色 ? ' · 仅白装与基础耗材' : '');
});
/** 配方的核心材料需求（图纸可多核心：类别 + 数量）——不摊给玩家看，多选就无从下手 */
const 核心需求 = computed(() => form.配方?.材料.filter(m => m.核心) ?? []);
const 核心需求文本 = computed(() => 核心需求.value.map(m => `${m.类别}×${m.数量}`).join(' + ') || '任意');
/** 核心材料候选：按核心类别从背包里拣（多核心取并集；配方没有核心需求时按「任意」列全部） */
const coreCandidates = computed(() => {
  const 类别列表: MaterialCategory[] = 核心需求.value.map(m => m.类别);
  const 全部 = (类别列表.length ? 类别列表 : ['任意' as MaterialCategory])
    .flatMap(c => store.matchMaterials(c));
  return [...new Set(全部)];
});
/** 核心需求覆盖自检（**只读预览**，口径与 store.doCraft 的 分配核心材料 逐点一致：按档案类别认领、
 *  同类别按选择顺序、需求里的「任意」兜底、对不上任何需求的多余材料同样会被拒）——
 *  玩家在点「开工」前就能看见哪条需求还没着落，而不是点下去才被 store 拒。 */
const 核心自检 = computed(() => {
  const 待配 = [...核心需求.value];
  const 多余: string[] = [];
  for (const n of form.核心材料) {
    const 类别 = store.codex[n]?.类别;
    let i = 待配.findIndex(r => r.类别 === 类别);
    if (i === -1) i = 待配.findIndex(r => r.类别 === '任意');
    if (i === -1) 多余.push(n);
    else 待配.splice(i, 1);
  }
  return { 未覆盖: 待配.map(r => `${r.类别}×${r.数量}`), 多余 };
});
function 门槛(q: Quality) {
  const skill = 技能要求表[q];
  return `${需要图纸(q) ? '对应生活职业 · ' : ''}${skill.分类} Lv.${skill.等级}${q === '金色' ? ' · 金色以上核心' : q === '紫色' ? ' · 紫色核心' : ''}`;
}
const ammo = reactive<AmmoDesign>({
  名称: '', 阶位: 1, 品质: '白色', 口径弹型: '', 适配枪械: '', 效果描述: '',
  触发条件: '', 消耗: '', 限制: '', 核心材料: '',
});
const 可铭刻材料 = computed(() => store.ammoMaterials());
const 铭刻检查 = computed(() => {
  if (!AmmoSchema.safeParse(ammo).success) return '';
  try {
    return prepareAmmo(ammo).clamped.join('；');
  } catch (e: any) {
    return e.message;
  }
});
const 缺图纸 = computed(() => !!form.配方 && 需要图纸(form.配方.品质) && !store.learned(form.配方));
const 检定 = computed(() => {
  const special = tab.value === 'ammo';
  const recipe = special ? { 行业: '工程' as const, 品质: ammo.品质 } : form.配方;
  if (!recipe || !store.playerSnapshot.头部) return null;
  const maker = makerFor(recipe.行业);
  if (!maker) return null;
  const high = special ? store.coreDetails({ 物品名: ammo.核心材料, 数量: 1 }, store.bag).阶位 > ammo.阶位 : form.越阶材料;
  return 预览检定(recipe.品质, special ? ammo.阶位 : form.阶位, recipe.行业, maker, store.facilityInfo(),
    !special && 缺图纸.value, high, !special && form.劣质材料);
});
function 新周期() {
  if (window.confirm('清零本聊天的工匠周期额度？已获得的职业经验会保留。')) store.resetPexpCycle();
}

const 波动说明 = '（成功档 80%~100% 波动）';

/** 表内取武器数值：非法模板/阶位（AI·GM 直写背包的坏图纸）不抛错，返回 null 由调用方给可读文案。
 *  只判模板键不够——weaponStats 对越界阶位同样会抛（`WEAPON_TABLE[键][9]` 是 undefined），
 *  而 配方.阶位 在 schema 里没有范围校验，坏图纸能一路走到这里，抛在 computed 里就是整页崩。 */
function 武器数值(模板: string, 阶位: number, 品质: Quality) {
  try {
    return weaponStats(模板, 阶位, 品质);
  } catch (_) {
    return null;
  }
}
/** 表内取防具数值（同上：非法光谱或阶位返回 null） */
function 防具数值(光谱: string, 阶位: number, 品质: Quality) {
  try {
    return armorStats(光谱 as ArmorSpectrum, 阶位, 品质);
  } catch (_) {
    return null;
  }
}
/** 表内取饰品加成（同上：阶位/品质非法返回 null） */
function 饰品数值(阶位: number, 品质: Quality) {
  try {
    return attrBonus('饰品', 阶位, 品质);
  } catch (_) {
    return null;
  }
}

/** 「这些数字是哪来的」一行：装备看 参照模板（含按当前阶位/品质算出的具体数值）、道具看结构化字段。
 *  与 buildEquip/buildGoods 同口径：参照模板优先，为空才回落制作时选的子类型（模板/标准配方走那条路）。
 *  数值一律现算、绝不硬编码（表一改，硬编码的文案就开始骗人）；文案与 store.ts 的「数值来源行」
 *  （确认框/图纸描述）保持同口径。本行只是展示路径，取不到值就给可读文案——坏图纸该在开工时被 store 拦。 */
const 数值来源文本 = computed(() => {
  const r = form.配方;
  if (!r) return '';
  if (r.成品类型 === '道具') {
    // 恢复HP/MP 的固定值是**基准恢复量**（成功档 80%~100%）；爆炸物的固定值是附加固定伤害（不波动），
    // 其余类型只是口径标签——故这句只挂在恢复类后面，不无差别地贴给所有道具。
    const 波动 = r.道具类型 === '恢复HP' || r.道具类型 === '恢复MP' ? 波动说明 : '';
    return `道具数值：${r.道具类型}${r.道具固定值 ? ` · 固定值 ${r.道具固定值}${波动}` : ''}（吃 ${r.关联属性} 修正）`;
  }
  if (r.装备子类 === '饰品') {
    const b = 饰品数值(form.阶位, r.品质);
    return b
      ? `饰品数值：主属性加成 +${b.主} / 副属性 +${b.副}${波动说明}${r.原重 == null ? "（无伤害骰/防御/负重）" : ` / 负重 ${actualWeight(r.原重,form.阶位,0)}kg`}`
      : '饰品数值：只加主/副属性加成（阶位或品质非法，取不到数值）';
  }
  const 模板 = r.参照模板 || form.子类型;
  if (!模板) return '未指定数值参照——请在下面选一个武器/防具类型';
  if (r.装备子类 === '武器') {
    const w = 武器数值(模板, form.阶位, r.品质);
    if (w?.装备防御 != null) return `数值参照【${模板}】→ 主CON / 防御 ${w.装备防御} / 负重 ${actualWeight(r.原重,form.阶位,w.负重)}kg / 不能攻击`;
    return w
      ? `数值参照【${模板}】→ 伤害骰 ${w.伤害骰} / 倍率 ${w.倍率} / 负重 ${actualWeight(r.原重,form.阶位,w.负重)}kg`
      : `数值参照【${模板}】取不到数值（模板或阶位非法），制作会失败`;
  }
  if (r.装备子类 === '防具') {
    const a = 防具数值(模板, form.阶位, r.品质);
    // 波动说明紧跟在**会波动的那两项**（防御/闪避）后面，别让它看起来像在说负重也波动
    return a
      ? `数值参照【${模板}】→ 装备防御 ${a.装备防御} / 闪避 ${a.装备闪避}${波动说明} / 负重 ${actualWeight(r.原重,form.阶位,a.负重)}kg`
      : `数值参照【${模板}】取不到数值（模板或阶位非法），制作会失败`;
  }
  return '';
});

// ---------------- v2：折叠区 / AI 定制 / 背包图纸 ----------------

/** 三个折叠区的展开状态（默认都展开：v2 的新流程不能被藏在折叠里） */
const 展开 = ref<Record<string, boolean>>({ 基础配方: true, 我的配方: true, 背包图纸: true });
function 切换折叠(key: string): void {
  展开.value[key] = !展开.value[key];
}

/** 品质 → 名称配色（白/蓝沿用既有 q-blue，金/紫对齐工坊的琥珀/紫色系） */
const 品质类: Record<Quality, string> = { 白色: '', 绿色: 'q-green', 蓝色: 'q-blue', 金色: 'q-gold', 紫色: 'q-purple' };

/** 内置配方（模板 + 标准货）：只读展示，无删除/上传 */
const 基础配方 = computed(() => store.allRecipes.filter(r => r.来源 === '模板' || r.来源 === '标准'));
/** 已上传学习的图纸配方（配方库的值即配方本身） */
const 我的配方 = computed(() => Object.values(store.配方库));

function 材料文本(r: 配方): string {
  return r.材料.map(m => `${m.类别}×${m.数量}${m.核心 ? '(核心)' : ''}`).join(' + ');
}

/** 效果摘要：与 store 的图纸确认弹窗同格式（数值 0 视为无该效果，故省略） */
function 效果文本(e: 配方['效果'][number]): string {
  const 数值 = [
    e.命中闪避 ? `命中/闪避 ${e.命中闪避 > 0 ? '+' : ''}${e.命中闪避}%` : '',
    e.伤害百分比 ? `伤害 ${e.伤害百分比 > 0 ? '+' : ''}${e.伤害百分比}%` : '',
    e.属性加成 ? `属性 ${e.属性加成 > 0 ? '+' : ''}${e.属性加成}` : '',
  ].filter(Boolean).join('，');
  return `【${e.类型}】${e.描述}${数值 ? `（${数值}）` : ''}`;
}

/** 成品数值要点（v2.1 的「名字与数值分家」）：装备 = 自由的种类名 + 数值来源的参照模板；
 *  道具 = AI 产出的结构化类型与固定值。制作页与配方卡共用这一行——两处都不能只显示名字，
 *  否则玩家看不出「浮游炮」的数值其实来自「弩」。 */
function 数值摘要(r: 配方): string {
  if (r.成品类型 === '道具') return `${r.道具类型}${r.道具固定值 ? `·固定值 ${r.道具固定值}` : ''}`;
  const 种类 = r.装备基础 ? `种类：${r.装备基础}` : '';
  const 参照 = r.装备子类 === '饰品' ? '饰品（只加属性）' : r.参照模板 ? `数值参照：${r.参照模板}` : '';
  return [种类, 参照].filter(Boolean).join(' · ');
}

/** 图纸配方机械要点一行（成品类型 · 数值 · 材料清单），风味文案由卡片单独一行展示 */
function 成品摘要(r: 配方): string {
  const 类型 = r.成品类型 === '装备' ? `装备·${r.装备子类 || '?'}` : '道具';
  return [类型, 数值摘要(r), 材料文本(r)].filter(Boolean).join(' ｜ ');
}

// ---- AI 定制图纸表单（成品类型=道具时隐藏装备字段：图纸 schema 里道具的 装备子类/装备基础/参照模板 恒为空串）----
const 定制 = reactive({
  成品类型: '装备' as '装备' | '道具',
  /** 玩家给 AI 的成品要求（v2.1 新增）：buildDesignPrompt 把它原样写进提示词，是 AI 的主要依据 */
  设计要求: '',
  名称: '',
  子类: '武器' as '武器' | '防具' | '饰品',
  /** 自由文本种类名（如「浮游炮」）：只参与显示与命名，数值另走下面的「数值参照」 */
  种类: '',
  数值参照: '',
  品质: '蓝色' as '蓝色' | '金色' | '紫色',
  阶位: 1,
  核心材料: [] as string[],
  行业: '锻造' as 行业,
});
/** 设计要求是 AI 的主输入（成品名/数值参照都可留空：前者由 AI 起名、后者留空即由 AI 挑模板），
 *  故这里要求它非空——空着提交等于让 AI 凭空造一件，提示词里只会得到「（无）」。 */
const 定制可提交 = computed(() => 定制.设计要求.trim() !== '' && 定制.核心材料.length > 0);

/** 设计表单的核心材料候选：背包里可当材料的物品，**排除图纸**——图纸是生产资料，被当核心材料烧掉不可逆
 *  （与 craft.ts 的 autoPick 排除同源）。这里不猜类别：AI 依物品名自己判断材料类别。 */
const 设计核心候选 = computed(() =>
  Object.keys(store.bag).filter(n => !isBlueprintName(n) && Number(store.bag[n]?.数量 ?? 0) > 0),
);
function toggle定制核心(name: string): void {
  const i = 定制.核心材料.indexOf(name);
  if (i === -1) 定制.核心材料.push(name);
  else 定制.核心材料.splice(i, 1);
}

/** 玩家自身阶位（1~5）：playerTier 是「一阶」这类字符串，归一位阶 返回 **0 基**下标故 +1；
 *  认不出（超脱/空/六阶…）保守取 1——与 assembleMaker 的兜底同源。 */
const 玩家阶位 = computed(() => (归一位阶(store.playerTier) ?? 0) + 1);
/** 定制阶位上限 = min(5, 自身阶位)：validateCraft 按 制作者.阶位上限 拦成品阶位，放开就会花钱
 *  买到一张自己做不出来的图纸（五阶紫 = 112,500 UP）。 */
const 定制阶位上限 = computed(() => Math.min(5, 玩家阶位.value));
const 定制阶位标签 = computed(() => (定制阶位上限.value < 5 ? `阶位（最高 ${定制阶位上限.value} 阶）` : '阶位'));
// 自身阶位刷新后（syncFromMvu）可能低于已选值：把选择夹回上限，避免下拉停在无对应选项的空值上
watchEffect(() => {
  if (定制.阶位 > 定制阶位上限.value) 定制.阶位 = 定制阶位上限.value;
});

async function 提交定制(): Promise<void> {
  if (!定制可提交.value) {
    toastr.warning('请先写设计要求（AI 的主要依据），并勾选至少一件核心材料');
    return;
  }
  // 「数值参照」是玩家给 AI 的**倾向**，不是保证：DesignTarget 没有 参照模板 字段（定制路径要 AI 自己挑、
  // 补全路径要沿用存档值，两者语义相反不能共用一个入参，见 blueprintAI），buildDesignPrompt 也只把
  // 设计要求 原样写进提示词——故这里把它并进设计要求转达，生成后玩家仍可在「背包图纸」改这一栏。
  const 数值倾向 = 定制.成品类型 === '装备' && 定制.数值参照
    ? `数值参照希望用「${定制.数值参照}」，种类名只是风味名。`
    : '';
  const 目标: DesignTarget = {
    成品类型: 定制.成品类型,
    装备子类: 定制.成品类型 === '装备' ? 定制.子类 : '',
    种类: 定制.成品类型 === '装备' ? 定制.种类.trim() : '',
    品质: 定制.品质,
    阶位: 定制.阶位,
    核心材料: [...定制.核心材料],
    行业: 定制.行业,
    设计要求: [定制.设计要求.trim(), 数值倾向].filter(Boolean).join('\n'),
    名称: 定制.名称.trim(),
  };
  const ok = await store.designBlueprint(目标);
  // 成功才清名称：图纸要付费，避免连点重复买同一张；其余参数保留，方便照同一套再改
  if (ok) 定制.名称 = '';
}

// ---- 背包图纸：补全 / 上传学习（store 侧 completing/uploading 是全局守卫，这里只做按钮文案与置灰）----
const 补全目标 = ref('');
const 写回中 = ref('');
/** 丢弃在途守卫（单飞）：与写回中同类的「上一次落档还没回来」窗口——两次丢弃都在 await 之前
 *  读同一份背包，后完成的那次会用陈旧基底把前一次的结果覆盖回去（图纸复活）。置灰同组按钮。 */
const 丢弃中 = ref('');
/** 写回在途的乐观值（物品名 → 玩家刚选的值），只活到本次写回结束。
 *  为什么需要它：Vue 对 `value` 这个 prop 是**每次 patch 都强刷**（renderer 里 `next !== prev || key === 'value'`，
 *  不参与「值没变就跳过」的优化），而 `写回中` 的置位本身就会触发一次重渲染 —— 若 `:value` 直接绑存档值，
 *  在途那次重渲染就会把玩家刚选的值刷回存档旧值（成功后再跳回来，肉眼看到「选完弹回去、过一会又跳回来」）。
 *  绑乐观值后，在途渲染写的是同一个串，runtime-dom 的 `oldValue !== newValue` 判定直接跳过赋值，闪烁即消。
 *  写回一结束就撤掉（无论成败）：成功时它与存档真值相同故无感，失败时 `:value` 自然回落存档真值，
 *  也避免条目长期留着把「别处改动的真值」遮住。 */
const 写回暂存 = ref<Record<string, string | undefined>>({});

/** 是否已掌握同名配方：用 hasOwn，图纸名由 AI 生成，`constructor` 之类会让真值判定误判 */
function 已掌握(名称: string): boolean {
  return Object.hasOwn(store.配方库, 名称);
}

/** 数值参照候选（参照模板）：按图纸的 装备子类 给对应表（武器及防具=六档与旧图纸 / 饰品=无）。
 *  v2.1：这一栏承载的是**数值来源**，与自由的「种类」名是两个字段——写错会让 buildEquip 抛错或取错数值，
 *  故选不出错值。三张表**两两不相交**（武器名 vs 光谱 vs 空集），故「属于哪个子类」可由值本身判定。 */
function 模板选项(子类: string, 新制 = false): readonly string[] {
  if (新制) return 子类 === '武器' ? weaponTemplates : 子类 === '防具' ? armorTemplates : [];
  return 子类 === '武器' ? weaponTypes : 子类 === '防具' ? armorTypes : [];
}

/** 数值参照是**子类相关**的（武器=武器名 / 防具=光谱 / 饰品=无此项），但 `定制.数值参照` 只有一个字段，
 *  换子类后旧值必然落空：控件会渲染成「无匹配选项」，而 提交定制 的 数值倾向 还会把
 *  「数值参照希望用『巨剑』」写进一张**防具**图纸的设计要求里 —— 模型自己的 数值说明
 *  （blueprintAI 的 防具分支）恰恰叫它忽略跨子类的模板要求，于是这次生成白跑（不扣 UP，但要等）。
 *  故与 定制.阶位 同用 watchEffect 把不变量按死：值不属于当前子类的模板集就清空
 *  （留空 = 由 AI 选，是合法态；饰品无此项，故任何残留值都会被清掉）。 */
watchEffect(() => {
  if (定制.数值参照 !== '' && !模板选项(定制.子类).includes(定制.数值参照)) {
    定制.数值参照 = '';
  }
});

/** 这张图纸有没有「数值参照」可改：只有武器/防具图纸有这一栏（饰品走 attrBonus、道具走结构化字段） */
function 可改参照模板(r: 配方): boolean {
  return r.成品类型 === '装备' && (r.装备子类 === '武器' || r.装备子类 === '防具');
}

/** 装备图纸的 参照模板 体检（非空且与子类同类才算合格）：不合规时补全必被拒、制作时 buildEquip 会取错数值。
 *  v2.1：体检对象从 `装备基础` 换成 `参照模板`——前者已退化为**自由文本种类名**（AI 写的「浮游炮」必然
 *  不在武器表里，拿它体检等于给每张 AI 武器图纸发一条假警报），后者才是真表键。饰品不走这一栏，故免检。 */
function 参照模板提示(r: 配方): string {
  if (r.成品类型 !== '装备') return '';
  if (r.装备子类 === '饰品') return '';
  if (!r.装备子类) return '图纸缺少装备子类（武器/防具），无法指定数值参照';
  if (!r.参照模板) return '未指定数值参照，AI 补全会被拒绝';
  if (!模板选项(r.装备子类).includes(r.参照模板)) return `数值参照「${r.参照模板}」与子类「${r.装备子类}」不符，制作会失败`;
  return '';
}

async function 补全(物品名: string): Promise<void> {
  if (补全目标.value !== '') return; // 防连点：store 的 completing 守卫在重入时会静默返回 false
  补全目标.value = 物品名;
  try {
    await store.completeBp(物品名);
  } finally {
    补全目标.value = '';
  }
}

/** 数值参照下拉：换值即写回。落档（入参校验 / 新读背包为基底 / commit / 回读）全在
 *  store.setBpTemplate 里，视图只管 UI 状态与禁用——UI 不自备 MVU 管道。
 *  来由：补全（completeBlueprint）要求图纸的 参照模板 已就位（AI 只负责给装备挑模板，残缺图纸得由玩家先定），
 *  而 AI 无权提供该字段、completeBp 也没有它的参数位，故必须先由玩家选定并落档。
 *  v2.1 改名：本动作写的是 `配方.参照模板`（数值来源），旧名 setBpBase 写的是 `装备基础`。
 *  本函数不做手工 DOM 回退：`写回暂存` 撤掉后，:value 的强刷机制自会把控件刷回存档真值。 */
async function 改参照模板(物品名: string, el: HTMLSelectElement): Promise<void> {
  if (写回中.value !== '') return;
  const 选中 = el.value; // 先取：await 期间控件可能被别处重渲染
  写回暂存.value = { ...写回暂存.value, [物品名]: 选中 };
  写回中.value = 物品名;
  try {
    // 失败时 store 已 toastr + 写 lastError（顶部错误条会显示），视图不重复播报
    await store.setBpTemplate(物品名, 选中);
  } finally {
    const 下一份 = { ...写回暂存.value };
    delete 下一份[物品名];
    写回暂存.value = 下一份;
    写回中.value = '';
  }
}

/** 丢弃一张背包图纸：图纸转卖属 v3、市场不收（见 MarketView 的 bagEntries），同名配方已掌握时
 *  也传不上去，没有这个出口玩家只能让它永久占位。落档全在 store.discardBp（只写背包），
 *  视图只管确认框、单飞守卫与按钮文案。 */
async function 丢弃(物品名: string): Promise<void> {
  if (丢弃中.value !== '') return;
  const 份 = Number(store.bag[物品名]?.数量 ?? 1);
  if (!window.confirm(
    `确认丢弃图纸「${物品名}」${份 > 1 ? `（${份} 张）` : ''}？\n\n丢弃后无法找回。若还想学这张图纸的配方，请改用「上传学习」。`,
  )) return;
  丢弃中.value = 物品名;
  try {
    await store.discardBp(物品名);
  } finally {
    丢弃中.value = '';
  }
}

function pickRecipe(r: 配方) {
  form.配方 = r;
  form.阶位 = r.来源 === '模板' ? 1 : r.阶位 || 1;
  form.子类型 = r.装备子类 === '武器' ? '中型近战' : r.装备子类 === '防具' ? '中型防具' : '';
  form.数量 = 1;
  form.核心材料 = [];
  store.lastOutcome = null; // 换配方清掉上一次结果，避免误显
  store.syncFromMvu();
  tab.value = 'craft';
}

/** 核心材料多选（v2.1）：一件件勾/取消，开工时整份交给 store 按类别认领到配方的核心需求 */
function toggle核心材料(name: string): void {
  const i = form.核心材料.indexOf(name);
  if (i === -1) form.核心材料.push(name);
  else form.核心材料.splice(i, 1);
}

async function go() {
  if (!form.配方) return;
  await store.doCraft({
    配方: form.配方,
    阶位: form.阶位,
    子类型: form.子类型,
    副属性: form.副属性,
    数量: form.数量,
    核心材料名: [...form.核心材料], // v2.1：多件（store 按类别映射到核心需求）
    越阶材料: form.越阶材料,
    劣质材料: form.劣质材料,
  });
}

onMounted(() => {
  store.syncFromMvu();
});
</script>

<style scoped>
.crf-page { display: flex; flex-direction: column; height: 100%; font-size: 13px; }
.crf-header { display: flex; align-items: center; gap: 8px; padding: 10px 12px; border-bottom: 1px solid rgba(127,127,127,.25); }
.hdr-btn { background: none; border: none; cursor: pointer; padding: 4px; }
.hdr-btn svg { width: 18px; height: 18px; }
.hdr-title { font-weight: 700; flex: 1; }
.hdr-up { font-size: 12px; opacity: .8; }
.crf-tabs { display: flex; border-bottom: 1px solid rgba(127,127,127,.25); }
.crf-tab { flex: 1; padding: 8px 0; background: none; border: none; cursor: pointer; opacity: .6; }
.crf-tab.active { opacity: 1; font-weight: 700; border-bottom: 2px solid currentColor; }
.crf-body { flex: 1; overflow-y: auto; padding: 10px 12px; display: flex; flex-direction: column; gap: 8px; }
.crf-card { border: 1px solid rgba(127,127,127,.3); border-radius: 8px; padding: 8px 10px; cursor: pointer; }
.cc-head { display: flex; justify-content: space-between; align-items: center; }
.cc-name { font-weight: 700; }
.cycle-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px; padding: 6px 12px; font-size: 12px; }
.cycle-bar small { flex-basis: 100%; }
.crf-tab { white-space: nowrap; }
.crf-tab:nth-child(3) { flex: 1.6; }
.cc-line { overflow-wrap: anywhere; }
.q-green { color: #27996c; }
.q-blue { color: #4a90d9; }
.q-gold { color: #d4a017; }
.q-purple { color: #9b59b6; }
.cc-tag { font-size: 11px; opacity: .7; }
.cc-line { font-size: 12px; opacity: .85; margin-top: 4px; }
.crf-desc { opacity: .65; font-style: italic; }
.crf-form { display: flex; flex-direction: column; gap: 8px; }
.crf-form label { display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: 12px; }
.crf-form select, .crf-form input { max-width: 60%; }
.crf-check { justify-content: flex-start !important; }
/* 多行文本（设计要求）：标签在上、控件占满整行，与其它 label 的左右分栏区分开 */
.crf-form label.crf-col { flex-direction: column; align-items: stretch; }
.crf-form textarea { width: 100%; box-sizing: border-box; font: inherit; font-size: 12px; resize: vertical; }
/* 核心材料多选（v2.1）：候选可能很多，限高滚动，免得把「开工」按钮挤出屏幕 */
.crf-multi { display: flex; flex-direction: column; gap: 4px; padding: 6px 8px; border: 1px solid rgba(127,127,127,.25); border-radius: 6px; font-size: 12px; max-height: 190px; overflow-y: auto; }
.cm-title { font-weight: 700; opacity: .9; }
.crf-multi input[type='checkbox'] { width: auto; max-width: none; margin: 0; }
.crf-tip { font-size: 11px; opacity: .7; }
.crf-tip.ok { color: #4a9d5f; opacity: 1; }
.crf-tip.bad { color: #e67e22; opacity: 1; }
.crf-dc { font-size: 12px; opacity: .8; }
/* 难度分档配色：必成 / 靠骰运 / 掷满也不够（分档口径见脚本里的 难度提示 注释） */
.crf-dc.ok { color: #4a9d5f; opacity: 1; }
.crf-dc.warn { color: #e67e22; opacity: 1; }
.crf-dc.bad { color: #c0392b; opacity: 1; }
.crf-go { padding: 10px; border-radius: 8px; border: none; background: #b8860b; color: #fff; font-weight: 700; cursor: pointer; }
.crf-sell { margin-top: 6px; padding: 5px 12px; border-radius: 6px; border: 1px solid #b8860b; background: none; color: #b8860b; font-size: 12px; cursor: pointer; }
.crf-go:disabled { opacity: .4; cursor: not-allowed; }
.crf-result .cr-title { font-weight: 700; margin-bottom: 4px; }
.r-杰作 .cr-title { color: #d4a017; }
.r-大失败 .cr-title, .crf-error { color: #c0392b; }
.r-失败 .cr-title { color: #e67e22; }
.crf-empty, .crf-hint { opacity: .6; text-align: center; padding: 8px; font-size: 12px; }
.crf-codex { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.crf-codex select { max-width: 30%; }
/* ---- v2：折叠区 / AI 定制 / 背包图纸 ---- */
.crf-fold { display: flex; align-items: center; gap: 6px; margin-top: 4px; padding: 6px 2px; border-bottom: 1px solid rgba(127,127,127,.25); font-weight: 700; cursor: pointer; user-select: none; }
.cf-arrow { width: 14px; color: #b8860b; }
.cf-title { flex: 1; }
.crf-list { display: flex; flex-direction: column; gap: 8px; }
.crf-design { border-color: rgba(184,134,11,.55); cursor: default; }
.crf-design .crf-go { margin-top: 8px; }
.crf-del { margin-top: 6px; padding: 5px 12px; border-radius: 6px; border: 1px solid #c0392b; background: none; color: #c0392b; font-size: 12px; cursor: pointer; }
.crf-bp { cursor: default; }
.crf-bp-base { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-top: 6px; font-size: 12px; }
.crf-bp-base select { max-width: 55%; }
.crf-warn { margin-top: 4px; font-size: 11px; color: #e67e22; }
.crf-bp-btns { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
.crf-mini { padding: 5px 12px; border-radius: 6px; border: 1px solid #b8860b; background: none; color: #b8860b; font-size: 12px; cursor: pointer; }
/* 丢弃（不可逆）：沿用「删除配方」的警示红，与同组的金色操作区分开 */
.crf-mini-dang { border-color: #c0392b; color: #c0392b; }
.crf-mini:disabled, .crf-mini-dang:disabled, .crf-del:disabled { opacity: .4; cursor: not-allowed; }
.crf-owned { color: #b8860b; }
</style>
