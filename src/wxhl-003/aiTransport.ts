import { sanitizeJsonSchema } from './schemaSanitize';

export interface DirectFetchConfig {
  url: string;
  apiKey: string;
  model: string;
  timeout?: number;
}

export interface DirectFetchSchema {
  name: string;
  value: Record<string, any>;
}

export interface DirectFetchError extends Error {
  __wxhlNetworkErr?: boolean;
  __wxhlStatus?: number;
  __wxhlFatal?: boolean;
}

/** 解析 OpenAI 兼容 /chat/completions 候选地址 */
export function resolveChatUrls(rawUrl: string): string[] {
  const n = String(rawUrl || '')
    .trim()
    .replace(/\/+$/, '');
  if (!n) return [];
  if (/\/chat\/completions(?:\?|$)/i.test(n)) return [n];
  if (/\/(?:v\d+[a-z0-9_-]*|openai)$/i.test(n)) return [n + '/chat/completions'];
  let pathname = '';
  try {
    pathname = new URL(n).pathname.replace(/\/+$/, '');
  } catch (_) {
    /* ignore invalid URL parse */
  }
  return pathname
    ? [n + '/chat/completions', n + '/v1/chat/completions']
    : [n + '/v1/chat/completions', n + '/chat/completions'];
}

/** 读取字符串或分段数组内容，自动过滤 thought / thinking / reasoning 段 */
export function readChatContentParts(content: unknown): string {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return content
    .map(part => {
      if (typeof part === 'string') return part;
      if (
        part &&
        typeof part === 'object' &&
        (part as any).thought !== true &&
        (part as any).type !== 'thinking' &&
        (part as any).type !== 'reasoning'
      ) {
        if (typeof (part as any).text === 'string') return (part as any).text;
        if (typeof (part as any).content === 'string') return (part as any).content;
      }
      return '';
    })
    .join('');
}

/** 解析 SSE 流式文本或 JSON 格式的聊天补全响应 */
export function parseChatResponse(rawText: string, contentType = ''): string {
  const text = String(rawText || '');
  const trimmed = text.trim();

  if (/text\/event-stream/i.test(contentType || '') || /^(?::[^\r\n]*\r?\n|\s)*data\s*:/i.test(trimmed)) {
    let out = '';
    let errMsg = '';
    for (const line of text.split(/\r?\n/)) {
      const t = line.trim();
      if (!t.startsWith('data:')) continue;
      const payload = t.slice(5).trim();
      if (!payload || payload === '[DONE]') continue;
      try {
        const chunk = JSON.parse(payload);
        if (chunk?.error) {
          errMsg =
            chunk.error?.message ||
            (typeof chunk.error === 'string' ? chunk.error : JSON.stringify(chunk.error));
          continue;
        }
        const choice = chunk?.choices?.[0];
        const piece =
          readChatContentParts(choice?.delta?.content) ||
          readChatContentParts(choice?.message?.content) ||
          (typeof choice?.text === 'string' ? choice.text : '');
        if (piece) out += piece;
      } catch (_) {
        /* ignore malformed SSE chunk */
      }
    }
    if (out) return out;
    if (errMsg) throw new Error(errMsg);
  }

  let data: any;
  try {
    data = JSON.parse(trimmed);
  } catch (_) {
    throw new Error('API 返回了非 JSON 响应: ' + trimmed.slice(0, 200));
  }
  if (data?.error) {
    throw new Error(
      data.error?.message || (typeof data.error === 'string' ? data.error : JSON.stringify(data.error)),
    );
  }

  const choice = data?.choices?.[0];
  if (choice) {
    const content = readChatContentParts(choice.message?.content);
    if (content) return content;
    if (typeof choice.text === 'string') return choice.text;
    if (choice.message && typeof choice.message.content === 'string') return choice.message.content;
  }
  if (typeof data?.output_text === 'string') return data.output_text;
  if (Array.isArray(data?.content)) {
    const content = readChatContentParts(data.content);
    if (content) return content;
  }
  if (Array.isArray(data?.candidates?.[0]?.content?.parts)) {
    const content = readChatContentParts(data.candidates[0].content.parts);
    if (content) return content;
  }
  throw new Error('API 响应中未找到有效内容: ' + trimmed.slice(0, 200));
}

/** 直连 OpenAI 兼容接口，绕过酒馆 generateRaw 全局事件门控（向量召回冲突等） */
export async function directFetchChat(
  cfg: DirectFetchConfig,
  prompt: string,
  jsonSchema?: DirectFetchSchema | null,
): Promise<string> {
  if (typeof fetch !== 'function') {
    const err = new Error('fetch 不可用') as DirectFetchError;
    err.__wxhlNetworkErr = true;
    throw err;
  }
  const urls = resolveChatUrls(cfg.url);
  if (!urls.length) throw new Error('API URL 格式无效');

  const body: Record<string, any> = {
    model: String(cfg.model || '').trim(),
    messages: [{ role: 'user', content: prompt }],
    stream: false,
  };
  if (jsonSchema) {
    body.response_format = {
      type: 'json_schema',
      json_schema: {
        name: jsonSchema.name,
        strict: true,
        schema: sanitizeJsonSchema(jsonSchema.value),
      },
    };
  }

  const timeoutMs = Math.max(Number(cfg.timeout) || 0, 180000);
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json, text/event-stream',
    Authorization: 'Bearer ' + String(cfg.apiKey || '').trim(),
  };

  let lastHttpErr: DirectFetchError | null = null;
  for (let i = 0; i < urls.length; i++) {
    const targetUrl = urls[i];
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    let res: Response | undefined;
    let rawText = '';
    try {
      res = await fetch(targetUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
        signal: controller?.signal,
      });
      rawText = await res.text();
    } catch (e: any) {
      if (controller?.signal?.aborted) {
        throw new Error(`直连 API 请求超时 (${Math.round(timeoutMs / 1000)}s)`);
      }
      const err = new Error(e?.message || String(e)) as DirectFetchError;
      if (!res) err.__wxhlNetworkErr = true;
      throw err;
    } finally {
      if (timer) clearTimeout(timer);
    }

    if (!res.ok) {
      let msg = rawText.trim().slice(0, 300);
      try {
        const parsed = JSON.parse(rawText);
        if (parsed?.error?.message) msg = parsed.error.message;
        else if (typeof parsed?.error === 'string') msg = parsed.error;
        else if (typeof parsed?.message === 'string') msg = parsed.message;
      } catch (_) {
        /* keep raw text slice */
      }
      const err = new Error(`HTTP ${res.status}: ${msg || res.statusText || '请求失败'}`) as DirectFetchError;
      err.__wxhlStatus = res.status;
      if ((res.status === 404 || res.status === 405) && i + 1 < urls.length) {
        lastHttpErr = err;
        continue;
      }
      throw err;
    }

    return parseChatResponse(rawText, res.headers.get('content-type') || '');
  }
  throw lastHttpErr || new Error('直连 API 请求失败');
}
