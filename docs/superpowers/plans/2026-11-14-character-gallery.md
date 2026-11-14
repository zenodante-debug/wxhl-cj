# 角色图鉴 app 实施计划（wxhl-003 小手机）

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 小手机新增「角色图鉴」app：Worker 自动抓 imgur.la 相册生成分组图链 JSON，前端纯立绘展示，图链不落脚本。

**Architecture:** 三段链路 `小手机脚本 → gallery.657868.xyz（新 Worker）→ imgur.la 相册`。Worker 用 Chevereto 内部 `/json` 列表接口（先 GET 相册页拿会话 cookie + auth_token，再 POST 翻页），从列表项的 `data-object` 属性（URL 编码 JSON）解析图片字段，按标题第一个 `-`/`－` 分组，Cache API 缓存 600s。前端照 rank/market 模式：api.ts fetch JSON + GalleryView.vue 展示 + App.vue 桌面接线。

**Tech Stack:** Cloudflare Worker（单文件纯 JS，market 先例，无打包步骤）、Vue 3 + Pinia（前端）、vitest。

**Spec:** [docs/superpowers/specs/2026-11-14-character-gallery-design.md](../specs/2026-11-14-character-gallery-design.md)

## Global Constraints

- **响亮失败**：Worker 抓取任一步失败 → `502` + 纯文本错误原因 + CORS 头；前端显示该文本。相册为空是正常态 → `200` + `characters: []`，前端显示「暂无立绘」。
- **标题分组约定**：图片标题取第一个 `-`（半角）或 `－`（全角）之前的部分为角色名，trim；无分隔符整段为角色名；空标题归「未命名」。
- **Worker 单文件纯 JS**：`cloudflare/wxhl-gallery/worker.js`（参照 `cloudflare/wxhl-market/worker.js`，`export default { fetch }` + 具名导出供测试），**不做打包步骤**，部署=后台直接粘贴。
- **CORS `Access-Control-Allow-Origin: *`**（酒馆助手 iframe 跨域）。
- **缓存**：Cache API 存 `/gallery` 响应，`Cache-Control: public, max-age=600`；`caches` 全局不存在时（Node 测试环境）跳过缓存照常工作。
- **翻页**：`POST /json`，表单 `action=list&list=images&from=album&albumid=6ZMlV&sort=date_desc&page=N&seek=<上页 seekEnd>&auth_token=<token>`；`seekEnd` 为空字符串则结束；硬上限 **20 页**防死循环。
- 测试跑 `npx vitest run`（vitest.config.ts 已含 `cloudflare/**/*.test.js`）。
- **禁止新增 npm 依赖**（本环境 npm registry 不通）；禁止 pnpm。
- commit message 中文、格式 `feat(wxhl-gallery): ...` / `feat(wxhl-003): ...`；**不 push**（用户自己推）。
- 设计变更说明：设计文档写的是 `worker.ts` 参照 cygf；本计划改用 `worker.js` 参照 market——单文件免打包，部署路径最短。

## Review Focus

1. **`data-object` 解析鲁棒性**：属性值是 URL 编码 JSON，真实内容里含中文标题/特殊字符——fixture 必须用线上真实抓取的 HTML，不允许手写编造（Task 1 Step 1 固化）。
2. **超过一页（>24 张）的翻页链**：`seek` 游标断链会静默丢图——Task 2 测试模拟两页+终止。
3. **`seekEnd` 永不为空的异常响应** → 死循环风险——Task 2 测试验证 20 页硬上限。
4. **列表非空但所有 `data-object` 都解析失败**（图床改版）→ 必须 throw（响亮失败），不能当空相册——Task 1 测试。
5. **前端图片加载失败**（图床单张图挂）→ `<img>` 需 `@error` 占位，不能破图摆烂——Task 4。
6. **Node 测试环境无 `caches` 全局** → Worker 代码必须守卫，测试覆盖「无 caches 仍正常返回」——Task 2。

---

### Task 1: Worker 解析纯函数 + 真实 fixture

**Files:**
- Create: `cloudflare/wxhl-gallery/worker.js`
- Create: `cloudflare/wxhl-gallery/fixtures/list-page.html`
- Test: `cloudflare/wxhl-gallery/worker.test.js`

**Interfaces:**
- Produces（Task 2 与测试共用）:
  - `parseListItems(html: string): RawImage[]`；`RawImage = { id: string, title: string, thumb: string, full: string, viewer: string }`
  - `characterOf(title: string): string`
  - `groupCharacters(images: RawImage[]): Array<{ name: string, images: RawImage[] }>`
  - 常量 `ALBUM_URL = 'https://imgur.la/album/%E6%97%A0%E9%99%90%E5%9B%9E%E5%BB%8A%E8%A7%92%E8%89%B2%E7%AB%8B%E7%BB%98.6ZMlV'`、`ALBUM_ID = '6ZMlV'`

