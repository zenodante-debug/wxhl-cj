#!/usr/bin/env node
/** 把 dist/wxhl-nr/index.html 注入正则模板，生成可导入酒馆的正则 JSON。
 *  用法：npm run build 之后执行 node scripts/wxhl-nr/pack-regex.mjs */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const templatePath = path.join(root, 'src/wxhl-nr/regex-捏人界面.template.json');
const htmlPath = path.join(root, 'dist/wxhl-nr/index.html');
const outPath = path.join(root, 'dist/wxhl-nr/regex-捏人界面.json');

if (!fs.existsSync(templatePath)) throw new Error(`模板不存在：${templatePath}`);
if (!fs.existsSync(htmlPath)) throw new Error('dist/wxhl-nr/index.html 不存在，先跑 npm run build');

const template = fs.readFileSync(templatePath, 'utf8');
if (!template.includes('"__PACKED_HTML__"')) throw new Error('模板缺少 "__PACKED_HTML__" 占位符');

const html = fs.readFileSync(htmlPath, 'utf8');
// 以压缩后的产物为准，避免酒馆在解析楼层时提前执行模板或替换宏。
const marker = html.match(/(?:<|&lt;)%|\{\{\s*(?:user|char)\s*\}\}/i);
if (marker) {
  throw new Error('打包中止：HTML 偏移 ' + marker.index + ' 含会被酒馆提前解析的标记 ' + marker[0]);
}
const regex = JSON.parse(template.replace('"__PACKED_HTML__"', '""'));
regex.replaceString = '```html\n' + html + '\n```';

fs.writeFileSync(outPath, JSON.stringify(regex, null, 4));
console.info(`[pack-regex] 已生成 ${path.relative(root, outPath)}（${(fs.statSync(outPath).size / 1024).toFixed(1)} KB）`);
