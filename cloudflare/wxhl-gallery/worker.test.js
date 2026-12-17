// cloudflare/wxhl-gallery/worker.test.js
// 角色图鉴 Worker：GitHub 仓库数据源解析层 + 单文件版本缓存不变性 + HTTP 层 + 图片代理 /img
import { afterEach, describe, expect, it, vi } from 'vitest';
import worker, {
  GITHUB_BRANCH,
  GITHUB_OWNER,
  GITHUB_REPO,
  characterOf,
  groupCharacters,
  parseGitHubFiles,
  scrapeAlbum,
} from './worker.js';

const OID_OLD = 'a1b2c3d4e5f60718293a4b5c6d7e8f9012345678';
const OID_NEW = 'fedcba9876543210fedcba9876543210fedcba98';
const OID_THUMB = '1111111122222222333333334444444455555555';

/** 构造 GitHub /tree/<branch>/<dir> 网页 JSON 响应 */
function makeTreePayload(items, oid = OID_NEW) {
  return {
    payload: {
      codeViewTreeRoute: {
        refInfo: { name: GITHUB_BRANCH, currentOid: oid },
        tree: { items },
      },
    },
  };
}

/** 构造 GitHub /tree-commit-info/<branch>/<dir> 响应 */
function makeCommitInfoPayload(fileOidMap) {
  const entries = {};
  for (const [name, oid] of Object.entries(fileOidMap)) {
    entries[name] = { oid, date: '2026-12-18T00:00:00Z' };
  }
  return { entries };
}