- [ ] **Step 1: 抓真实 fixture**

从 imgur.la 线上抓一份真实列表 HTML（结构是宿主属性，任意公开列表都行；2026-11-14 已实测可用）：

```bash
cd cloudflare/wxhl-gallery
curl -sL --max-time 60 -c /tmp/imgla-cj.txt "https://imgur.la/" -o /tmp/imgla-home.html
TOKEN=$(grep -oE 'auth_token = "[a-f0-9]+"' /tmp/imgla-home.html | head -1 | grep -oE '[a-f0-9]{40}')
curl -sL --max-time 60 -b /tmp/imgla-cj.txt -X POST "https://imgur.la/json" \
  --data-urlencode "action=list" --data-urlencode "list=images" --data-urlencode "from=index" \
  --data-urlencode "page=1" --data-urlencode "auth_token=$TOKEN" -o /tmp/imgla-list.json
python -I -c "
import json, re
d = json.load(open('/tmp/imgla-list.json', encoding='utf-8'))
items = re.findall(r'<div class=\"list-item.*?</div>', d['html'], re.S)
assert len(items) >= 3, f'只抓到 {len(items)} 项'
open('fixtures/list-page.html', 'w', encoding='utf-8').write('\n'.join(items[:3]))
print('fixture written:', len(items[:3]), 'items')
"
```

预期：打印 `fixture written: 3 items`。若线上结构变化导致抓不到，停下来报告，不要手写编造 fixture。

- [ ] **Step 2: 写失败测试**

`cloudflare/wxhl-gallery/worker.test.js`（vitest，参照 `cloudflare/wxhl-market/worker.test.js` 的 import 风格）：

```js
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { characterOf, groupCharacters, parseListItems } from './worker.js';

const fixture = readFileSync(new URL('./fixtures/list-page.html', import.meta.url), 'utf-8');
```

测试用例：
- `parseListItems(fixture)` 返回 3 项；每项 `id` 非空，`thumb` 与 `full` 以 `https://imgur.la/images/` 开头，`viewer === 'https://imgur.la/image/' + id`（`full` 来自 data-object 的 `image.url`，`thumb` 来自 `thumb.url`）。
- `characterOf('雪莉-战斗') === '雪莉'`；`characterOf('雪莉－日常') === '雪莉'`（全角）；`characterOf('白夜') === '白夜'`；`characterOf('') === '未命名'`；`characterOf('-foo') === '未命名'`。
- `groupCharacters`：输入 `[雪莉-战斗, 白夜, 雪莉-日常]`（按此序）→ 两个角色，雪莉在前（首图最新者优先），雪莉 2 张图保持输入序。
- 空 html `''` → `[]`。
- html 含 `list-item` 但所有 `data-object` 均损坏（手写一段 `<div class="list-item" data-object='{{{'></div>`）→ **throw**（响亮失败，防止图床改版被误判成空相册）。
- 单条损坏其余完好 → 跳过坏条，返回好条。

- [ ] **Step 3: 运行测试确认失败**

Run: `npx vitest run cloudflare/wxhl-gallery/worker.test.js`
Expected: FAIL（`worker.js` 不存在 / 导出未定义）

- [ ] **Step 4: 实现解析函数**

`cloudflare/wxhl-gallery/worker.js`，文件头注释一行说明（「无限回廊 · 角色图鉴 Worker：抓 imgur.la 相册出分组图链，部署=后台粘贴，见 README.md」），然后实现三个具名导出：

- `parseListItems(html)`：正则 `/<div class="list-item\b[^>]*>/g` 取每个列表项的开标签，从中匹配 `data-object='([^']*)'` → `decodeURIComponent` → `JSON.parse`；字段映射：`id = obj.id_encoded`，`title = obj.title ?? obj.name ?? ''`，`thumb = obj.thumb?.url ?? obj.medium?.url ?? obj.image?.url`，`full = obj.image?.url ?? obj.medium?.url ?? obj.thumb?.url`，`viewer = 'https://imgur.la/image/' + id`；缺 `id` 或 `full` 的条目跳过。计数：列表项数 > 0 且解析成功数为 0 → `throw new Error('列表项全部解析失败（图床结构可能已变更）')`。
- `characterOf(title)`：`title.split(/[-－]/, 2)[0].trim() || '未命名'`（注意 `'-foo'` split 后前段为空 → 未命名）。
- `groupCharacters(images)`：按 `characterOf` 分组，角色顺序 = 各组首图出现的先后（列表是 date_desc，首图最新者排前），组内保持原序。返回 `{ name, images }[]`。

