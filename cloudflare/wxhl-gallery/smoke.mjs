// 线上冒烟：打 https://gallery.657868.xyz/gallery 验证部署
// 用法: node smoke.mjs
const BASE = 'https://gallery.657868.xyz';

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
check('HTTP 200', res.status === 200, `got ${res.status}: ${await res.clone().text().catch(() => '')}`);
check('CORS 头 *', res.headers.get('access-control-allow-origin') === '*');

const body = await res.json();
check('updated 是 ISO 时间串', typeof body.updated === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(body.updated));
check('characters 是数组', Array.isArray(body.characters));

const chars = body.characters ?? [];
const imgCount = chars.reduce((n, c) => n + (c.images?.length ?? 0), 0);
if (chars.length === 0) {
  console.log('  ℹ️  相册为空（characters: []）——属正常态，传图后重跑本脚本');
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
        decodeURIComponent(new URL(i.full).searchParams.get('u')).startsWith('https://imgur.la/images/') &&
        i.viewer === 'https://imgur.la/image/' + i.id,
    );
  check(`角色「${c.name}」${c.images?.length ?? 0} 张，字段齐全（图链走 /img 代理）`, ok);
}

// /img 代理实测：第一张缩略图应回 200 + image/* + immutable 长缓存 + 无 Set-Cookie
const first = chars.flatMap(c => c.images ?? [])[0];
if (first) {
  console.log(`\n=== GET 图片代理（${first.id}） ===`);
  const imgRes = await fetch(first.thumb);
  check('HTTP 200', imgRes.status === 200, `got ${imgRes.status}`);
  check('Content-Type 是图片', (imgRes.headers.get('content-type') ?? '').startsWith('image/'));
  check('immutable 长缓存', (imgRes.headers.get('cache-control') ?? '').includes('immutable'));
  check('无 Set-Cookie（缓存不被会话破坏）', imgRes.headers.get('set-cookie') === null);
}

console.log(`\n结果: ${pass} 过 / ${fail} 挂（角色数 ${chars.length} / 图片数 ${imgCount}）`);
process.exit(fail ? 1 : 0);
