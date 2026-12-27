// Cloudflare Worker: receives a meal photo and returns a calorie and protein estimate from Claude.
// Secrets (set in the Cloudflare dashboard, never in this file): ANTHROPIC_API_KEY, FAMILY_CODE.
// Optional variable: MODEL.
const ORIGIN = 'https://alonitach-a11y.github.io';
const MAX_BODY = 2_000_000;

const SCHEMA = {
  type: 'object', additionalProperties: false, required: ['items'],
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false, required: ['name', 'grams', 'kcal', 'protein'],
        properties: { name: { type: 'string' }, grams: { type: 'number' }, kcal: { type: 'number' }, protein: { type: 'number' } },
      },
    },
  },
};

const PROMPT = `Estimate the food in this meal photo. For each food or drink give a short Hebrew name,
the portion in grams, and the calories and protein grams for that portion.
Include cooking oil, sauces and dressings that are likely present. Use typical Israeli portions.
If there is no food in the photo, return an empty list.`;

const reply = (status, body) => new Response(body === null ? null : JSON.stringify(body), {
  status,
  headers: {
    'content-type': 'application/json; charset=utf-8',
    'access-control-allow-origin': ORIGIN,
    'access-control-allow-headers': 'content-type, x-family-code',
    'access-control-allow-methods': 'POST, OPTIONS',
  },
});

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return reply(204, null);
    if (request.method !== 'POST') return reply(405, { error: 'method' });
    const code = decodeURIComponent(request.headers.get('x-family-code') || '');
    if (!env.FAMILY_CODE || code !== env.FAMILY_CODE) return reply(401, { error: 'code' });

    const text = await request.text();
    if (text.length > MAX_BODY) return reply(413, { error: 'size' });
    let body;
    try { body = JSON.parse(text); } catch { return reply(400, { error: 'json' }); }
    if (typeof body.image !== 'string' || !body.image) return reply(400, { error: 'image' });
    const note = String(body.note || '').slice(0, 300);

    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({
        model: env.MODEL || 'claude-haiku-5-5',
        max_tokens: 4000,
        output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
        messages: [{ role: 'user', content: [
          { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: body.image } },
          { type: 'text', text: note ? `${PROMPT}\nThe person added: ${note}` : PROMPT },
        ] }],
      }),
    });
    if (!res.ok) {
      console.log('API error', res.status, await res.text());
      return reply(502, { error: 'api', status: res.status });
    }
    const message = await res.json();
    if (message.stop_reason !== 'end_turn') return reply(502, { error: 'incomplete' });
    try {
      const { items } = JSON.parse(message.content.find((b) => b.type === 'text').text);
      return reply(200, { items });
    } catch {
      return reply(502, { error: 'incomplete' });
    }
  },
};
