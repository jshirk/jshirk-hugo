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
        const line = item.textContent.trim();
        return /^\d+\./.test(line) ? line : (i + 1) + '. ' + line;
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
  // Save just the checked positions for this tab. Changing the list invalidates them.
  const key = 'practice:' + location.pathname;
  const version = panel.dataset.version;
  const update = () => {
    const checked = inputs.map(el => el.checked);
    const count = checked.filter(Boolean).length;
    panel.querySelector('output').value = count;
    panel.style.setProperty('--progress', (count / inputs.length) * 100 + '%');
    panel.classList.toggle('is-complete', count === inputs.length);
    reset.disabled = !count;
    try {
      if (count) sessionStorage.setItem(key, JSON.stringify({ version, checked }));
      else sessionStorage.removeItem(key);
    } catch { /* Storage is optional. */ }
  };
  try {
    const saved = JSON.parse(sessionStorage.getItem(key));
    if (saved && saved.version === version) {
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
