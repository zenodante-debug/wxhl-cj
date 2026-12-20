import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { directFetchChat, parseChatResponse, readChatContentParts, resolveChatUrls } from '../aiTransport';

describe('aiTransport · 直连传输与响应解析', () => {
  let origFetch: unknown;

  beforeEach(() => {
    origFetch = (globalThis as any).fetch;
  });

  afterEach(() => {
    if (origFetch === undefined) delete (globalThis as any).fetch;
    else (globalThis as any).fetch = origFetch;
  });

  it('resolveChatUrls 规范化各类端点写法', () => {
    expect(resolveChatUrls('https://api.example.com/v1/chat/completions')).toEqual([
      'https://api.example.com/v1/chat/completions',
    ]);
    expect(resolveChatUrls('https://api.example.com/v1/')).toEqual([
      'https://api.example.com/v1/chat/completions',
    ]);
    expect(resolveChatUrls('https://api.example.com')).toEqual([
      'https://api.example.com/v1/chat/completions',
      'https://api.example.com/chat/completions',
    ]);
    expect(resolveChatUrls('https://proxy.example.com/custom')).toEqual([
      'https://proxy.example.com/custom/chat/completions',
      'https://proxy.example.com/custom/v1/chat/completions',
    ]);
  });

  it('readChatContentParts 过滤 thought / thinking / reasoning 片段', () => {
    const out = readChatContentParts([
      { type: 'thinking', text: '内部思考' },
      { thought: true, text: '隐藏推理' },
      { type: 'reasoning', content: '不应输出' },
      { type: 'text', text: '{"ok":' },
      'true}',
    ]);
    expect(out).toBe('{"ok":true}');
  });

  it('parseChatResponse 同时兼容 SSE 流与标准 JSON', () => {
    const sse = [
      ': keepalive',
      'data: {"choices":[{"delta":{"content":"你好"}}]}',
      'data: {"choices":[{"delta":{"content":"世界"}}]}',
      'data: [DONE]',
    ].join('\n');
    expect(parseChatResponse(sse, 'text/event-stream')).toBe('你好世界');
    expect(parseChatResponse('{"output_text":"hello"}', 'application/json')).toBe('hello');
  });

  it('directFetchChat 遇到 404 自动切换下一候选路径', async () => {
    const urls: string[] = [];
    (globalThis as any).fetch = async (url: string) => {
      urls.push(url);
      if (urls.length === 1) {
        return new Response('Not Found', { status: 404, statusText: 'Not Found' });
      }
      return new Response(JSON.stringify({ choices: [{ message: { content: 'fallback ok' } }] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    };
    const out = await directFetchChat({ url: 'https://api.example.com', apiKey: 'k', model: 'm' }, 'hi');
    expect(out).toBe('fallback ok');
    expect(urls).toEqual([
      'https://api.example.com/v1/chat/completions',
      'https://api.example.com/chat/completions',
    ]);
  });
});