- [ ] **Step 5: 运行测试确认通过**

Run: `npx vitest run cloudflare/wxhl-gallery/worker.test.js`
Expected: PASS（全绿）

- [ ] **Step 6: Commit**

```bash
git add cloudflare/wxhl-gallery/
git commit -m "feat(wxhl-gallery): Worker 解析层——data-object 解析 + 标题分组（真实 fixture 测试）"
```

---

### Task 2: Worker HTTP 层——抓取编排 + 路由 + CORS + 缓存

**Files:**
- Modify: `cloudflare/wxhl-gallery/worker.js`
- Test: `cloudflare/wxhl-gallery/worker.test.js`

**Interfaces:**
- Consumes: Task 1 的 `parseListItems` / `groupCharacters` / `ALBUM_URL` / `ALBUM_ID`。
- Produces:
  - `scrapeAlbum(fetchImpl?: typeof fetch): Promise<RawImage[]>`（可注入 fetch，测试不碰网络）
  - `buildManifest(images: RawImage[]): { updated: string, characters: Character[] }`（`updated = new Date().toISOString()`）
  - `export default { fetch(request, env, ctx) }`（Cloudflare 入口）
  - 常量 `PAGE_CAP = 20`、`CACHE_TTL = 600`

- [ ] **Step 1: 写失败测试（scrapeAlbum 编排）**

在 worker.test.js 追加，`vi.stubGlobal('fetch', mock)` + `afterEach(() => vi.unstubAllGlobals())`：

- mock 规则：`GET 相册页` → 200，body 含 `PF.obj.config.auth_token = "aaaa…(40位hex)"`，header `set-cookie: CHV=abc`；`POST /json` 第一次（body 无 `seek`）→ `{status_code:200, html:'<3项fixture>', seekEnd:'CURSOR2'}`，第二次（body 含 `seek=CURSOR2`）→ `{status_code:200, html:'<2项fixture>', seekEnd:''}`。
  - 断言：返回 5 项；第二次请求的 body 含 `seek=CURSOR2` 且带 `Cookie` 头；断言「两页图片合并」。
- 相册页 html 无 auth_token → `scrapeAlbum` rejects，message 含「auth_token」。
- `/json` 返回 `status_code: 500` → rejects。
- mock 每次 `/json` 都回非空 seekEnd + 一项 → 最多请求 **20 页**后正常返回 20 项（验证 PAGE_CAP 防死循环）。

- [ ] **Step 2: 写失败测试（HTTP 入口）**

- `worker.fetch(new Request('https://t.local/gallery'), {}, {})`（stub fetch 走上面成功路径）→ 200，`Content-Type: application/json`，`Access-Control-Allow-Origin: *`，`Cache-Control: public, max-age=600`；body `characters` 按标题分组、`updated` 是 ISO 串。
- stub 相册页 fetch 直接 reject → 502，`Access-Control-Allow-Origin: *` 仍在，body 是错误文本。
- `GET /` → 404。
- 全局无 `caches`（Node 默认没有）时请求照常成功（守卫验证）。

- [ ] **Step 3: 运行测试确认失败**

Run: `npx vitest run cloudflare/wxhl-gallery/worker.test.js`
Expected: FAIL（scrapeAlbum / default export 未定义）

- [ ] **Step 4: 实现 scrapeAlbum 与 fetch 入口**

`worker.js` 追加：

- `scrapeAlbum(fetchImpl = fetch)`：
  1. `GET ALBUM_URL`；从响应 `headers.getSetCookie?.() ?? [headers.get('set-cookie')]` 拼 `Cookie` 头；body 正则 `/auth_token = "([a-f0-9]{40})"/`，取不到 → `throw new Error('相册页未找到 auth_token（图床结构可能已变更）')`。
  2. 循环 `page = 1..PAGE_CAP`：`POST https://imgur.la/json`，`Content-Type: application/x-www-form-urlencoded` + Cookie，字段见 Global Constraints 的翻页约定（page≥2 时带 `seek=<上页 seekEnd>`）；`status_code !== 200` → `throw new Error('图床列表接口返回 ' + status_code)`；`parseListItems(html)` 累积；`seekEnd` 为空字符串 → break。
  3. 返回全部 RawImage。
