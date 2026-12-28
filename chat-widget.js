// The chat window for Raf's assistant. It only appears once the back end has its key.
(async () => {
  try { if (!(await (await fetch('/api/chat')).json()).ready) return; } catch { return; }
  const css = document.createElement('style');
  css.textContent = `#rc-open{position:fixed;left:20px;bottom:20px;z-index:60;width:auto;box-shadow:0 8px 28px rgba(0,0,0,.2)}
#rc{position:fixed;left:20px;bottom:20px;z-index:70;width:min(380px,calc(100vw - 32px));height:min(560px,calc(100dvh - 40px));display:flex;flex-direction:column;background:var(--surface);color:var(--ink);border:1px solid var(--line);border-radius:22px;box-shadow:0 20px 60px rgba(0,0,0,.25);overflow:hidden}
#rc[hidden],#rc-open[hidden]{display:none}#rc header{display:flex;justify-content:space-between;gap:12px;align-items:center;padding:16px 18px;border-bottom:1px solid var(--line)}#rc header b{display:block}#rc header small{color:var(--muted);font-size:13px}
#rc button{font:600 15px var(--f-body,Inter,sans-serif);cursor:pointer}#rc-x{min-width:44px;min-height:44px;border:0;background:none;color:var(--ink)}
#rc-log{flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:10px}#rc-log p{margin:0;padding:11px 14px;border-radius:16px;max-width:86%;font-size:15.5px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere;background:var(--bg-2)}#rc-log p.me{align-self:flex-end;background:var(--accent);color:#fff}#rc-log p.wait{color:var(--muted)}
#rc-log .note{margin:0;padding:14px;border:1.5px solid var(--accent);border-radius:16px;font-size:15px;color:var(--ink)}#rc-log .note p{background:none;padding:0;max-width:none;margin-bottom:10px}#rc-log .note a{display:inline-block;padding:11px 18px;border-radius:999px;background:var(--accent);color:#fff;font-weight:600}
#rc form{display:flex;gap:8px;padding:12px;border-top:1px solid var(--line)}#rc input{flex:1;min-width:0;font:16px Inter,sans-serif;padding:11px 14px;border:1.5px solid var(--line-2);border-radius:999px;background:var(--bg);color:var(--ink)}#rc form button{border:0;border-radius:999px;padding:0 18px;min-height:46px;background:var(--accent);color:#fff}#rc form button:disabled{opacity:.55}`;
  document.head.append(css);
  const make = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const log = make('div', { id: 'rc-log' }); log.setAttribute('aria-live', 'polite');
  const box = make('input', { id: 'rc-text', maxLength: 600, placeholder: 'Write a message', autocomplete: 'off' }); box.setAttribute('aria-label', 'Your message');
  const send = make('button', { textContent: 'Send' });
  const form = make('form', {}, box, send);
  const close = make('button', { id: 'rc-x', type: 'button', textContent: 'Close' });
  const win = make('section', { id: 'rc', hidden: true }, make('header', {}, make('div', {}, make('b', { textContent: "Raf's assistant" }), make('small', { textContent: 'An AI. Please check important details.' })), close), log, form);
  win.setAttribute('aria-label', 'Chat');
  const open = make('button', { id: 'rc-open', type: 'button', className: 'btn btn--primary', textContent: "Ask Raf's assistant" });
  document.body.append(win, open);

  const chat = [];                                    // every message, oldest first
  const show = (text, who) => { const p = make('p', { textContent: text, className: who || '' }); log.append(p); log.scrollTop = log.scrollHeight; return p; };
  open.onclick = () => { win.hidden = false; open.hidden = true; if (!log.children.length) show("Hi, I'm Raf's AI assistant. Are you looking around, or is there something you'd like to build?"); box.focus(); };
  close.onclick = () => { win.hidden = true; open.hidden = false; open.focus(); };
  win.onkeydown = e => { if (e.key === 'Escape') close.click(); };

  // The visitor's own email app sends the note, so nothing leaves without them
  function note(i) {
    const body = 'Name: ' + i.name + '\nEmail: ' + i.email + '\nWhat I need: ' + i.need + (i.timing ? '\nWhen: ' + i.timing : '');
    const link = make('a', { textContent: 'Send to Raf', href: 'mailto:inocentesrafkrishari@gmail.com?subject=' + encodeURIComponent('Project inquiry from ' + i.name) + '&body=' + encodeURIComponent(body) });
    log.append(make('div', { className: 'note' }, make('p', { textContent: body }), link, make('p', { textContent: 'Opens your email app. You can also write to inocentesrafkrishari@gmail.com' })));
    log.scrollTop = log.scrollHeight;
  }
  form.onsubmit = async e => {
    e.preventDefault();
    const text = box.value.trim(); if (!text || send.disabled) return;
    if (chat.length > 36) { show('This chat is getting long, so Raf is the best person from here: inocentesrafkrishari@gmail.com'); return; }
    box.value = ''; show(text, 'me'); chat.push({ from: 'me', text });
    send.disabled = true; const wait = show('Thinking...', 'wait');
    try {
      const r = await fetch('/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages: chat }) });
      const d = await r.json(); if (!d.text) throw 0;
      wait.remove(); show(d.text); chat.push({ from: 'bot', text: d.text }); if (d.inquiry) note(d.inquiry);
    } catch {
      wait.remove(); chat.pop(); box.value = text;
      show("Sorry, I couldn't answer just now. Please try again, or email Raf at inocentesrafkrishari@gmail.com");
    }
    send.disabled = false; box.focus();
  };
})();
