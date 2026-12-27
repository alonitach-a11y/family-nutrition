const test = require('node:test');
const assert = require('node:assert');
const env = { FAMILY_CODE: 'סוד-משפחתי', ANTHROPIC_API_KEY: 'test-key' };
const req = (code, body) => new Request('https://w.example', { method: 'POST', headers: { 'x-family-code': encodeURIComponent(code) }, body });

test('worker checks the code and passes the estimate through', async (t) => {
  const worker = (await import('../server/worker.mjs')).default;
  const items = [{ name: 'ביצה', grams: 55, kcal: 79, protein: 7 }];
  let sent, calls = 0, stop = 'end_turn';
  t.mock.method(global, 'fetch', async (url, options) => {
    calls++; sent = JSON.parse(options.body);
    return Response.json({ stop_reason: stop, content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: JSON.stringify({ items }) }] });
  });
  assert.strictEqual((await worker.fetch(req('wrong', '{}'), env)).status, 401);
  assert.strictEqual((await worker.fetch(req(env.FAMILY_CODE, 'x'), env)).status, 400);
  assert.strictEqual(calls, 0);
  const ok = await worker.fetch(req(env.FAMILY_CODE, JSON.stringify({ image: 'abc', note: 'בלי שמן' })), env);
  assert.deepStrictEqual(await ok.json(), { items });
  assert.strictEqual(sent.model, 'claude-haiku-5-5');
  assert.strictEqual(sent.messages[0].content[0].source.data, 'abc');
  stop = 'max_tokens';
  assert.strictEqual((await worker.fetch(req(env.FAMILY_CODE, '{"image":"abc"}'), env)).status, 502);
});
