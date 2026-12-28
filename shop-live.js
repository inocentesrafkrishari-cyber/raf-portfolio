// Makes the shop's email form real. If the back end isn't set up, the page stays a demo.
(async () => {
  const form = document.getElementById('join'), box = document.getElementById('join-email');
  const msg = document.getElementById('join-ok'), button = form.querySelector('button');
  let ready = false;
  try { ready = (await (await fetch('/api/subscribe')).json()).ready; } catch {}
  if (!ready) return;

  const note = document.createElement('p');
  note.className = 'note';
  note.textContent = 'This form is real. It saves your email and sends you one message.';
  form.append(note);
  form.previousElementSibling.querySelector('p').textContent = 'Enter your email and the code arrives in your inbox.';
  document.querySelector('#be-body .note').textContent = 'Only the 10% code email is really sent. Everything else here is a demo.';

  const trap = document.createElement('input');       // people never see this box
  trap.name = 'website'; trap.tabIndex = -1; trap.autocomplete = 'off'; trap.hidden = true;
  form.append(trap);

  form.addEventListener('submit', async () => {
    button.disabled = true; msg.textContent = 'Sending...';
    let text = "The email didn't go out, but WELCOME10 still works in this demo.";
    try {
      const r = await fetch('/api/subscribe', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: box.value, website: trap.value }) });
      const data = await r.json();
      if (data.ok) text = data.again ? 'You already signed up. Your code is WELCOME10.' : 'Check your inbox, and your spam folder too. Your code is WELCOME10.';
      if (data.error === 'email') text = "That email doesn't look right. Check it and try again.";
    } catch {}
    msg.textContent = text; button.disabled = false;
  });
})();
