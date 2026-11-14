# wxhl-gallery · 角色图鉴 Worker 部署说明

无限回廊小手机「角色图鉴」app 的云端后端：抓 imgur.la（Chevereto 4）相册，按图片标题分组成图链 JSON。

```
小手机（src/wxhl-003/gallery） → gallery.657868.xyz → imgur.la 相册（albumid=6ZMlV）
```

图片本体始终由 imgur.la 直链加载，本 Worker 只返回清单 JSON，不转发、不存储图片。

## 标题分组约定（传图必读）

往相册传图后，在图床把图片**标题**改成约定格式：

- `雪莉-战斗`、`雪莉-日常` → 角色「雪莉」（取第一个 `-` 之前的部分，全角 `－` 同样识别）
- `白夜`（无分隔符）→ 角色「白夜」
- 空标题或分隔符开头 → 归入「未命名」组（仍显示，不丢弃）

**排序**：同一角色内，标题以 `-数字` 结尾的按数字升序（`雪莉-1`、`雪莉-2`、`雪莉-10`），数字最小的当封面；无数字结尾的排在最后。

Worker 缓存 10 分钟：传图后最迟 10 分钟在手机端刷新可见。

## 接口

| 方法/路径 | 说明 |
|---|---|
| `GET /gallery` | `{ updated, characters: [{ name, images: [{ id, title, thumb, full, viewer }] }] }`。`Cache-Control: public, max-age=600`，CORS `*`。相册为空 → `characters: []`（正常态）。抓取失败 → `502` + 纯文本原因（响亮失败） |
| `OPTIONS /gallery` | CORS 预检 204 |
| 其他路径 | 404 |

## 抓取原理（imgur.la / Chevereto 4）

1. `GET 相册页`：从 `Set-Cookie` 建会话，从 HTML 提取 `PF.obj.config.auth_token`（40 位 hex，每次抓取重拿，不持久化）。
2. `POST /json` 翻页：`action=list&list=images&from=album&albumid=6ZMlV&page=N&sort=date_desc&auth_token=<token>`，第 N≥2 页加 `seek=<上页 seekEnd>`；`seekEnd` 为空字符串即结束。硬上限 20 页（480 张）防死循环。
3. 每个列表项的 `data-object` 属性是 URL 编码 JSON：`id_encoded` / `title` / `thumb.url` / `image.url`（原图）。

## 部署（无 wrangler，后台粘贴）

1. Cloudflare 后台 → Workers → 新建 Worker → 把 `worker.js` **全文粘贴**进代码编辑器 → Deploy。
2. Worker 设置 → Triggers → 加路由 `gallery.657868.xyz`（会自动建 DNS，与 market/cygf 两次先例相同）。
3. 冒烟：`node smoke.mjs`（打线上 `https://gallery.657868.xyz/gallery`）。

## 故障排查

- 手机端显示 502 错误文本：照文本排查——
  - `相册页未找到 auth_token` / `列表项全部解析失败`：imgur.la 页面结构变了（Chevereto 改版），需重抓 fixture（`fixtures/list-page.html`）并修 `worker.js` 的解析。
  - `图床列表接口返回 xxx`：图床单方面拒绝（频控/维护），稍后再试。
- `fixtures/list-page.html` 是线上真实列表项 HTML（2026-11-14 抓自 imgur.la 首页公开列表），测试依赖它；结构变化时按 `worker.test.js` 头部说明重抓。
