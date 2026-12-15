import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { createLeadHandler, createMailer, notificationRecipient, notificationSubject } from './lead-api.mjs';

const apiCalls = [];
const apiMailer = createMailer({ RESEND_API_KEY: 'test-key', EMAIL_FROM: 'forms@protours.fr' }, async (url, options) => {
  apiCalls.push({ url, options });
  return { ok: true, json: async () => ({ id: 'provider-id' }) };
});
assert.deepEqual(await apiMailer.sendMail({ from: 'forms@protours.fr', to: 'contact@protours.fr', replyTo: 'test@example.com', subject: 'Test', text: 'Test', idempotencyKey: 'lead/test' }), { accepted: ['contact@protours.fr'] });
assert.equal(apiCalls[0].url, 'https://api.resend.com/emails');
assert.equal(apiCalls[0].options.headers['Idempotency-Key'], 'lead/test');
assert.equal(JSON.parse(apiCalls[0].options.body).reply_to, 'test@example.com');
for (const response of [{ ok: false, json: async () => ({ message: 'rejected' }) }, { ok: true, json: async () => ({}) }]) {
  const failing = createMailer({ RESEND_API_KEY: 'test-key', EMAIL_FROM: 'forms@protours.fr' }, async () => response);
  await assert.rejects(() => failing.sendMail({ to: 'contact@protours.fr' }), /email_api_failed/);
}
assert.equal(createMailer({}), null);

