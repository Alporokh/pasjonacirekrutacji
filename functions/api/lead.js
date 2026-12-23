// POST /api/lead: sends the contact form to the client's mailbox (Resend) and to Telegram.
// Variables (Cloudflare > Settings > Variables and secrets), see README.md:
//   RESEND_API_KEY, LEAD_TO_EMAIL, LEAD_FROM_EMAIL, BOT_TOKEN, CHAT_ID

const FIELDS = [
  ['imie', 'Imię i nazwisko', 120],
  ['firma', 'Firma', 160],
  ['telefon', 'Telefon', 40],
  ['email', 'E-mail', 160],
  ['stanowisko', 'Kogo szukasz?', 1000],
];

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });

const isEmail = (v) => /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(v);

async function sendEmail(env, lead, text) {
  if (!env.RESEND_API_KEY || !env.LEAD_TO_EMAIL || !env.LEAD_FROM_EMAIL) throw new Error('not configured');
  const message = {
    from: `Formularz na stronie <${env.LEAD_FROM_EMAIL}>`,
    to: env.LEAD_TO_EMAIL.split(',').map((v) => v.trim()).filter(Boolean),
    subject: `Nowe zapytanie: ${lead.firma || lead.imie}`,
    text,
  };
  if (isEmail(lead.email)) message.reply_to = lead.email;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(message),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
}

async function sendTelegram(env, text) {
  if (!env.BOT_TOKEN || !env.CHAT_ID) throw new Error('not configured');
  const res = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: env.CHAT_ID, text, link_preview_options: { is_disabled: true } }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
}

export async function onRequestPost({ request, env }) {
  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin) return json({ ok: false }, 403);

  let data;
  try {
    data = await request.formData();
  } catch {
    return json({ ok: false }, 400);
  }

  // Hidden field: people never see it, bots fill it in. Pretend it worked.
  if (data.get('hp_note')) return json({ ok: true });

  const lead = {};
  for (const [key, , max] of FIELDS) {
    const value = data.get(key);
    lead[key] = (typeof value === 'string' ? value : '').replace(/\s+/g, ' ').trim().slice(0, max);
  }
  if (!lead.imie || lead.telefon.replace(/\D/g, '').length < 7) return json({ ok: false }, 422);

  const lines = FIELDS.filter(([key]) => lead[key]).map(([key, label]) => `${label}: ${lead[key]}`);
  const text = ['Nowe zapytanie ze strony pasjonacirekrutacji.pl', '', ...lines].join('\n');

  const results = await Promise.allSettled([sendEmail(env, lead, text), sendTelegram(env, text)]);
  // Log the reason only, never the visitor's data or the keys.
  results.forEach((r, i) => {
    if (r.status === 'rejected') console.error(`lead: ${['email', 'telegram'][i]} failed: ${r.reason.message}`);
  });

  // The lead is safe if at least one channel got it. If both failed, the form asks the visitor to call.
  return results.some((r) => r.status === 'fulfilled') ? json({ ok: true }) : json({ ok: false }, 502);
}
