import { describe, expect, test } from 'vitest';
import { renderResourceMarkdown } from '../markdown';
import { loadFullSamples, sampleByName } from './samples';

const full = loadFullSamples();

describe('renderResourceMarkdown', () => {
  test('鬼剑士全文渲染出标题、表格与分支内容', () => {
    const html = renderResourceMarkdown(sampleByName('鬼剑士').content);
    expect(html).toContain('<h3>');
    expect(html).toContain('<table');
    expect(html).toContain('鬼泣');
    expect(html).toContain('狂战士');
  });

  test('标签行包进 md-tagline，裸 <尖括号标签> 不作为 HTML 注入', () => {
    const html = renderResourceMarkdown('<鬼剑士>\n正文一行');
    expect(html).toContain('md-tagline');
    expect(html).not.toContain('<鬼剑士>');
    expect(html).toContain('&lt;鬼剑士&gt;');
  });

  test('HTML 转义防注入', () => {
    const html = renderResourceMarkdown('<script>alert(1)</script>');
    expect(html).not.toContain('<script>');
  });

  test('粗体行内渲染', () => {
    const html = renderResourceMarkdown('这是 **重点** 内容');
    expect(html).toContain('<b>重点</b>');
  });

  test('残缺表格行跳过不抛错', () => {
    const src = '| 分支 | 一阶 | 二阶 |\n| --- | --- | --- |\n| 正常 | A | B |\n| 残缺 |\n| 也正常 | C | D |';
    const html = renderResourceMarkdown(src);
    expect(html).toContain('正常');
    expect(html).toContain('也正常');
    expect(html).not.toContain('残缺');
  });

  test('列表块渲染为 ul', () => {
    const html = renderResourceMarkdown('- 第一项\n- 第二项');
    expect(html).toContain('<ul>');
    expect(html).toContain('<li>第一项</li>');
  });

  test.skipIf(!full)('全量样本渲染不抛错且输出非空', () => {
    for (const e of full!) {
      const html = renderResourceMarkdown(e.content);
      expect(html.length).toBeGreaterThan(0);
    }
  });
});
