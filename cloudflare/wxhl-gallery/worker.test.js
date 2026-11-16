// cloudflare/wxhl-gallery/worker.test.js
// 角色图鉴 Worker：解析层（Task 1）+ HTTP 层（Task 2）
// fixture 是 imgur.la（Chevereto 4）线上真实抓取的列表项 HTML，结构变化时应重抓（见 README）。
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import worker, { characterOf, groupCharacters, parseListItems, scrapeAlbum } from './worker.js';

const fixture = readFileSync(new URL('./fixtures/list-page.html', import.meta.url), 'utf-8');

describe('parseListItems', () => {
  it('解析真实 fixture：3 项，字段齐全', () => {
    const items = parseListItems(fixture);
    expect(items).toHaveLength(3);
    for (const it of items) {
      expect(it.id).toBeTruthy();
      expect(it.thumb).toMatch(/^https:\/\/imgur\.la\/images\//);
      expect(it.full).toMatch(/^https:\/\/imgur\.la\/images\//);
      expect(it.viewer).toBe('https://imgur.la/image/' + it.id);
      expect(typeof it.title).toBe('string');
    }
  });

  it('空 html 返回空数组（空相册/翻页结束属正常态）', () => {
    expect(parseListItems('')).toEqual([]);
    expect(parseListItems('<div class="pad"></div>')).toEqual([]);
  });

  it('列表非空但全部 data-object 损坏 → throw（图床改版要响亮失败，不能当空相册）', () => {
    const broken = '<div class="list-item fixed-size" data-id="brk1" data-object=\'{{{\'></div>';
    expect(() => parseListItems(broken)).toThrow(/解析失败|结构/);
  });

  it('data-object 属性整个消失（另一种改版形态）→ 同样 throw，不能静默当空相册', () => {
    const noObj = '<div class="list-item fixed-size" data-id="x1" data-thumb="https://imgur.la/images/x.th.jpg"></div>';
    expect(() => parseListItems(noObj)).toThrow(/解析失败|结构/);
  });

  it('属性顺序变化（class 不在开标签首位）仍可解析', () => {
    const obj = {
      id_encoded: 'z9',
      title: '白夜',
      image: { url: 'https://imgur.la/images/z9.jpg' },
      thumb: { url: 'https://imgur.la/images/z9.th.jpg' },
    };
    const reordered = `<div data-id="z9" class="list-item fixed-size" data-object='${encodeURIComponent(JSON.stringify(obj))}'></div>`;
    const items = parseListItems(reordered);
    expect(items).toHaveLength(1);
    expect(items[0].id).toBe('z9');
    expect(items[0].full).toBe('https://imgur.la/images/z9.jpg');
  });

  it('单条损坏跳过，其余正常返回', () => {
    const broken = '<div class="list-item fixed-size" data-id="brk2" data-object=\'{{{\'></div>';
    const items = parseListItems(broken + fixture);
    expect(items).toHaveLength(3);
  });
});

describe('characterOf', () => {
  it('取第一个半角连字符之前的部分', () => {
    expect(characterOf('雪莉-战斗')).toBe('雪莉');
  });
  it('兼容全角连字符', () => {
    expect(characterOf('雪莉－日常')).toBe('雪莉');
  });
  it('无分隔符整段为角色名', () => {
    expect(characterOf('白夜')).toBe('白夜');
  });
  it('空标题归未命名', () => {
    expect(characterOf('')).toBe('未命名');
  });
  it('分隔符开头（前段为空）归未命名', () => {
    expect(characterOf('-foo')).toBe('未命名');
  });
});

describe('groupCharacters', () => {
  const img = (title, id) => ({
    id,
    title,
    thumb: 'https://imgur.la/images/x/' + id + '.th.jpg',
    full: 'https://imgur.la/images/x/' + id + '.jpg',
    viewer: 'https://imgur.la/image/' + id,
  });

  it('按角色分组：同角色合并，首图最新者优先，组内保持原序', () => {
    const chars = groupCharacters([img('雪莉-战斗', 'a'), img('白夜', 'b'), img('雪莉-日常', 'c')]);
    expect(chars.map(c => c.name)).toEqual(['雪莉', '白夜']);
    expect(chars[0].images.map(i => i.id)).toEqual(['a', 'c']);
    expect(chars[1].images).toHaveLength(1);
  });

  it('空输入返回空数组', () => {
    expect(groupCharacters([])).toEqual([]);
  });
});

// ================================================================
// Task 2：抓取编排 + HTTP 入口
// ================================================================

const TOKEN40 = 'a'.repeat(40);
const ALBUM_HTML = `<html><script>PF.obj.config.auth_token = "${TOKEN40}";</script></html>`;

/** 造一条结构真实的列表项（fixture 已证明结构，这里只需可变 id/title） */
function makeItem(id, title) {
  const obj = {
    id_encoded: id,
    title,
    image: { url: `https://imgur.la/images/2026/11/14/${id}.jpg` },
    thumb: { url: `https://imgur.la/images/2026/11/14/${id}.th.jpg` },
  };
  return `<div class="list-item fixed-size c8" data-id="${id}" data-object='${encodeURIComponent(JSON.stringify(obj))}'></div>`;
}

function jsonRes(payload) {
  return new Response(JSON.stringify(payload), { status: 200 });
}

/** 两页抓取的 mock：page1 = fixture(3 项) + seekEnd CURSOR2；page2 = 2 项 + seekEnd '' */
function stubTwoPages() {
  const calls = [];
  const mock = vi.fn(async (url, init = {}) => {
    calls.push({ url: String(url), init });
    if (String(url).includes('/json')) {
      const body = String(init.body ?? '');
      if (body.includes('seek=CURSOR2')) {
        return jsonRes({ status_code: 200, html: makeItem('d01', '雪莉-战斗') + makeItem('e02', '白夜'), seekEnd: '' });
      }
      return jsonRes({ status_code: 200, html: fixture, seekEnd: 'CURSOR2' });
    }
    return new Response(ALBUM_HTML, { status: 200, headers: { 'set-cookie': 'CHV=abc; Path=/' } });
  });
  vi.stubGlobal('fetch', mock);
  return calls;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('scrapeAlbum', () => {
  it('翻页合并：两页 5 项，第二次带 seek=CURSOR2 与 Cookie 头', async () => {
    const calls = stubTwoPages();
    const items = await scrapeAlbum();
    expect(items).toHaveLength(5);
    const posts = calls.filter(c => c.url.includes('/json'));
    expect(posts).toHaveLength(2);
    expect(String(posts[1].init.body)).toContain('seek=CURSOR2');
    expect(posts[0].init.headers.Cookie ?? posts[0].init.headers.cookie).toContain('CHV=abc');
  });

  it('相册页没有 auth_token → 响亮失败', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('<html>no token</html>', { status: 200 })));
    await expect(scrapeAlbum()).rejects.toThrow(/auth_token/);
  });

  it('列表接口 status_code 非 200 → 响亮失败', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url) => {
      if (String(url).includes('/json')) return jsonRes({ status_code: 500 });
      return new Response(ALBUM_HTML, { status: 200 });
    }));
    await expect(scrapeAlbum()).rejects.toThrow(/500/);
  });

  it('seekEnd 永不为空时 20 页硬上限防死循环', async () => {
    let jsonCalls = 0;
    vi.stubGlobal('fetch', vi.fn(async (url) => {
      if (String(url).includes('/json')) {
        jsonCalls++;
        return jsonRes({ status_code: 200, html: makeItem('x' + jsonCalls, '雪莉'), seekEnd: 'NEVER' });
      }
      return new Response(ALBUM_HTML, { status: 200 });
    }));
    const items = await scrapeAlbum();
    expect(jsonCalls).toBe(20);
    expect(items).toHaveLength(20);
  });
});

