// Only enhance the existing text. No visitor data leaves the page.
(() => {
  const prompt = document.querySelector('.article-prompt');
  if (prompt) {
    const list = prompt.querySelector('ol');
    const button = prompt.querySelector('button');
    const label = button.querySelector('span');
    const original = label.textContent;
    let timer;
    button.hidden = false;
    button.addEventListener('click', async () => {
      clearTimeout(timer);
      label.textContent = original;
      const text = Array.from(list.children, (item, i) => (i + 1) + '. ' + item.textContent.trim()).join('\n');
      try {
        await navigator.clipboard.writeText(text);
        label.textContent = button.dataset.copied;
        timer = setTimeout(() => { label.textContent = original; }, 2500);
      } catch {
        // A browser that denies clipboard access can still select the prompt for manual copying.
        const range = document.createRange();
        range.selectNodeContents(list);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
      }
    });
  }

  const sheet = document.querySelector('.article-questions');
  if (sheet) {
    const update = () => {
      sheet.querySelector('output').value = sheet.querySelectorAll('input:checked').length;
    };
    sheet.querySelector('.question-count').hidden = false;
    sheet.addEventListener('change', update);
    window.addEventListener('pageshow', update);
    update();
    const print = sheet.querySelector('button');
    print.hidden = false;
    print.addEventListener('click', () => {
      document.body.classList.add('print-questions');
      window.print();
    });
    window.addEventListener('afterprint', () => document.body.classList.remove('print-questions'));
  }
})();
