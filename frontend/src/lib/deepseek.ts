const API_KEY_STORAGE = 'deepseek_api_key';

export function getApiKey(): string | null {
  if (typeof window === 'undefined') return null;
  try { return localStorage.getItem(API_KEY_STORAGE); } catch { return null; }
}

export function setApiKey(key: string) {
  try { localStorage.setItem(API_KEY_STORAGE, key.trim()); } catch {}
}

export function clearApiKey() {
  try { localStorage.removeItem(API_KEY_STORAGE); } catch {}
}

export async function testApiKey(key: string): Promise<{ ok: boolean; message: string }> {
  try {
    const res = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [{ role: 'user', content: 'Reply with only: OK' }],
        max_tokens: 5,
        stream: false,
      }),
    });
    if (!res.ok) {
      const text = await res.text();
      return { ok: false, message: `HTTP ${res.status}: ${text.slice(0, 200)}` };
    }
    const data = await res.json();
    return { ok: true, message: data.choices?.[0]?.message?.content || 'OK' };
  } catch (e: any) {
    return { ok: false, message: `خطای شبکه: ${e.message}` };
  }
}

export async function chatWithDeepSeek(
  messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>,
  onChunk?: (text: string) => void
): Promise<string> {
  const key = getApiKey();
  if (!key) throw new Error('کلید API تنظیم نشده. به تنظیمات بروید.');

  const res = await fetch('https://api.deepseek.com/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({ model: 'deepseek-chat', messages, stream: !!onChunk }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`HTTP ${res.status}: ${text.slice(0, 300)}`);
  }

  if (!onChunk) {
    const data = await res.json();
    return data.choices?.[0]?.message?.content || '';
  }

  const reader = res.body?.getReader();
  if (!reader) throw new Error('Stream reader unavailable');
  const decoder = new TextDecoder();
  let fullText = '';
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';
    for (const line of lines) {
      if (!line.startsWith('data: ')) continue;
      const data = line.slice(6).trim();
      if (data === '[DONE]') continue;
      try {
        const json = JSON.parse(data);
        const delta = json.choices?.[0]?.delta?.content || '';
        if (delta) { fullText += delta; onChunk(fullText); }
      } catch {}
    }
  }
  return fullText;
}