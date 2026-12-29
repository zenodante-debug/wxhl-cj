// 布局预览再生成脚本（一次性工具，不属于构建产物）
// 用法：在仓库根目录执行  node src/wxhl-zyk/docs/preview/extract.js
// 输入：src/wxhl-sjs/无限回廊10.0版.json（每类取前 2 条「资源·」条目）
// 输出：本目录 compact.json + wxhl-zyk-preview.html（template.html 注入数据）
const fs = require('fs');
const path = require('path');

const HERE = __dirname;
const ROOT = path.join(HERE, '..', '..', '..', '..');
const worldbook = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'src', 'wxhl-sjs', '无限回廊10.0版.json'), 'utf8'),
);
const resourceEntries = Object.values(worldbook.entries).filter(e => /^资源·/.test(e.comment || ''));

const byCat = {};
for (const e of resourceEntries) {
  const m = e.comment.match(/^资源·([^｜]+)｜(.+)$/);
  if (!m) continue;
  (byCat[m[1]] = byCat[m[1]] || []).push({ name: m[2], cat: m[1], content: e.content });
}
const picks = Object.values(byCat).flatMap(arr => arr.slice(0, 2));

const BASES = {
  STR_STR: '极道力士', STR_CON: '重装堡垒', STR_AGI: '突击尖刀', STR_PER: '魔能战技',
  CON_CON: '不灭图腾', CON_STR: '反制先锋', CON_AGI: '游走诱饵', CON_PER: '生命转换',
  AGI_AGI: '神速暗影', AGI_STR: '游击猎手', AGI_CON: '坚韧行者', AGI_PER: '诡变射手',
  PER_PER: '奥源主宰', PER_STR: '战地法师', PER_AGI: '高频法核', PER_CON: '源血法师',
};

function metaOf(content) {
  const block = (content.match(/## 元数据([\s\S]*?)(?=\n## |$)/) || [])[1] || '';
  const get = key => {
    const m = block.match(new RegExp(key + '[:：]\\s*(.+)'));
    return m ? m[1].trim() : '';
  };
  return { quality: get('品质序列'), tiers: get('阶位序列'), acquire: get('获取') };
}

function summaryOf(content) {
  const after = content.replace(/## 元数据[\s\S]*?(?=\n## )/, '');
  for (const line of after.split('\n')) {
    const s = line.trim();
    if (!s || s.startsWith('#') || s.startsWith('|') || s.startsWith('<')) continue;
    const txt = s.replace(/[*`>]/g, '').trim();
    if (txt.length > 4 && !/^[-—\s]*$/.test(txt)) return txt.slice(0, 70);
  }
  return '';
}

function addUp(text) {
  const acc = { STR: 0, AGI: 0, CON: 0, PER: 0 };
  for (const m of text.matchAll(/(STR|AGI|CON|PER)\s*[+＋]\s*(\d+)/g)) acc[m[1]] += Number(m[2]);
  return acc;
}

function toBase(acc) {
  const sorted = Object.entries(acc).sort((a, b) => b[1] - a[1]);
  if (!sorted[0][1]) return null;
  const second = sorted[1][1] ? sorted[1][0] : sorted[0][0];
  return BASES[sorted[0][0] + '_' + second];
}

function tagsOf(content) {
  const tbl = (content.match(/## 阶位表[^\n]*\n([\s\S]*?)(?=\n## |$)/) || [])[1] || '';
  const rows = tbl.split('\n').filter(l => /^\s*\|/.test(l));
  if (!rows.length) return { tags: ['通用'], branches: null };
  const hasBranch = /分支/.test(rows[0]);
  if (hasBranch) {
    const branches = {};
    for (const row of rows.slice(2)) {
      const cells = row.split('|').map(x => x.trim()).filter(Boolean);
      if (cells.length < 2) continue;
      const base = toBase(addUp(cells.slice(1).join(' ')));
      if (base) branches[cells[0]] = base;
    }
    const tags = [...new Set(Object.values(branches))];
    return { tags: tags.length ? tags : ['通用'], branches };
  }
  const base = toBase(addUp(tbl));
  return { tags: base ? [base] : ['通用'], branches: null };
}

const out = picks.map(p => ({
  name: p.name,
  cat: p.cat,
  ...metaOf(p.content),
  summary: summaryOf(p.content),
  ...tagsOf(p.content),
  content: p.content,
}));

fs.writeFileSync(path.join(HERE, 'compact.json'), JSON.stringify(out));

const template = fs.readFileSync(path.join(HERE, 'template.html'), 'utf8');
fs.writeFileSync(
  path.join(HERE, 'wxhl-zyk-preview.html'),
  template.replace('/*__DATA__*/[]', JSON.stringify(out)),
);
console.log('预览数据', out.length, '条；已生成 compact.json 与 wxhl-zyk-preview.html');
