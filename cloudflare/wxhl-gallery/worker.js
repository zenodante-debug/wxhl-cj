// 无限回廊 · 角色图鉴 Worker：抓 imgur.la（Chevereto 4）相册，按标题分组成图链 JSON。
// 部署 = Cloudflare 后台直接粘贴本文件（单文件、无构建步骤），见同目录 README.md。
// 链路：小手机 → gallery.657868.xyz → imgur.la 相册。图片本体始终走 imgur.la 直链，本 Worker 只出清单。

/** 相册页 URL（albumid=6ZMlV），也是抓取会话 cookie + auth_token 的入口 */
export const ALBUM_URL =
  'https://imgur.la/album/%E6%97%A0%E9%99%90%E5%9B%9E%E5%BB%8A%E8%A7%92%E8%89%B2%E7%AB%8B%E7%BB%98.6ZMlV';
export const ALBUM_ID = '6ZMlV';

/**
 * @typedef {Object} RawImage
 * @property {string} id      Chevereto 图片 id（data-object 的 id_encoded）
 * @property {string} title   图片标题（分组依据）
 * @property {string} thumb   缩略图直链
 * @property {string} full    原图直链
 * @property {string} viewer  图床观看页
 */

/**
 * 解析 /json 列表响应里的 html：每个外层列表项（class 含 list-item 且带 data-id；
 * list-item-image 等内层 div 没有 data-id）的 data-object 属性是 URL 编码 JSON。
 * 单条损坏/缺 data-object 跳过；列表非空但全部解析失败 → throw（图床改版要响亮失败，
 * 不能误判成空相册——包括 data-object 属性整个消失、属性顺序变化等改版形态）。
 * @param {string} html
 * @returns {RawImage[]}
 */
export function parseListItems(html) {
  const items = [];
  let total = 0;
  for (const m of html.matchAll(/<div\b[^>]*>/g)) {
    const tag = m[0];
    const cls = /class="([^"]*)"/.exec(tag)?.[1] ?? '';
    if (!cls.split(/\s+/).includes('list-item')) continue;
    if (!/\bdata-id="/.test(tag)) continue; // 内层 div 无 data-id
    total++;
    try {
      const enc = /data-object='([^']*)'/.exec(tag);
      if (!enc) continue; // data-object 属性消失：计入 total 后跳过
      const obj = JSON.parse(decodeURIComponent(enc[1]));
      const id = obj.id_encoded;
      const full = obj.image?.url ?? obj.medium?.url ?? obj.thumb?.url;
      if (!id || !full) continue;
      items.push({
        id,
        title: typeof obj.title === 'string' ? obj.title : (obj.name ?? ''),
        thumb: obj.thumb?.url ?? obj.medium?.url ?? full,
        full,
        viewer: 'https://imgur.la/image/' + id,
      });
    } catch {
      // 单条损坏跳过
    }
  }
  if (total > 0 && items.length === 0) {
    throw new Error('列表项全部解析失败（图床结构可能已变更）');
  }
  return items;
}

/** 标题分组规则：第一个半角/全角连字符之前的部分为角色名；空段归「未命名」 */
export function characterOf(title) {
  const name = String(title).split(/[-－]/, 2)[0].trim();
  return name || '未命名';
}

/** 排序键：标题 `-`/`－` 后结尾的纯数字（雪莉-2 → 2）；无数字结尾 → Infinity 排最后 */
function sortKeyOf(title) {
  const m = /[-－](\d+)\s*$/.exec(String(title));
  return m ? Number(m[1]) : Infinity;
}

/**
 * 分组：角色顺序 = 各组首图出现先后（列表本身是 date_desc，首图最新者排前）。
 * 组内按 `-数字` 升序（xx-x 命名约定：雪莉-1 在最前、当封面；数值比较非字典序），
 * 无数字结尾的保持原相对顺序排在最后（Array.sort 稳定）。
 * @param {RawImage[]} images
 * @returns {{ name: string, images: RawImage[] }[]}
 */
export function groupCharacters(images) {
  const order = [];
  const byName = new Map();
  for (const img of images) {
    const name = characterOf(img.title);
    if (!byName.has(name)) {
      byName.set(name, []);
      order.push(name);
    }
    byName.get(name).push(img);
  }
  return order.map(name => ({
    name,
    images: byName.get(name).sort((a, b) => sortKeyOf(a.title) - sortKeyOf(b.title)),
  }));
}

// ================================================================
// 抓取编排 + HTTP 入口
// ================================================================

/** 翻页硬上限（Chevereto 每页 24 张，20 页 = 480 张），防 seekEnd 异常导致死循环 */
export const PAGE_CAP = 20;
/** /gallery 响应缓存秒数 */
export const CACHE_TTL = 600;

const JSON_API = 'https://imgur.la/json';

/**
 * 抓整个相册：GET 相册页建会话拿 auth_token → POST /json 按 seek 游标翻页。
 * @param {typeof fetch} [fetchImpl] 可注入，测试不碰网络
 * @returns {Promise<RawImage[]>}
 */
