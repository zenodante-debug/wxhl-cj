// 无限回廊 · 角色图鉴 Worker：读 GitHub 图床仓库（images/ + thumbs/），按文件名分组排序出图链 JSON。
// 部署 = Cloudflare 后台直接粘贴本文件（单文件、无构建步骤），见同目录 README.md。
// 链路：小手机 → gallery.657868.xyz → GitHub 仓库（zenodante-debug/wxhl-gallery）。
// 图片通过 /img 代理转发（国内直连走 Cloudflare 节点，不依赖 raw.githubusercontent.com 直连）并带 immutable 一年缓存。

export const GITHUB_OWNER = 'zenodante-debug';
export const GITHUB_REPO = 'wxhl-gallery';
export const GITHUB_BRANCH = 'main';
export const IMAGES_DIR = 'images';
export const THUMBS_DIR = 'thumbs';

/** /gallery 清单响应缓存秒数（10 分钟） */
export const CACHE_TTL = 600;

const IMAGE_EXT_RE = /\.(png|jpe?g|webp|gif)$/i;

/**
 * @typedef {Object} RawImage
 * @property {string} id      文件名（如 "伊芙琳-1.jpg"）
 * @property {string} title   去扩展名的标题（分组与排序依据，如 "伊芙琳-1"）
 * @property {string} thumb   缩略图直链（无缩略图时回退为 full）
 * @property {string} full    大图直链（锚定单文件版本：新增别的文件时不重下老图，原地覆盖某张图时只重下那张）
 * @property {string} viewer  GitHub 查看页
 */

function stripExt(filename) {
  return String(filename).replace(/\.[^.]+$/, '');
}

function rawFileUrl(ref, dir, filename, versionTag = '') {
  const base = `https://raw.githubusercontent.com/${GITHUB_OWNER}/${GITHUB_REPO}/${encodeURIComponent(ref)}/${dir}/${encodeURIComponent(filename)}`;
  return versionTag ? `${base}?v=${encodeURIComponent(versionTag)}` : base;
}

function viewerFileUrl(dir, filename) {
  return `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/blob/${encodeURIComponent(GITHUB_BRANCH)}/${dir}/${encodeURIComponent(filename)}`;
}

/**
 * 把 GitHub 目录条目转成 RawImage 列表，并按同名 stem 匹配 thumbs/ 缩略图。
 * 重要：图片 URL 不能锚定仓库全局 HEAD SHA（否则每次新增 1 张图都会让全部老图 URL 变化、浏览器全部重下）。
 * 应按「单文件最后提交 oid 或 blob sha」打版本：老图未改动时 URL 永久不变，浏览器 100% 命中 immutable 缓存；
 * 且 full 与 thumb 各自锚定自己的版本，避免先传大图后补缩略图时出现 404。
 *
 * @param {Array<{ name?: string, type?: string, contentType?: string, sha?: string }>} imageItems
 * @param {Set<string> | Map<string, string>} thumbNames 文件名集合，或 filename -> blob sha 映射
 * @param {Record<string, string>} [imageVersions] images/ 单文件最后修改 commit oid（可选）
 * @param {Record<string, string>} [thumbVersions] thumbs/ 单文件最后修改 commit oid（可选）
 * @returns {RawImage[]}
 */
