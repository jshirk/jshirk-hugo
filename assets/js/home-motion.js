const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');

function play(target) {
    if (!target || !motion.matches) return;
    target.classList.remove('is-playing');
    // Read layout so a repeated interaction can restart the CSS animation.
    target.getBoundingClientRect();
    target.classList.add('is-playing');
}

const logo = document.querySelector('.site-logo');
const logoVisual = logo.querySelector('.logo-visual');
play(logoVisual);
for (const event of ['pointerenter', 'pointerdown', 'focus']) {
    logo.addEventListener(event, () => play(logoVisual));
}

const letter = document.querySelector('[data-home-letter]');
if (letter) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = letter.className;
    button.setAttribute('aria-label', letter.lastElementChild.textContent + '. Open the letter');
    button.append(...letter.childNodes);
    letter.replaceWith(button);

    function syncMotion() {
        button.disabled = !motion.matches;
    }

    button.addEventListener('click', () => play(button));
    document.querySelector('.home-weekly form').addEventListener('submit', () => play(button), true);
    motion.addEventListener('change', syncMotion);
    syncMotion();
}

const band = document.getElementById('quotes');
if (band) {
    const pages = [...band.querySelectorAll('figure')];
    const stack = band.querySelector('.selections');
    const nav = band.querySelector('.quote-nav');
    let index = 0;

    // Draw without replacement. Manual browsing doesn't consume future openings.
    function opening() {
        const key = 'useful-life.openings';
        const ids = pages.map(page => page.querySelector('a').pathname);
        let history = [];
        try {
            const saved = JSON.parse(localStorage.getItem(key));
            if (Array.isArray(saved)) history = saved.filter(id => ids.includes(id));
        } catch { /* Storage is optional. */ }
        let choices = ids.filter(id => !history.includes(id));
        if (!choices.length) {
            choices = ids.filter(id => id !== history.at(-1));
            history = [];
        }
        const id = choices[Math.floor(Math.random() * choices.length)] || ids[0];
        try { localStorage.setItem(key, JSON.stringify([...history, id])); } catch {}
        return ids.indexOf(id);
    }

    function select(next) {
        index = (next + pages.length) % pages.length;
        pages.forEach((page, i) => page.setAttribute('aria-hidden', i !== index));
        nav.querySelector('.counter').textContent = String(index + 1).padStart(2, '0') + ' / ' + pages.length;
    }
    nav.firstElementChild.onclick = () => select(index - 1);
    nav.lastElementChild.onclick = () => select(index + 1);
    band.addEventListener('keydown', event => {
        if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
        event.preventDefault();
        select(index + (event.key === 'ArrowRight' ? 1 : -1));
        if (stack.contains(event.target)) pages[index].querySelector('a').focus({preventScroll: true});
    });
    let start;
    stack.addEventListener('touchstart', e => { start = e.touches.length === 1 ? e.touches[0] : null; }, { passive: true });
    stack.addEventListener('touchend', e => {
        if (!start) return;
        const dx = e.changedTouches[0].clientX - start.clientX;
        const dy = e.changedTouches[0].clientY - start.clientY;
        if (Math.abs(dx) > Math.max(40, 1.5 * Math.abs(dy))) select(index + (dx < 0 ? 1 : -1));
        start = null;
    });
    select(opening());
    nav.hidden = false;
    window.addEventListener('pageshow', event => { if (event.persisted) select(opening()); });
}