export async function scrapeAlbum(fetchImpl = fetch) {
  const pageRes = await fetchImpl(ALBUM_URL);
  if (!pageRes.ok) throw new Error('相册页请求失败 HTTP ' + pageRes.status);
  const setCookies = pageRes.headers.getSetCookie?.() ?? [];
  const cookieHeader = (setCookies.length ? setCookies : [pageRes.headers.get('set-cookie')])
    .filter(Boolean)
    .map(c => c.split(';')[0])
    .join('; ');
  const html = await pageRes.text();
  const m = /auth_token = "([a-f0-9]{40})"/.exec(html);
  if (!m) throw new Error('相册页未找到 auth_token（图床结构可能已变更）');
  const token = m[1];

  const all = [];
  let seek = '';
  for (let page = 1; page <= PAGE_CAP; page++) {
    const params = new URLSearchParams({
      action: 'list',
      list: 'images',
      from: 'album',
      albumid: ALBUM_ID,
      page: String(page),
      sort: 'date_desc',
      auth_token: token,
    });
    if (seek) params.set('seek', seek);
    const res = await fetchImpl(JSON_API, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        ...(cookieHeader ? { Cookie: cookieHeader } : {}),
      },
      body: params.toString(),
    });
    if (!res.ok) throw new Error('图床列表接口 HTTP ' + res.status);
    const data = await res.json();
    if (data.status_code !== 200) throw new Error('图床列表接口返回 ' + data.status_code);
    all.push(...parseListItems(data.html ?? ''));
    if (!data.seekEnd) break;
    seek = data.seekEnd;
  }
  return all;
}

/**
 * @param {RawImage[]} images
 * @returns {{ updated: string, characters: { name: string, images: RawImage[] }[] }}
 */
export function buildManifest(images) {
  return { updated: new Date().toISOString(), characters: groupCharacters(images) };
}

const CORS = { 'Access-Control-Allow-Origin': '*' };

// ================================================================
// 图片代理 /img?u=<imgur.la 图链>
// 为什么需要它：imgur.la 图片响应每次带旋转的 Set-Cookie（Chevereto 会话），
// 浏览器/WebView 因此拒绝长期缓存，表现为「每次都重新下载」。
// 代理剥掉 Set-Cookie、回 immutable 一年长缓存 + Cloudflare edge 缓存：
// URL 不变 = 永不重下；新图 = 新 URL = 自然下载。
// ================================================================

const IMG_HOST = 'imgur.la';
const IMG_CACHE_CONTROL = 'public, max-age=31536000, immutable';

function proxyImageUrl(origin, url) {
  return origin + '/img?u=' + encodeURIComponent(url);
}

/** 清单里的图链重写为本 Worker 代理 URL（viewer 保持 imgur.la 原样） */
function rewriteManifest(manifest, origin) {
  for (const c of manifest.characters) {
    for (const img of c.images) {
      img.thumb = proxyImageUrl(origin, img.thumb);
      img.full = proxyImageUrl(origin, img.full);
    }
  }
  return manifest;
}

async function handleImageProxy(request, cache, ctx) {
  const u = new URL(request.url).searchParams.get('u');
  if (!u) return new Response('缺 u 参数', { status: 400, headers: CORS });
  let target;
  try {
    target = new URL(u);
  } catch {
    return new Response('u 不是合法 URL', { status: 400, headers: CORS });
  }
  // 白名单：只代理 imgur.la 图链，防被当开放代理滥用
  if (target.protocol !== 'https:' || target.hostname !== IMG_HOST) {
    return new Response('只代理 imgur.la 图链', { status: 400, headers: CORS });
  }
  if (cache) {
    const hit = await cache.match(request);
    if (hit) return hit;
  }
  try {
    const upstream = await fetch(u);
    if (!upstream.ok) {
      return new Response('源站返回 HTTP ' + upstream.status, { status: 502, headers: CORS });
    }
    const res = new Response(upstream.body, {
      status: 200,
      headers: {
        ...CORS,
        'Content-Type': upstream.headers.get('Content-Type') ?? 'image/jpeg',
        'Cache-Control': IMG_CACHE_CONTROL,
      },
    });
    if (cache) {
      const put = cache.put(request, res.clone());
      if (ctx?.waitUntil) ctx.waitUntil(put);
      else await put;
    }
    return res;
  } catch (e) {
    return new Response(String(e?.message ?? e), { status: 502, headers: CORS });
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: { ...CORS, 'Access-Control-Allow-Methods': 'GET, OPTIONS', 'Access-Control-Allow-Headers': '*' },
      });
    }
    // Node 测试环境没有 caches 全局：守卫跳过缓存，功能照常
    const cache = typeof caches !== 'undefined' ? caches.default : null;
    if (url.pathname === '/img') {
      return handleImageProxy(request, cache, ctx);
    }
    if (url.pathname !== '/gallery') {
      return new Response('not found', { status: 404, headers: CORS });
    }
    try {
      if (cache) {
        const hit = await cache.match(request);
        if (hit) return hit;
      }
      const manifest = rewriteManifest(buildManifest(await scrapeAlbum()), url.origin);
      const res = new Response(JSON.stringify(manifest), {
        status: 200,
        headers: {
          ...CORS,
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'public, max-age=' + CACHE_TTL,
        },
      });
      if (cache) {
        const put = cache.put(request, res.clone());
        if (ctx?.waitUntil) ctx.waitUntil(put);
        else await put;
      }
      return res;
    } catch (e) {
      // 响亮失败：把抓取原因原文回给前端展示，绝不静默回空清单
      return new Response(String(e?.message ?? e), {
        status: 502,
        headers: { ...CORS, 'Content-Type': 'text/plain; charset=utf-8' },
      });
    }
  },
};
