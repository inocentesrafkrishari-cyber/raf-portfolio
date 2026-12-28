// Runs on Vercel, not in the visitor's browser, so the secret key stays private.
// The settings below come from Vercel > Settings > Environment Variables.
const KEY = process.env.BREVO_API_KEY;
const FROM = process.env.SENDER_EMAIL;

// One entry per funnel: its Brevo list and its email
const FUNNELS = {
  shop: {
    list: Number(process.env.BREVO_LIST_SHOP),
    name: 'Dapithapon (demo by Raf Inocentes)',
    subject: 'Your 10% code',
    text: 'Use WELCOME10 at checkout. It works on your first order.\n\nDapithapon is a sample shop, so nothing is for sale.'
  },
  strongher: {
    list: Number(process.env.BREVO_LIST_STRONGHER),
    name: 'StrongHer (demo by Raf Inocentes)',
    subject: 'Your 7-day plan is inside',
    text: 'Here is your 7-day home plan:\nhttps://HOST/strongher-plan.html\n\nDay 1 takes about ten minutes. Do it in whatever you are wearing.\n\nPlease check with your doctor first if you are pregnant, injured or have a health condition.\n\nStrongHer is a sample program I made to show how a fitness funnel works.'
  }
};
const ready = f => Boolean(KEY && FROM && f.list);

function brevo(path, data) {
  return fetch('https://api.brevo.com/v3/' + path, {
    method: 'POST',
    headers: { 'api-key': KEY, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify(data)
  });
}
const reason = r => r.json().catch(() => ({}));

module.exports = async (req, res) => {
  if (req.method === 'GET') return res.status(200).json({ ready: Object.keys(FUNNELS).filter(k => ready(FUNNELS[k])) });
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });

  // Only accept forms sent from this website
  let from = '';
  try { from = new URL(req.headers.origin).host; } catch {}
  if (from !== req.headers.host) return res.status(403).json({ error: 'origin' });

  const body = req.body || {};
  const funnel = Object.hasOwn(FUNNELS, body.funnel) ? FUNNELS[body.funnel] : null;
  if (!funnel || !ready(funnel)) return res.status(503).json({ error: 'not-ready' });
  if (body.website) return res.status(200).json({ ok: true });   // hidden box: only bots fill it in
  const email = String(body.email || '').trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)) return res.status(400).json({ error: 'email' });

  try {
    // 1. Save the lead. It's fine if we already know this person from another funnel.
    const saved = await brevo('contacts', { email });
    if (!saved.ok && (await reason(saved)).code !== 'duplicate_parameter') throw new Error('saving failed ' + saved.status);

    // 2. Add them to this funnel's list. Brevo refuses a second time, so nobody gets the email twice.
    const added = await brevo('contacts/lists/' + funnel.list + '/contacts/add', { emails: [email] });
    if (!added.ok) {
      if (/already in list/i.test((await reason(added)).message)) return res.status(200).json({ ok: true, again: true });
      throw new Error('adding to list failed ' + added.status);
    }

    // 3. Send the welcome email
    const sent = await brevo('smtp/email', {
      sender: { name: funnel.name, email: FROM },
      to: [{ email }],
      subject: funnel.subject,
      textContent: funnel.text.replace('HOST', req.headers.host) +
        '\n\nYou got this because someone entered your email on ' + req.headers.host +
        '. This is the only email you will get. To have your address deleted, reply with the word DELETE.\n\nRaf Inocentes'
    });
    if (!sent.ok) throw new Error('sending failed ' + sent.status);
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('Sign-up problem:', err.message);
    return res.status(502).json({ error: 'back-end' });
  }
};