describe('HTTP 入口 /gallery', () => {
  it('成功：200 + JSON + CORS + Cache-Control，characters 按标题分组', async () => {
    stubTwoPages();
    const res = await worker.fetch(new Request('https://t.local/gallery'), {}, {});
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toContain('application/json');
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('*');
    expect(res.headers.get('Cache-Control')).toBe('public, max-age=600');
    const body = await res.json();
    expect(body.updated).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    const names = body.characters.map(c => c.name);
    expect(names).toContain('雪莉');
    expect(names).toContain('白夜');
    const xueli = body.characters.find(c => c.name === '雪莉');
    expect(xueli.images.some(i => i.id === 'd01')).toBe(true);
  });

  it('抓取失败：502 + CORS 头 + 错误文本', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('网络炸了'); }));
    const res = await worker.fetch(new Request('https://t.local/gallery'), {}, {});
    expect(res.status).toBe(502);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('*');
    expect(await res.text()).toContain('网络炸了');
  });

  it('未知路径 404', async () => {
    const res = await worker.fetch(new Request('https://t.local/'), {}, {});
    expect(res.status).toBe(404);
  });

  it('OPTIONS 预检：204 + CORS 头', async () => {
    const res = await worker.fetch(new Request('https://t.local/gallery', { method: 'OPTIONS' }), {}, {});
    expect(res.status).toBe(204);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('*');
    expect(res.headers.get('Access-Control-Allow-Methods')).toContain('GET');
  });

  it('有 caches 时第二次请求命中缓存、不再抓取', async () => {
    const calls = stubTwoPages();
    const store = new Map();
    vi.stubGlobal('caches', {
      default: {
        match: async req => store.get(req.url),
        put: async (req, res) => store.set(req.url, res),
      },
    });
    const res1 = await worker.fetch(new Request('https://t.local/gallery'), {}, {});
    expect(res1.status).toBe(200);
    const res2 = await worker.fetch(new Request('https://t.local/gallery'), {}, {});
    expect(res2.status).toBe(200);
    expect(calls.filter(c => c.url.includes('/json'))).toHaveLength(2); // 只有首轮的两页
  });
});