- `buildManifest(images)` → `{ updated: new Date().toISOString(), characters: groupCharacters(images) }`。
- `export default { async fetch(request, env, ctx) }`：
  - URL 路径非 `/gallery` → 404（带 CORS 头，下同）；`OPTIONS` → 204 预检（`Access-Control-Allow-Origin: *`、`Access-Control-Allow-Methods: GET`）。
  - `const cache = typeof caches !== 'undefined' ? caches.default : null`；有 cache 先 `cache.match(request)`，命中直接返回。
  - `scrapeAlbum()` → `buildManifest` → `Response(JSON.stringify(...), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=600' } })`；有 cache 则 `ctx?.waitUntil?.(cache.put(request, res.clone()))`（ctx 缺失就直接 await put）。
  - 任何 throw → `new Response(String(e?.message ?? e), { status: 502, headers: { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'text/plain; charset=utf-8' } })`。

- [ ] **Step 5: 运行测试确认通过**

Run: `npx vitest run cloudflare/wxhl-gallery/worker.test.js`
Expected: PASS（Task 1 + Task 2 全部用例）

- [ ] **Step 6: Commit**

```bash
git add cloudflare/wxhl-gallery/
git commit -m "feat(wxhl-gallery): Worker HTTP 层——相册抓取编排 + /gallery 接口 + CORS + 600s 缓存"
```

---

### Task 3: Worker 交付物（README + smoke 脚本）

**Files:**
- Create: `cloudflare/wxhl-gallery/README.md`
- Create: `cloudflare/wxhl-gallery/smoke.mjs`

**Interfaces:**
- Consumes: Task 2 的 `/gallery` 接口契约（响应形状 `{ updated, characters: [{ name, images: [{ id, title, thumb, full, viewer }] }] }`）。
- Produces: 无（文档与运维脚本）。

- [ ] **Step 1: 写 README.md**

参照 `cloudflare/wxhl-market/README.md` 的结构，内容：项目一句话；链路图 `小手机 → gallery.657868.xyz → imgur.la 相册 6ZMlV`；**标题分组约定**（`-`/`－` 前为角色名，空标题归未命名）；接口表（`GET /gallery` 响应形状、缓存 600s、CORS）；部署步骤（Cloudflare 后台建 Worker → 粘贴 `worker.js` → 加路由 `gallery.657868.xyz` → 跑 `node smoke.mjs`）；故障排查（502 = 图床结构或网络问题，看响应文本）。

- [ ] **Step 2: 写 smoke.mjs**

参照 `cloudflare/wxhl-market/smoke.mjs` 风格的 node 脚本：GET `https://gallery.657868.xyz/gallery`，断言 200、`Access-Control-Allow-Origin: *`、body 是 `{ updated, characters }` 形状；打印 `✓ 角色数 N / 图片数 M`（N=0 时提示相册为空、属正常）。失败打印响应体并以 exit 1 退出。

- [ ] **Step 3: 语法自检**

Run: `node --check cloudflare/wxhl-gallery/smoke.mjs`
Expected: 无输出（语法通过）

- [ ] **Step 4: Commit**

```bash
git add cloudflare/wxhl-gallery/README.md cloudflare/wxhl-gallery/smoke.mjs
git commit -m "docs(wxhl-gallery): 部署 README + 线上冒烟脚本"
```

---

### Task 4: 小手机前端（api.ts + GalleryView.vue + App.vue 接线）

**Files:**
- Create: `src/wxhl-003/gallery/api.ts`
- Create: `src/wxhl-003/gallery/GalleryView.vue`
- Modify: `src/wxhl-003/App.vue`（模板 ~L171-205 桌面第二页、~L2446 rank 视图块后、~L2584 currentView 联合类型、~L2702 appSubs、~L2813 openRank 附近、图标 CSS 区）

**Interfaces:**
- Consumes: Task 2 的 `/gallery` 响应形状。
- Produces: `fetchGallery(): Promise<GalleryManifest>`；`GalleryView` 组件（emit `close`）；App.vue 新增 `currentView === 'gallery'` 视图与 `openGallery()`。

- [ ] **Step 1: api.ts**

照 `src/wxhl-003/rank/api.ts` 模式：

```ts
export const GALLERY_API = 'https://gallery.657868.xyz';
export interface GalleryImage { id: string; title: string; thumb: string; full: string; viewer: string; }
export interface GalleryCharacter { name: string; images: GalleryImage[]; }
export interface GalleryManifest { updated: string; characters: GalleryCharacter[]; }
export function fetchGallery(): Promise<GalleryManifest>
```

非 2xx 时 `throw new Error((await res.text()) || \`HTTP ${res.status}\`)`（Worker 502 的响应体就是原因）。

