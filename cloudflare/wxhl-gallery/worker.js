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
 * 解析 /json 列表响应里的 html：每个列表项的 data-object 属性是 URL 编码 JSON。
 * 单条损坏跳过；列表非空但全部解析失败 → throw（图床改版要响亮失败，不能误判成空相册）。
 * @param {string} html
 * @returns {RawImage[]}
 */
export function parseListItems(html) {
  const items = [];
  let total = 0;
  for (const m of html.matchAll(/<div class="list-item\b[^>]*>/g)) {
    const tag = m[0];
    if (!tag.includes('data-object=')) continue; // list-item-image 等内层 div
    total++;
    try {
      const enc = /data-object='([^']*)'/.exec(tag)[1];
      const obj = JSON.parse(decodeURIComponent(enc));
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

/**
 * 分组：角色顺序 = 各组首图出现先后（列表本身是 date_desc，首图最新者排前）；组内保持原序。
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
  return order.map(name => ({ name, images: byName.get(name) }));
}
