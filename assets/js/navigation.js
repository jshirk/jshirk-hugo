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

// Search from the top bar: the search icon, or Cmd+K (Ctrl+K off a Mac).
(() => {
    const trigger = document.querySelector('.search-open');
    if (!trigger) return;
    const mac = /Mac|iPhone|iPad/.test(navigator.platform);
    const hint = trigger.querySelector('[data-shortcut]');
    if (!mac) hint.textContent = 'Ctrl K';
    hint.dataset.shortcut = 'ready';
    trigger.title = `Search (${hint.textContent})`;

    const bar = document.getElementById('bar-search');
    const input = bar?.querySelector('input') ?? document.getElementById('searchInput');
    if (!input) return;
    const header = trigger.closest('.header');
    const inner = trigger.closest('.site-header-inner');
    const menu = document.querySelector('.nav-toggle');
    let script;
    let ready = false;
    let waiting = false;

    function load() {
        if (script || !bar) return;
        script = document.createElement('script');
        script.src = bar.dataset.script;
        script.integrity = bar.dataset.integrity;
        script.crossOrigin = 'anonymous';
        script.onload = () => {
            ready = true;
            if (waiting) bar.requestSubmit();
        };
        // If it can't be loaded, Enter sends the search to the search page.
        script.onerror = () => {
            script.remove();
            script = undefined;
            if (waiting) bar.submit();
        };
        document.head.append(script);
    }

    // Keep the results above a phone's keyboard.
    function fit() {
        const view = window.visualViewport;
        if (view) bar.style.setProperty('--bar-room', `${Math.round(view.height + view.offsetTop - header.getBoundingClientRect().bottom)}px`);
    }

    function open() {
        if (bar) {
            load();
            menu?.setAttribute('aria-expanded', 'false');
            bar.hidden = false;
            inner.classList.add('is-searching');
            fit();
        }
        input.focus();
        input.select();
    }

    function close(back) {
        if (!bar || bar.hidden) return;
        bar.hidden = true;
        waiting = false;
        inner.classList.remove('is-searching');
        if (back) trigger.focus();
    }

    trigger.addEventListener('click', e => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        open();
    });
    document.addEventListener('keydown', e => {
        const shortcut = e.key.toLowerCase() === 'k' && (mac ? e.metaKey && !e.ctrlKey : e.ctrlKey && !e.metaKey) && !e.shiftKey && !e.altKey;
        if (!shortcut || document.querySelector('dialog[open]')) return;
        e.preventDefault();
        if (bar && !bar.hidden && document.activeElement === input) close(true);
        else open();
    });
    if (!bar) return;

    // Have it ready by the time someone who is about to search has typed a letter.
    for (const event of ['pointerenter', 'focus']) trigger.addEventListener(event, load, { once: true });
    bar.querySelector('button').addEventListener('click', () => close(true));
    // Enter pressed before search has loaded: hold on to it for a moment.
    bar.addEventListener('submit', e => {
        if (ready || !script) return;
        e.preventDefault();
        waiting = true;
    });
    bar.addEventListener('keydown', e => {
        if (e.key !== 'Escape' || e.isComposing) return;
        e.preventDefault();
        close(true);
    });
    bar.addEventListener('focusout', e => {
        if (e.relatedTarget && !bar.contains(e.relatedTarget)) close();
    });
    document.addEventListener('pointerdown', e => {
        if (!bar.contains(e.target) && !trigger.contains(e.target)) close();
    });
    for (const event of ['resize', 'scroll']) window.visualViewport?.addEventListener(event, () => bar.hidden || fit());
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
