// Makes a sign-up form real. If the back end isn't set up yet, the page stays a demo.
// Each page tells this file which form to use through the data- settings on its script tag.
{
  const set = document.currentScript.dataset;
  const form = document.getElementById(set.form), msg = document.getElementById(set.msg);
  const box = form.querySelector('[type=email]'), button = form.querySelector('button');
  const start = async () => {
    const info = await (await fetch('/api/subscribe')).json();
    if (!info.ready || !info.ready.includes(set.funnel)) return;
    let note = form.querySelector('.note');
    if (!note) { note = document.createElement('p'); note.className = 'note'; form.append(note); }
    note.textContent = 'This form is real. It saves your email and sends you one message.';
    document.querySelector('#be-body .note').textContent = 'Only the first email is really sent. Everything else here is a demo.';
    const trap = document.createElement('input');     // people never see this box
    trap.tabIndex = -1; trap.autocomplete = 'off'; trap.hidden = true;
    form.append(trap);
    form.addEventListener('submit', async () => {
      button.disabled = true; msg.textContent = 'Sending...';
      let text = set.fail;
      try {
        const r = await fetch('/api/subscribe', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ funnel: set.funnel, email: box.value, website: trap.value }) });
        const data = await r.json();
        if (data.ok) text = data.again ? set.again : set.ok;
      } catch {}
      msg.textContent = text; button.disabled = false;
    });
  };
  start().catch(() => {});                             // no back end: keep the demo
}
