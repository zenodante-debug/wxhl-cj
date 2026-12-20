/**
 * 生成《无限回廊》世界书 10.5.3 三件套：资源库替换 + 拆分。
 *
 * 输入（均在 Downloads，外部产物）：
 *   10.5.3 世界书：    C:\Users\zero\Downloads\10.5.1 (3).json   （内部名 10.5.1，实为 10.5.3，1296 条）
 *   资源改造成果 md：  C:\Users\zero\Downloads\世界书_10.3_资源处理版.md （1087 资源条目已按本书规则重做）
 *
 * 输出（均放 src/wxhl-sjs/）：
 *   无限回廊10.5.3版.json        整本替换存档版（1296 条，1087 资源 content 换为处理后）
 *   无限回廊10.5.3版_主书.json    主书精简版（删 1087 资源，留 197 规则 + 12 目录，共 209 条）
 *   无限回廊10.5.3版_资源库.json  独立资源库（仅 1087 资源内容，content 为处理后）
 *
 * 关键事实（探查已 byte 级验证）：
 *   - md 资源段 `## 【N】comment` 的 N == JSON 条目 uid；1099 条 uid 完全对齐。
 *   - md 条目段正文（去标题行）即 JSON content 的处理后版本；12 条目录 round-trip 12/12 一致。
 *   - 分类按 comment 前缀：「资源·」=1087 内容，「资源库·」=12 目录，其余=197 规则。
 *   - 源为 minified JSON、无 BOM、原始 UTF-8、无末尾换行；字典键 == uid 字符串；顶层含 originalData。
 *   - 分类边界组织头全为单 `# ` 行（# 资源·XX / # 资源库），内容正文不含单 `# ` 行 → 尾部只剥 `^#\s` 与空行。
 */

const fs = require('fs');
const path = require('path');

const SRC_JSON = 'C:\\Users\\zero\\Downloads\\10.5.1 (3).json';
const SRC_MD = 'C:\\Users\\zero\\Downloads\\世界书_10.3_资源处理版.md';
const OUT_DIR = path.resolve(__dirname, '../../src/wxhl-sjs');
const OUT_FULL = path.join(OUT_DIR, '无限回廊10.5.3版.json');
const OUT_MAIN = path.join(OUT_DIR, '无限回廊10.5.3版_主书.json');
const OUT_RES = path.join(OUT_DIR, '无限回廊10.5.3版_资源库.json');

function fail(msg) {
  throw new Error(msg);
}