- [ ] **Step 2: GalleryView.vue**

`src/wxhl-003/gallery/GalleryView.vue`，骨架照 `src/wxhl-003/rank/RankView.vue`（header 栏：返回按钮 emit('close')、标题「角色图鉴」、刷新按钮带 spinning 动画）：

- 状态机：`loading` / `error`（显示错误文本 + 重试按钮）/ `manifest.characters.length === 0`（「暂无立绘，去图床传图后点刷新」）/ 角色网格。
- 角色网格：每角色卡片 = 封面（`images[0].thumb`，`loading="lazy"`）+ 角色名 + `N 张`角标；点击进详情。
- 详情页：当前大图（`full`）、`‹`/`›` 切换按钮、`touchstart`/`touchend` 横滑 >40px 切换、底部 `标题 · 2/5` 说明、顶部返回网格按钮。
- 所有 `<img>` 挂 `@error` 换内联占位（SVG data URI 或纯色块 + 「加载失败」字样）。
- `onMounted` 自动加载；scoped 样式跟随现有 app 暗色风格。

- [ ] **Step 3: App.vue 接线**

- import `GalleryView from './gallery/GalleryView.vue'`（紧跟 RankView import 后）。
- `currentView` 联合类型加 `'gallery'`。
- rank 视图块后加：`<!-- ============ GALLERY（角色图鉴） ============ --><div v-if="currentView === 'gallery'" class="app-page"><GalleryView @close="goDesktop" /></div>`。
- 桌面第二页网格：在「回廊交易所」与「终端设置」之间插入「角色图鉴」图标（SVG 用「相框/人像」意象，class `gallery-icon`），`@click="openGallery"`，`<span class="app-sub">{{ appSubs.gallery }}</span>`。
- `appSubs` 加 `gallery: '回廊群像'`。
- `function openGallery() { currentView.value = 'gallery'; }`（放 openRank 旁）。
- CSS 加 `.gallery-icon`，照 `.rank-icon` 的渐变写法换一个色相。

- [ ] **Step 4: 构建 + 全量测试**

Run: `npm run build`
Expected: webpack 生产构建成功（无 TS/模板编译错误）

Run: `npx vitest run`
Expected: 全绿（不得弄挂任何存量测试）

- [ ] **Step 5: Commit**

```bash
git add src/wxhl-003/gallery/ src/wxhl-003/App.vue dist/
git commit -m "feat(wxhl-003): 小手机新增角色图鉴 app（Worker 取相册分组图链，纯立绘浏览）"
```

---

### Task 5: 部署 + 端到端验证（需用户配合，无代码）

**Files:** 无（运维步骤）

- [ ] **Step 1: 部署 Worker**

两条路任选：
- 用户手动：Cloudflare 后台建 Worker → 粘贴 `cloudflare/wxhl-gallery/worker.js` → 加路由 `gallery.657868.xyz`（同 market/cygf 两次先例）。
- 或让 Claude 用 memory 记录的 esbuild-wasm + 后台粘贴路径协助（`docs` 见 cloudflare-deploy-without-wrangler 记忆）。

- [ ] **Step 2: 线上冒烟**

Run: `node cloudflare/wxhl-gallery/smoke.mjs`
Expected: `✓` 全过；相册为空时显示「角色数 0」属正常。

- [ ] **Step 3: 真实图片校准（最终验证里程碑）**

用户往相册传 ≥2 张不同角色测试图，标题按约定（如 `雪莉-测试`、`白夜-测试`）；等缓存过期（≤10 分钟）或等部署刚完成的首次抓取后重跑 smoke.mjs，断言按角色分组成两 组。若分组/直链字段与解析预期不符（Chevereto 版本差异），回到 Task 1 修解析与 fixture。

- [ ] **Step 4: 手机端确认**

用户在小手机打开「角色图鉴」，确认角色网格与详情浏览正常、图能加载。

---

## Self-Review 记录

- **Spec 覆盖**：Worker 抓取/缓存/CORS/响亮失败（T1-T2）、交付文档与冒烟（T3）、前端三态+网格+详情（T4）、部署顺序与真图校准（T5）、标题约定（T1 测试 + T3 README）。设计文档「翻页上限 20」「updated 字段」「空相册正常态」均有测试或步骤。
- **类型一致**：`RawImage`/`GalleryImage` 字段（id/title/thumb/full/viewer）在 Worker 产出与前端消费间一致；`GalleryManifest.characters[].images` 同名。
- **比例**：计划不含组件样式细节与函数体实现（签名+测试锚定），由执行者按仓库先例补全。
