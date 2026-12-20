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

const topics = document.querySelector('.home-topics');
topics?.addEventListener('change', event => play(event.target.nextElementSibling));
topics?.addEventListener('click', event => {
    const label = event.target.closest('label');
    if (label?.control?.checked) play(label);
});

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

const band = document.querySelector('.home-quote-band');
if (band) {
    const stack = band.querySelector('.quote-stack');
    const pages = [...stack.children];
    const dots = [...band.querySelectorAll('.quote-dot')];
    const toggle = band.querySelector('.quote-play');
    let index = 0;
    let paused = !motion.matches;
    let visible = false;
    let hovering = false;
    let timer;
    function schedule() {
        clearTimeout(timer);
        toggle.classList.toggle('paused', paused);
        toggle.setAttribute('aria-label', paused ? 'Play quotes' : 'Pause rotation');
        stack.setAttribute('aria-live', paused ? 'polite' : 'off');
        if (visible && !paused && !hovering && !document.hidden) {
            timer = setTimeout(() => select(index + 1, false), 9000);
        }
    }
    function select(next, manual = true) {
        index = (next + pages.length) % pages.length;
        if (manual) paused = true;
        schedule();
        pages.forEach((page, i) => {
            page.setAttribute('aria-hidden', String(i !== index));
            dots[i].setAttribute('aria-pressed', String(i === index));
        });
    }
    dots.forEach((dot, i) => dot.addEventListener('click', () => {
        select(i);
        dot.focus({preventScroll: true});
    }));
    toggle.addEventListener('click', () => {
        paused = !paused;
        hovering = false;
        schedule();
    });
    band.addEventListener('keydown', e => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        select(index + (e.key === 'ArrowLeft' ? -1 : 1));
        dots[index].focus({preventScroll: true});
    });
    band.addEventListener('focusin', e => {
        if (e.target !== toggle) { paused = true; schedule(); }
    });
    band.addEventListener('pointerenter', e => {
        if (e.pointerType === 'mouse') { hovering = true; schedule(); }
    });
    band.addEventListener('pointerleave', () => { hovering = false; schedule(); });
    let start;
    stack.addEventListener('touchstart', e => { start = e.touches.length === 1 ? e.touches[0] : null; }, { passive: true });
    stack.addEventListener('touchend', e => {
        if (!start) return;
        const dx = e.changedTouches[0].clientX - start.clientX;
        const dy = e.changedTouches[0].clientY - start.clientY;
        if (Math.abs(dx) > Math.max(40, 1.5 * Math.abs(dy))) select(index + (dx < 0 ? 1 : -1));
        start = null;
    });
    motion.addEventListener('change', () => { paused = true; schedule(); });
    document.addEventListener('visibilitychange', schedule);
    new IntersectionObserver(([entry]) => {
        visible = entry.intersectionRatio >= 0.4;
        schedule();
    }, { threshold: 0.4 }).observe(band);
    band.querySelector('.quote-controls').hidden = false;
    schedule();
}
