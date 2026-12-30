(() => {
    const toggle = document.querySelector('.nav-toggle');
    if (!toggle) return;
    const nav = document.getElementById(toggle.getAttribute('aria-controls'));
    const expanded = () => toggle.getAttribute('aria-expanded') === 'true';
    const close = () => toggle.setAttribute('aria-expanded', 'false');
    toggle.hidden = false;
    toggle.addEventListener('click', () => toggle.setAttribute('aria-expanded', String(!expanded())));
    for (const event of ['click', 'focusin']) {
        document.addEventListener(event, e => {
            if (expanded() && !toggle.contains(e.target) && !nav.contains(e.target)) close();
        });
    }
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && expanded()) {
            close();
            toggle.focus();
        }
    });
    window.matchMedia('(max-width: 539px)').addEventListener('change', close);
})();

// A short read for the time it takes to make a pour-over.
(() => {
    const dialog = document.querySelector('.coffee-break');
    if (!dialog?.showModal) return;
    const posts = [...dialog.querySelectorAll('p')].filter(p => p.querySelector('a').pathname !== location.pathname);
    if (!posts.length) return;
    let last;
    function draw() {
        const choices = posts.filter(post => post !== last);
        if (!choices.length) return;
        if (last) last.hidden = true;
        last = choices[Math.floor(Math.random() * choices.length)];
        last.hidden = false;
    }
    dialog.querySelector('.site-button').addEventListener('click', draw);
    function coffeeBreak() {
        draw();
        dialog.showModal();
    }

    // The invitation at the end of a long article
    for (const button of document.querySelectorAll('[data-coffee-break]')) {
        button.parentElement.hidden = false;
        button.addEventListener('click', coffeeBreak);
    }

    // Only touch taps wait for a repeat. Mouse, keyboard and modified clicks stay native.
    const logo = document.querySelector('.site-logo');
    if (logo) {
        let taps = 0;
        let timer;
        let touch = false;
        function reset() {
            clearTimeout(timer);
            taps = 0;
            touch = false;
        }
        document.addEventListener('pointerdown', e => {
            if (!logo.contains(e.target) || !e.isPrimary || e.pointerType !== 'touch') {
                reset();
                return;
            }
            clearTimeout(timer);
            touch = true;
        });
        document.addEventListener('pointercancel', reset);
        window.addEventListener('pagehide', reset);
        document.addEventListener('keydown', reset);
        logo.addEventListener('click', e => {
            if (!touch || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.defaultPrevented) {
                reset();
                return;
            }
            e.preventDefault();
            touch = false;
            if (++taps === 3) {
                reset();
                coffeeBreak();
                return;
            }
            timer = setTimeout(() => {
                reset();
                location.assign(logo.href);
            }, 330);
        });
    }

    const keys = { ArrowUp: 'U', ArrowDown: 'D', ArrowRight: 'R', ArrowLeft: 'L', a: 'A', b: 'B', A: 'A', B: 'B' };
    let sequence = '';
    document.addEventListener('keydown', e => {
        if (e.repeat) return;
        if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]') || e.target.isContentEditable ||
            e.target.closest('input, textarea, select, [role="textbox"]')) {
            sequence = '';
            return;
        }
        sequence = Object.hasOwn(keys, e.key) ? (sequence + keys[e.key]).slice(-10) : '';
        if (sequence === 'UUDDURURBA' || sequence === 'UUDDLRLRBA') {
            sequence = '';
            coffeeBreak();
        }
    });
})();