function jsonRes(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('parseGitHubFiles', () => {
  it('解析 images 列表并配对 thumbs 缩略图（独立锚定各自单文件 oid）；无缩略图时回退用 full', () => {
    const imageItems = [
      { name: '伊芙琳-2.jpg', path: 'images/伊芙琳-2.jpg', contentType: 'file' },
      { name: '伊芙琳-1.png', path: 'images/伊芙琳-1.png', contentType: 'file' },
      { name: '白夜.webp', path: 'images/白夜.webp', contentType: 'file' },
      { name: 'README.md', path: 'images/README.md', contentType: 'file' }, // 非图片应忽略
      { name: 'subdir', path: 'images/subdir', contentType: 'directory' }, // 目录应忽略
    ];
    const thumbNames = new Set(['伊芙琳-2.jpg', '伊芙琳-1.jpg']); // stem 匹配 .jpg 缩略图
    const imageVersions = { '伊芙琳-1.png': OID_OLD, '伊芙琳-2.jpg': OID_NEW };
    const thumbVersions = { '伊芙琳-1.jpg': OID_THUMB };

    const items = parseGitHubFiles(imageItems, thumbNames, imageVersions, thumbVersions);
    expect(items).toHaveLength(3);

    const yfl1 = items.find(i => i.title === '伊芙琳-1');
    expect(yfl1).toBeTruthy();
    expect(yfl1.id).toBe('伊芙琳-1.png');
    expect(yfl1.full).toBe(
      `https://raw.githubusercontent.com/${GITHUB_OWNER}/${GITHUB_REPO}/${OID_OLD}/images/${encodeURIComponent('伊芙琳-1.png')}`,
    );
    // 缩略图锚定自己的 oid，避免与大图不同提交时出现 404
    expect(yfl1.thumb).toBe(
      `https://raw.githubusercontent.com/${GITHUB_OWNER}/${GITHUB_REPO}/${OID_THUMB}/thumbs/${encodeURIComponent('伊芙琳-1.jpg')}`,
    );
    expect(yfl1.viewer).toBe(
      `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/blob/${GITHUB_BRANCH}/images/${encodeURIComponent('伊芙琳-1.png')}`,
    );

    const baiye = items.find(i => i.title === '白夜');
    expect(baiye.full).toContain(`/${GITHUB_BRANCH}/images/`); // 无单文件 oid 回退 main
    expect(baiye.thumb).toBe(baiye.full); // 无缩略图回退用大图
  });

  it('新增其他图片（仓库 HEAD 变化）时，老图片 URL 保持完全不变（浏览器不重下老图）', () => {
    const before = parseGitHubFiles(
      [{ name: '雪莉-1.jpg', contentType: 'file' }],
      new Set(['雪莉-1.jpg']),
      { '雪莉-1.jpg': OID_OLD },
      { '雪莉-1.jpg': OID_OLD },
    );
    const after = parseGitHubFiles(
      [
        { name: '雪莉-1.jpg', contentType: 'file' },
        { name: '雪莉-2.jpg', contentType: 'file' },
      ],
      new Set(['雪莉-1.jpg', '雪莉-2.jpg']),
      { '雪莉-1.jpg': OID_OLD, '雪莉-2.jpg': OID_NEW },
      { '雪莉-1.jpg': OID_OLD, '雪莉-2.jpg': OID_NEW },
    );
    const oldBefore = before.find(i => i.title === '雪莉-1');
    const oldAfter = after.find(i => i.title === '雪莉-1');
    const added = after.find(i => i.title === '雪莉-2');
    expect(oldAfter.full).toBe(oldBefore.full);
    expect(oldAfter.thumb).toBe(oldBefore.thumb);
    expect(added.full).toContain(`/${OID_NEW}/images/`);
  });

  it('空列表返回空数组（空仓库属正常态）', () => {
    expect(parseGitHubFiles([], new Set())).toEqual([]);
  });

  it('扩展名大小写兼容（.PNG / .JPG / .JPEG / .WEBP / .GIF）', () => {
    const items = parseGitHubFiles(
      [
        { name: '雪莉-1.PNG', contentType: 'file' },
        { name: '雪莉-2.JPEG', contentType: 'file' },
      ],
      new Set(),
    );
    expect(items.map(i => i.title)).toEqual(['雪莉-1', '雪莉-2']);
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

describe('groupCharacters & 数字排序', () => {
  const img = (title, id) => ({
    id,
    title,
    thumb: `https://raw.githubusercontent.com/${GITHUB_OWNER}/${GITHUB_REPO}/${OID_OLD}/thumbs/${id}.jpg`,
    full: `https://raw.githubusercontent.com/${GITHUB_OWNER}/${GITHUB_REPO}/${OID_OLD}/images/${id}.jpg`,
    viewer: `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/blob/main/images/${id}.jpg`,
  });

  it('按角色分组：同角色合并，组内按 -数字 升序（-10 排在 -2 后面）', () => {
    const chars = groupCharacters([
      img('雪莉-2', 'a'),
      img('白夜-1', 'b'),
      img('雪莉-10', 'c'),
      img('雪莉-1', 'd'),
    ]);
    expect(chars.map(c => c.name)).toEqual(['雪莉', '白夜']);
    expect(chars[0].images.map(i => i.title)).toEqual(['雪莉-1', '雪莉-2', '雪莉-10']);
    expect(chars[1].images).toHaveLength(1);
  });

  it('无数字结尾的条目排在有数字之后，保持原相对顺序', () => {
    const chars = groupCharacters([img('雪莉-测试', 'a'), img('雪莉-1', 'b'), img('雪莉-日常', 'c')]);
    expect(chars[0].images.map(i => i.title)).toEqual(['雪莉-1', '雪莉-测试', '雪莉-日常']);
  });

  it('空输入返回空数组', () => {
    expect(groupCharacters([])).toEqual([]);
  });
});

// ================================================================
// 抓取编排 + HTTP 入口 + /img 代理
// ================================================================

function stubGitHubRepo() {
  const calls = [];
  const mock = vi.fn(async (url, init = {}) => {
    const s = String(url);
    calls.push({ url: s, init });
    if (s.includes(`/tree/${GITHUB_BRANCH}/images`)) {
      return jsonRes(
        makeTreePayload([
          { name: '雪莉-2.jpg', path: 'images/雪莉-2.jpg', contentType: 'file' },
          { name: '雪莉-1.jpg', path: 'images/雪莉-1.jpg', contentType: 'file' },
          { name: '白夜-1.png', path: 'images/白夜-1.png', contentType: 'file' },
        ]),
      );
    }
    if (s.includes(`/tree/${GITHUB_BRANCH}/thumbs`)) {
      return jsonRes(
        makeTreePayload([
          { name: '雪莉-1.jpg', path: 'thumbs/雪莉-1.jpg', contentType: 'file' },
          { name: '雪莉-2.jpg', path: 'thumbs/雪莉-2.jpg', contentType: 'file' },
        ]),
      );
    }
    if (s.includes(`/tree-commit-info/${GITHUB_BRANCH}/images`)) {
      return jsonRes(
        makeCommitInfoPayload({
          '雪莉-1.jpg': OID_OLD,
          '雪莉-2.jpg': OID_NEW,
          '白夜-1.png': OID_OLD,
        }),
      );
    }
    if (s.includes(`/tree-commit-info/${GITHUB_BRANCH}/thumbs`)) {
      return jsonRes(
        makeCommitInfoPayload({
          '雪莉-1.jpg': OID_THUMB,
          '雪莉-2.jpg': OID_NEW,
        }),
      );
    }
    return new Response('not found', { status: 404 });
  });
  vi.stubGlobal('fetch', mock);
  return calls;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('scrapeAlbum (GitHub 仓库)', () => {
  it('主通道（GitHub tree JSON + tree-commit-info）：拿到 3 张图，各自锚定单文件 oid', async () => {
    const calls = stubGitHubRepo();
    const items = await scrapeAlbum();
    expect(items).toHaveLength(3);
    expect(calls.some(c => c.url.includes(`/tree/${GITHUB_BRANCH}/images`))).toBe(true);
    expect(calls.some(c => c.url.includes(`/tree/${GITHUB_BRANCH}/thumbs`))).toBe(true);
    const xueli1 = items.find(i => i.title === '雪莉-1');
    expect(xueli1.full).toContain(`/${OID_OLD}/images/`);
    expect(xueli1.thumb).toContain(`/${OID_THUMB}/thumbs/`);
    const xueli2 = items.find(i => i.title === '雪莉-2');
    expect(xueli2.full).toContain(`/${OID_NEW}/images/`);
    const baiye = items.find(i => i.title === '白夜-1');
    expect(baiye.thumb).toBe(baiye.full); // thumbs 目录里没有白夜 → 回退大图
  });

  it('thumbs 与 tree-commit-info 均 404 → 仍正常返回全部大图（ref 回退 main）', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async url => {
        if (String(url).includes('/tree/main/images')) {
          return jsonRes(makeTreePayload([{ name: '雪莉-1.jpg', contentType: 'file' }]));
        }
        return new Response('Not Found', { status: 404 });
      }),
    );
    const items = await scrapeAlbum();
    expect(items).toHaveLength(1);
    expect(items[0].full).toContain('/main/images/');
    expect(items[0].thumb).toBe(items[0].full);
  });

  it('tree JSON 失败时自动回退到 GitHub REST API（各自附带独立 blob sha 版本参数）', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async url => {
        const s = String(url);
        if (s.includes('github.com/') && (s.includes('/tree/') || s.includes('/tree-commit-info/'))) {
          return new Response('error', { status: 503 });
        }
        if (s.includes('api.github.com') && s.includes('/contents/images')) {
          return jsonRes([
            {
              name: '凌绯-1.jpg',
              type: 'file',
              sha: '1111222233334444555566667777888899990000',
            },
          ]);
        }
        if (s.includes('api.github.com') && s.includes('/contents/thumbs')) {
          return jsonRes([{ name: '凌绯-1.jpg', type: 'file', sha: 'aaaabbbbccccddddeeeeffff0000111122223333' }]);
        }
        return new Response('404', { status: 404 });
      }),
    );
    const items = await scrapeAlbum();
    expect(items).toHaveLength(1);
    expect(items[0].title).toBe('凌绯-1');
    expect(items[0].full).toContain('?v=111122223333');
    expect(items[0].thumb).toContain('/thumbs/');
    expect(items[0].thumb).toContain('?v=aaaabbbbcccc');
  });

  it('主通道和回退通道都失败 → 响亮失败（throw）', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('boom', { status: 500 })));
    await expect(scrapeAlbum()).rejects.toThrow(/GitHub|500/);
  });

  it('主通道返回非预期的 JSON 结构（网站改版）且回退也失败 → 响亮失败', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async url => {
        if (String(url).includes('/tree/')) return jsonRes({ unexpected: true });
        return new Response('rate limited', { status: 403 });
      }),
    );
    await expect(scrapeAlbum()).rejects.toThrow(/结构|403|失败/);
  });
});

