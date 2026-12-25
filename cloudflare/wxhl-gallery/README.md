# wxhl-gallery · 角色图鉴 Worker 部署说明

无限回廊小手机「角色图鉴」app 的云端后端：读 GitHub 公开图床仓库（`zenodante-debug/wxhl-gallery`），按文件名分组排序出图链 JSON，并通过 `/img` 代理转发图片（国内直连 Cloudflare 节点、浏览器一年 immutable 缓存）。

```text
小手机（src/wxhl-003/gallery） → gallery.657868.xyz → GitHub（zenodante-debug/wxhl-gallery）
```

## 文件名分组与排序约定（传图必读）

把图片放进图床仓库的 `images/` 目录（缩略图放 `thumbs/`，同名自动配对；没放缩略图时自动用大图兜底）：

- `雪莉-1.jpg`、`雪莉-2.jpg` → 角色「雪莉」（取第一个 `-` 之前的部分，全角 `－` 同样识别）
- `白夜.jpg`（无分隔符）→ 角色「白夜」
- 分隔符开头 → 归入「未命名」组（仍显示，不丢弃）

**排序**：同一角色内，文件名（去扩展名）以 `-数字` 结尾的按数字升序（`雪莉-1`、`雪莉-2`、`雪莉-10`），数字最小的当封面；无数字结尾的排在最后。

Worker 缓存 10 分钟：推送新图后最迟 10 分钟在手机端刷新可见。

## 接口

| 方法/路径 | 说明 |
| --- | --- |
| `GET /gallery` | `{ updated, characters: [{ name, images: [{ id, title, thumb, full, viewer }] }] }`。`thumb`/`full` 是 `/img` 代理 URL，`viewer` 是 GitHub 文件页。`Cache-Control: public, max-age=600`，CORS `*`。空目录 → `characters: []`（正常态）。读取失败 → `502` + 纯文本原因（响亮失败） |
| `GET /img?u=<本仓库 raw.githubusercontent.com 图链>` | 图片代理：转发图片字节，按扩展名修好 `image/*` Content-Type，剥掉 `Set-Cookie`，回 `Cache-Control: public, max-age=31536000, immutable` + Cloudflare edge 缓存。白名单：非本仓库前缀的 `u` → 400 |
| `OPTIONS /gallery` | CORS 预检 204 |
| 其他路径 | 404 |

## 缓存不变性（为什么只下载新图、老图永不重下）

1. `sync-gallery.ps1` 会从 `git log` 提取每张大图与缩略图**各自最近一次修改的 commit SHA** 写入 `manifest.json`（回退通道也会读 `tree-commit-info`），绝不锚定仓库全局 HEAD。
2. 当你新增或替换某张图提交到 GitHub 后：
   - **未改动的老图**：单文件 SHA 不变 → `/img?u=...` URL 完全不变 → 浏览器 100% 命中 `immutable` 一年缓存，**零流量**。
   - **新增或覆盖的图**：拥有新 SHA → 新 URL → 浏览器只下载这张新图。
3. 回退通道（GitHub REST API `/contents/`）同理，改用每张图独立的 blob `sha` 拼 `?v=` 版本参数。

## 读取原理（免 403/503 多源容灾）

- **主通道（`manifest.json`）**：`scripts/sync-gallery.ps1` 同步时自动生成仓库根目录的 `manifest.json`（含每张图与缩略图各自的单文件 commit SHA）。Worker 直接通过静态 CDN（`raw.githubusercontent.com` → `cdn.jsdelivr.net` → `fastly.jsdelivr.net`）读取，彻底避开 Cloudflare 共享出口 IP 访问 `github.com` / `api.github.com` 触发 403 的问题。
- **回退通道**：若 `manifest.json` 缺失，依次回退到 `github.com/.../tree` JSON 与 `api.github.com/contents`。
- **`/img` 图片代理容灾**：优先回源 `raw.githubusercontent.com`，遇到 `503 Backend.max_conn reached` / 429 / 网络错误时自动切换 `cdn.jsdelivr.net` / `fastly.jsdelivr.net` 镜像出图，并写入 Cloudflare edge + 浏览器一年 `immutable` 缓存。
- 全部通道都失败时响亮返回 HTTP 502 + 错误说明，绝不静默返回空数组。

## 以后怎么加图 / 换图 / 删图

### 方式 A（推荐，本地一键同步压缩）

1. 把新立绘（按 `角色名-序号.png/jpg` 命名）放进本地文件夹 `D:\zhuomian\无限回廊\封面图\无限回廊封面图\`（删图就从该文件夹删）。
2. 在本仓库根目录执行：

   ```powershell
   .\scripts\sync-gallery.ps1
   ```

   脚本会自动增量压缩新图/改过的图（原分辨率 JPG Q88 进 `images/`，420px 缩略图 JPG Q80 进 `thumbs/`）、清理已删图片，并提交到本地图床仓库；按末尾提示执行 `git push` 即可（或加 `-Push` 参数直接推送）。

### 方式 B（网页零命令行）

打开 `https://github.com/zenodante-debug/wxhl-gallery/tree/main/images` → Add file → Upload files 拖入图片提交即可（不传 `thumbs/` 也能正常显示，会自动用大图）。

## 部署 Worker（无 wrangler，后台粘贴）

1. Cloudflare 后台 → Workers → 打开 `wxhl-jslh` → 编辑代码 → 把 `worker.js` **全文覆盖粘贴** → Deploy。
2. 路由保持 `gallery.657868.xyz/*`（已有 DNS `AAAA gallery 100::` Proxied）。
3. 冒烟：`node cloudflare/wxhl-gallery/smoke.mjs`。
