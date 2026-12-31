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

    const wrap = i => (i + pages.length) % pages.length;
    const clamp = x => Math.max(-1, Math.min(1, x));
    function select(next) {
        index = wrap(next);
        pages.forEach((page, i) => {
            page.inert = i !== index;
            page.setAttribute('aria-hidden', i !== index);
        });
        nav.querySelector('.counter').textContent = String(index + 1).padStart(2, '0') + ' / ' + pages.length;
    }
    // Offset in page widths relative to the committed quote. Only the two
    // visible pages move. The grid still sizes itself to the longest quote.
    let offset = 0, frame, grip, neighbor;
    const gutter = 36;
    stack.style.setProperty('--seam', -gutter / 2 + 'px');
    function place(page, x) {
        page.style.transform = x ? `translateX(calc(${x * 100}% + ${x * gutter}px))` : '';
        page.style.setProperty('--rule-length', x ? 1 - Math.abs(x) : '');
    }

    function draw(x) {
        offset = x;
        const side = Math.sign(x);
        const next = x ? pages[wrap(index - side)] : null;
        if (neighbor && neighbor !== next) {
            neighbor.classList.remove('peeking');
            place(neighbor, 0);
        }
        neighbor = next;
        if (next) {
            next.classList.add('peeking');
            place(next, x - side);
        }
        place(pages[index], x);
        stack.classList.toggle('sliding', !!x);
    }

    function settle() {
        cancelAnimationFrame(frame);
        if (!offset || !motion.matches) return draw(0);
        const from = offset, start = performance.now();
        const duration = 130 + 160 * Math.abs(from);
        function tick(now) {
            const remaining = Math.min(1, 1 - (now - start) / duration);
            draw(remaining > 0 ? from * remaining ** 3 : 0);
            if (remaining > 0) frame = requestAnimationFrame(tick);
        }
        frame = requestAnimationFrame(tick);
    }

    function turn(step) {
        grip = null;
        if (step) {
            const focused = stack.contains(document.activeElement);
            const start = offset + step;
            draw(0);
            select(index + step);
            if (focused) pages[index].querySelector('a').focus({preventScroll: true});
            if (motion.matches) draw(clamp(start));
        }
        settle();
    }
    nav.firstElementChild.onclick = () => turn(-1);
    nav.lastElementChild.onclick = () => turn(1);
    band.addEventListener('keydown', event => {
        if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
        event.preventDefault();
        turn(event.key === 'ArrowRight' ? 1 : -1);
    });

    // Mouse readers can select the text. Grab the illustration with a mouse,
    // or swipe anywhere on the quote with touch. Let the browser own scrolling.
    stack.addEventListener('pointerdown', e => {
        if (!e.isPrimary) return cancel();
        if (e.button || grip || (e.pointerType === 'mouse' && !e.target.closest('.ornament'))) return;
        grip = {id: e.pointerId, x: e.clientX, y: e.clientY, width: stack.clientWidth + gutter};
        if (e.pointerType === 'mouse') stack.setPointerCapture(e.pointerId);
    });
    function track(e) {
        const dx = e.clientX - grip.x;
        if (!grip.dragging) {
            const dy = e.clientY - grip.y;
            if (Math.max(Math.abs(dx), Math.abs(dy)) < 7) return;
            if (Math.abs(dx) < 1.4 * Math.abs(dy)) return cancel();
            cancelAnimationFrame(frame);
            grip.dragging = true;
            grip.origin = offset;
            if (e.type === 'pointermove') stack.setPointerCapture(e.pointerId);
        }
        grip.travel = dx / grip.width;
        if (motion.matches) draw(clamp(grip.origin + grip.travel));
    }
    stack.addEventListener('pointermove', e => {
        if (grip?.id === e.pointerId) track(e);
    });
    stack.addEventListener('pointerup', e => {
        if (grip?.id !== e.pointerId) return;
        track(e);
        if (!grip?.dragging) return cancel();
        const x = motion.matches ? offset : grip.travel;
        const threshold = Math.min(60 / grip.width, .16);
        // Catching a page in flight shouldn't count as a second swipe.
        const commit = Math.abs(x) >= threshold && (Math.abs(x) > .5 || x * grip.travel > 0);
        turn(commit ? -Math.sign(x) : 0);
    });
    function cancel() {
        if (grip?.dragging) settle();
        grip = null;
    }
    for (const type of ['pointercancel', 'lostpointercapture']) {
        stack.addEventListener(type, e => {
            // Touch capture moves from the original child to the stack.
            if (type === 'lostpointercapture' && e.target !== stack) return;
            if (grip?.id === e.pointerId) cancel();
        });
    }
    window.addEventListener('blur', cancel);
    window.addEventListener('keydown', e => { if (e.key === 'Escape') cancel(); });
    function stop() {
        grip = null;
        cancelAnimationFrame(frame);
        draw(0);
    }
    motion.addEventListener('change', stop);
    window.addEventListener('pagehide', stop);
    window.addEventListener('resize', stop);
    select(opening());
    nav.hidden = false;
    window.addEventListener('pageshow', event => { if (event.persisted) select(opening()); });
}