// ---------- 1. 解析 md 资源段：uid -> 处理后正文 ----------
function parseMdBodies(mdText) {
  let text = mdText;
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  text = text.replace(/\r\n/g, '\n');
  const secStart = text.indexOf('# 第二部分');
  if (secStart < 0) fail('md 中找不到「# 第二部分」锚点');
  const res = text.slice(secStart);

  const headRe = /^##\s*【(\d+)】.*$/gm;
  const heads = [];
  let m;
  while ((m = headRe.exec(res)) !== null) {
    heads.push({ uid: Number(m[1]), start: m.index, end: headRe.lastIndex });
  }
  if (heads.length === 0) fail('md 资源段未解析到任何 「## 【uid】」 条目头');

  const bodies = new Map();
  let dup = 0;
  for (let i = 0; i < heads.length; i++) {
    const segStart = heads[i].end;
    const segEnd = i + 1 < heads.length ? heads[i + 1].start : res.length;
    const lines = res.slice(segStart, segEnd).split('\n');
    while (lines.length && lines[0].trim() === '') lines.shift();
    // 尾部只剥 空行 与 单 `# ` 组织头行；不碰 `## `（避免误剥正文合法的 ## 结尾）
    while (lines.length && (lines[lines.length - 1].trim() === '' || /^#\s/.test(lines[lines.length - 1]))) {
      lines.pop();
    }
    const body = lines.join('\n');
    if (bodies.has(heads[i].uid)) dup++;
    bodies.set(heads[i].uid, body);
  }
  if (dup > 0) fail(`md 资源段存在重复 uid 条目头：${dup} 个`);
  if (bodies.size !== 1099) fail(`md 资源段条目数应为 1099，实际 ${bodies.size}`);
  for (const [uid, body] of bodies) {
    if (!body.trim()) fail(`md 条目 ${uid} 正文为空`);
    if (/^#\s/m.test(body)) fail(`md 条目 ${uid} 正文仍含单「# 」组织头行，剥离逻辑异常`);
  }
  return bodies;
}

// ---------- 2. 读 10.5.3 json ----------
function readJson(p) {
  let t = fs.readFileSync(p, 'utf8');
  if (t.charCodeAt(0) === 0xfeff) t = t.slice(1);
  return JSON.parse(t);
}

const isResContent = (e) => typeof e.comment === 'string' && e.comment.startsWith('资源·');
const isResDir = (e) => typeof e.comment === 'string' && e.comment.startsWith('资源库·');

// ---------- 输出构建 ----------
function rebuildOriginalData(entriesObj, name) {
  return { entries: Object.values(entriesObj), name };
}
function writeMinified(p, obj) {
  fs.writeFileSync(p, JSON.stringify(obj), 'utf8'); // minified，无末尾换行，匹配源格式
}

function main() {
  const mdBodies = parseMdBodies(fs.readFileSync(SRC_MD, 'utf8'));

  const src = readJson(SRC_JSON);
  const srcEntries = src.entries;
  const allEntries = Object.values(srcEntries);

  const resContentUids = allEntries.filter(isResContent).map((e) => e.uid);
  const resDirUids = allEntries.filter(isResDir).map((e) => e.uid);
  const ruleEntries = allEntries.filter((e) => !isResContent(e) && !isResDir(e));
  if (resContentUids.length !== 1087) fail(`资源内容条目应为 1087，实际 ${resContentUids.length}`);
  if (resDirUids.length !== 12) fail(`目录条目应为 12，实际 ${resDirUids.length}`);
  if (ruleEntries.length !== 197) fail(`规则条目应为 197，实际 ${ruleEntries.length}`);

  // 1087 资源 uid 必须全部命中 md 映射
  const missing = resContentUids.filter((u) => !mdBodies.has(u));
  if (missing.length) fail(`有 ${missing.length} 个资源 uid 在 md 中无对应段：${missing.slice(0, 10).join(',')}`);

  // ---- 整本替换版（1296）----
  const fullEntries = {};
  for (const [k, e] of Object.entries(srcEntries)) {
    const c = structuredClone(e);
    if (isResContent(c)) c.content = mdBodies.get(c.uid);
    fullEntries[k] = c;
  }
  const full = { entries: fullEntries, originalData: rebuildOriginalData(fullEntries, '10.5.3') };
  writeMinified(OUT_FULL, full);

  // ---- 主书精简版（209 = 197 规则 + 12 目录）----
  const mainEntries = {};
  for (const [k, e] of Object.entries(fullEntries)) {
    if (isResContent(e)) continue; // 删资源内容
    mainEntries[k] = structuredClone(e);
  }
  const mainCount = Object.keys(mainEntries).length;
  if (mainCount !== 209) fail(`主书条目应为 209，实际 ${mainCount}`);
  const mainBook = { entries: mainEntries, originalData: rebuildOriginalData(mainEntries, '10.5.3_主书') };
  writeMinified(OUT_MAIN, mainBook);

  // ---- 独立资源库（1087）----
  const resEntries = {};
  for (const [k, e] of Object.entries(fullEntries)) {
    if (!isResContent(e)) continue;
    resEntries[k] = structuredClone(e);
  }
  const resCount = Object.keys(resEntries).length;
  if (resCount !== 1087) fail(`资源库条目应为 1087，实际 ${resCount}`);
  const resBook = { entries: resEntries, originalData: rebuildOriginalData(resEntries, '10.5.3_资源库') };
  writeMinified(OUT_RES, resBook);

  // ---------- 3. 落盘核验：重新读回逐条断言 ----------
  const srcByUid = new Map(allEntries.map((e) => [e.uid, e]));

  // 整本替换版
  const fullR = readJson(OUT_FULL);
  if (Object.keys(fullR.entries).length !== 1296) fail('整本替换版条目数异常');
  for (const uid of resContentUids) {
    const e = Object.values(fullR.entries).find((x) => x.uid === uid);
    if (!e) fail(`整本替换版缺资源 uid ${uid}`);
    if (e.content !== mdBodies.get(uid)) fail(`整本替换版 uid ${uid} content 与 md 处理结果不一致`);
  }
  for (const e of Object.values(fullR.entries)) {
    if (isResContent(e)) continue;
    const s = srcByUid.get(e.uid);
    if (!s) fail(`整本替换版出现未知 uid ${e.uid}`);
    if (e.content !== s.content) fail(`整本替换版非资源 uid ${e.uid} content 被改动`);
  }

  // 主书
  const mainR = readJson(OUT_MAIN);
  const mainVals = Object.values(mainR.entries);
  if (mainVals.length !== 209) fail('主书条目数异常');
  if (mainVals.some((e) => isResContent(e))) fail('主书仍含资源内容条目');
  if (mainVals.filter((e) => isResDir(e)).length !== 12) fail('主书目录条目不齐');
  for (const e of mainVals) {
    const s = srcByUid.get(e.uid);
    if (!s) fail(`主书出现未知 uid ${e.uid}`);
    if (e.content !== s.content) fail(`主书 uid ${e.uid} content 与源不一致`);
  }

  // 资源库
  const resR = readJson(OUT_RES);
  const resVals = Object.values(resR.entries);
  if (resVals.length !== 1087) fail('资源库条目数异常');
  const resUidSet = new Set(resVals.map((e) => e.uid));
  if (resUidSet.size !== 1087) fail('资源库 uid 去重后异常');
  for (const uid of resContentUids) if (!resUidSet.has(uid)) fail(`资源库缺 uid ${uid}`);
  for (const e of resVals) {
    if (e.content !== mdBodies.get(e.uid)) fail(`资源库 uid ${e.uid} content 与 md 处理结果不一致`);
  }

  console.log('完成：三件套已生成并通过落盘核验');
  console.log('md 资源段解析：', mdBodies.size, '条');
  console.log('整本替换版：', Object.keys(fullR.entries).length, '条 ->', OUT_FULL);
  console.log('主书精简版：', mainVals.length, '条 ->', OUT_MAIN);
  console.log('独立资源库：', resVals.length, '条 ->', OUT_RES);
}

main();
