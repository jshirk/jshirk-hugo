// The small calculators inside articles (layouts/shortcodes/calculator.html).
// Everything happens on the page. Nothing is sent anywhere.
(() => {
  const whole = n => Math.round(n).toLocaleString('en-US');
  const money = n => '$' + (n < 100 && n % 1 ? n.toFixed(2) : whole(n));
  const plural = (n, word) => n.toLocaleString('en-US') + ' ' + word + (n === 1 ? '' : 's');

  const kinds = {
    // 15 grams of water for every gram of coffee, and 50 g with 750 g fills 3 mugs
    coffee(form, set) {
      const mugs = +form.elements.mugs.value;
      form.querySelectorAll('.calc-mugs label').forEach((label, i) => label.classList.toggle('is-full', i < mugs));
      set('coffee', whole(mugs * 250 / 15));
      set('water', whole(mugs * 250));
    },
    subscription(form, set) {
      const mode = form.elements.mode.value;
      let fields;
      form.querySelectorAll('[data-mode]').forEach(group => {
        group.hidden = group.dataset.mode !== mode;
        if (!group.hidden) fields = group.querySelectorAll('input');
      });
      const [price, years] = [...fields].map(input => Math.max(0, +input.value || 0));
      if (mode === 'monthly') {
        set('total', money(price * 12 * years));
        set('note', 'over ' + plural(years, 'year'));
      } else {
        set('total', years ? money(price / years / 12) + ' a month' : money(price));
        set('note', years ? 'or ' + money(price / years) + ' a year' : 'all at once');
      }
    },
    seed(form, set) {
      const minutes = +form.elements.minutes.value;
      const hours = Math.round(minutes * 365 / 60);
      form.style.setProperty('--grown', minutes / 60);
      set('minutes', minutes);
      set('hours', plural(hours, 'hour'));
      const days = Math.round(hours / 8);
      set('note', 'in a year' + (days > 1 ? ', like ' + days + ' full workdays' : ''));
    },
  };

  document.querySelectorAll('[data-calc]').forEach(form => {
    const set = (name, text) => {
      const out = form.querySelector('[data-out="' + name + '"]');
      if (out.textContent !== String(text)) out.textContent = text;
    };
    const update = () => kinds[form.dataset.calc](form, set);
    form.addEventListener('input', update);
    form.addEventListener('submit', event => event.preventDefault());
    // A page restored from history can bring back the numbers the reader left
    window.addEventListener('pageshow', update);
    update();
    form.hidden = false;
  });
})();
