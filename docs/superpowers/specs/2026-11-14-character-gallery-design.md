# 角色图鉴 app 设计（wxhl-003 小手机）

日期：2026-11-14
状态：待用户批准

## 意图

用户用 AI 跑了一批《无限回廊》角色立绘，想在 wxhl-003 小手机里新增一个「角色图鉴」app 展示。
图片托管在 imgur.la（Chevereto 4 图床），相册：
`https://imgur.la/album/无限回廊角色立绘.6ZMlV`（albumid=`6ZMlV`）。

核心诉求：脚本里**不硬编码任何图链**。链路为

```
酒馆助手小手机脚本 → Cloudflare Worker → imgur.la 图床
```

以后加图/换图 = 往 imgur.la 相册传图（并改好标题），手机端自动生效，不用重新发布脚本。

## 目标 / 非目标 / 反目标

- 目标
  - 小手机新增「角色图鉴」app：角色列表 → 点入看该角色全部立绘。
  - Worker 自动抓相册生成图片清单（已实测 Chevereto 内部 JSON 接口可行，见下）。
  - 纯立绘，按角色分组；不做文字档案/简介。
- 非目标
  - 不做上传功能、不做后台管理页、不做 KV 手动清单。
  - 不缓存/转发图片本体，图片始终由 imgur.la 直链加载（Worker 只返回清单 JSON）。
- 反目标
  - 图床抓取失败时**禁止静默显示空图鉴**——必须显示明确错误（响亮失败）。
  - 相册为空属于正常态，显示「暂无立绘」。

## 关键约定：标题分组

Chevereto 每张图片有「标题」（默认是上传时的文件名，可在图床编辑）。
分组规则：**标题取第一个 `-`（连字符）之前的部分作为角色名**，如：

- `雪莉-战斗` → 角色「雪莉」
- `雪莉-日常` → 角色「雪莉」
- `雪莉` → 角色「雪莉」

上传后需在图床把图片标题改成约定格式。无标题或解析失败归入「未命名」组（仍显示，不丢弃）。

## Cloudflare Worker（新建）

- 目录：`cloudflare/wxhl-gallery/worker.ts`（单文件，参照 `cloudflare/wxhl-cygf/worker.ts` 的写法）。
- 域名：新建子域 `gallery.657868.xyz`（与 market/cygf 平级）。
- 接口：`GET /gallery` →

```json
{
  "updated": "2026-11-14T03:50:00Z",
  "characters": [
    {
      "name": "雪莉",
      "images": [{ "thumb": "https://...md.jpg", "full": "https://....jpg", "viewer": "https://imgur.la/image/xxx" }]
    }
  ]
}
```

- 抓取流程（已实测 2026-11-14）：
  1. `GET 相册页`，从响应 Set-Cookie 建立会话，并从 HTML 中正则提取 `PF.obj.config.auth_token`（40 位 hex）。
  2. `POST /json`（带 cookie），表单：`action=list&list=images&from=album&albumid=6ZMlV&page=N&sort=date_desc&auth_token=<token>`。
  3. 响应 `{status_code:200, html:"<列表项HTML>", seekEnd:""}`；html 为空且 seekEnd 为空 = 相册空或翻页结束。
  4. 从列表项 HTML 解析每张图：viewer 链接、缩略图直链、标题。原图直链由 Chevereto 命名规则推导（去 `.md`/`.th` 后缀），推导失败回退用缩略图当 full。
  5. 翻页上限 20 页（480 张）防死循环。
- 缓存：Cache API 缓存 `/gallery` 响应 10 分钟，`stale-while-revalidate`；auth_token 不缓存（每次抓取流程内重新拿）。
- CORS：`Access-Control-Allow-Origin: *`（酒馆助手 iframe 跨域调用）。
- 失败处理：任一抓取步骤失败 → `502` + 纯文本错误原因；相册为空 → `200` + `characters: []`。
- 部署：无 wrangler，走 memory 记录的 esbuild-wasm + 后台粘贴路径。

## 小手机端（src/wxhl-003/gallery/）

- `GalleryView.vue`：
  - 角色网格页：每角色一张卡片（封面=该角色最新一张缩略图，角色名+张数）。
  - 角色详情页：大图浏览，左右切换（按钮+触摸滑动），顶部返回按钮。
  - 加载中 / 错误 / 空相册三态齐全；错误态显示 Worker 返回的错误文本。
  - 风格跟随现有 app（暗色、app 头部栏 + `@close` 回桌面）。
- `api.ts`：照抄 rank/api.ts 模式，`GALLERY_API = 'https://gallery.657868.xyz'`，非 2xx throw Error(响应文本)。
- `App.vue` 接入：桌面第二页网格加「角色图鉴」图标；`currentView` 联合类型加 `'gallery'`；`openGallery()`；`appSubs.gallery`。
- 测试：`__tests__/gallery.test.ts` —— 重点测 Worker 端的 HTML 解析与分组逻辑（用固定 fixture：含 `-` 标题、无分隔符标题、空相册、翻页结束）。Worker 解析函数抽成可单测的纯函数。

## 其他我的拍板（用户可纠正）

- 独立 Worker 而非塞进 market Worker：图鉴与市场无关，独立部署互不影响。
- 封面取「该角色最新一张」：简单且新图自动变封面。
- 子域名 `gallery.657868.xyz`：与现有命名一致。

## 评审结论（2026-11-14 builder check，两条均拍板）

- **解析器校准不阻塞**：Chevereto 列表 HTML 的结构是宿主的属性而非特定相册的属性。开发期抓 imgur.la 上任意公开非空相册作为 fixture 写单测；用户传真实立绘后做一次最终验证（计划中的显式里程碑）。`__tests__/gallery.test.ts` 的 fixture 用真实抓取的 HTML，不手写猜测。
- **域名路由**：部署时由用户在 Cloudflare 后台加 `gallery.657868.xyz` 路由（与 market/cygf 两次操作相同）。施工顺序硬约束：先部署 Worker + 加路由并冒烟，再发布引用该域名的前端。

## 已知风险 / 待验证

- **相册目前是空的**：解析先用同站公开相册校准（见上）；用户正式使用前需传至少 2 张不同角色、标题按约定的测试图做最终验证。
- imgur.la 是第三方 Chevereto 站，页面结构若改版，Worker 抓取会坏（届时需修解析）——这是「自动抓相册」方案的固有代价，用户已知情选择。
- auth_token 疑似随会话轮换；Worker 每次抓取都先拿新 token，不持久化。