describe('HTTP 入口 /gallery', () => {
  it('成功：200 + JSON + CORS + Cache-Control，分组排序且图链重写为 /img 代理', async () => {
    stubGitHubRepo();
    const res = await worker.fetch(new Request('https://t.local/gallery'), {}, {});
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toContain('application/json');
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('*');
    expect(res.headers.get('Cache-Control')).toBe('public, max-age=600');
    const body = await res.json();
    expect(body.updated).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(body.characters.map(c => c.name)).toEqual(['雪莉', '白夜']);
    expect(body.characters[0].images.map(i => i.title)).toEqual(['雪莉-1', '雪莉-2']);
    const img = body.characters[0].images[0];
    expect(img.thumb).toMatch(/^https:\/\/t\.local\/img\?u=/);
    expect(img.full).toMatch(/^https:\/\/t\.local\/img\?u=/);
    expect(decodeURIComponent(new URL(img.full).searchParams.get('u'))).toMatch(
      /^https:\/\/raw\.githubusercontent\.com\//,
    );
    expect(img.viewer).toMatch(/^https:\/\/github\.com\//);
  });

  it('抓取失败：502 + CORS 头 + 错误文本', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('网络炸了');
      }),
    );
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
    const calls = stubGitHubRepo();
    const store = new Map();
    vi.stubGlobal('caches', {
      default: {
        match: async req => store.get(req.url),
        put: async (req, res) => store.set(req.url, res),
      },
    });
    const res1 = await worker.fetch(new Request('https://t.local/gallery'), {}, {});
    expect(res1.status).toBe(200);
    const firstRoundCalls = calls.length;
    const res2 = await worker.fetch(new Request('https://t.local/gallery'), {}, {});
    expect(res2.status).toBe(200);
    expect(calls).toHaveLength(firstRoundCalls); // 第二次完全命中缓存，不再请求上游
  });
});