const messages = [], logs = [];
let failOriginal = false, failNotification = false;
const handler = createLeadHandler({
  tours: { champagne: { en: 'Champagne tour', fr: 'Excursion Champagne', minimum: 2, sizes: [2, 3] } },
  from: 'forms@protours.fr', log: message => logs.push(JSON.parse(message)),
  mailer: { async sendMail(mail) {
    if (mail.to === 'contact@protours.fr' && failOriginal || mail.to === notificationRecipient && failNotification) throw new Error('test failure');
    messages.push(mail); return { accepted: [mail.to] };
  } },
});
const server = createServer((req, res) => handler(req, res, new URL(req.url, 'http://localhost')));
server.listen(0, '127.0.0.1'); await once(server, 'listening');
const origin = `http://127.0.0.1:${server.address().port}`;
const body = { id: randomUUID(), tour_slug: 'champagne', language: 'en', name: 'TEST ONLY', phone: '+33100000000', email: 'test@example.com', date: '2099-01-01', travellers: 2, notes: 'Private test comment', website: '' };
const post = (data = body, sender = origin) => fetch(origin + '/api/leads', { method: 'POST', headers: { Origin: sender, 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
try {
  const results = await Promise.all([post(), post()]);
  assert(results.every(result => result.status === 200));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(messages.filter(mail => mail.to === 'contact@protours.fr').length, 1);
  const notice = messages.find(mail => mail.to === notificationRecipient);
  assert.equal(notice.subject, notificationSubject);
  assert.equal(notice.text, `Tour: Champagne tour\nRequest ID: ${body.id}`);
  assert(!notice.replyTo && !notice.attachments && !notice.html);
  for (const privateValue of [body.name, body.phone, body.email, body.notes]) assert(!JSON.stringify(notice).includes(privateValue));
  assert.equal((await post({ ...body, name: 'changed' })).status, 409);
  assert.equal((await post({ ...body, id: randomUUID(), travellers: 1 })).status, 400);
  assert.equal((await post(null)).status, 400);
  assert.equal((await post(body, 'https://other.example')).status, 403);
  failNotification = true;
  assert.equal((await post({ ...body, id: randomUUID(), language: 'fr' })).status, 200);
  await new Promise(resolve => setImmediate(resolve));
  assert(logs.some(item => item.event === 'lead_notification_failed'));
  failOriginal = true;
  assert.equal((await post({ ...body, id: randomUUID() })).status, 502);
  assert.equal(messages.filter(mail => mail.to === notificationRecipient).length, 1);
} finally { await new Promise(resolve => server.close(resolve)); }

// Optional extras are allowlisted per tour and charged once per group by the server.
const extraMessages = [];
const extraHandler = createLeadHandler({ tours: { bruges: { en: 'Bruges', fr: 'Bruges', minimum: 2, sizes: [2, 3], tiers: { 2: 350, 3: 320 }, options: [{ id: 'local-guide', en: 'Full-day guide', fr: 'Guide pour toute la journée', price: 250 }] } }, from: 'forms@protours.fr', log() {}, mailer: { async sendMail(mail) { extraMessages.push(mail); return { accepted: [mail.to] }; } } });
const extraServer = createServer((req, res) => extraHandler(req, res, new URL(req.url, 'http://localhost')));
extraServer.listen(0, '127.0.0.1'); await once(extraServer, 'listening');
const extraOrigin = `http://127.0.0.1:${extraServer.address().port}`;
const extraPost = data => fetch(extraOrigin + '/api/leads', { method: 'POST', headers: { Origin: extraOrigin, 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, id: randomUUID(), tour_slug: 'bruges', ...data }) });
try {
  assert.equal((await extraPost({ extras: ['local-guide'], total: 1, extraPrice: 1 })).status, 200);
  await new Promise(resolve => setImmediate(resolve));
  const original = extraMessages.find(mail => mail.to === 'contact@protours.fr');
  assert(original.text.includes('Full-day guide: EUR 250 per group'));
  assert(original.text.includes('Group total: EUR 950'));
  assert(!extraMessages.find(mail => mail.to === notificationRecipient).text.includes('guide'));
  assert.equal((await extraPost({ extras: ['unknown'] })).status, 400);
  assert.equal((await extraPost({ extras: ['local-guide', 'local-guide'] })).status, 400);
  assert.equal((await extraPost({ extras: 'local-guide' })).status, 400);
  assert.equal((await extraPost({ extras: [], travellers: 3 })).status, 200);
  assert(extraMessages.some(mail => mail.text.includes('Group total: EUR 960')));
} finally { await new Promise(resolve => extraServer.close(resolve)); }

// Test the actual consent-gated event handlers without contacting Google.
for (const consent of ['denied', 'granted']) {
  const listeners = new Map(), sent = [], store = new Map();
  const node = { hidden: true, addEventListener() {}, querySelectorAll: () => [], querySelector: () => ({ focus() {} }), focus() {} };
  const context = {
    window: { dataLayer: [] }, location: { hash: '', origin: 'https://www.protours.fr', pathname: '/en/champagne.html' },
    document: { cookie: '', querySelector: () => node, getElementById: () => null, createElement: () => ({}), head: { append() {} }, addEventListener: (name, fn) => listeners.set(name, fn) },
    localStorage: { getItem: () => JSON.stringify({ choice: consent, time: Date.now() }) },
    sessionStorage: { getItem: key => store.get(key), setItem: (key, value) => store.set(key, value) },
    Date, Set,
  };
  vm.runInNewContext(await readFile(new URL('./assets/analytics.js', import.meta.url), 'utf8'), context);
  context.window.gtag = (...args) => sent.push(args);
  const detail = { id: body.id, tour_slug: 'champagne', language: 'en', email: body.email };
  listeners.get('protours:lead-success')({ detail });
  listeners.get('protours:lead-success')({ detail });
  listeners.get('protours:whatsapp-click')({ detail: { ...detail, language: 'fr' } });
  assert.equal(sent.filter(item => item[1] === 'generate_lead').length, consent === 'granted' ? 1 : 0);
  assert.equal(sent.filter(item => item[1] === 'whatsapp_click').length, consent === 'granted' ? 1 : 0);
  assert(!JSON.stringify(sent).includes(body.email));
  if (consent === 'granted') assert.deepEqual(Object.keys(sent[0][2]).sort(), ['language', 'tour_slug']);
}
console.log('PASS: original recipient preserved; minimal separate notification; notification failure isolated; duplicate submission suppressed; invalid and cross-origin requests rejected; consent, analytics deduplication and PII allowlist verified. No real emails sent.');