describe('数字排序（xx-x 命名）', () => {
  const img = (title, id) => ({
    id,
    title,
    thumb: 'https://imgur.la/images/x/' + id + '.th.jpg',
    full: 'https://imgur.la/images/x/' + id + '.jpg',
    viewer: 'https://imgur.la/image/' + id,
  });

  it('组内按 -数字 升序（数值比较，-10 排在 -2 后面）', () => {
    const chars = groupCharacters([img('雪莉-2', 'a'), img('雪莉-10', 'b'), img('雪莉-1', 'c')]);
    expect(chars[0].images.map(i => i.title)).toEqual(['雪莉-1', '雪莉-2', '雪莉-10']);
  });

  it('无数字结尾的条目排在有数字之后，保持原相对顺序', () => {
    const chars = groupCharacters([img('雪莉-测试', 'a'), img('雪莉-1', 'b'), img('雪莉-日常', 'c')]);
    expect(chars[0].images.map(i => i.title)).toEqual(['雪莉-1', '雪莉-测试', '雪莉-日常']);
  });
});

describe('图片代理 /img（浏览器缓存）', () => {
  const IMG_URL = 'https://imgur.la/images/2026/11/14/abcd1234.jpg';

  it('非 imgur.la 图链 → 400（白名单防开放代理）', async () => {
    const res = await worker.fetch(new Request('https://t.local/img?u=' + encodeURIComponent('https://evil.com/x.jpg')), {}, {});
    expect(res.status).toBe(400);
  });

  it('缺 u 参数 → 400', async () => {
    const res = await worker.fetch(new Request('https://t.local/img'), {}, {});
    expect(res.status).toBe(400);
  });

  it('转发图片：200 + Content-Type 透传 + immutable 长缓存 + 剥掉 Set-Cookie', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(new Uint8Array([1, 2, 3]), {
      status: 200,
      headers: { 'Content-Type': 'image/jpeg', 'set-cookie': 'server_session_x=y; Path=/' },
    })));
    const res = await worker.fetch(new Request('https://t.local/img?u=' + encodeURIComponent(IMG_URL)), {}, {});
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toBe('image/jpeg');
    expect(res.headers.get('Cache-Control')).toContain('immutable');
    expect(res.headers.get('Set-Cookie')).toBeNull();
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(new Uint8Array([1, 2, 3]));
  });

  it('上游失败 → 502 文本', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('源站挂了'); }));
    const res = await worker.fetch(new Request('https://t.local/img?u=' + encodeURIComponent(IMG_URL)), {}, {});
    expect(res.status).toBe(502);
  });

  it('edge 缓存命中时不再回源', async () => {
    const mock = vi.fn(async () => new Response(new Uint8Array([9]), { status: 200, headers: { 'Content-Type': 'image/jpeg' } }));
    vi.stubGlobal('fetch', mock);
    const store = new Map();
    vi.stubGlobal('caches', {
      default: {
        match: async req => store.get(req.url),
        put: async (req, res) => store.set(req.url, res),
      },
    });
    const req = () => new Request('https://t.local/img?u=' + encodeURIComponent(IMG_URL));
    await worker.fetch(req(), {}, {});
    const res2 = await worker.fetch(req(), {}, {});
    expect(res2.status).toBe(200);
    expect(mock).toHaveBeenCalledTimes(1);
  });
});

describe('清单图链重写为代理 URL', () => {
  it('characters 里的 thumb/full 变成 <origin>/img?u= 形式，viewer 保持原样', async () => {
    stubTwoPages();
    const res = await worker.fetch(new Request('https://t.local/gallery'), {}, {});
    const body = await res.json();
    const img = body.characters.flatMap(c => c.images)[0];
    expect(img.thumb).toMatch(/^https:\/\/t\.local\/img\?u=/);
    expect(img.full).toMatch(/^https:\/\/t\.local\/img\?u=/);
    expect(decodeURIComponent(new URL(img.full).searchParams.get('u'))).toMatch(/^https:\/\/imgur\.la\/images\//);
    expect(img.viewer).toMatch(/^https:\/\/imgur\.la\/image\//);
  });
});
