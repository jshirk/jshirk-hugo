// Progressive enhancements only. No account, analytics or remote storage.
(() => {
  const panel = document.querySelector('.article-questions, .article-prompt');
  if (!panel) return;
  const list = panel.querySelector('ol');
  const items = Array.from(list.children);
  const copy = panel.querySelector('.article-copy');
  if (copy) {
    const label = copy.querySelector('span');
    const original = label.textContent;
    let timer;
    copy.hidden = false;
    copy.addEventListener('click', async () => {
      clearTimeout(timer);
      label.textContent = original;
      const text = items.map((item, i) => {
        const bullets = item.querySelectorAll('.sheet-bullets li');
        const line = (bullets.length ? item.querySelector('label') : item).textContent.trim();
        const title = /^\d+\./.test(line) ? line : (i + 1) + '. ' + line;
        return [title, ...Array.from(bullets, li => '  • ' + li.textContent.trim())].join('\n');
      }).join('\n');
      try {
        await navigator.clipboard.writeText(text);
        label.textContent = copy.dataset.copied;
        timer = setTimeout(() => { label.textContent = original; }, 2500);
      } catch {
        const range = document.createRange();
        range.selectNodeContents(list);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
      }
    });
  }
  if (!panel.classList.contains('article-questions')) return;
  panel.querySelector('.article-print').addEventListener('click', () => {
    document.body.classList.add('print-questions');
    window.print();
  });
  window.addEventListener('afterprint', () => document.body.classList.remove('print-questions'));
  if (panel.classList.contains('idea-picker')) {
    const result = panel.querySelector('.picked-idea');
    const choices = items.map(item => item.querySelector('a'));
    const arrow = panel.querySelector('template');
    let unused = [];
    let last;
    panel.querySelector('.article-pick').addEventListener('click', () => {
      if (!unused.length) unused = choices.slice();
      let index = Math.floor(Math.random() * unused.length);
      if (unused[index] === last && unused.length > 1) index = (index + 1) % unused.length;
      last = unused.splice(index, 1)[0];
      const link = last.cloneNode(true);
      link.append(arrow.content.cloneNode(true));
      result.replaceChildren(link);
    });
    panel.hidden = false;
    return;
  }

  const inputs = Array.from(panel.querySelectorAll('input'));
  const reset = panel.querySelector('.article-reset');
  const status = panel.querySelector('.sheet-status');
  const extras = panel.querySelectorAll('.sheet-why, .sheet-takeoff');
  // Keep just the checked positions, on the reader's own device, so a list can be finished
  // another day. Changing the list invalidates them. A finished list starts over the next time
  // it's needed, at least half a day later: people brew coffee and plan their week again.
  const key = 'practice:' + location.pathname;
  const version = panel.dataset.version;
  const update = event => {
    const checked = inputs.map(el => el.checked);
    const count = checked.filter(Boolean).length;
    panel.querySelector('output').value = count;
    panel.style.setProperty('--progress', (count / inputs.length) * 100 + '%');
    const complete = count === inputs.length;
    panel.classList.toggle('is-complete', complete);
    // Only the last check, not a list that was already finished, gets the little celebration
    panel.classList.toggle('just-finished', complete && event?.type === 'change');
    reset.disabled = !count;
    let saved = false;
    try {
      if (count) {
        localStorage.setItem(key, JSON.stringify({ version, checked, at: Date.now() }));
        saved = true;
      } else localStorage.removeItem(key);
    } catch { /* Storage is optional. */ }
    const message = complete ? status.dataset.done : saved ? status.dataset.saved : '';
    if (status.textContent !== message) status.textContent = message;
    status.hidden = !message;
    extras.forEach(el => { el.hidden = !complete; });
  };
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    const stale = saved && saved.checked.every(Boolean) && Date.now() - saved.at > 432e5;
    if (saved && saved.version === version && !stale) {
      inputs.forEach((input, i) => { input.checked = !!saved.checked[i]; });
    }
  } catch { /* Private browsing can disable storage. */ }
  reset.addEventListener('click', () => {
    inputs.forEach(input => { input.checked = false; });
    update();
    inputs[0].focus();
  });
  panel.addEventListener('change', update);
  const reveal = () => {
    if (location.hash === '#practice-list') panel.open = true;
  };
  panel.querySelector('.question-count').hidden = false;
  panel.querySelector('.sheet-actions').hidden = false;
  window.addEventListener('hashchange', reveal);
  window.addEventListener('pageshow', update);
  reveal();
  update();
})();
