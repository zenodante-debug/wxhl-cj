// 线上冒烟：打 https://gallery.657868.xyz/gallery 验证部署
// 用法: node cloudflare/wxhl-gallery/smoke.mjs
const BASE = 'https://gallery.657868.xyz';
const EXPECTED_RAW_PREFIX = 'https://raw.githubusercontent.com/zenodante-debug/wxhl-gallery/';
const EXPECTED_VIEWER_PREFIX = 'https://github.com/zenodante-debug/wxhl-gallery/blob/main/images/';

let pass = 0,
  fail = 0;
function check(name, cond, extra = '') {
  if (cond) {
    pass++;
    console.log('  ✅', name);
  } else {
    fail++;
    console.log('  ❌', name, extra);
  }
}

console.log(`\n=== GET ${BASE}/gallery ===`);
const res = await fetch(BASE + '/gallery');
const rawBody = await res.text();
check('HTTP 200', res.status === 200, `got ${res.status}: ${rawBody.slice(0, 200)}`);
check('CORS 头 *', res.headers.get('access-control-allow-origin') === '*');

if (!res.ok) {
  console.log(`\n结果: ${pass} 过 / ${fail} 挂（/gallery 未返回 200，中止后续检查）`);
  process.exit(1);
}

const body = JSON.parse(rawBody);
check('updated 是 ISO 时间串', typeof body.updated === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(body.updated));
check('characters 是数组', Array.isArray(body.characters));

const chars = body.characters ?? [];
const imgCount = chars.reduce((n, c) => n + (c.images?.length ?? 0), 0);
if (chars.length === 0) {
  console.log('  ℹ️  仓库 images/ 为空（characters: []）——属正常态，推送图片后重跑本脚本');
}
for (const c of chars) {
  const ok =
    typeof c.name === 'string' &&
    Array.isArray(c.images) &&
    c.images.every(
      i =>
        i.id &&
        i.thumb?.startsWith(BASE + '/img?u=') &&
        i.full?.startsWith(BASE + '/img?u=') &&
        decodeURIComponent(new URL(i.full).searchParams.get('u')).startsWith(EXPECTED_RAW_PREFIX) &&
        i.viewer?.startsWith(EXPECTED_VIEWER_PREFIX),
    );
  check(`角色「${c.name}」${c.images?.length ?? 0} 张，字段齐全（图链走 /img 代理）`, ok);
}

// /img 代理实测：第一张缩略图与大图都应回 200 + image/* + immutable 长缓存 + 无 Set-Cookie
const first = chars.flatMap(c => c.images ?? [])[0];
if (first) {
  console.log(`\n=== GET 图片代理（${first.id}） ===`);
  const thumbRes = await fetch(first.thumb);
  check('缩略图 HTTP 200', thumbRes.status === 200, `got ${thumbRes.status}`);
  check('缩略图 Content-Type 是图片', (thumbRes.headers.get('content-type') ?? '').startsWith('image/'));
  check('缩略图 immutable 长缓存', (thumbRes.headers.get('cache-control') ?? '').includes('immutable'));
  check('缩略图无 Set-Cookie', thumbRes.headers.get('set-cookie') === null);

  const fullRes = await fetch(first.full);
  check('大图 HTTP 200', fullRes.status === 200, `got ${fullRes.status}`);
  check('大图 Content-Type 是图片', (fullRes.headers.get('content-type') ?? '').startsWith('image/'));
  check('大图 immutable 长缓存', (fullRes.headers.get('cache-control') ?? '').includes('immutable'));
}

console.log(`\n结果: ${pass} 过 / ${fail} 挂（角色数 ${chars.length} / 图片数 ${imgCount}）`);
process.exit(fail ? 1 : 0);