describe('图片代理 /img（白名单 + 浏览器长缓存）', () => {
  const RAW_URL = `https://raw.githubusercontent.com/${GITHUB_OWNER}/${GITHUB_REPO}/${OID_OLD}/images/${encodeURIComponent('雪莉-1.jpg')}`;

  it('非本仓库 raw.githubusercontent.com 图链 → 400（白名单防开放代理）', async () => {
    const evil1 = await worker.fetch(
      new Request('https://t.local/img?u=' + encodeURIComponent('https://evil.com/x.jpg')),
      {},
      {},
    );
    expect(evil1.status).toBe(400);
    const evil2 = await worker.fetch(
      new Request(
        'https://t.local/img?u=' + encodeURIComponent('https://raw.githubusercontent.com/other/repo/main/a.jpg'),
      ),
      {},
      {},
    );
    expect(evil2.status).toBe(400);
  });

  it('缺 u 参数 → 400', async () => {
    const res = await worker.fetch(new Request('https://t.local/img'), {}, {});
    expect(res.status).toBe(400);
  });

  it('转发图片：200 + 按扩展名兜底 image/jpeg + immutable 一年缓存 + 无 Set-Cookie', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(new Uint8Array([1, 2, 3]), {
            status: 200,
            headers: { 'Content-Type': 'application/octet-stream', 'set-cookie': 'foo=bar' },
          }),
      ),
    );
    const res = await worker.fetch(new Request('https://t.local/img?u=' + encodeURIComponent(RAW_URL)), {}, {});
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toBe('image/jpeg');
    expect(res.headers.get('Cache-Control')).toContain('immutable');
    expect(res.headers.get('Set-Cookie')).toBeNull();
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(new Uint8Array([1, 2, 3]));
  });

  it('上游失败 → 502 文本', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('源站挂了');
      }),
    );
    const res = await worker.fetch(new Request('https://t.local/img?u=' + encodeURIComponent(RAW_URL)), {}, {});
    expect(res.status).toBe(502);
  });

  it('edge 缓存命中时不再回源', async () => {
    const mock = vi.fn(
      async () => new Response(new Uint8Array([9]), { status: 200, headers: { 'Content-Type': 'image/jpeg' } }),
    );
    vi.stubGlobal('fetch', mock);
    const store = new Map();
    vi.stubGlobal('caches', {
      default: {
        match: async req => store.get(req.url),
        put: async (req, res) => store.set(req.url, res),
      },
    });
    const req = () => new Request('https://t.local/img?u=' + encodeURIComponent(RAW_URL));
    await worker.fetch(req(), {}, {});
    const res2 = await worker.fetch(req(), {}, {});
    expect(res2.status).toBe(200);
    expect(mock).toHaveBeenCalledTimes(1);
  });
});
