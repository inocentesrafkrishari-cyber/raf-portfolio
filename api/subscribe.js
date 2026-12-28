// Runs on Vercel, not in the visitor's browser, so the secret key stays private.
// The settings below come from Vercel > Settings > Environment Variables.
const KEY = process.env.BREVO_API_KEY;
const FROM = process.env.SENDER_EMAIL;
const LIST = Number(process.env.BREVO_LIST_ID);

function brevo(path, data) {
  return fetch('https://api.brevo.com/v3/' + path, {
    method: 'POST',
    headers: { 'api-key': KEY, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify(data)
  });
}

module.exports = async (req, res) => {
  const ready = Boolean(KEY && FROM);
  if (req.method === 'GET') return res.status(200).json({ ready });
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  if (!ready) return res.status(503).json({ error: 'not-ready' });

  // Only accept forms sent from this website
  let from = '';
  try { from = new URL(req.headers.origin).host; } catch {}
  if (from !== req.headers.host) return res.status(403).json({ error: 'origin' });

  const body = req.body || {};
  if (body.website) return res.status(200).json({ ok: true });   // hidden box: only bots fill it in
  const email = String(body.email || '').trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)) return res.status(400).json({ error: 'email' });

  try {
    // 1. Save the lead. A repeat sign-up is refused here, so nobody gets the email twice.
    const saved = await brevo('contacts', LIST ? { email, listIds: [LIST] } : { email });
    if (!saved.ok) {
      const why = await saved.json().catch(() => ({}));
      if (why.code === 'duplicate_parameter') return res.status(200).json({ ok: true, again: true });
      console.error('Saving failed', saved.status, why.code);
      return res.status(502).json({ error: 'save' });
    }
    // 2. Send the welcome email
    const sent = await brevo('smtp/email', {
      sender: { name: 'Dapithapon (demo by Raf Inocentes)', email: FROM },
      to: [{ email }],
      subject: 'Your 10% code',
      textContent: 'Use WELCOME10 at checkout. It works on your first order.\n\n' +
        'Dapithapon is a sample shop, so nothing is for sale. You got this because someone entered your email at ' +
        'https://' + req.headers.host + '/shop-funnel.html\n\n' +
        'This is the only email you will get. To have your address deleted, reply with the word DELETE.\n\nRaf Inocentes'
    });
    if (!sent.ok) {
      console.error('Sending failed', sent.status);
      return res.status(502).json({ error: 'send' });
    }
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('Brevo could not be reached', err.message);
    return res.status(502).json({ error: 'network' });
  }
};
