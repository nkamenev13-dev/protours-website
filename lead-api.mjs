import nodemailer from 'nodemailer';
import { createHash } from 'node:crypto';
import { email as originalRecipient } from './content.mjs';

export const notificationRecipient = 'nkamenev13@gmail.com';
export const notificationSubject = '[ProTours] Новая заявка';
export function smtpConfigured(env = process.env) {
  return Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASSWORD);
}
export function createMailer(env = process.env, fetcher = fetch) {
  if (env.RESEND_API_KEY && env.EMAIL_FROM) return {
    async sendMail({ from, to, replyTo, subject, text, idempotencyKey }) {
      const response = await fetcher('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json',
          ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}) },
        body: JSON.stringify({ from, to: [to], ...(replyTo ? { reply_to: replyTo } : {}), subject, text }),
        signal: AbortSignal.timeout(15000),
      });
      const result = await response.json();
      if (!response.ok || !result.id) throw new Error('email_api_failed');
      return { accepted: [to] };
    },
  };
  if (!smtpConfigured(env)) return null;
  return nodemailer.createTransport({
    host: env.SMTP_HOST, port: Number(env.SMTP_PORT || 465),
    secure: Number(env.SMTP_PORT || 465) === 465, requireTLS: true,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD },
    connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000,
  });
}
const json = (res, code, payload) => {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' });
  res.end(JSON.stringify(payload));
};
export function createLeadHandler({ tours, mailer = createMailer(), from = process.env.EMAIL_FROM || process.env.SMTP_FROM || process.env.SMTP_USER, now = Date.now, log = console.info }) {
  const requests = new Map();
  const rates = new Map();
  return async (req, res, url) => {
    if (url.pathname === '/api/form-config' && req.method === 'GET') {
      json(res, 200, { enabled: Boolean(mailer), whatsappNumber: /^\d{8,15}$/.test(process.env.PROTOURS_WHATSAPP_NUMBER || '') ? process.env.PROTOURS_WHATSAPP_NUMBER : '' });
      return true;
    }
    if (url.pathname !== '/api/leads') return false;
    if (req.method !== 'POST') { json(res, 405, { error: 'method' }); return true; }
    const origin = req.headers.origin;
    const host = req.headers.host;
    const allowed = ['https://www.protours.fr', ...(/^(?:localhost|127\.0\.0\.1)(?::\d+)?$/.test(host || '') ? [`http://${host}`] : [])];
    if (!origin || !allowed.includes(origin) || req.headers['content-type']?.split(';')[0] !== 'application/json') {
      json(res, 403, { error: 'origin' }); return true;
    }
    if (!mailer) { json(res, 503, { error: 'email_unavailable' }); return true; }
    let data;
    try {
      let raw = '';
      for await (const chunk of req) {
        raw += chunk;
        if (Buffer.byteLength(raw) > 12000) { json(res, 413, { error: 'size' }); return true; }
      }
      data = JSON.parse(raw);
    } catch { json(res, 400, { error: 'body' }); return true; }
    if (!data || typeof data !== 'object' || Array.isArray(data)) { json(res, 400, { error: 'body' }); return true; }
    const clean = (key, max) => typeof data[key] === 'string' && data[key].length <= max && !/[\r\n\0]/.test(data[key]) ? data[key].trim() : '';
    const id = clean('id', 36), slug = clean('tour_slug', 60), language = clean('language', 2);
    const name = clean('name', 120), phone = clean('phone', 40), address = clean('email', 160), date = clean('date', 10);
    const notes = typeof data.notes === 'string' && data.notes.length <= 700 ? data.notes.replaceAll('\0', '') : '';
    const tour = tours[slug];
    const extras = data.extras ?? [];
    const validExtras = Array.isArray(extras) && extras.length <= 10 && new Set(extras).size === extras.length && extras.every(id => typeof id === 'string' && tour?.options?.some(option => option.id === id));
    const participants = Number(data.travellers);
    const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date;
    if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id) || !tour || !['en', 'fr'].includes(language) || !name || !phone ||
        !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(address) || !validDate || date < new Date(now()).toISOString().slice(0, 10) ||
        !Number.isInteger(participants) || participants < tour.minimum || participants > (tour.maximum || 99) ||
        !validExtras || (tour.sizes?.length && !tour.sizes.includes(participants)) || (data.notes != null && (typeof data.notes !== 'string' || data.notes.length > 700)) || data.website) {
      json(res, 400, { error: 'fields' }); return true;
    }
    for (const [key, entry] of requests) if (now() - entry.time > 86400000) requests.delete(key);
    const fingerprint = createHash('sha256').update(JSON.stringify([slug, language, name, phone, address, date, participants, notes, [...extras].sort()])).digest('hex');
    if (requests.has(id)) {
      const saved = requests.get(id);
      if (saved.fingerprint !== fingerprint) json(res, 409, { error: 'id_conflict' });
      else json(res, await saved.result ? 200 : 502, await saved.result ? { success: true, id } : { error: 'send_failed' });
      return true;
    }
    const ip = req.socket.remoteAddress || 'unknown';
    for (const [key, value] of rates) if (now() - value.start > 600000) rates.delete(key);
    const rate = rates.get(ip) || { start: now(), count: 0 };
    if (++rate.count > 10 || requests.size >= 5000) { json(res, 429, { error: 'rate' }); return true; }
    rates.set(ip, rate);
    const title = tour[language] || tour.en;
    const options = extras.map(id => tour.options.find(option => option.id === id));
    const supplement = options.reduce((sum, option) => sum + option.price, 0);
    const basePrice = tour.tiers?.[participants];
    const priceLines = options.map(option => `${option[language] || option.en}: EUR ${option.price} per group`);
    if (basePrice != null) priceLines.push(`Tour rate per person: EUR ${basePrice}`, `Group extras: EUR ${supplement}`, `Group total: EUR ${basePrice * participants + supplement}`);
    const result = (async () => {
      try {
        const receipt = await mailer.sendMail({
          from, to: originalRecipient, replyTo: address, idempotencyKey: `lead/${id}`,
          subject: `[ProTours] Booking request ${id}`,
          text: `Tour: ${title}\nRequest ID: ${id}\nDate: ${date}\nTravellers: ${participants}\n${priceLines.join('\n')}\nTour language: English\nWebsite language: ${language}\nName: ${name}\nPhone: ${phone}\nEmail: ${address}\nComments: ${notes}`,
        });
        if (!receipt.accepted?.map(String).some(value => value.toLowerCase() === originalRecipient)) throw new Error('recipient_not_accepted');
        log(JSON.stringify({ event: 'lead_accepted', id, tour_slug: slug }));
      } catch {
        log(JSON.stringify({ event: 'lead_send_failed', id }));
        return false;
      }
      // Separate minimal notification. Never attach/forward the original message.
      Promise.resolve().then(() => mailer.sendMail({ from, to: notificationRecipient, subject: notificationSubject, text: `Tour: ${title}\nRequest ID: ${id}`, idempotencyKey: `notification/${id}` }))
        .then(receipt => {
          const accepted = receipt.accepted?.map(String).includes(notificationRecipient);
          log(JSON.stringify({ event: accepted ? 'lead_notification_accepted' : 'lead_notification_failed', id }));
        }).catch(() => log(JSON.stringify({ event: 'lead_notification_failed', id })));
      return true;
    })();
    requests.set(id, { fingerprint, result, time: now() });
    const sent = await result;
    json(res, sent ? 200 : 502, sent ? { success: true, id } : { error: 'send_failed' });
    return true;
  };
}