export function parseGitHubFiles(imageItems, thumbNames, imageVersions = {}, thumbVersions = {}) {
  if (!Array.isArray(imageItems)) return [];
  const thumbShaMap = thumbNames instanceof Map ? thumbNames : null;
  const thumbList = thumbShaMap ? [...thumbShaMap.keys()] : [...(thumbNames ?? [])];
  const thumbSet = new Set(thumbList);
  // 建立 stem -> thumbFilename 映射，支持原图 .png 对应缩略图 .jpg
  const thumbByStem = new Map();
  for (const name of thumbList) {
    if (!IMAGE_EXT_RE.test(name)) continue;
    thumbByStem.set(stripExt(name), name);
  }

  const items = [];
  for (const entry of imageItems) {
    const kind = entry?.contentType ?? entry?.type;
    if (kind && kind !== 'file') continue;
    const name = entry?.name;
    if (typeof name !== 'string' || !IMAGE_EXT_RE.test(name)) continue;
    const title = stripExt(name);
    // 单文件 commit oid 可直接作 raw 路径 ref；blob sha 则作为 ?v= 参数（GitHub raw 路径只认 commit/branch，不认 blob sha）
    const imgOid = imageVersions?.[name];
    const imgRef = imgOid || GITHUB_BRANCH;
    const imgV = !imgOid && entry?.sha ? entry.sha.slice(0, 12) : '';

    const full = rawFileUrl(imgRef, IMAGES_DIR, name, imgV);
    const matchedThumb = thumbSet.has(name) ? name : thumbByStem.get(title);
    let thumb = full;
    if (matchedThumb) {
      const thumbOid = thumbVersions?.[matchedThumb];
      const thumbRef = thumbOid || GITHUB_BRANCH;
      const thumbBlobSha = thumbShaMap?.get(matchedThumb);
      const thumbV = !thumbOid && thumbBlobSha ? thumbBlobSha.slice(0, 12) : '';
      thumb = rawFileUrl(thumbRef, THUMBS_DIR, matchedThumb, thumbV);
    }
    items.push({
      id: name,
      title,
      thumb,
      full,
      viewer: viewerFileUrl(IMAGES_DIR, name),
    });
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
 * 分组：角色顺序按首次出现先后；组内按 `-数字` 升序（数值比较非字典序，序号最小当封面），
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
// GitHub 仓库读取（主通道：github.com tree JSON；回退：api.github.com）
// ================================================================

const GH_HEADERS = {
  Accept: 'application/json',
  'User-Agent': 'wxhl-gallery-worker/2.0',
};

function extractCommitOids(infoData) {
  const out = {};
  const entries = infoData?.entries ?? infoData;
  if (entries && typeof entries === 'object') {
    for (const [fname, meta] of Object.entries(entries)) {
      if (typeof meta?.oid === 'string' && /^[a-f0-9]{40}$/i.test(meta.oid)) {
        out[fname] = meta.oid;
      }
    }
  }
  return out;
}

/** 读 github.com/owner/repo/tree/branch/dir（不计入 api.github.com 60/h 限流） */
async function fetchViaTreeJson(fetchImpl) {
  const branch = encodeURIComponent(GITHUB_BRANCH);
  const treeBase = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/tree/${branch}`;
  const infoBase = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/tree-commit-info/${branch}`;

  const [imgRes, thumbRes, imgInfoRes, thumbInfoRes] = await Promise.all([
    fetchImpl(`${treeBase}/${IMAGES_DIR}`, { headers: GH_HEADERS }),
    fetchImpl(`${treeBase}/${THUMBS_DIR}`, { headers: GH_HEADERS }).catch(() => null),
    fetchImpl(`${infoBase}/${IMAGES_DIR}`, { headers: GH_HEADERS }).catch(() => null),
    fetchImpl(`${infoBase}/${THUMBS_DIR}`, { headers: GH_HEADERS }).catch(() => null),
  ]);
  if (!imgRes.ok) throw new Error(`GitHub tree(${IMAGES_DIR}) HTTP ${imgRes.status}`);
  const imgData = await imgRes.json();
  const items = imgData?.payload?.codeViewTreeRoute?.tree?.items;
  if (!Array.isArray(items)) {
    throw new Error('GitHub tree JSON 结构异常（页面结构可能已变更）');
  }

  const thumbNames = new Set();
  if (thumbRes?.ok) {
    const thumbData = await thumbRes.json().catch(() => null);
    const thumbItems = thumbData?.payload?.codeViewTreeRoute?.tree?.items;
    if (Array.isArray(thumbItems)) {
      for (const it of thumbItems) {
        if ((it?.contentType ?? 'file') === 'file' && typeof it?.name === 'string') {
          thumbNames.add(it.name);
        }
      }
    }
  }

  // 可选：分别取 images/ 与 thumbs/ 的单文件最后提交 oid（新增别的文件时老图 oid 不变，缓存 100% 命中）
  const imageVersions = imgInfoRes?.ok ? extractCommitOids(await imgInfoRes.json().catch(() => null)) : {};
  const thumbVersions = thumbInfoRes?.ok ? extractCommitOids(await thumbInfoRes.json().catch(() => null)) : {};
  return parseGitHubFiles(items, thumbNames, imageVersions, thumbVersions);
}

/** 回退通道：GitHub REST API /contents/<dir>（每项自带独立内容 blob sha） */
async function fetchViaRestApi(fetchImpl) {
  const base = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents`;
  const qs = `?ref=${encodeURIComponent(GITHUB_BRANCH)}`;
  const [imgRes, thumbRes] = await Promise.all([
    fetchImpl(`${base}/${IMAGES_DIR}${qs}`, { headers: GH_HEADERS }),
    fetchImpl(`${base}/${THUMBS_DIR}${qs}`, { headers: GH_HEADERS }).catch(() => null),
  ]);
  if (!imgRes.ok) throw new Error(`GitHub API(${IMAGES_DIR}) HTTP ${imgRes.status}`);
  const items = await imgRes.json();
  if (!Array.isArray(items)) throw new Error('GitHub API 返回非数组');

  const thumbMap = new Map();
  if (thumbRes?.ok) {
    const thumbItems = await thumbRes.json().catch(() => null);
    if (Array.isArray(thumbItems)) {
      for (const it of thumbItems) {
        if (it?.type === 'file' && typeof it?.name === 'string') {
          thumbMap.set(it.name, typeof it.sha === 'string' ? it.sha : '');
        }
      }
    }
  }
  return parseGitHubFiles(items, thumbMap);
}

/**
 * 读取 GitHub 图床仓库的全部立绘。主通道失败时自动切 GitHub REST API 回退；均失败则响亮抛出。
 * @param {typeof fetch} [fetchImpl] 可注入，测试不碰网络
 * @returns {Promise<RawImage[]>}
 */
export async function scrapeAlbum(fetchImpl = fetch) {
  try {
    return await fetchViaTreeJson(fetchImpl);
  } catch (primaryErr) {
    try {
      return await fetchViaRestApi(fetchImpl);
    } catch (fallbackErr) {
      throw new Error(
        `图床仓库读取失败：${primaryErr?.message ?? primaryErr}；回退也失败：${fallbackErr?.message ?? fallbackErr}`,
      );
    }
  }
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
// 图片代理 /img?u=<raw.githubusercontent.com 本仓库图链>
// 1. 国内直连 Cloudflare 节点，免代理即可稳定出图
// 2. 强制按扩展名修好 image/* Content-Type，剥掉 Set-Cookie，回 immutable 一年长缓存 + CF edge 缓存
//    → 老图 URL 不变 = 浏览器永不重下；新增图或覆盖图 = 新 URL = 自动只下新图
// 3. 白名单限定本仓库前缀，防被当开放代理滥用
// ================================================================

const ALLOWED_IMG_HOST = 'raw.githubusercontent.com';
const ALLOWED_PATH_PREFIX = `/${GITHUB_OWNER}/${GITHUB_REPO}/`;
const IMG_CACHE_CONTROL = 'public, max-age=31536000, immutable';

function mimeFromUrl(pathname) {
  const lower = pathname.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.gif')) return 'image/gif';
  return 'image/jpeg';
}

function proxyImageUrl(origin, url) {
  return origin + '/img?u=' + encodeURIComponent(url);
}

/** 清单里的图链重写为本 Worker 代理 URL（viewer 保持 GitHub 原样） */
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
  // 白名单：只代理本仓库 raw.githubusercontent.com 图链，防被当开放代理滥用
  if (
    target.protocol !== 'https:' ||
    target.hostname !== ALLOWED_IMG_HOST ||
    !target.pathname.startsWith(ALLOWED_PATH_PREFIX)
  ) {
    return new Response('只代理本图床仓库的图链', { status: 400, headers: CORS });
  }
  if (cache) {
    const hit = await cache.match(request);
    if (hit) return hit;
  }
  try {
    const upstream = await fetch(u, { headers: { 'User-Agent': GH_HEADERS['User-Agent'] } });
    if (!upstream.ok) {
      return new Response('源站返回 HTTP ' + upstream.status, { status: 502, headers: CORS });
    }
    const rawCt = upstream.headers.get('Content-Type') ?? '';
    const contentType = rawCt.startsWith('image/') ? rawCt : mimeFromUrl(target.pathname);
    const res = new Response(upstream.body, {
      status: 200,
      headers: {
        ...CORS,
        'Content-Type': contentType,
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
